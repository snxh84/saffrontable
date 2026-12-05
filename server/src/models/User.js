import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const addressSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, default: 'Home' },
    line1: { type: String, required: [true, 'Address line is required'], trim: true },
    line2: { type: String, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, trim: true },
    zip: { type: String, trim: true, match: [/^[0-9A-Za-z -]{4,10}$/, 'Invalid pincode'] },
    phone: { type: String, trim: true },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 80 },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    phone: { type: String, trim: true, match: [/^[+\d][\d\s-]{7,15}$/, 'Please enter a valid phone number'] },
    password: { type: String, required: true, minlength: [6, 'Password must be at least 6 characters'], select: false },
    role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
    avatar: { type: String, default: '' },
    emailVerified: { type: Boolean, default: false },
    verificationToken: { type: String, select: false },
    verificationExpires: { type: Date, select: false },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
    isBlocked: { type: Boolean, default: false },
    addresses: [addressSchema],
    loyaltyPoints: { type: Number, default: 0 },
    preferences: {
      vegOnly: { type: Boolean, default: false },
      spicePreference: { type: String, enum: ['mild', 'medium', 'hot'], default: 'medium' },
      language: { type: String, enum: ['en', 'hi'], default: 'en' },
    },
    favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: 'FoodItem' }],
    savedPackages: [{ type: mongoose.Schema.Types.ObjectId, ref: 'EventPackage' }],
    lastLoginAt: { type: Date },
    resetAttempts: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.password;
        delete ret.verificationToken;
        delete ret.verificationExpires;
        delete ret.resetPasswordToken;
        delete ret.resetPasswordExpires;
        delete ret.resetAttempts;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.index({ name: 'text', email: 'text' });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toJSONSafe = function () {
  return this.toJSON();
};

export default mongoose.model('User', userSchema);
