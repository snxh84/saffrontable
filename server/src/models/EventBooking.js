import mongoose from 'mongoose';

const eventBookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    name: { type: String, required: [true, 'Name is required'], trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: [true, 'Phone is required'], trim: true },
    eventType: {
      type: String,
      required: true,
      enum: [
        'birthday', 'anniversary', 'romantic', 'valentines', 'family', 'kitty', 'babyshower',
        'corporate', 'engagement', 'private', 'farewell', 'wedding', 'graduation',
      ],
      index: true,
    },
    eventDate: { type: String, required: [true, 'Date is required'], match: /^\d{4}-\d{2}-\d{2}$/, index: true },
    eventTime: { type: String, required: true },
    guests: { type: Number, required: true, min: [2, 'Minimum 2 guests'] },
    budget: { type: String, default: '' },
    package: { type: mongoose.Schema.Types.ObjectId, ref: 'EventPackage', default: null },
    packageSnapshot: { name: String, price: Number },
    foodPreference: { type: String, enum: ['veg', 'nonveg', 'both'], default: 'both' },
    decoration: { type: String, trim: true, maxlength: 400, default: '' },
    theme: { type: String, trim: true, maxlength: 200, default: '' },
    cake: { required: { type: Boolean, default: false }, message: { type: String, default: '' }, flavour: { type: String, default: '' } },
    specialRequests: { type: String, trim: true, maxlength: 800, default: '' },
    referenceImage: { type: String, default: '' },
    contactPreference: { type: String, enum: ['email', 'phone', 'whatsapp'], default: 'phone' },
    advanceAmount: { type: Number, default: 0 },
    advancePayment: { type: Boolean, default: true },
    paymentStatus: { type: String, enum: ['none', 'pending', 'paid', 'refunded'], default: 'none' },
    status: { type: String, enum: ['pending', 'confirmed', 'rejected', 'cancelled', 'completed'], default: 'pending', index: true },
    notes: { type: String, trim: true, maxlength: 600, default: '' },
    cancelledAt: { type: Date },
  },
  { timestamps: true }
);

eventBookingSchema.index({ createdAt: -1 });

export default mongoose.model('EventBooking', eventBookingSchema);
