import { Router } from 'express';
import multer from 'multer';
import sharp from 'sharp';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import { v2 as cloudinary } from 'cloudinary';
import Issue, { CATEGORIES } from '../models/Issue.js';
import Confirmation from '../models/Confirmation.js';
import FixVote from '../models/FixVote.js';
import Flag from '../models/Flag.js';
import { requireUser, optionalUser } from '../middleware/auth.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });
const createLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 10 });
const actionLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 60 });

const STATUSES = ['open', 'marked_fixed', 'verified', 'reopened'];
const DEFAULT_RADIUS_METERS = 1000;
const MAX_RADIUS_METERS = 10000;
const NEARBY_LIMIT = 50;
const VOTE_THRESHOLD = 3;

// sharp drops EXIF metadata (including GPS) unless told to keep it
const cleanPhoto = (buffer) =>
  sharp(buffer).rotate().resize({ width: 1280, withoutEnlargement: true }).jpeg({ quality: 80 }).toBuffer();

const store = (buffer) =>
  new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ folder: 'issues' }, (err, result) => (err ? reject(err) : resolve(result.secure_url)))
      .end(buffer);
  });

const removePhoto = async (photoUrl) => {
  const match = photoUrl?.match(/\/upload\/(?:v\d+\/)?(.+)\.[^.]+$/);
  if (!match) return;
  try {
    await cloudinary.uploader.destroy(match[1]);
  } catch (err) {
    console.error('Failed to delete Cloudinary photo:', err);
  }
};

const countVotes = async (issueId, round) => {
  const rows = await FixVote.aggregate([
    { $match: { issue: issueId, round } },
    { $group: { _id: '$fixed', count: { $sum: 1 } } },
  ]);
  const votes = { fixed: 0, notFixed: 0 };
  for (const row of rows) {
    if (row._id === true) votes.fixed = row.count;
    if (row._id === false) votes.notFixed = row.count;
  }
  return votes;
};

router.post('/', createLimit, requireUser, upload.single('photo'), async (req, res, next) => {
  try {
    const { category, description, complaintNumber } = req.body ?? {};
    const lat = Number.parseFloat(req.body?.lat);
    const lng = Number.parseFloat(req.body?.lng);

    if (!CATEGORIES.includes(category)) return res.status(400).json({ error: 'Invalid category' });
    if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) return res.status(400).json({ error: 'Invalid location' });
    if (!req.file) return res.status(400).json({ error: 'Photo is required' });

    let photo;
    try {
      photo = await cleanPhoto(req.file.buffer);
    } catch {
      return res.status(400).json({ error: 'File is not a readable image' });
    }

    const issue = await Issue.create({
      category,
      description,
      complaintNumber,
      photoUrl: await store(photo),
      location: { type: 'Point', coordinates: [lng, lat] },
      reporter: req.user._id,
    });
    const { reporter, ...publicIssue } = issue.toObject();
    res.status(201).json(publicIssue);
  } catch (err) {
    next(err);
  }
});

