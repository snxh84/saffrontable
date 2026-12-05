/**
 * 18 dining tables. T1–T8 indoor, T9–T13 outdoor garden, T14–T16 private, T17–T18 rooftop.
 * `zone` is the table enum; `location` is a human note. All start `available` + active.
 */
export const TABLES = [
  // ── Indoor (T1–T8) ──
  { tableNumber: 'T1', capacity: 2, zone: 'indoor', location: 'By the window', shape: 'round', status: 'available', active: true },
  { tableNumber: 'T2', capacity: 2, zone: 'indoor', location: 'By the window', shape: 'round', status: 'available', active: true },
  { tableNumber: 'T3', capacity: 4, zone: 'indoor', location: 'Centre hall', shape: 'round', status: 'available', active: true },
  { tableNumber: 'T4', capacity: 4, zone: 'indoor', location: 'Centre hall', shape: 'square', status: 'available', active: true },
  { tableNumber: 'T5', capacity: 6, zone: 'indoor', location: 'Near the kitchen', shape: 'rect', status: 'available', active: true },
  { tableNumber: 'T6', capacity: 6, zone: 'indoor', location: 'Near the bar', shape: 'rect', status: 'available', active: true },
  { tableNumber: 'T7', capacity: 8, zone: 'indoor', location: 'Far wall', shape: 'long', status: 'available', active: true },
  { tableNumber: 'T8', capacity: 8, zone: 'indoor', location: 'Far wall', shape: 'long', status: 'available', active: true },

  // ── Outdoor garden (T9–T13) ──
  { tableNumber: 'T9', capacity: 2, zone: 'outdoor', location: 'Garden', shape: 'round', status: 'available', active: true },
  { tableNumber: 'T10', capacity: 4, zone: 'outdoor', location: 'Garden', shape: 'round', status: 'available', active: true },
  { tableNumber: 'T11', capacity: 4, zone: 'outdoor', location: 'Garden', shape: 'square', status: 'available', active: true },
  { tableNumber: 'T12', capacity: 6, zone: 'outdoor', location: 'Garden patio', shape: 'rect', status: 'available', active: true },
  { tableNumber: 'T13', capacity: 8, zone: 'outdoor', location: 'Garden patio', shape: 'long', status: 'available', active: true },

  // ── Private (T14–T16) ──
  { tableNumber: 'T14', capacity: 6, zone: 'private', location: 'Private room', shape: 'rect', status: 'available', active: true },
  { tableNumber: 'T15', capacity: 10, zone: 'private', location: 'Private room', shape: 'long', status: 'available', active: true },
  { tableNumber: 'T16', capacity: 12, zone: 'private', location: 'Private dining hall', shape: 'long', status: 'available', active: true },

  // ── Rooftop (T17–T18) ──
  { tableNumber: 'T17', capacity: 4, zone: 'rooftop', location: 'Rooftop terrace', shape: 'round', status: 'available', active: true },
  { tableNumber: 'T18', capacity: 6, zone: 'rooftop', location: 'Rooftop terrace', shape: 'rect', status: 'available', active: true },
];

export const TIME_SLOTS = [
  { time: '08:00', label: '8:00 AM', meal: 'breakfast', capacity: 40, active: true, order: 1 },
  { time: '08:30', label: '8:30 AM', meal: 'breakfast', capacity: 40, active: true, order: 2 },
  { time: '09:00', label: '9:00 AM', meal: 'breakfast', capacity: 45, active: true, order: 3 },
  { time: '12:30', label: '12:30 PM', meal: 'lunch', capacity: 50, active: true, order: 4 },
  { time: '13:00', label: '1:00 PM', meal: 'lunch', capacity: 50, active: true, order: 5 },
  { time: '14:00', label: '2:00 PM', meal: 'lunch', capacity: 45, active: true, order: 6 },
  { time: '18:30', label: '6:30 PM', meal: 'dinner', capacity: 40, active: true, order: 7 },
  { time: '19:00', label: '7:00 PM', meal: 'dinner', capacity: 45, active: true, order: 8 },
  { time: '19:30', label: '7:30 PM', meal: 'dinner', capacity: 50, active: true, order: 9 },
  { time: '20:00', label: '8:00 PM', meal: 'dinner', capacity: 45, active: true, order: 10 },
  { time: '20:30', label: '8:30 PM', meal: 'dinner', capacity: 35, active: true, order: 11 },
  { time: '22:00', label: '10:00 PM', meal: 'late', capacity: 30, active: true, order: 12 },
];
