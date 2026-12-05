import mongoose from 'mongoose';

const loyaltySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    points: { type: Number, required: true }, // + earn, − redeem
    type: { type: String, enum: ['earn', 'redeem', 'bonus', 'adjust'], default: 'earn' },
    reason: { type: String, trim: true, maxlength: 200 },
    balanceAfter: { type: Number, default: 0 },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
  },
  { timestamps: true }
);

export default mongoose.model('LoyaltyTransaction', loyaltySchema);
