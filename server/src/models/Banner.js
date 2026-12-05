import mongoose from 'mongoose';

const bannerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    subtitle: { type: String, trim: true, maxlength: 240, default: '' },
    image: { type: String, default: '' },
    cta: { type: String, trim: true, default: '' },
    link: { type: String, trim: true, default: '' },
    type: { type: String, enum: ['promo', 'offer', 'event'], default: 'promo' },
    code: { type: String, default: '' }, // coupon code to highlight
    active: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('Banner', bannerSchema);
