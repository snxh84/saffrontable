import mongoose from 'mongoose';
import slugify from '../utils/slugify.js';

const optionSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    price: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const customizationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true }, // e.g. "Spice Level", "Portion"
    required: { type: Boolean, default: false },
    multi: { type: Boolean, default: false },
    options: { type: [optionSchema], validate: (v) => v.length > 0, message: 'Options are required' },
  },
  { _id: false }
);

const addOnSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    price: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const foodItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Dish name is required'], trim: true, maxlength: 100 },
    slug: { type: String, unique: true, lowercase: true, index: true },
    description: { type: String, required: [true, 'Description is required'], trim: true, maxlength: 600 },
    price: { type: Number, required: [true, 'Price is required'], min: [0, 'Price cannot be negative'] },
    discountedPrice: { type: Number, min: 0, default: null },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    cuisine: { type: String, enum: ['Indian', 'Chinese', 'Italian', 'Continental', 'Mexican', 'Cafe', 'Bakery', 'Beverages', 'Other'], default: 'Other' },
    image: { type: String, default: '' },
    images: [{ type: String }],
    isVeg: { type: Boolean, default: true, index: true },
    isBestseller: { type: Boolean, default: false },
    isSpicy: { type: Boolean, default: false },
    isAvailable: { type: Boolean, default: true },
    featured: { type: Boolean, default: false },
    chefSpecial: { type: Boolean, default: false },
    seasonal: { type: Boolean, default: false },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    numReviews: { type: Number, default: 0 },
    popularity: { type: Number, default: 0 }, // units sold
    tags: [{ type: String, trim: true, lowercase: true }],
    preparationTime: { type: Number, default: 20 }, // minutes
    calories: { type: Number, default: null },
    customizations: [customizationSchema],
    addOns: [addOnSchema],
  },
  { timestamps: true }
);

foodItemSchema.index({ name: 'text', description: 'text', tags: 'text' });
foodItemSchema.index({ price: 1 });
foodItemSchema.index({ rating: -1, popularity: -1 });

foodItemSchema.pre('validate', function (next) {
  if (this.name && (!this.slug || this.isModified('name'))) this.slug = slugify(this.name);
  next();
});

foodItemSchema.virtual('effectivePrice').get(function () {
  return this.discountedPrice || this.price;
});

foodItemSchema.set('toJSON', { virtuals: true });

export default mongoose.model('FoodItem', foodItemSchema);
