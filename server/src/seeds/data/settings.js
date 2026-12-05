/** Singleton restaurant settings (key 'restaurant'). Banjara Hills, Hyderabad. */
export const RESTAURANT_SETTINGS = {
  key: 'restaurant',
  restaurantName: 'The Saffron Table',
  tagline: 'Where every meal tells a story',
  tagline2: 'Est. 2012 · Fine Dining & Celebrations',
  phone: '+91 98765 43210',
  email: 'hello@saffrontable.in',
  whatsapp: '919876543210',
  address: {
    line1: '42 Heritage Lane, Banjara Hills',
    line2: 'Ring Road',
    city: 'Hyderabad',
    state: 'Telangana',
    zip: '500034',
  },
  geo: { lat: 17.4126, lng: 78.4392 },
  mapEmbedUrl: 'https://maps.google.com/maps?q=Banjara%20Hills%2C%20Hyderabad&hl=en&z=15&output=embed',
  openingHours: [
    { day: 'Monday', open: '11:30', close: '23:00', closed: false },
    { day: 'Tuesday', open: '11:30', close: '23:00', closed: false },
    { day: 'Wednesday', open: '11:30', close: '23:00', closed: false },
    { day: 'Thursday', open: '11:30', close: '23:00', closed: false },
    { day: 'Friday', open: '11:00', close: '00:30', closed: false },
    { day: 'Saturday', open: '11:00', close: '00:30', closed: false },
    { day: 'Sunday', open: '08:00', close: '00:30', closed: false },
  ],
  social: {
    instagram: 'https://instagram.com/saffrontable',
    facebook: 'https://facebook.com/saffrontable',
    twitter: 'https://x.com/saffrontable',
    youtube: 'https://youtube.com/@saffrontable',
    whatsapp: 'https://wa.me/919876543210',
  },
  gstRate: 5, // % GST
  serviceChargeRate: 3, // % service charge
  deliveryFee: 49,
  reservationAdvance: 500,
  eventAdvance: 5000,
  minOrderValue: 299,
  about: 'The Saffron Table is a premium fine-dining restaurant in Banjara Hills, Hyderabad, where regional Indian flavours meet world cuisine. We celebrate food, craft and hospitality for every occasion.',
  mission: 'To serve believable, restaurant-quality food with warmth and craft, and to make every visit — from a quiet dinner to a grand celebration — memorable.',
  vision: 'To be Hyderabad\'s most loved fine-dining destination, known for honest flavour, impeccable service and the joy of sharing a table.',
  deliveryRadiusKm: 8,
  tableOrderingEnabled: true,
  loyaltyEarnRate: 5, // loyalty points per ₹100 spent
};
