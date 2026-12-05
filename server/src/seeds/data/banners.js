import { img, imgWide, CELEBRATION } from './images.js';

/** 3 hero banners: promo / offer / event. */
export const BANNERS = [
  {
    title: 'The Saffron Table',
    subtitle: 'Premium fine dining in Banjara Hills, Hyderabad.',
    image: imgWide('1414235077428-338989a2e8c0'),
    cta: 'Explore the menu',
    link: '/menu',
    type: 'promo',
    code: '',
    active: true,
    order: 1,
  },
  {
    title: 'Flat ₹150 off your first order',
    subtitle: 'Use code FLAT150 on orders above ₹799.',
    image: imgWide('1504674900247-0877df9cc836'),
    cta: 'Order now',
    link: '/menu',
    type: 'offer',
    code: 'FLAT150',
    active: true,
    order: 2,
  },
  {
    title: 'Celebrate with us',
    subtitle: 'Birthdays, anniversaries, weddings & corporate events.',
    image: imgWide(CELEBRATION[0]),
    cta: 'Plan your event',
    link: '/events',
    type: 'event',
    code: '',
    active: true,
    order: 3,
  },
];