// Must be declared before /:id so "nearby" isn't matched as an issue id
router.get('/nearby', async (req, res, next) => {
  try {
    const lat = Number.parseFloat(req.query.lat);
    const lng = Number.parseFloat(req.query.lng);
    if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) {
      return res.status(400).json({ error: 'Invalid location' });
    }

    let radius = DEFAULT_RADIUS_METERS;
    if (req.query.radius !== undefined) {
      const parsed = Number.parseFloat(req.query.radius);
      if (!(parsed > 0)) return res.status(400).json({ error: 'Invalid radius' });
      radius = Math.min(parsed, MAX_RADIUS_METERS);
    }

    const filter = {
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [lng, lat] },
          $maxDistance: radius,
        },
      },
    };
    if (req.query.category !== undefined) {
      if (!CATEGORIES.includes(req.query.category)) {
        return res.status(400).json({ error: 'Invalid category' });
      }
      filter.category = req.query.category;
    }
    if (req.query.status !== undefined) {
      if (!STATUSES.includes(req.query.status)) {
        return res.status(400).json({ error: 'Invalid status' });
      }
      filter.status = req.query.status;
    }

    const issues = await Issue.find(filter).select('-reporter').limit(NEARBY_LIMIT).lean();

    if (issues.length) {
      const counts = await Confirmation.aggregate([
        { $match: { issue: { $in: issues.map((i) => i._id) } } },
        { $group: { _id: '$issue', count: { $sum: 1 } } },
      ]);
      const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));
      for (const issue of issues) {
        issue.confirmationsCount = countMap.get(issue._id.toString()) ?? 0;
      }
    }

    res.json(issues);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', optionalUser, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Not found' });
    const issue = await Issue.findById(req.params.id).lean();
    if (!issue) return res.status(404).json({ error: 'Not found' });
    const [confirmationsCount, flagsCount, votes] = await Promise.all([
      Confirmation.countDocuments({ issue: issue._id }),
      Flag.countDocuments({ issue: issue._id }),
      countVotes(issue._id, issue.round),
    ]);
    const { reporter, ...publicIssue } = issue;
    let canDelete = false;
    if (req.user) {
      if (reporter && reporter.equals(req.user._id)) canDelete = true;
      if (req.user.role === 'admin') canDelete = true;
    }
    res.json({ ...publicIssue, confirmationsCount, flagsCount, votes, canDelete });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/confirm', actionLimit, requireUser, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Not found' });
    const issue = await Issue.findById(req.params.id).select('_id status reporter').lean();
    if (!issue) return res.status(404).json({ error: 'Not found' });
    if (issue.status === 'verified') {
      return res.status(409).json({ error: 'Issue is already verified as fixed' });
    }
    if (issue.reporter.equals(req.user._id)) {
      return res.status(400).json({ error: 'Cannot confirm your own issue' });
    }

    try {
      await Confirmation.create({ issue: issue._id, user: req.user._id });
    } catch (err) {
      if (err.code === 11000) return res.status(409).json({ error: 'Already confirmed' });
      throw err;
    }

    const confirmationsCount = await Confirmation.countDocuments({ issue: issue._id });
    res.status(201).json({ issueId: issue._id, confirmed: true, confirmationsCount });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/mark-fixed', actionLimit, requireUser, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Not found' });
    const updated = await Issue.findOneAndUpdate(
      { _id: req.params.id, status: { $in: ['open', 'reopened'] } },
      { $set: { status: 'marked_fixed' } },
      { new: true }
    )
      .select('-reporter')
      .lean();

    if (!updated) {
      const existing = await Issue.findById(req.params.id).select('status').lean();
      if (!existing) return res.status(404).json({ error: 'Not found' });
      return res.status(409).json({ error: `Issue is already ${existing.status}` });
    }

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/vote', actionLimit, requireUser, async (req, res, next) => {
  try {
    const { fixed } = req.body ?? {};
    if (typeof fixed !== 'boolean') {
      return res.status(400).json({ error: 'fixed must be a boolean' });
    }
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Not found' });

    const issue = await Issue.findById(req.params.id).select('_id status round').lean();
    if (!issue) return res.status(404).json({ error: 'Not found' });
    if (issue.status !== 'marked_fixed') {
      return res.status(409).json({ error: 'Issue is not awaiting fix verification' });
    }

    const votedRound = issue.round;
    try {
      await FixVote.create({ issue: issue._id, user: req.user._id, round: votedRound, fixed });
    } catch (err) {
      if (err.code === 11000) return res.status(409).json({ error: 'Already voted in this round' });
      throw err;
    }

    const votes = await countVotes(issue._id, votedRound);
    let currentStatus = issue.status;
    let currentRound = votedRound;

    if (votes.fixed >= VOTE_THRESHOLD && votes.fixed > votes.notFixed) {
      const transitioned = await Issue.findOneAndUpdate(
        { _id: issue._id, status: 'marked_fixed', round: votedRound },
        { $set: { status: 'verified' } },
        { new: true }
      )
        .select('status round')
        .lean();
      if (transitioned) {
        currentStatus = transitioned.status;
        currentRound = transitioned.round;
      }
    } else if (votes.notFixed >= VOTE_THRESHOLD && votes.notFixed > votes.fixed) {
      const transitioned = await Issue.findOneAndUpdate(
        { _id: issue._id, status: 'marked_fixed', round: votedRound },
        { $set: { status: 'reopened' }, $inc: { round: 1 } },
        { new: true }
      )
        .select('status round')
        .lean();
      if (transitioned) {
        currentStatus = transitioned.status;
        currentRound = transitioned.round;
      }
    }

    res.status(201).json({
      issueId: issue._id,
      votedRound,
      round: currentRound,
      status: currentStatus,
      fixed,
      votes,
      threshold: VOTE_THRESHOLD,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/flag', actionLimit, requireUser, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Not found' });
    const { reason } = req.body ?? {};
    if (reason !== undefined && typeof reason !== 'string') {
      return res.status(400).json({ error: 'reason must be a string' });
    }
    const issue = await Issue.exists({ _id: req.params.id });
    if (!issue) return res.status(404).json({ error: 'Not found' });

    try {
      await Flag.create({ issue: issue._id, user: req.user._id, reason });
    } catch (err) {
      if (err.code === 11000) return res.status(409).json({ error: 'Already flagged' });
      throw err;
    }

    const flagsCount = await Flag.countDocuments({ issue: issue._id });
    res.status(201).json({ issueId: issue._id, flagged: true, flagsCount });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', actionLimit, requireUser, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Not found' });
    const issue = await Issue.findById(req.params.id).select('_id reporter photoUrl').lean();
    if (!issue) return res.status(404).json({ error: 'Not found' });

    const isReporter = issue.reporter.equals(req.user._id);
    const isAdmin = req.user.role === 'admin';
    if (!isReporter && !isAdmin) {
      return res.status(403).json({ error: 'Only the reporter or an admin can delete this issue' });
    }

    await Promise.all([
      Confirmation.deleteMany({ issue: issue._id }),
      FixVote.deleteMany({ issue: issue._id }),
      Flag.deleteMany({ issue: issue._id }),
      Issue.deleteOne({ _id: issue._id }),
    ]);
    await removePhoto(issue.photoUrl);

    res.json({ deleted: true, issueId: issue._id });
  } catch (err) {
    next(err);
  }
});

export default router;
