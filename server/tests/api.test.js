import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import express from 'express';
import cors from 'cors';
import issues from '../src/routes/issues.js';
import Issue from '../src/models/Issue.js';
import Confirmation from '../src/models/Confirmation.js';
import FixVote from '../src/models/FixVote.js';
import Flag from '../src/models/Flag.js';
import User from '../src/models/User.js';

// Set up test app
const app = express();
app.use(cors());
app.use(express.json());
app.use('/api/issues', issues);

// Test database connection
const TEST_MONGODB_URI = process.env.TEST_MONGODB_URI || 'mongodb://localhost:27017/fixcheck-test';

beforeAll(async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(TEST_MONGODB_URI);
  }
  // Clear test data
  await Promise.all([
    Issue.deleteMany({}),
    Confirmation.deleteMany({}),
    FixVote.deleteMany({}),
    Flag.deleteMany({}),
    User.deleteMany({}),
  ]);
});

afterAll(async () => {
  await mongoose.connection.close();
});

describe('Issue Validation', () => {
  it('should reject invalid category', async () => {
    process.env.NODE_ENV = 'development';
    process.env.DEV_AUTH = 'true';

    const response = await request(app)
      .post('/api/issues')
      .field('category', 'invalid')
      .field('lat', '12.9716')
      .field('lng', '77.5946')
      .attach('photo', Buffer.from('fake-image'), 'test.jpg');

    expect(response.status).toBe(400);
    expect(response.body.error).toContain('category');
  });

  it('should reject invalid coordinates', async () => {
    process.env.NODE_ENV = 'development';
    process.env.DEV_AUTH = 'true';

    const response = await request(app)
      .post('/api/issues')
      .field('category', 'garbage')
      .field('lat', '999')
      .field('lng', '77.5946')
      .attach('photo', Buffer.from('fake-image'), 'test.jpg');

    expect(response.status).toBe(400);
    expect(response.body.error).toContain('location');
  });

  it('should reject missing photo', async () => {
    process.env.NODE_ENV = 'development';
    process.env.DEV_AUTH = 'true';

    const response = await request(app)
      .post('/api/issues')
      .field('category', 'garbage')
      .field('lat', '12.9716')
      .field('lng', '77.5946');

    expect(response.status).toBe(400);
    expect(response.body.error).toContain('Photo');
  });
});

describe('Duplicate Vote Prevention', () => {
  let testIssue;
  let testUser;

  beforeAll(async () => {
    // Create test user
    testUser = await User.create({ googleId: 'test-user-vote', name: 'Test User' });

    // Create test issue
    testIssue = await Issue.create({
      category: 'garbage',
      photoUrl: 'https://example.com/photo.jpg',
      location: { type: 'Point', coordinates: [77.5946, 12.9716] },
      status: 'open',
      reporter: testUser._id,
    });
  });

  it('should prevent duplicate confirmations', async () => {
    process.env.NODE_ENV = 'development';
    process.env.DEV_AUTH = 'true';

    // First confirmation (from different user)
    const response1 = await request(app)
      .post(`/api/issues/${testIssue._id}/confirm`)
      .set('x-dev-user', 'other-user');

    expect(response1.status).toBe(201);
    expect(response1.body.confirmed).toBe(true);

    // Second confirmation (should fail)
    const response2 = await request(app)
      .post(`/api/issues/${testIssue._id}/confirm`)
      .set('x-dev-user', 'other-user');

    expect(response2.status).toBe(409);
    expect(response2.body.error).toContain('Already confirmed');
  });

  it('should prevent confirming own issue', async () => {
    process.env.NODE_ENV = 'development';
    process.env.DEV_AUTH = 'true';

    const response = await request(app)
      .post(`/api/issues/${testIssue._id}/confirm`)
      .set('x-dev-user', 'test-user-vote');

    expect(response.status).toBe(400);
    expect(response.body.error).toContain('Cannot confirm your own issue');
  });

  it('should prevent duplicate votes in same round', async () => {
    process.env.NODE_ENV = 'development';
    process.env.DEV_AUTH = 'true';

    // Mark as fixed first
    await request(app).post(`/api/issues/${testIssue._id}/mark-fixed`);

    // First vote
    const response1 = await request(app)
      .post(`/api/issues/${testIssue._id}/vote`)
      .set('x-dev-user', 'voter-1')
      .send({ fixed: true });

    expect(response1.status).toBe(201);

    // Second vote (should fail)
    const response2 = await request(app)
      .post(`/api/issues/${testIssue._id}/vote`)
      .set('x-dev-user', 'voter-1')
      .send({ fixed: true });

    expect(response2.status).toBe(409);
    expect(response2.body.error).toContain('Already voted');
  });
});

