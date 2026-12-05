import { avatar } from './images.js';

/** 8 testimonials — Indian names, specific comments, featured + approved. */
export const TESTIMONIALS = [
  {
    name: 'Ananya Reddy', role: 'Regular diner', avatar: avatar(5), rating: 5, featured: true, approved: true, order: 1,
    comment: 'The Hyderabadi chicken biryani is the best I have had outside my nani\'s kitchen. The mirchi ka salan finally does it justice. We come every Friday.',
  },
  {
    name: 'Rohan Kapoor', role: 'Corporate host', avatar: avatar(12), rating: 5, featured: true, approved: true, order: 2,
    comment: 'Hosted our 30-person team dinner at The Saffron Table. The corporate package was seamless — the manager handled everything and the food was outstanding.',
  },
  {
    name: 'Divya Iyer', role: 'Vegetarian foodie', avatar: avatar(9), rating: 5, featured: true, approved: true, order: 3,
    comment: 'Finally a fine-dining spot that takes vegetarian Indian food seriously. The paneer butter masala and dal makhani are simply brilliant.',
  },
  {
    name: 'Karthik Nair', role: 'Anniversary guest', avatar: avatar(15), rating: 5, featured: true, approved: true, order: 4,
    comment: 'Our anniversary dinner was magical — candlelit table, rose petals, and a chef who remembered our names. We will relive it here every year.',
  },
  {
    name: 'Sneha Menon', role: 'Birthday celebrant', avatar: avatar(20), rating: 5, featured: true, approved: true, order: 5,
    comment: 'My daughter\'s birthday was perfect. The kids\' menu, the balloons, the cake table — every detail was thought through. Thank you!',
  },
  {
    name: 'Aditya Sharma', role: 'Burger lover', avatar: avatar(33), rating: 4, featured: true, approved: true, order: 6,
    comment: 'The Saffron Veggie Burger with the house saffron mayo beats anything I\'ve had. Pair it with peri peri fries and a cold coco. Solid 4 stars.',
  },
  {
    name: 'Meera Pillai', role: 'Dessert enthusiast', avatar: avatar(26), rating: 5, featured: false, approved: true, order: 7,
    comment: 'The chocolate lava cake is still dreaming in my head. Gulab jamun sundae, kesar pista kheer — the dessert menu here is a treasure.',
  },
  {
    name: 'Vikram Singh', role: 'Rooftop regular', avatar: avatar(7), rating: 5, featured: false, approved: true, order: 8,
    comment: 'Rooftop seating with a Hyderabad sunset, excellent mocktails and prompt service. The Saffron Cappuccino is a small daily luxury.',
  },
];
