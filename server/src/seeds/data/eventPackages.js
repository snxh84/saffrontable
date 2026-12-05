import slugify from '../../utils/slugify.js';
import { img } from './images.js';

/**
 * Event packages — covers all 13 event types, ≥16 packages, 4 popular.
 * price ₹4999–99999, inclusions, features, customizationOptions, terms, durationHours.
 */
const P = (data) => ({
  name: data.name,
  slug: slugify(data.name),
  type: data.type,
  image: img(data.img),
  price: data.price,
  guests: data.guests,
  description: data.description,
  durationHours: data.durationHours ?? 3,
  active: data.active ?? true,
  popular: data.popular ?? false,
  order: data.order ?? 0,
  perGuestPrice: data.perGuestPrice ?? 0,
  inclusions: {
    food: data.food ?? [],
    drinks: data.drinks ?? [],
    decoration: data.decoration ?? [],
    services: data.services ?? [],
  },
  features: data.features ?? [],
  customizationOptions: data.customizationOptions ?? [],
  terms: data.terms ?? [
    '50% advance to confirm; balance before the event.',
    'Minimum guest count as per the package; extra guests charged at per-guest rate.',
    'Menu tasting for up to 4 guests, subject to availability.',
    'Decoration & services as listed; upgrades available at extra cost.',
  ],
});

// Known-good Unsplash photo ids (celebrations + interiors + food).
const EV = {
  birthday: '1530103862676-de8c9debad1d',
  cake: '1578985545062-69928b1d9587',
  party: '1519671482749-fd09be7ccebf',
  romantic: '1513151233558-d860c5398176',
  dinner: '1414235077428-338989a2e8c0',
  corporate: '1517840901100-8179e982acb7',
  family: '1464366400600-7168b8af9bc3',
  rose: '1527529482837-4698179dc6ce',
  event: '1478146896981-b80fe463b330',
  private: '1552566626-52f8b828add9',
  banquet: '1517248135467-4c7edcad34c4',
  silver: '1464349095431-e9a21285b5f3',
  outdoor: '1478146896981-b80fe463b330',
};

const COMMON_TERMS = [
  '₹5000 advance to confirm; balance due before the event.',
  'Final guest count due 48 hours before the event.',
  'Extra guests charged at the per-guest rate (where applicable).',
  'Cancellation up to 7 days before refunds the advance; 50% retained after.',
];

