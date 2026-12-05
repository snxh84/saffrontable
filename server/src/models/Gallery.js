import mongoose from 'mongoose';

const gallerySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    category: {
      type: String,
      required: true,
      enum: ['interior', 'exterior', 'food', 'chef', 'birthday', 'anniversary', 'private', 'event', 'moments'],
      index: true,
    },
    image: { type: String, required: true },
    description: { type: String, trim: true, maxlength: 300, default: '' },
    featured: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Gallery', gallerySchema);
