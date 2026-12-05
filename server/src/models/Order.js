import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    food: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodItem', required: true },
    name: { type: String, required: true },
    image: { type: String, default: '' },
    isVeg: { type: Boolean, default: true },
    price: { type: Number, required: true }, // unit price incl. extras
    qty: { type: Number, required: true, min: 1 },
    customizations: [{ group: String, label: String, price: Number }],
    addOns: [{ name: String, price: Number }],
    instructions: { type: String, default: '' },
    lineTotal: { type: Number, required: true },
  },
  { _id: false }
);

const timelineSchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    at: { type: Date, default: Date.now },
    note: { type: String },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    customer: {
      name: { type: String, required: true },
      phone: { type: String, required: true },
      email: { type: String, required: true },
    },
    orderType: { type: String, enum: ['delivery', 'pickup', 'dinein'], required: true },
    status: {
      type: String,
      enum: ['placed', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled', 'rejected'],
      default: 'placed',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'cod_pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
      index: true,
    },
    paymentMethod: { type: String, enum: ['razorpay', 'upi', 'card', 'netbanking', 'cash'], default: 'razorpay' },
    items: { type: [orderItemSchema], validate: (v) => v.length > 0, message: 'Order must contain at least one item' },
    address: {
      label: String, line1: String, line2: String, city: String, state: String, zip: String, phone: String,
    },
    pickupTime: { type: String, default: '' },
    scheduledAt: { type: Date, default: null },
    tableNumber: { type: String, default: '' },
    guests: { type: Number, default: 0 },
    instructions: { type: String, trim: true, maxlength: 500, default: '' },
    coupon: {
      code: { type: String, default: null },
      discount: { type: Number, default: 0 },
      title: { type: String, default: null },
    },
    pricing: {
      subtotal: { type: Number, required: true },
      discount: { type: Number, default: 0 },
      gst: { type: Number, default: 0 },
      serviceCharge: { type: Number, default: 0 },
      deliveryFee: { type: Number, default: 0 },
      total: { type: Number, required: true },
    },
    timeline: { type: [timelineSchema], default: () => [{ status: 'placed', at: new Date() }] },
    cancellation: { reason: String, at: Date, by: String },
    invoiceNumber: { type: String, unique: true, sparse: true },
    reviewed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

orderSchema.index({ createdAt: -1 });
orderSchema.index({ 'customer.email': 1 });
orderSchema.index({ status: 1, createdAt: -1 });

orderSchema.pre('validate', function (next) {
  if (!this.orderNumber) {
    const stamp = Date.now().toString(36).toUpperCase();
    const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
    this.orderNumber = `ST-${stamp}-${rand}`;
  }
  if (!this.invoiceNumber) this.invoiceNumber = `INV-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
  next();
});

export default mongoose.model('Order', orderSchema);