export const EVENT_PACKAGES = [
  // ── 1. Birthday ──
  P({
    name: 'Birthday Package', type: 'birthday', img: EV.birthday, price: 14999, guests: 12, order: 1, popular: true,
    description: 'Make a birthday unforgettable with a curated menu, balloons, a cake table and a toast.',
    food: ['Welcome mocktail', 'Vegetarian & non-veg buffet (3 starters, 3 mains, rice & breads)', 'Two desserts + cake cutting', 'Welcome drink'],
    drinks: ['Mocktail bar', 'Soft drinks & water', 'Optional mocktail/soft-drink upgrades'],
    decoration: ['Balloon backdrop', 'Themed table décor', 'Birthday banner', 'Cake table setup'],
    services: ['Dedicated event manager', 'Cake cutting service', 'Birthday toast', 'Photography (basic)'],
    features: ['Custom menu', 'Cake vendor coordination', 'Sound system', 'Flexible seating'],
    customizationOptions: ['Veg-only menu', 'Theme colour', 'Cake flavour', 'Number of guests', 'Music playlist'],
    terms: COMMON_TERMS, perGuestPrice: 499,
  }),

  // ── 2. Anniversary ──
  P({
    name: 'Anniversary Package', type: 'anniversary', img: EV.rose, price: 24999, guests: 10, order: 2, popular: true,
    description: 'A romantic anniversary celebration with fine dining, rose décor, a cake and a toast.',
    food: ['Champagne-style welcome', 'Premium veg & non-veg menu', 'Multi-cuisine platter', 'Dessert course + anniversary cake'],
    drinks: ['Sparkling welcome drink', 'Premium mocktails', 'Optional wine/champagne upgrade'],
    decoration: ['Rose petal setup', 'Candlelight tables', 'Anniversary backdrop', 'Champagne-style flute setup'],
    services: ['Dedicated event manager', 'Toast for the couple', 'Premium table linen', 'Photography'],
    features: ['Romantic lighting', 'Custom menu', 'Surprise element', 'Private space option'],
    customizationOptions: ['Décor colour', 'Cake design', 'Menu customization', 'Surprise element', 'Number of guests'],
    terms: COMMON_TERMS, perGuestPrice: 599,
  }),

  // ── 3. Romantic ──
  P({
    name: 'Romantic Dinner Package', type: 'romantic', img: EV.romantic, price: 9999, guests: 2, durationHours: 2, order: 3, popular: true,
    description: 'An intimate two-person dinner for two with candlelight, a private table and a sweet treat.',
    food: ['Welcome prosecco-style mocktail', 'Chef tasting menu (6 courses)', 'Premium dessert pairing', 'Coffee'],
    drinks: ['Sparkling welcome drink', 'Premium mocktail', 'Optional wine pairing'],
    decoration: ['Candlelit private table', 'Rose petals', 'Custom name card'],
    services: ['Private seating', 'Personal table service', 'Surprise note'],
    features: ['Private table', 'Chef tasting menu', 'Candlelight', 'Optional wine pairing'],
    customizationOptions: ['Dietary preferences', 'Course count', 'Wine pairing', 'Surprise element'],
    terms: COMMON_TERMS,
  }),

  // ── 4. Family ──
  P({
    name: 'Family Gathering Package', type: 'family', img: EV.family, price: 12999, guests: 15, order: 4,
    description: 'A warm family feast with vegetarian & non-vegetarian choices, kids’ corner and family-friendly seating.',
    food: ['Family vegetarian & non-vegetarian thali', 'Starters & grilled platter', 'Rice & breads', 'Kids’ meal', 'Sweet finish'],
    drinks: ['Fresh juices', 'Soft drinks', 'Mocktails', 'Masala chai'],
    decoration: ['Simple festive décor', 'Photo corner', 'Kids’ table accents'],
    services: ['Family seating', 'Kids’ menu', 'Assistance for elders', 'Event coordination'],
    features: ['Veg & non-veg', 'Kids’ corner', 'Family pricing', 'Flexible timing'],
    customizationOptions: ['Number of guests', 'Kids’ meals', 'Veg-only tables', 'Menu choices'],
    terms: COMMON_TERMS, perGuestPrice: 399,
  }),

  // ── 5. Corporate ──
  P({
    name: 'Corporate Event Package', type: 'corporate', img: EV.corporate, price: 39999, guests: 25, durationHours: 4, order: 5, popular: true,
    description: 'Professional corporate dining, conferencing-friendly setup, AV-ready space and branded touches.',
    food: ['Welcome cocktail (mocktail)', 'Choice of veg/non-veg buffet', 'Continental + Indian', 'Dessert station', 'Coffee/tea break station'],
    drinks: ['Mocktail bar', 'Premium soft drinks', 'Bottled water', 'Optional bar upgrade'],
    decoration: ['Corporate branding', 'Stage backdrop', 'Table signage', 'Welcome signage'],
    services: ['Dedicated account manager', 'AV support', 'Stage setup', 'Reporting/invoice', 'Coffee breaks'],
    features: ['Conferencing-friendly', 'AV-ready', 'Branding', 'Priority support', 'Flexible menu'],
    customizationOptions: ['Branding', 'Menu', 'Number of guests', 'AV requirements', 'Coffee break timing', 'Private room'],
    terms: COMMON_TERMS, perGuestPrice: 799,
  }),

  // ── 6. Kitty party ──
  P({
    name: 'Kitty Party Package', type: 'kitty', img: EV.party, price: 8999, guests: 15, order: 6,
    description: 'A joyful kitty party with a themed menu, games-friendly seating, décor and a sweet finish.',
    food: ['Welcome drink', 'Vegetarian buffet', 'Starters & mains', 'Three desserts', 'Masala chai'],
    drinks: ['Mocktails', 'Fresh juices', 'Soft drinks', 'Tea/coffee'],
    decoration: ['Themed décor', 'Table flowers', 'Photo corner', 'Backdrop'],
    services: ['Games-friendly layout', 'Event host', 'Lucky-draw support', 'Snack station'],
    features: ['Themed décor', 'Vegetarian menu', 'Games layout', 'Host support'],
    customizationOptions: ['Theme', 'Décor colour', 'Number of guests', 'Games'],
    terms: COMMON_TERMS, perGuestPrice: 299,
  }),

  // ── 7. Private ──
  P({
    name: 'Private Celebration Package', type: 'private', img: EV.private, price: 29999, guests: 20, durationHours: 4, order: 7,
    description: 'A fully private room for any celebration — exclusive space, custom menu and dedicated staff.',
    food: ['Custom multi-cuisine menu', 'Starters, mains, breads & rice', 'Premium dessert table', 'Coffee/tea'],
    drinks: ['Premium mocktail bar', 'Soft drinks', 'Optional bar', 'Welcome drink'],
    decoration: ['Custom décor', 'Themed backdrop', 'Table styling', 'Lighting'],
    services: ['Private room', 'Dedicated staff', 'Event manager', 'Exclusive timing', 'Photography'],
    features: ['Private space', 'Custom menu', 'Exclusive use', 'Flexible timing'],
    customizationOptions: ['Theme', 'Menu', 'Décor', 'Number of guests', 'Duration'],
    terms: COMMON_TERMS, perGuestPrice: 599,
  }),

  // ── 8. Valentines ──
  P({
    name: 'Valentine\'s Day Package', type: 'valentines', img: EV.rose, price: 14999, guests: 2, durationHours: 3, order: 8,
    description: 'A romantic Valentine\'s celebration — rose décor, a heart-shaped cake and a candlelit private table.',
    food: ['Sparkling welcome', 'Romantic multi-cuisine menu', 'Dessert pairing', 'Heart-shaped cake', 'Coffee'],
    drinks: ['Sparkling welcome drink', 'Premium mocktails', 'Optional wine/champagne'],
    decoration: ['Red rose décor', 'Heart accents', 'Candlelight', 'Rose petals'],
    services: ['Private seating', 'Romantic setup', 'Surprise toast', 'Photography'],
    features: ['Romantic décor', 'Cake', 'Private table', 'Candlelight'],
    customizationOptions: ['Décor', 'Cake design', 'Wine pairing', 'Surprise'],
    terms: COMMON_TERMS,
  }),

  // ── 9. Baby shower ──
  P({
    name: 'Baby Shower Package', type: 'babyshower', img: EV.family, price: 11999, guests: 12, order: 9,
    description: 'A sweet baby shower with pastel décor, a cake, a gifting corner and vegetarian-friendly menu.',
    food: ['Welcome drink', 'Vegetarian buffet', 'Starters & mains', 'Desserts + cake', 'Tea'],
    drinks: ['Mocktails', 'Fresh juices', 'Soft drinks', 'Tea'],
    decoration: ['Pastel balloons', 'Baby-theme backdrop', 'Gifting corner', 'Cake table'],
    services: ['Event host', 'Cake cutting', 'Gifting-corner setup', 'Photo corner'],
    features: ['Pastel theme', 'Gifting corner', 'Vegetarian options', 'Cake'],
    customizationOptions: ['Theme (boy/girl)', 'Décor colour', 'Cake flavour', 'Number of guests'],
    terms: COMMON_TERMS, perGuestPrice: 349,
  }),

  // ── 10. Engagement ──
  P({
    name: 'Engagement Package', type: 'engagement', img: EV.rose, price: 17999, guests: 15, order: 10,
    description: 'A blissful engagement celebration with rose décor, a ring-ceremony touch and a premium menu.',
    food: ['Welcome drink', 'Premium veg & non-veg menu', 'Starters, mains & breads', 'Dessert + cake', 'Coffee'],
    drinks: ['Sparkling welcome', 'Premium mocktails', 'Optional bar'],
    decoration: ['Rose décor', 'Ring-ceremony setup', 'Candlelight', 'Backdrop'],
    services: ['Event manager', 'Ring-ceremony coordination', 'Toast', 'Photography'],
    features: ['Ring-ceremony touch', 'Romantic décor', 'Premium menu', 'Cake'],
    customizationOptions: ['Theme', 'Décor', 'Menu', 'Number of guests'],
    terms: COMMON_TERMS, perGuestPrice: 499,
  }),

  // ── 11. Farewell ──
  P({
    name: 'Farewell Package', type: 'farewell', img: EV.corporate, price: 9999, guests: 15, order: 11,
    description: 'A warm farewell celebration with a group photo corner, décor, goodie bags and a fun menu.',
    food: ['Welcome drink', 'Veg & non-veg buffet', 'Starters & mains', 'Dessert', 'Tea/coffee'],
    drinks: ['Mocktails', 'Soft drinks', 'Fresh juices'],
    decoration: ['Farewell backdrop', 'Photo corner', 'Décor', 'Goodie-bag corner'],
    services: ['Event host', 'Photo corner', 'Goodie bags', 'Group photograph'],
    features: ['Photo corner', 'Goodie bags', 'Warm décor', 'Group photograph'],
    customizationOptions: ['Theme', 'Goodie-bag contents', 'Number of guests', 'Menu'],
    terms: COMMON_TERMS, perGuestPrice: 349,
  }),

  // ── 12. Wedding ──
  P({
    name: 'Wedding Celebration Package', type: 'wedding', img: EV.banquet, price: 99999, guests: 40, durationHours: 5, order: 12,
    description: 'A grand wedding celebration — premium banquet, full décor, a cake table, live music and dedicated staff.',
    food: ['Premium welcome drink', 'Full banquet (veg & non-veg)', 'Multi-cuisine stations', 'Premium dessert table', 'Wedding cake', 'Coffee/tea'],
    drinks: ['Champagne-style welcome', 'Premium mocktail bar', 'Optional bar', 'Coffee/tea station'],
    decoration: ['Full wedding décor', 'Stage & mandap styling', 'Floral arrangements', 'Lighting', 'Cake table'],
    services: ['Dedicated wedding manager', 'Live music/DJ', 'Photography & videography', 'MC', 'Staff', 'Valet'],
    features: ['Full décor', 'Live music', 'Premium banquet', 'Dedicated team', 'Flexible timing'],
    customizationOptions: ['Theme', 'Cuisine', 'Décor', 'Music', 'Number of guests', 'Duration', 'Bar'],
    terms: COMMON_TERMS, perGuestPrice: 999,
  }),

  // ── 13. Graduation ──
  P({
    name: 'Graduation Package', type: 'graduation', img: EV.party, price: 9999, guests: 15, order: 13,
    description: 'A joyful graduation celebration with décor, a cake, a photo corner and a celebratory menu.',
    food: ['Welcome drink', 'Veg & non-veg buffet', 'Starters & mains', 'Dessert + cake', 'Tea/coffee'],
    drinks: ['Mocktails', 'Soft drinks', 'Fresh juices'],
    decoration: ['Graduation backdrop', 'Cap accents', 'Balloons', 'Photo corner'],
    services: ['Event host', 'Cake cutting', 'Photo corner', 'Photography'],
    features: ['Graduation theme', 'Cake', 'Photo corner', 'Flexible menu'],
    customizationOptions: ['Theme', 'Décor', 'Cake', 'Number of guests'],
    terms: COMMON_TERMS, perGuestPrice: 349,
  }),

  // ── Bonus combos (still valid types) ──
  P({
    name: 'Rooftop Sunset Soirée', type: 'private', img: EV.outdoor, price: 19999, guests: 20, order: 14,
    description: 'A rooftop evening soirée with sunset views, live acoustic music, a curated menu and premium service.',
    food: ['Welcome drink', 'Curated platter', 'Dessert bar', 'Coffee'],
    drinks: ['Premium mocktails', 'Soft drinks', 'Optional bar'],
    decoration: ['Fairy lights', 'Rooftop styling', 'Lounge setup'],
    services: ['Rooftop exclusive', 'Live acoustic music', 'Bar service', 'Event manager'],
    features: ['Rooftop', 'Sunset views', 'Live music', 'Exclusive'],
    customizationOptions: ['Menu', 'Music', 'Décor', 'Number of guests'],
    terms: COMMON_TERMS, perGuestPrice: 499,
  }),
  P({
    name: 'Silver Anniversary Extravaganza', type: 'anniversary', img: EV.silver, price: 49999, guests: 25, durationHours: 4, order: 15,
    description: 'A silver (25-year) anniversary extravaganza — premium banquet, live music, décor and a silver-themed cake.',
    food: ['Sparkling welcome', 'Premium banquet', 'Multi-cuisine stations', 'Dessert table', 'Silver-theme cake', 'Coffee/tea'],
    drinks: ['Premium mocktail bar', 'Optional bar', 'Sparkling welcome'],
    decoration: ['Silver-theme décor', 'Candlelight', 'Floral', 'Lighting'],
    services: ['Dedicated manager', 'Live music', 'Photography', 'Toast', 'Premium staff'],
    features: ['Silver theme', 'Premium banquet', 'Live music', 'Cake'],
    customizationOptions: ['Theme', 'Menu', 'Décor', 'Number of guests'],
    terms: COMMON_TERMS, perGuestPrice: 799,
  }),
  P({
    name: 'Kids\' Birthday Fiesta', type: 'birthday', img: EV.birthday, price: 7999, guests: 12, order: 16,
    description: 'A kids\' birthday fiesta with a bouncy-castle-friendly layout, kids\' menu, décor, a cake and entertainment.',
    food: ['Kids\' buffet', 'Mini starters', 'Kids\' desserts', 'Cake', 'Fruit'],
    drinks: ['Juices', 'Soft drinks', 'Water'],
    decoration: ['Balloons', 'Kids\' theme backdrop', 'Cake table', 'Photo corner'],
    services: ['Kids\' entertainment coordination', 'Cake cutting', 'Kids\' menu', 'Safe layout'],
    features: ['Kids\' menu', 'Theme décor', 'Cake', 'Entertainment-friendly'],
    customizationOptions: ['Theme', 'Cake', 'Number of kids', 'Entertainment'],
    terms: COMMON_TERMS, perGuestPrice: 299,
  }),
];
