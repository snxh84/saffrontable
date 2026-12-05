import mongoose from 'mongoose';

const settingSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'restaurant', unique: true },
    restaurantName: { type: String, default: 'The Saffron Table' },
    tagline: { type: String, default: 'Where every meal tells a story' },
    tagline2: { type: String, default: 'Est. 2012 · Fine Dining & Celebrations' },
    phone: { type: String, default: '+91 98765 43210' },
    email: { type: String, default: 'hello@saffrontable.in' },
    whatsapp: { type: String, default: '919876543210' },
    address: {
      line1: { type: String, default: '42 Heritage Lane, Banjara Hills' },
      line2: { type: String, default: 'Ring Road' },
      city: { type: String, default: 'Hyderabad' },
      state: { type: String, default: 'Telangana' },
      zip: { type: String, default: '500034' },
    },
    geo: { lat: { type: Number, default: 17.4126 }, lng: { type: Number, default: 78.4392 } },
    mapEmbedUrl: { type: String, default: '' },
    openingHours: [
      {
        day: { type: String, default: '' },
        open: { type: String, default: '' },
        close: { type: String, default: '' },
        closed: { type: Boolean, default: false },
      },
    ],
    social: {
      instagram: { type: String, default: 'https://instagram.com' },
      facebook: { type: String, default: 'https://facebook.com' },
      twitter: { type: String, default: 'https://x.com' },
      youtube: { type: String, default: 'https://youtube.com' },
      whatsapp: { type: String, default: 'https://wa.me/919876543210' },
    },
    gstRate: { type: Number, default: 5 },
    serviceChargeRate: { type: Number, default: 3 },
    deliveryFee: { type: Number, default: 49 },
    reservationAdvance: { type: Number, default: 500 },
    eventAdvance: { type: Number, default: 5000 },
    minOrderValue: { type: Number, default: 299 },
    about: { type: String, default: '' },
    mission: { type: String, default: '' },
    vision: { type: String, default: '' },
    deliveryRadiusKm: { type: Number, default: 8 },
    tableOrderingEnabled: { type: Boolean, default: true },
    loyaltyEarnRate: { type: Number, default: 5 }, // points per ₹100
  },
  { timestamps: true }
);

settingSchema.statics.get = async function () {
  let doc = await this.findOne({ key: 'restaurant' });
  if (!doc) doc = await this.create({ key: 'restaurant' });
  return doc;
};

export default mongoose.model('Setting', settingSchema);
