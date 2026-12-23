import mongoose from 'mongoose';
const { ObjectId } = mongoose.Schema.Types;

const schema = new mongoose.Schema(
  {
    issue: { type: ObjectId, ref: 'Issue', required: true },
    user: { type: ObjectId, ref: 'User', required: true },
    round: { type: Number, required: true },
    fixed: { type: Boolean, required: true },
  },
  { timestamps: true }
);
schema.index({ issue: 1, user: 1, round: 1 }, { unique: true });

export default mongoose.model('FixVote', schema);
