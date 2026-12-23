import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    googleId: { type: String, required: true, unique: true },
    name: String,
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
  },
  { timestamps: true }
);

export default mongoose.model('User', schema);
