import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  { googleId: { type: String, required: true, unique: true }, name: String },
  { timestamps: true }
);

export default mongoose.model('User', schema);
