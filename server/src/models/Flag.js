import mongoose from 'mongoose';
const { ObjectId } = mongoose.Schema.Types;

const schema = new mongoose.Schema(
  {
    issue: { type: ObjectId, ref: 'Issue', required: true },
    user: { type: ObjectId, ref: 'User', required: true },
    reason: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true }
);
schema.index({ issue: 1, user: 1 }, { unique: true });

export default mongoose.model('Flag', schema);
