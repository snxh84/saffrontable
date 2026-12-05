import mongoose from 'mongoose';

const reservationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/, index: true }, // YYYY-MM-DD
    time: { type: String, required: true, match: /^\d{2}:\d{2}$/ }, // HH:mm
    guests: { type: Number, required: true, min: [1, 'At least 1 guest'], max: 60 },
    seatingType: { type: String, enum: ['indoor', 'outdoor', 'private'], default: 'indoor', index: true },
    table: { type: mongoose.Schema.Types.ObjectId, ref: 'Table', default: null },
    tableNumber: { type: String, default: '' },
    occasion: {
      type: String,
      enum: ['casual', 'birthday', 'anniversary', 'date', 'business', 'family', 'kitty', 'other'],
      default: 'casual',
    },
    status: { type: String, enum: ['pending', 'confirmed', 'rejected', 'cancelled', 'completed'], default: 'pending', index: true },
    specialRequests: { type: String, trim: true, maxlength: 500, default: '' },
    seatingPreference: { type: String, trim: true, maxlength: 200, default: '' },
    customer: {
      name: { type: String, required: true },
      phone: { type: String, required: true },
      email: { type: String, required: true },
    },
    advanceAmount: { type: Number, default: 0 },
    paymentStatus: { type: String, enum: ['none', 'pending', 'paid'], default: 'none' },
    notes: { type: String, trim: true, maxlength: 500, default: '' }, // admin notes
    source: { type: String, enum: ['web', 'qr', 'phone', 'walkin'], default: 'web' },
    cancelledAt: { type: Date },
    cancellationReason: { type: String, default: '' },
  },
  { timestamps: true }
);

/** Composite index powering the double-booking availability check. */
reservationSchema.index({ date: 1, time: 1, status: 1 });
reservationSchema.index({ table: 1, date: 1, time: 1, status: 1 });

export default mongoose.model('Reservation', reservationSchema);
