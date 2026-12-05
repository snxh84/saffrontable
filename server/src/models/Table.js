import mongoose from 'mongoose';

const tableSchema = new mongoose.Schema(
  {
    tableNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
    capacity: { type: Number, required: true, min: 1, max: 60 },
    zone: { type: String, enum: ['indoor', 'outdoor', 'private', 'rooftop'], default: 'indoor', index: true },
    location: { type: String, trim: true, default: '' }, // e.g. "Near the window"
    status: { type: String, enum: ['available', 'reserved', 'maintenance'], default: 'available' },
    active: { type: Boolean, default: true },
    shape: { type: String, enum: ['round', 'square', 'rect', 'long'], default: 'round' },
  },
  { timestamps: true }
);

export default mongoose.model('Table', tableSchema);
