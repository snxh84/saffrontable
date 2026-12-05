import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['food', 'restaurant', 'event'], default: 'restaurant', index: true },
    food: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodItem', default: null, index: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    eventBooking: { type: mongoose.Schema.Types.ObjectId, ref: 'EventBooking', default: null },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, trim: true, maxlength: 120, default: '' },
    comment: { type: String, required: true, trim: true, maxlength: 1200 },
    images: [{ type: String }],
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'approved', index: true },
    reply: { type: String, trim: true, maxlength: 600, default: '' },
    reports: [{ reason: String, at: { type: Date, default: Date.now } }],
    helpful: { type: Number, default: 0 },
  },
  { timestamps: true }
);

reviewSchema.index({ comment: 'text' });

/** Recomputes the parent document's average rating. */
reviewSchema.statics.syncFoodRating = async function (foodId) {
  const stats = await this.aggregate([
    { $match: { food: new mongoose.Types.ObjectId(String(foodId)), status: 'approved' } },
    { $group: { _id: '$food', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  const FoodItem = mongoose.model('FoodItem');
  const s = stats[0] || { avg: 0, count: 0 };
  await FoodItem.findByIdAndUpdate(foodId, {
    rating: Math.round(s.avg * 10) / 10,
    numReviews: s.count,
  });
};

export default mongoose.model('Review', reviewSchema);
