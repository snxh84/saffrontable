import mongoose from 'mongoose';

const cartItemSchema = new mongoose.Schema(
  {
    food: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodItem', required: true },
    name: { type: String, required: true },
    image: { type: String, default: '' },
    isVeg: { type: Boolean, default: true },
    price: { type: Number, required: true }, // unit price incl. customizations + add-ons
    qty: { type: Number, required: true, min: [1, 'Quantity must be at least 1'], max: 50 },
    customizations: [{ group: String, label: String, price: Number }],
    addOns: [{ name: String, price: Number }],
    instructions: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { _id: true }
);

const cartSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    items: [cartItemSchema],
    couponCode: { type: String, default: null },
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

cartSchema.virtual('subtotal').get(function () {
  return this.items.reduce((s, i) => s + i.price * i.qty, 0);
});

cartSchema.set('toJSON', { virtuals: true });

export default mongoose.model('Cart', cartSchema);
