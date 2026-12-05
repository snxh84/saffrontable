import mongoose from 'mongoose';
import slugify from '../utils/slugify.js';

const eventPackageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    slug: { type: String, unique: true, lowercase: true, index: true },
    type: {
      type: String,
      required: true,
      enum: [
        'birthday', 'anniversary', 'romantic', 'valentines', 'family', 'kitty', 'babyshower',
        'corporate', 'engagement', 'private', 'farewell', 'wedding', 'graduation',
      ],
      index: true,
    },
    image: { type: String, default: '' },
    price: { type: Number, required: [true, 'Package price is required'], min: 0 },
    guests: { type: Number, required: true, min: 1 }, // guests included
    description: { type: String, required: true, maxlength: 800 },
    inclusions: {
      food: [{ type: String }],
      drinks: [{ type: String }],
      decoration: [{ type: String }],
      services: [{ type: String }],
    },
    features: [{ type: String }],
    customizationOptions: [{ type: String }],
    terms: [{ type: String }],
    durationHours: { type: Number, default: 3 },
    active: { type: Boolean, default: true },
    popular: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    perGuestPrice: { type: Number, default: 0 }, // optional add-on price per extra guest
  },
  { timestamps: true }
);

eventPackageSchema.pre('validate', function (next) {
  if (this.name && (!this.slug || this.isModified('name'))) this.slug = slugify(this.name);
  next();
});

export default mongoose.model('EventPackage', eventPackageSchema);
