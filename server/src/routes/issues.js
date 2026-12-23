import { Router } from 'express';
import multer from 'multer';
import sharp from 'sharp';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import { v2 as cloudinary } from 'cloudinary';
import Issue, { CATEGORIES } from '../models/Issue.js';
import { requireUser } from '../middleware/auth.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });
const createLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 10 });

// sharp drops EXIF metadata (including GPS) unless told to keep it
const cleanPhoto = (buffer) =>
  sharp(buffer).rotate().resize({ width: 1280, withoutEnlargement: true }).jpeg({ quality: 80 }).toBuffer();

const store = (buffer) =>
  new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ folder: 'issues' }, (err, result) => (err ? reject(err) : resolve(result.secure_url)))
      .end(buffer);
  });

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

router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Not found' });
    const issue = await Issue.findById(req.params.id).select('-reporter').lean();
    if (!issue) return res.status(404).json({ error: 'Not found' });
    res.json(issue);
  } catch (err) {
    next(err);
  }
});

export default router;
