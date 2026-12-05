import mongoose from 'mongoose';

/** Configurable reservation time slots managed from the admin dashboard. */
const timeSlotSchema = new mongoose.Schema(
  {
    time: { type: String, required: true, unique: true }, // 24h "19:30"
    label: { type: String, default: '' }, // "7:30 PM"
    meal: { type: String, enum: ['breakfast', 'lunch', 'dinner', 'late'], default: 'dinner' },
    capacity: { type: Number, default: 40 }, // max guests for this slot
    active: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('TimeSlot', timeSlotSchema);
