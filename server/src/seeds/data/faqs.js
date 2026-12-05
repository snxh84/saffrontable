/** 12 FAQs across ordering / reservations / events / payments / general. */
export const FAQS = [
  // ordering
  { question: 'How can I order at The Saffron Table?', answer: 'Order online on our website or app, scan the QR code at your table for dine-in ordering, or call us. You can choose delivery, pickup, or dine-in.', category: 'ordering', order: 1, active: true },
  { question: 'What is the minimum order value?', answer: 'The minimum order value is ₹299 for delivery and pickup. There is no minimum for dine-in table ordering.', category: 'ordering', order: 2, active: true },
  { question: 'Do you deliver, and how far?', answer: 'Yes, we deliver within an 8 km radius of our Banjara Hills restaurant. A flat ₹49 delivery fee applies; pickup and dine-in have no delivery fee.', category: 'ordering', order: 3, active: true },
  { question: 'Can I cancel my order?', answer: 'You can cancel a placed or confirmed order before it enters preparation. If you have already paid, a refund is flagged for admin approval and processed to your original payment method.', category: 'ordering', order: 4, active: true },

  // reservations
  { question: 'How do I book a table?', answer: 'Use our reservation page to pick a date, time slot, seating type and number of guests. A ₹500 advance confirms your table, refunded or applied to your bill.', category: 'reservations', order: 5, active: true },
  { question: 'What is the reservation cancellation policy?', answer: 'You can cancel or reschedule free of charge up to 3 hours before your reservation time. The ₹500 advance is refunded for timely cancellations.', category: 'reservations', order: 6, active: true },
  { question: 'Do you have outdoor and private seating?', answer: 'Yes — indoor tables, an outdoor garden, rooftop seating, and private dining rooms. Choose your seating type when you reserve; private rooms are subject to availability.', category: 'reservations', order: 7, active: true },
  { question: 'Can I order my food in advance for a reservation?', answer: 'You can pre-order from our menu when you reserve so the kitchen can prepare everything for your arrival. Table QR ordering is also available once seated.', category: 'reservations', order: 8, active: true },

  // events
  { question: 'What kinds of events do you host?', answer: 'Birthdays, anniversaries, engagements, weddings, baby showers, kitty parties, farewells, graduations, valentines, romantic dinners, family gatherings, private celebrations, and corporate events.', category: 'events', order: 9, active: true },
  { question: 'What is the event advance and cancellation policy?', answer: 'A ₹5000 advance confirms event bookings, with the balance due before the event. Cancellation up to 7 days before refunds the advance; 50% is retained afterwards.', category: 'events', order: 10, active: true },

  // payments
  { question: 'What payment methods are accepted?', answer: 'We accept Razorpay, UPI, cards, net banking, and cash on delivery (where available). All payments are processed securely; amounts are in Indian Rupees (₹).', category: 'payments', order: 11, active: true },
  { question: 'Is GST and service charge included?', answer: 'A 5% GST and a 3% service charge are applied to the order subtotal (after any discount). The final breakdown is shown before you pay.', category: 'payments', order: 12, active: true },
];
