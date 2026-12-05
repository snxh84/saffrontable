import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', index: true },
    reservation: { type: mongoose.Schema.Types.ObjectId, ref: 'Reservation' },
    eventBooking: { type: mongoose.Schema.Types.ObjectId, ref: 'EventBooking' },
    purpose: { type: String, enum: ['order', 'reservation', 'event'], default: 'order' },
    razorpayOrderId: { type: String, index: true },
    razorpayPaymentId: { type: String },
    signature: { type: String },
    amount: { type: Number, required: true }, // rupees
    currency: { type: String, default: 'INR' },
    method: { type: String, enum: ['razorpay', 'upi', 'card', 'netbanking', 'cash', 'demo'], default: 'razorpay' },
    status: { type: String, enum: ['created', 'captured', 'failed', 'refunded'], default: 'created', index: true },
    refund: {
      amount: { type: Number, default: 0 },
      reason: { type: String, default: '' },
      status: { type: String, enum: ['none', 'requested', 'processed'], default: 'none' },
      at: { type: Date },
    },
    meta: { type: Object },
  },
  { timestamps: true }
);

export default mongoose.model('Payment', paymentSchema);
