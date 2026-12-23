import mongoose from 'mongoose';

export const CATEGORIES = ['garbage', 'streetlight'];

const schema = new mongoose.Schema(
  {
    category: { type: String, enum: CATEGORIES, required: true },
    description: { type: String, trim: true, maxlength: 500 },
    photoUrl: { type: String, required: true },
    // GeoJSON order is [longitude, latitude]
    location: {
      type: { type: String, enum: ['Point'], required: true },
      coordinates: { type: [Number], required: true },
    },
    complaintNumber: { type: String, trim: true, maxlength: 50 },
    status: { type: String, enum: ['open', 'marked_fixed', 'verified', 'reopened'], default: 'open' },
    round: { type: Number, default: 1 }, // goes up each time the issue reopens
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

schema.index({ location: '2dsphere' });

export default mongoose.model('Issue', schema);
