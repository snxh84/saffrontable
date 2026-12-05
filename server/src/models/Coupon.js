import mongoose from 'mongoose';

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, maxlength: 300 },
    type: { type: String, enum: ['percent', 'flat', 'free_item', 'free_addon'], default: 'percent' },
    value: { type: Number, required: true, min: 0 },
    minOrder: { type: Number, default: 0 },
    maxDiscount: { type: Number, default: null },
    expiry: { type: Date, required: true },
    usageLimit: { type: Number, default: 1000 },
    usedCount: { type: Number, default: 0 },
    perUserLimit: { type: Number, default: 1 },
    appliesTo: { type: String, enum: ['all', 'first_order'], default: 'all' },
    forEmails: [{ type: String, lowercase: true }], // empty = everyone
    freeItemName: { type: String, default: '' }, // for free_item type
    active: { type: Boolean, default: true },
    bg: { type: String, default: '' }, // optional artwork
  },
  { timestamps: true }
);

couponSchema.virtual('isExpired').get(function () {
  return this.expiry && this.expiry < new Date();
});

couponSchema.set('toJSON', { virtuals: true });

export default mongoose.model('Coupon', couponSchema);