describe('Status Transitions', () => {
  let testUser;

  beforeAll(async () => {
    testUser = await User.create({ googleId: 'test-status-user', name: 'Status Test User' });
  });

  it('should transition from open to marked_fixed', async () => {
    process.env.NODE_ENV = 'development';
    process.env.DEV_AUTH = 'true';

    const issue = await Issue.create({
      category: 'streetlight',
      photoUrl: 'https://example.com/photo.jpg',
      location: { type: 'Point', coordinates: [77.5946, 12.9716] },
      status: 'open',
      reporter: testUser._id,
    });

    const response = await request(app).post(`/api/issues/${issue._id}/mark-fixed`);

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('marked_fixed');
  });

  it('should transition to verified with 3 yes votes', async () => {
    process.env.NODE_ENV = 'development';
    process.env.DEV_AUTH = 'true';

    const issue = await Issue.create({
      category: 'garbage',
      photoUrl: 'https://example.com/photo.jpg',
      location: { type: 'Point', coordinates: [77.5946, 12.9716] },
      status: 'marked_fixed',
      reporter: testUser._id,
    });

    // Three yes votes
    await request(app)
      .post(`/api/issues/${issue._id}/vote`)
      .set('x-dev-user', 'voter-a')
      .send({ fixed: true });

    await request(app)
      .post(`/api/issues/${issue._id}/vote`)
      .set('x-dev-user', 'voter-b')
      .send({ fixed: true });

    const response = await request(app)
      .post(`/api/issues/${issue._id}/vote`)
      .set('x-dev-user', 'voter-c')
      .send({ fixed: true });

    expect(response.status).toBe(201);
    expect(response.body.status).toBe('verified');
  });

  it('should transition to reopened with 3 no votes and increment round', async () => {
    process.env.NODE_ENV = 'development';
    process.env.DEV_AUTH = 'true';

    const issue = await Issue.create({
      category: 'streetlight',
      photoUrl: 'https://example.com/photo.jpg',
      location: { type: 'Point', coordinates: [77.5946, 12.9716] },
      status: 'marked_fixed',
      round: 1,
      reporter: testUser._id,
    });

    // Three no votes
    await request(app)
      .post(`/api/issues/${issue._id}/vote`)
      .set('x-dev-user', 'voter-x')
      .send({ fixed: false });

    await request(app)
      .post(`/api/issues/${issue._id}/vote`)
      .set('x-dev-user', 'voter-y')
      .send({ fixed: false });

    const response = await request(app)
      .post(`/api/issues/${issue._id}/vote`)
      .set('x-dev-user', 'voter-z')
      .send({ fixed: false });

    expect(response.status).toBe(201);
    expect(response.body.status).toBe('reopened');
    expect(response.body.round).toBe(2);
  });
});

describe('Delete Permissions', () => {
  let reporter;
  let admin;
  let otherUser;
  let issue;

  beforeAll(async () => {
    reporter = await User.create({ googleId: 'reporter-user', name: 'Reporter' });
    admin = await User.create({ googleId: 'admin-user', name: 'Admin', role: 'admin' });
    otherUser = await User.create({ googleId: 'other-user', name: 'Other User' });
  });

  it('should allow reporter to delete their own issue', async () => {
    process.env.NODE_ENV = 'development';
    process.env.DEV_AUTH = 'true';

    issue = await Issue.create({
      category: 'garbage',
      photoUrl: 'https://example.com/photo.jpg',
      location: { type: 'Point', coordinates: [77.5946, 12.9716] },
      reporter: reporter._id,
    });

    const response = await request(app)
      .delete(`/api/issues/${issue._id}`)
      .set('x-dev-user', 'reporter-user');

    expect(response.status).toBe(200);
    expect(response.body.deleted).toBe(true);

    // Verify deletion
    const deleted = await Issue.findById(issue._id);
    expect(deleted).toBeNull();
  });

  it('should allow admin to delete any issue', async () => {
    process.env.NODE_ENV = 'development';
    process.env.DEV_AUTH = 'true';

    issue = await Issue.create({
      category: 'streetlight',
      photoUrl: 'https://example.com/photo.jpg',
      location: { type: 'Point', coordinates: [77.5946, 12.9716] },
      reporter: reporter._id,
    });

    const response = await request(app)
      .delete(`/api/issues/${issue._id}`)
      .set('x-dev-user', 'admin-user');

    expect(response.status).toBe(200);
    expect(response.body.deleted).toBe(true);
  });

  it('should prevent non-reporter from deleting issue', async () => {
    process.env.NODE_ENV = 'development';
    process.env.DEV_AUTH = 'true';

    issue = await Issue.create({
      category: 'garbage',
      photoUrl: 'https://example.com/photo.jpg',
      location: { type: 'Point', coordinates: [77.5946, 12.9716] },
      reporter: reporter._id,
    });

    const response = await request(app)
      .delete(`/api/issues/${issue._id}`)
      .set('x-dev-user', 'other-user');

    expect(response.status).toBe(403);
    expect(response.body.error).toContain('reporter or an admin');

    // Verify not deleted
    const stillExists = await Issue.findById(issue._id);
    expect(stillExists).not.toBeNull();
  });
});
