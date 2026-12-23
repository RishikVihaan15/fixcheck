import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';

const client = new OAuth2Client();

export async function requireUser(req, res, next) {
  try {
    let profile;
    if (process.env.NODE_ENV === 'development' && process.env.DEV_AUTH === 'true') {
      const devId = String(req.headers['x-dev-user'] || 'dev-user').trim().slice(0, 64) || 'dev-user';
      profile = { sub: devId, name: devId === 'dev-user' ? 'Dev User' : devId };
    } else {
      const idToken = req.headers.authorization?.replace('Bearer ', '');
      if (!idToken || !process.env.GOOGLE_CLIENT_ID) throw new Error('missing token or client ID');
      const ticket = await client.verifyIdToken({ idToken, audience: process.env.GOOGLE_CLIENT_ID });
      profile = ticket.getPayload();
    }
    req.user = await User.findOneAndUpdate(
      { googleId: profile.sub },
      { name: profile.name },
      { upsert: true, new: true }
    );
    next();
  } catch {
    res.status(401).json({ error: 'Sign in required' });
  }
}
