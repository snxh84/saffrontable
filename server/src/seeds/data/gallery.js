import { img, INTERIOR, CELEBRATION, CHEF } from './images.js';

/**
 * 26 gallery images across the 9 categories, 6 featured, ordered, active.
 * Categories: interior, exterior, food, chef, birthday, anniversary, private, event, moments.
 */
const G = (title, category, id, order, extra = {}) => ({
  title, category, image: img(id), order, active: true, featured: false, description: '', ...extra,
});

// Known-good Unsplash ids.
const FOOD = {
  biryani: '1631452180519-c014fe946bc7',
  pizza: '1565299624946-b28f40a0ae38',
  pasta: '1572695157366-5e585ab2b69f',
  burger: '1568901346375-23c9450c58cd',
  dessert: '1551024506-0bccd828d307',
  cake: '1578985545062-69928b1d9587',
  naan: '1596797038530-2c107229654b',
  salad: '1546069901-ba9599a7e63c',
  coffee: '1509042239860-f550ce710b93',
  mocktail: '1544145945-f90425340c7e',
  dosa: '1606491956689-2ea866880c84',
  pavbhaji: '1631452180519-c014fe946bc7',
  plate: '1467003909585-2f8a72700288',
};

export const GALLERY = [
  // interior (4)
  G('Our Dining Room', 'interior', INTERIOR[0], 1, { featured: true, description: 'Candlelit fine dining in Banjara Hills.' }),
  G('Bar & Lounge', 'interior', INTERIOR[1], 2, { description: 'Hand-crafted mocktails at our bar.' }),
  G('Private Dining', 'interior', INTERIOR[2], 3, { featured: true, description: 'Intimate private rooms for celebrations.' }),
  G('Rooftop Terrace', 'interior', INTERIOR[3], 4, { description: 'Sunset views from our rooftop.' }),

  // exterior (2)
  G('Banjara Hills Entrance', 'exterior', '1517840901100-8179e982acb7', 5, { description: 'Find us on Ring Road, Banjara Hills.' }),
  G('Garden Patio', 'exterior', CELEBRATION[5], 6, { description: 'Our outdoor garden seating.' }),

  // food (7)
  G('Hyderabadi Biryani', 'food', FOOD.biryani, 7, { featured: true, description: 'Saffron dum biryani with mirchi ka salan.' }),
  G('Stone-Baked Pizza', 'food', FOOD.pizza, 8, { description: 'Wood-fired, blistered bases.' }),
  G('Handmade Pasta', 'food', FOOD.pasta, 9, { description: 'Fresh twirls in house sauces.' }),
  G('Classic Burger', 'food', FOOD.burger, 10, { description: 'Stacked high, served with fries.' }),
  G('Masala Dosa', 'food', FOOD.dosa, 11, { description: 'Crisp fermented crepe with sambar.' }),
  G('Butter Naan & Curry', 'food', FOOD.naan, 12, { description: 'Tandoor-blistered breads.' }),
  G('Garden Salad', 'food', FOOD.salad, 13, { description: 'Garden-fresh, cold-pressed dressing.' }),

  // chef (2)
  G('Our Chef at Work', 'chef', CHEF[0], 14, { featured: true, description: 'Chef Arjun plating a signature dish.' }),
  G('Kitchen in Action', 'chef', CHEF[1], 15, { description: 'Fresh prep, every day.' }),

  // birthday (2)
  G('Birthday Celebration', 'birthday', CELEBRATION[0], 16, { featured: true, description: 'Balloons, cake and a toast.' }),
  G('Birthday Cake Table', 'birthday', FOOD.cake, 17, { description: 'Custom cakes for your day.' }),

  // anniversary (2)
  G('Anniversary Dinner', 'anniversary', CELEBRATION[1], 18, { description: 'Candlelit romance for two.' }),
  G('Silver Anniversary', 'anniversary', CELEBRATION[6], 19, { description: 'Grand celebrations, full décor.' }),

  // private (2)
  G('Private Party', 'private', CELEBRATION[2], 20, { description: 'Exclusive use of our private room.' }),
  G('Private Event Setup', 'private', CELEBRATION[3], 21, { description: 'Tailored décor and menu.' }),

  // event (2)
  G('Corporate Event', 'event', CELEBRATION[4], 22, { description: 'Conferencing-friendly corporate dining.' }),
  G('Wedding Reception', 'event', CELEBRATION[7], 23, { featured: true, description: 'Premium banquet for weddings.' }),

  // moments (3)
  G('Happy Guests', 'moments', CELEBRATION[1], 24, { description: 'Moments worth remembering.' }),
  G('Sharing a Table', 'moments', FOOD.plate, 25, { description: 'Fine dining, together.' }),
  G('A Glass of Our Mocktail', 'moments', FOOD.mocktail, 26, { description: 'Hand-crafted drinks.' }),
];
