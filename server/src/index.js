import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import issues from './routes/issues.js';
import sharing from './routes/sharing.js';

const app = express();

// Trust proxy for deployment environments
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

app.use(cors({ origin: process.env.CLIENT_ORIGIN }));
app.use(express.json({ limit: '10kb' }));

// Sharing route (must be before /api/issues to avoid conflict)
app.use('/i', sharing);

app.use('/api/issues', issues);

app.use((err, req, res, next) => {
  console.error(err);
  const bad = err.name === 'ValidationError' || err.name === 'MulterError';
  res.status(bad ? 400 : 500).json({ error: bad ? err.message : 'Something went wrong' });
});

await mongoose.connect(process.env.MONGODB_URI);
const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`API on http://localhost:${port}`));
