import slugify from '../../utils/slugify.js';
import { POOLS, img } from './images.js';
import { CATEGORY_META } from './categories.js';

/** Compact raw food descriptor: `f(name, category, price, description, opts)`. */
const f = (name, category, price, description, o = {}) => ({ name, category, price, description, ...o });

/**
 * Raw menu. Options:
 *   cuisine  — override the category's default cuisine
 *   veg:false— non-vegetarian
 *   spicy    — isSpicy
 *   best     — isBestseller (~20 items)
 *   feat     — featured (~12)
 *   chef     — chefSpecial (~8)
 *   seas     — seasonal (~6)
 *   off      — discount fraction -> discountedPrice (must stay < price, ~15 items)
 *   noav     — isAvailable:false (~5)
 *   cx       — customization template key (see CX below, ~40 items)
 *   add      — add-on pool key
 *   img      — raw Unsplash id override
 *   tags     — extra tags merged in
 */
export const FOODS = [
  // ── Breakfast (8) ────────────────────────────────────────────────
  f('Masala Omelette', 'Breakfast', 140, 'Three eggs folded over green chilli, onion and coriander, served with buttered toast.', { spicy: true, best: true, cx: 'spice', add: 'food' }),
  f('Avocado Toast', 'Breakfast', 320, 'Smashed avocado on sourdough with chilli flakes, a poached egg and a squeeze of lemon.', { cuisine: 'Continental', feat: true, add: 'food' }),
  f('Idli Sambar', 'Breakfast', 120, 'Pillowy steamed idlis with lentil sambar, coconut chutney and a hint of ghee.', { cx: 'spice' }),
  f('Fluffy Pancake Stack', 'Breakfast', 260, 'A tall stack of buttermilk pancakes with maple syrup, berries and cultured butter.', { cuisine: 'Cafe', add: 'dessert' }),
  f('Egg Benedict Royale', 'Breakfast', 290, 'Toasted muffin, poached eggs and silky hollandaise over herbed chicken.', { cuisine: 'Continental', veg: false, feat: true }),
  f('Poha Chivda Bowl', 'Breakfast', 110, 'Flattened rice tempered with curry leaves, peanuts, turmeric and a squeeze of lime.'),
  f('Chicken Sausage & Eggs', 'Breakfast', 220, 'Grilled chicken sausages with sunny-side eggs, roasted tomato and sourdough toast.', { veg: false }),
  f('Anda Bhurji Pav', 'Breakfast', 130, 'Masala-scrambled eggs with soft butter-toasted pav, onions and a dusting of chaat masala.', { veg: false, spicy: true }),

  // ── Starters (12) ───────────────────────────────────────────────
  f('Paneer Tikka', 'Starters', 320, 'Cottage cheese marinated in yoghurt and Kashmiri chilli, charred in the tandoor.', { spicy: true, best: true, cx: 'spice', add: 'food' }),
  f('Chicken 65', 'Starters', 340, 'Crisp fried chicken tossed with curry leaves, green chilli and a fiery red masala.', { veg: false, spicy: true, best: true, off: 0.15, add: 'food' }),
  f('Crispy Corn Chatpata', 'Starters', 260, 'Sweet corn kernels flash-fried with onion, chilli and a dusting of chaat masala.', { add: 'food' }),
  f('Tandoori Mushrooms', 'Starters', 300, 'Button mushrooms in a smoky yoghurt marinade, roasted until the edges blister.', { add: 'food' }),
  f('Fish Amritsari', 'Starters', 380, 'Batter-fried river fish seasoned with ajwain, served with lemon and mint chutney.', { veg: false, noav: true }),
  f('Murgh Malai Tikka', 'Starters', 360, 'Chicken thigh pieces in a cream, cheese and white pepper marinade.', { veg: false, cx: 'spice', add: 'food' }),
  f('Hara Bhara Kebab', 'Starters', 250, 'Spinach and green pea patties pressed with paneer, served with tamarind chutney.', { feat: true }),
  f('Chilli Garlic Prawns', 'Starters', 460, 'Wok-tossed prawns in a sticky chilli-garlic glaze with spring onion and sesame.', { veg: false, spicy: true, cuisine: 'Chinese' }),
  f('Spring Roll Platter', 'Starters', 220, 'Golden pastry rolls stuffed with julienned vegetables and glass noodles.', { cuisine: 'Chinese', noav: true }),
  f('Tandoori Chicken Half', 'Starters', 420, 'A whole chicken half in our overnight marinade, finished in the clay oven.', { veg: false, spicy: true, cx: 'grill', add: 'food' }),
  f('Mutton Seekh Kebab', 'Starters', 380, 'Minced mutton kebabs scented with garam masala, hand-grilled on skewers.', { veg: false, spicy: true, cx: 'spice', add: 'food' }),
  f('Prawn Koliwada', 'Starters', 440, 'Coastal-style prawns in a coarse rice-flour crust with fried curry leaves.', { veg: false, spicy: true, noav: true }),

  // ── Soups (5) ──────────────────────────────────────────────────
  f('Tomato Basil Creme', 'Soups', 190, 'Roasted tomatoes simmered with sweet basil, finished with a swirl of cream.', { cuisine: 'Continental' }),
  f('Hot & Sour Soup', 'Soups', 180, 'A peppery broth of mushrooms, vegetables and silked egg, sharp with vinegar.', { cuisine: 'Chinese', spicy: true, off: 0.1 }),
  f('Chicken Manchow Soup', 'Soups', 210, 'Thick, dark broth loaded with shredded chicken, finished with crispy noodles.', { cuisine: 'Chinese', veg: false, spicy: true }),
  f('Dal Shorba', 'Soups', 170, 'Whipped yellow dal tempered with cumin, garlic and a whisper of smoked butter.'),
  f('Cream of Chicken Soup', 'Soups', 220, 'Velvety chicken soup with sweet corn, thyme and cracked black pepper.', { veg: false, cuisine: 'Continental' }),

  // ── Salads (6) ─────────────────────────────────────────────────
  f('Quinoa Avocado Salad', 'Salads', 340, 'Tri-colour quinoa, avocado and edamame with a lemon-tahini dressing.', { feat: true }),
  f('Caesar Salad', 'Salads', 290, 'Romaine, croutons and shaved parmesan tossed in a punchy garlic Caesar.', { off: 0.1 }),
  f('Kachumber Garden Salad', 'Salads', 190, 'Cucumber, tomato and onion flecked with chaat masala and lime.', { cuisine: 'Indian' }),
  f('Grilled Chicken Salad', 'Salads', 360, 'Smoky grilled chicken over greens with honey-mustard vinaigrette.', { veg: false }),
  f('Grilled Prawn Salad', 'Salads', 390, 'Charred prawns, avocado and citrus segments over peppery rocket.', { veg: false, cuisine: 'Continental' }),
  f('Roasted Beet & Feta Salad', 'Salads', 320, 'Slow-roasted beetroot with whipped feta, walnuts and balsamic pearls.'),

  // ── Indian Cuisine (7) ──────────────────────────────────────────
  f('Dal Makhani', 'Indian Cuisine', 280, 'Black lentils simmered overnight with tomato, butter and a touch of smoke.', { best: true, off: 0.12 }),
  f('Paneer Butter Masala', 'Indian Cuisine', 340, 'Soft paneer in a velvety makhani gravy finished with kasuri methi.', { best: true, add: 'food' }),
  f('Chettinad Chicken', 'Indian Cuisine', 380, 'Roasted spice paste of poppy seed and star anise clinging to tender chicken.', { veg: false, spicy: true, cx: 'spice', add: 'food' }),
  f('Nihari Gosht', 'Indian Cuisine', 460, 'Shank slow-cooked till it slips from the bone in a warming, silky gravy.', { veg: false, spicy: true, add: 'food' }),
  f('Malai Kofta', 'Indian Cuisine', 330, 'Paneer-potato dumplings floating in a cashew-cream gravy scented with cardamom.', { cx: 'spice', add: 'food' }),
  f('Kadai Chicken', 'Indian Cuisine', 380, 'Chicken tossed with crushed coriander seed and peppers in a robust masala.', { veg: false, spicy: true, cx: 'spice', add: 'food' }),
  f('Crispy Bhindi Fry', 'Indian Cuisine', 260, 'Okra fried shatteringly crisp with onion, chilli and a touch of amchur.'),

  // ── Chinese Cuisine (8) ────────────────────────────────────────
  f('Veg Hakka Noodles', 'Chinese Cuisine', 240, 'Hand-pulled noodles tossed on high heat with vegetables and dark soy.', { off: 0.12, cx: 'spice' }),
  f('Chilli Chicken', 'Chinese Cuisine', 340, 'Dry-fried chicken with capsicum, onion and a lacquered chilli-soy glaze.', { veg: false, spicy: true, best: false, cx: 'spice', add: 'food' }),
  f('Paneer Chilli', 'Chinese Cuisine', 300, 'Crisp paneer cubes wok-tossed with peppers, garlic and green chilli.', { spicy: true, cx: 'spice' }),
  f('Dry Manchurian', 'Chinese Cuisine', 260, 'Vegetable dumplings glazed in a tangy soy-garlic sauce with spring onion.', { cx: 'spice' }),
  f('Chicken Schezwan Fried Rice', 'Chinese Cuisine', 300, 'Smoky rice tossed with shredded chicken and our house schezwan paste.', { veg: false, spicy: true }),
  f('Crispy Honey Chilli Potato', 'Chinese Cuisine', 270, 'Twice-fried potato fingers lacquered with honey, sesame and red chilli.', { spicy: true }),
  f('Chicken Fried Rice', 'Chinese Cuisine', 280, 'Wok hei rice with egg, chicken and vegetables, finished with white pepper.', { veg: false }),
  f('Schezwan Chicken Noodles', 'Chinese Cuisine', 320, 'Slippery noodles tossed with chicken and a fierce, garlic-heavy schezwan sauce.', { veg: false, spicy: true, cx: 'spice' }),

  // ── Italian Cuisine (6) ────────────────────────────────────────
  f('Truffle Mushroom Risotto', 'Italian Cuisine', 480, 'Carnaroli rice stirred with wild mushrooms, parmesan and fresh truffle oil.', { feat: true, chef: true }),
  f('Chicken Lasagna', 'Italian Cuisine', 440, 'Layered pasta sheets with ragu, béchamel and a blistered mozzarella crust.', { veg: false, add: 'food' }),
  f('Bruschetta Trio', 'Italian Cuisine', 280, 'Grilled sourdough topped with tomato-basil, olive tapenade and whipped ricotta.', { cx: 'grill' }),
  f('Penne Arrabbiata', 'Italian Cuisine', 320, 'Penne in a fiery tomato-garlic sauce finished with chilli oil and basil.', { spicy: true }),
  f('Eggplant Parmigiana', 'Italian Cuisine', 390, 'Breaded aubergine baked with tomato, mozzarella and torn basil leaves.'),
  f('Creamy Chicken Carbonara', 'Italian Cuisine', 420, 'Spaghetti bound with egg yolk, pecorino and pepper, studded with chicken.', { veg: false }),

  // ── Continental Cuisine (6) ────────────────────────────────────
  f('Grilled Chicken Steak', 'Continental Cuisine', 480, 'Juicy chicken breast char-grilled and napped with peppercorn jus.', { veg: false, cx: 'grill', add: 'food' }),
  f('Fish & Chips', 'Continental Cuisine', 420, 'Beer-battered fillet with thick-cut chips, mushy peas and tartare.', { veg: false }),
  f('Butter Garlic Mushroom Skillet', 'Continental Cuisine', 320, 'Field mushrooms sizzled in garlic butter with thyme and parmesan snow.', { feat: true }),
  f('Herb Butter Salmon', 'Continental Cuisine', 520, 'Skin-on salmon roasted with dill butter, asparagus and lemon confit.', { veg: false, feat: true, chef: true, cx: 'grill' }),
  f('Chicken Cordon Bleu', 'Continental Cuisine', 460, 'Ham and cheese rolled inside chicken, crumbed and fried to order.', { veg: false, noav: true }),
  f('Grilled Lamb Chops', 'Continental Cuisine', 520, 'New Zealand lamb chops with rosemary jus and burnt-garlic mash.', { veg: false, cx: 'grill' }),

  // ── Main Course (9) ────────────────────────────────────────────
  f('Butter Chicken', 'Main Course', 420, 'Tandoor-charred chicken in a slow-simmered tomato and cashew makhani.', { veg: false, best: true, cx: 'spice', add: 'food' }),
  f('Palak Paneer', 'Main Course', 310, 'House-ground spinach simmered with cubes of paneer and warm garam masala.', { add: 'food' }),
  f('Chicken Tikka Masala', 'Main Course', 400, 'Charred tikka in a creamy, spiced tomato gravy with a swirl of cream.', { veg: false, best: true, cx: 'spice', add: 'food' }),
  f('Dal Tadka', 'Main Course', 240, 'Yellow lentils finished with a sizzling tadka of ghee, garlic and red chilli.', { cx: 'spice' }),
  f('Baingan Bharta', 'Main Course', 290, 'Aubergine roasted over open flame, mashed with onion, tomato and green chilli.', { spicy: true }),
  f('Mutton Korma', 'Main Course', 440, 'Tender mutton in a kacha-method gravy of yoghurt, fried onion and spice.', { veg: false, cx: 'spice', add: 'food' }),
  f('Egg Curry Masala', 'Main Course', 260, 'Fried eggs nested in a punchy onion-tomato masala with curry leaf.', { veg: false, spicy: true }),
  f('Prawn Masala', 'Main Course', 480, 'Coastal prawns in a thick, chilli-forward masala with raw mango tang.', { veg: false, spicy: true, cx: 'spice' }),
  f('Chicken Handi', 'Main Course', 400, 'Bone-in chicken slow-cooked in a clay pot with yoghurt and whole spice.', { veg: false, cx: 'spice', add: 'food' }),

  // ── Rice and Biryani (9) ──────────────────────────────────────
  f('Hyderabadi Chicken Biryani', 'Rice and Biryani', 380, 'Kacchi-style dum biryani sealed with saffron milk, served with mirchi ka salan.', { veg: false, spicy: true, best: true, cx: 'spice', add: 'food' }),
  f('Mutton Dum Biryani', 'Rice and Biryani', 450, 'Tender mutton layered with aged basmati and slow-cooked under a dough seal.', { veg: false, best: true, cx: 'spice', add: 'food' }),
  f('Veg Pulao', 'Rice and Biryani', 260, 'Basmati tossed with seasonal vegetables, whole garam masala and ghee.', { cx: 'spice' }),
  f('Jeera Rice', 'Rice and Biryani', 180, 'Steamed basmati tempered with cumin and glossy clarified butter.'),
  f('Subz Biryani', 'Rice and Biryani', 300, 'Fragrant rice layered with spiced vegetables, mint and fried onion.', { spicy: true, cx: 'spice' }),
  f('Egg Biryani', 'Rice and Biryani', 320, 'Dum-cooked rice with masala-fried eggs, mint and crisped onion.', { veg: false }),
  f('Prawn Biryani', 'Rice and Biryani', 460, 'Coastal prawns folded through saffron rice with coconut and fennel.', { veg: false, spicy: true, cx: 'spice' }),
  f('Mutton Keema Rice', 'Rice and Biryani', 340, 'Spiced minced mutton served over buttery rice with a fried egg.', { veg: false }),
  f('Dal Khichdi', 'Rice and Biryani', 220, 'Comforting rice and moong dal cooked soft with ghee, cumin and a papad on top.'),

  // ── Indian Breads (5) ──────────────────────────────────────────
  f('Butter Naan', 'Indian Breads', 70, 'Tandoor-blistered naan brushed generously with melted butter.', { add: 'food' }),
  f('Garlic Naan', 'Indian Breads', 90, 'Naan studded with chopped garlic and coriander, straight off the clay oven wall.', { add: 'food' }),
  f('Laccha Paratha', 'Indian Breads', 80, 'Whole-wheat paratha pulled into flaky layers and finished with ghee.'),
  f('Tandoori Roti', 'Indian Breads', 50, 'Rustic whole-wheat roti with charred bubbles, no oil added.'),
  f('Amritsari Kulcha', 'Indian Breads', 95, 'Stuffed potato-onion kulcha, crisp-bottomed and served with butter.'),

  // ── Pizza (6) ──────────────────────────────────────────────────
  f('Margherita Classica', 'Pizza', 280, 'San Marzano sauce, fior di latte and basil on a thin, blistered base.', { best: true, cx: 'crust', add: 'food' }),
  f('Farmhouse Delight', 'Pizza', 380, 'Capsicum, onion, mushroom, olives and jalapeno over mozzarella.', { best: true, off: 0.12, cx: 'crust', add: 'food' }),
  f('Tandoori Paneer Pizza', 'Pizza', 400, 'Tandoori-marinated paneer, onion and coriander on a spiced tomato base.', { spicy: true, cuisine: 'Indian', best: true, cx: 'crust', add: 'food' }),
  f('Chicken Pepperoni Pizza', 'Pizza', 440, 'Double pepperoni with chilli flakes over a cheese-burst base.', { veg: false, add: 'food' }),
  f('Truffle Cheese Burst', 'Pizza', 480, 'Three cheeses with truffle oil and wild mushroom under a molten crust.', { feat: true, cx: 'crust' }),
  f('Chicken Tikka Pizza', 'Pizza', 430, 'Charred tikka chunks, red onion and mint drizzle on a hand-stretched base.', { veg: false, spicy: true, cx: 'crust' }),

  // ── Burgers (5) ────────────────────────────────────────────────
  f('Saffron Veggie Burger', 'Burgers', 240, 'Crisp veggie patty with lettuce, pickles and house saffron mayo.', { add: 'food' }),
  f('Classic Cheese Burger', 'Burgers', 280, 'Grilled patty, cheddar, caramelised onion and burger sauce in a brioche bun.', { add: 'food' }),
  f('Crispy Chicken Burger', 'Burgers', 320, 'Buttermilk-fried chicken thigh with slaw and hot honey in a toasted bun.', { veg: false, best: true, cx: 'spice', add: 'food' }),
  f('Peri Peri Paneer Burger', 'Burgers', 290, 'Grilled paneer steak glazed with peri peri and stacked with onion rings.', { spicy: true }),
  f('Double Chicken Patty Burger', 'Burgers', 360, 'Two juicy patties, double cheese and pickles for the truly hungry.', { veg: false, cx: 'spice', add: 'food' }),

  // ── Sandwiches (5) ─────────────────────────────────────────────
  f('Grilled Club Sandwich', 'Sandwiches', 220, 'Triple-decker with cheese, vegetables and hash brown, grilled golden.', { off: 0.1, add: 'food' }),
  f('Bombay Toastie', 'Sandwiches', 160, 'Spiced potato and beetroot pressed between buttered bread with green chutney.', { off: 0.15 }),
  f('Chicken Mayo Sandwich', 'Sandwiches', 250, 'Shredded chicken folded with herbs, mayo and pepper on multigrain.', { veg: false }),
  f('Cheese Chilli Toastie', 'Sandwiches', 190, 'Molten cheese with green chilli and onion, grilled till the edges crisp.', { spicy: true }),
  f('Egg & Cheese Croissant', 'Sandwiches', 210, 'Flaky croissant layered with omelette strips and melted cheddar.', { veg: false, cuisine: 'Continental' }),

  // ── Pasta (5) ──────────────────────────────────────────────────
  f('Creamy Alfredo Penne', 'Pasta', 340, 'Penne clinging to a parmesan cream sauce with cracked pepper.', { add: 'food' }),
  f('Pesto Pasta Primavera', 'Pasta', 360, 'Basil pesto tossed with penne, blanched vegetables and pine nuts.'),
  f('Chicken Arrabbiata', 'Pasta', 380, 'Rigatoni in an aggressive tomato-chilli sauce with seared chicken.', { veg: false, spicy: true, cx: 'spice' }),
  f('Baked Mac & Cheese', 'Pasta', 320, 'Macaroni in three-cheese sauce with a crunchy herb crumb top.'),
  f('Seafood Marinara', 'Pasta', 460, 'Prawn, clam and calamari in a bright tomato-white wine sauce.', { veg: false, cx: 'grill' }),

  // ── Snacks (8) ─────────────────────────────────────────────────
  f('Cheese Garlic Fries', 'Snacks', 150, 'Crisp fries under molten cheese sauce with roasted garlic and herbs.', { best: true, add: 'food' }),
  f('Masala Potato Wedges', 'Snacks', 130, 'Skin-on wedges dusted with our house peri-peri and chaat masala.'),
  f('Loaded Nachos Grande', 'Snacks', 210, 'Corn chips piled with beans, cheese, jalapeno, salsa and sour cream.', { cuisine: 'Mexican', cx: 'spice', add: 'food' }),
  f('Chicken Popcorn', 'Snacks', 220, 'Bite-sized fried chicken with a peppery crumb and chipotle dip.', { veg: false, add: 'food' }),
  f('Crispy Paneer Fingers', 'Snacks', 190, 'Golden paneer strips with oregano crumb and molten cheese centre.'),
  f('Peri Peri Fries', 'Snacks', 140, 'Shoestring fries tossed in smoky African peri peri and lime zest.'),
  f('Mac & Cheese Bites', 'Snacks', 180, 'Fried pockets of creamy mac and cheese with a molten middle.'),
  f('Crispy Chicken Strips', 'Snacks', 240, 'Hand-breaded chicken tenders with a honey-mustard dip.', { veg: false, add: 'food' }),

  // ── Street Food (9) ────────────────────────────────────────────
  f('Pani Puri', 'Street Food', 60, 'Crisp puris filled with potato and chilled spiced water — six pieces of joy.', { best: true }),
  f('Vada Pav', 'Street Food', 50, 'Mumbai\'s finest — spiced potato fritter in a soft pav with dry garlic chutney.', { spicy: true }),
  f('Pav Bhaji', 'Street Food', 130, 'Buttery mashed vegetable bhaji with soft toasted pav and a lemon wedge.', { best: true, off: 0.15, spicy: true }),
  f('Masala Dosa', 'Street Food', 120, 'Crisp fermented crepe filled with spiced potato, served with sambar and chutney.', { best: true, off: 0.12 }),
  f('Chaat Papdi', 'Street Food', 90, 'Crisp wafers with potato, yoghurt, tamarind and a shower of sev.'),
  f('Bhel Puri', 'Street Food', 70, 'Puffed rice tossed with chutneys, onion and coriander — mixed to order.'),
  f('Dahi Puri', 'Street Food', 90, 'Shells layered with potato, cool yoghurt, sweet chutney and masala.'),
  f('Egg Roll', 'Street Food', 100, 'Kolkata-style egg-wrapped roll with onion, chilli and a hit of lime.', { veg: false, spicy: true }),
  f('Chicken Kathi Roll', 'Street Food', 130, 'Flaky paratha rolled around spiced chicken, egg and green chutney.', { veg: false, spicy: true }),

  // ── Desserts (8) ──────────────────────────────────────────────
  f('Gulab Jamun Sundae', 'Desserts', 190, 'Warm gulab jamun over vanilla ice cream with saffron syrup and pistachio.', { best: true, cx: 'dessert', add: 'dessert' }),
  f('Rasmalai Tres Leches', 'Desserts', 240, 'Milk-soaked sponge with rasmalai, cardamom cream and rose petals.', { feat: true, cx: 'dessert' }),
  f('Chocolate Lava Cake', 'Desserts', 260, 'Molten dark chocolate centre released the moment your spoon goes in.', { best: true, cx: 'dessert', add: 'dessert' }),
  f('Shahi Tukda', 'Desserts', 210, 'Fried brioche soaked in rabri with slivered nuts and edible silver.', { cx: 'dessert' }),
  f('Kesar Pista Kheer', 'Desserts', 140, 'Slow-reduced milk rice pudding with saffron and pistachio.'),
  f('Brownie Fudge Delight', 'Desserts', 230, 'Dense cocoa brownie with hot fudge, hazelnut crunch and cream.', { cx: 'dessert', add: 'dessert' }),
  f('Rose & Cardamom Phirni', 'Desserts', 160, 'Chilled ground-rice pudding set in a clay pot with rose and cardamom.'),
  f('Tiramisu Jar', 'Desserts', 280, 'Espresso-soaked layers with mascarpone cream and a dusting of cocoa.', { cx: 'dessert' }),

  // ── Cakes (4) ──────────────────────────────────────────────────
  f('Classic Chocolate Truffle Cake', 'Cakes', 750, 'Three layers of chocolate sponge under a glossy ganache — priced per kilogram.', { add: 'dessert' }),
  f('Red Velvet Celebration Cake', 'Cakes', 850, 'Crimson crumb with tangy cream cheese frosting and white chocolate shavings.', { cx: 'dessert' }),
  f('Vanilla Bean Celebration Cake', 'Cakes', 700, 'Madagascar vanilla sponge with silky buttercream and pearl sprinkles.', { cx: 'dessert' }),
  f('Butterscotch Bliss Cake', 'Cakes', 780, 'Caramel-drizzled sponge with praline crunch and whipped cream.', { cx: 'dessert' }),

  // ── Ice Creams (4) ────────────────────────────────────────────
  f('Kesar Pista Kulfi', 'Ice Creams', 140, 'Dense saffron-pistachio kulfi on a stick, set the slow way.'),
  f('Belgian Chocolate Gelato', 'Ice Creams', 180, 'Low-fat, high-cocoa gelato churned dense and intensely chocolatey.', { cx: 'dessert' }),
  f('Mango Sorbet', 'Ice Creams', 150, 'Alphonso mango frozen to a bright, dairy-free quenelle.', { seas: true }),
  f('Falooda Royale', 'Ice Creams', 220, 'Vermicelli, basil seeds and rose syrup layered under two scoops of kulfi.', { feat: true, seas: true, cx: 'dessert' }),

  // ── Mocktails (6) ──────────────────────────────────────────────
  f('Virgin Mojito', 'Mocktails', 160, 'Muddled mint and lime with cane sugar and sparkling soda over crushed ice.', { best: true, off: 0.12, add: 'drink' }),
  f('Rose Sharbat Fizz', 'Mocktails', 170, 'Rose syrup, lime and soda topped with a candied petal.', { cx: 'size' }),
  f('Blue Curacao Cooler', 'Mocktails', 180, 'Citrus soda swirled with blue curacao syrup and orange wheels.', { cx: 'size' }),
  f('Cucumber Mint Cooler', 'Mocktails', 150, 'Cold-pressed cucumber, mint and lime with a pinch of black salt.', { cx: 'size' }),
  f('Shikanji Spritz', 'Mocktails', 140, 'The Indian lemonade — lemon, roasted cumin and soda, ice-cold.', { cx: 'size' }),
  f('Pomegranate Punch', 'Mocktails', 190, 'Pomegranate juice shaken with apple, cinnamon and sparkling water.', { add: 'drink' }),

  // ── Fresh Juices (5) ──────────────────────────────────────────
  f('Sweet Lime Juice', 'Fresh Juices', 120, 'Mosambi pressed to order — sweet, cloudy and served without ice.'),
  f('Watermelon Mint Juice', 'Fresh Juices', 130, 'Chilled watermelon blended with mint and a whisper of lime.'),
  f('Pineapple Crush', 'Fresh Juices', 120, 'Fresh pineapple with a pinch of black salt for that roadside edge.'),
  f('Mixed Berry Blend', 'Fresh Juices', 190, 'Strawberry, blueberry and apple pressed into a deep ruby glass.'),
  f('Detox Green Juice', 'Fresh Juices', 180, 'Spinach, apple, cucumber and ginger — clean and quietly restorative.', { noav: true, add: 'drink' }),

  // ── Milkshakes (5) ────────────────────────────────────────────
  f('Oreo Thick Shake', 'Milkshakes', 190, 'Crushed cookies blitzed into vanilla ice cream, topped with whipped cream.', { add: 'drink' }),
  f('Belgian Chocolate Shake', 'Milkshakes', 210, 'Dark chocolate ganache folded through ice cream — thick enough for a spoon.', { feat: true, add: 'drink' }),
  f('Strawberry Cream Shake', 'Milkshakes', 180, 'Fresh strawberries and cream blitzed into a pastel-pink shake.', { cx: 'shake' }),
  f('Kesar Badam Shake', 'Milkshakes', 200, 'Saffron-almond milk shake with cardamom and slivered nuts.', { feat: true }),
  f('Mango Cream Shake', 'Milkshakes', 180, 'Ripe Alphonso pulp with vanilla ice cream — summer in a tall glass.', { cx: 'shake' }),

  // ── Coffee (6) ─────────────────────────────────────────────────
  f('Saffron Cappuccino', 'Coffee', 190, 'Our signature — double espresso, steamed milk and a thread of saffron.', { best: true, cx: 'brew', add: 'drink' }),
  f('Classic Cappuccino', 'Coffee', 160, 'Equal parts espresso, milk and dense microfoam, dusted with cocoa.', { add: 'drink' }),
  f('Cafe Latte', 'Coffee', 170, 'Long espresso under silky steamed milk with a thin foam cap.', { cx: 'brew' }),
  f('Hazelnut Mocha', 'Coffee', 210, 'Espresso, dark chocolate and roasted hazelnut syrup, topped with cream.', { add: 'drink' }),
  f('Cold Coffee Frappe', 'Coffee', 220, 'Blended iced coffee with a fudge swirl and whipped cream crown.', { off: 0.1, feat: true, cx: 'shake', add: 'drink' }),
  f('Espresso Doppio', 'Coffee', 130, 'Two ristretto shots of our house roast — crema thick, bitterness low.', { cx: 'brew' }),

  // ── Tea (5) ────────────────────────────────────────────────────
  f('Irani Chai', 'Tea', 90, 'Slow-boiled chai in the Hyderabad Irani style — strong, milky, sweet.', { off: 0.15 }),
  f('Masala Chai', 'Tea', 80, 'Assam leaves boiled with ginger, cardamom and clove.', { cx: 'brew', add: 'drink' }),
  f('Kashmiri Kahwa', 'Tea', 120, 'Green tea steeped with saffron, almond slivers and cinnamon bark.', { cx: 'brew' }),
  f('Jasmine Green Tea', 'Tea', 110, 'Whole leaf green tea scented with jasmine — light and floral.', { cx: 'brew' }),
  f('Ginger Lemon Tea', 'Tea', 100, 'Fresh ginger simmered with lemon and honey, served steaming.', { cx: 'brew' }),

  // ── Hot Beverages (4) ─────────────────────────────────────────
  f('Hot Chocolate', 'Hot Beverages', 180, 'Real dark chocolate melted into milk with a cloud of cream.', { add: 'drink' }),
  f('Haldi Doodh', 'Hot Beverages', 140, 'Golden turmeric milk with black pepper and a touch of ghee.'),
  f('South Indian Filter Coffee', 'Hot Beverages', 110, 'Decoction-pulled filter coffee with froth, served in a steel dabara.', { cx: 'brew' }),
  f('Badam Milk', 'Hot Beverages', 150, 'Warm almond milk sweetened with saffron and cardamom.', { cx: 'brew' }),

  // ── Cold Beverages (4) ────────────────────────────────────────
  f('Iced Lemon Tea', 'Cold Beverages', 120, 'Chilled black tea with lemon, mint and plenty of ice.', { cx: 'size' }),
  f('Cold Coco', 'Cold Beverages', 160, 'Thick chocolate milk served ice-cold with a cocoa dusting.'),
  f('Nimbu Soda', 'Cold Beverages', 90, 'Fresh lime, soda and a pinch of salt — India\'s original refresher.', { cx: 'size' }),
  f('Masala Chaas', 'Cold Beverages', 80, 'Buttermilk blitzed with cumin, curry leaves and green chilli.'),

  // ── Chef's Specials (6) ───────────────────────────────────────
  f("Chef's Nalli Nihari", "Chef's Specials", 520, 'Bone marrow shank stewed for twelve hours with kewra and fried onion.', { veg: false, spicy: true, chef: true, best: false, cx: 'spice', add: 'food' }),
  f('Saffron Prawn Thermidor', "Chef's Specials", 520, 'Jumbo prawns in a saffron cream gratin, finished under the salamander.', { veg: false, chef: true }),
  f('Truffle Butter Roast Chicken', "Chef's Specials", 490, 'Half chicken roasted under truffle butter with thyme-roasted potatoes.', { veg: false, chef: true, cx: 'grill', add: 'food' }),
  f('Dum Pukht Lamb Shank', "Chef's Specials", 520, 'Lamb shank sealed in pastry and slow-cooked in its own juices.', { veg: false, chef: true, cx: 'grill' }),
  f('Royalty Murgh Kali Mirch', "Chef's Specials", 470, 'Chicken in a white pepper and cashew gravy from the Awadhi royal kitchen.', { veg: false, spicy: true, chef: true, cx: 'spice' }),
  f('Smoked Baingan Bharta Royale', "Chef's Specials", 360, 'Fire-roasted aubergine finished with brown butter and crispy curry leaf.', { chef: true }),

  // ── Combos (5) ────────────────────────────────────────────────
  f('Biryani & Kebab Combo', 'Combos', 490, 'Half portion of Hyderabadi chicken biryani with two seekh kebabs and raita.', { veg: false, spicy: true, add: 'food' }),
  f('Family Feast Thali', 'Combos', 690, 'Dal, two curries, rice, four breads, salad and dessert — feeds three generously.', { best: true, off: 0.1, cx: 'spice', add: 'food' }),
  f('Burger, Fries & Drink Combo', 'Combos', 340, 'Any classic burger with peri peri fries and a cold beverage.', { add: 'drink' }),
  f('Breakfast Combo Platter', 'Combos', 320, 'Omelette, toast, hash brown, fruit and a filter coffee to start the day.', { veg: false }),
  f('Kebab Platter Combo for Two', 'Combos', 640, 'Six mixed kebabs, two breads, chutneys and a pot of masala chai.', { veg: false, add: 'food' }),

  // ── Seasonal Specials (4) ─────────────────────────────────────
  f('Summer Watermelon Feta Salad', 'Seasonal Specials', 260, 'Chilled watermelon, feta ribbons and mint with a lime-mineral dressing.', { seas: true, cuisine: 'Continental' }),
  f('Monsoon Mushroom Pepper Fry', 'Seasonal Specials', 300, 'Wild mushrooms tossed with crushed pepper, curry leaf and coconut.', { seas: true, spicy: true }),
  f('Winter Gajar Halwa with Rabri', 'Seasonal Specials', 240, 'Red carrot halwa slow-stirred in milk, served warm with rabri.', { seas: true }),
  f('Mango Chilli Paneer', 'Seasonal Specials', 340, 'Raw mango-glazed paneer with a chilli kick — here only while mangoes last.', { seas: true, spicy: true }),
];
// ─────────────────────────────────────────────────────────────────────────
// Expansion — deterministic derived fields + shared option templates
// ─────────────────────────────────────────────────────────────────────────

const CUISINE_BY_CATEGORY = {
  Breakfast: 'Indian',
  Starters: 'Indian',
  Soups: 'Indian',
  Salads: 'Continental',
  'Indian Cuisine': 'Indian',
  'Chinese Cuisine': 'Chinese',
  'Italian Cuisine': 'Italian',
  'Continental Cuisine': 'Continental',
  'Main Course': 'Indian',
  'Rice and Biryani': 'Indian',
  'Indian Breads': 'Indian',
  Pizza: 'Italian',
  Burgers: 'Cafe',
  Sandwiches: 'Cafe',
  Pasta: 'Italian',
  Snacks: 'Cafe',
  'Street Food': 'Indian',
  Desserts: 'Bakery',
  Cakes: 'Bakery',
  'Ice Creams': 'Other',
  'Chef\'s Specials': 'Indian',
  Combos: 'Indian',
  'Seasonal Specials': 'Indian',
};

/** Customization templates (~40 items get one of these). */
const CX = {
  spice: [
    {
      name: 'Spice Level', required: true,
      options: [{ label: 'Mild', price: 0 }, { label: 'Medium', price: 0 }, { label: 'Hot', price: 20 }],
    },
    { name: 'Portion', options: [{ label: 'Regular', price: 0 }, { label: 'Large', price: 80 }] },
  ],
  crust: [
    {
      name: 'Crust', required: true,
      options: [{ label: 'Thin Crust', price: 0 }, { label: 'Thick Crust', price: 40 }, { label: 'Cheese Burst', price: 80 }],
    },
    { name: 'Extra Cheese', options: [{ label: 'Regular', price: 0 }, { label: 'Extra Cheese', price: 60 }] },
  ],
  shake: [
    {
      name: 'Size', required: true,
      options: [{ label: 'Regular', price: 0 }, { label: 'Large', price: 40 }],
    },
    { name: 'Extras', options: [{ label: 'No Extras', price: 0 }, { label: 'Oreo Crush', price: 30 }, { label: 'Chocolate Sauce', price: 20 }] },
  ],
  brew: [
    {
      name: 'Temperature', required: true,
      options: [{ label: 'Regular', price: 0 }, { label: 'Extra Hot', price: 0 }, { label: 'Iced', price: 20 }],
    },
    { name: 'Milk', options: [{ label: 'Regular Milk', price: 0 }, { label: 'Oat Milk', price: 40 }] },
  ],
  grill: [
    {
      name: 'Doneness', required: true,
      options: [{ label: 'Medium', price: 0 }, { label: 'Well Done', price: 0 }],
    },
    { name: 'Sides', options: [{ label: 'Mashed Potato', price: 0 }, { label: 'Grilled Vegetables', price: 0 }, { label: 'Herb Rice', price: 30 }] },
  ],
  dessert: [
    {
      name: 'Portion', required: true,
      options: [{ label: 'Single Serve', price: 0 }, { label: 'Share (2)', price: 90 }],
    },
    { name: 'Topping', options: [{ label: 'As Is', price: 0 }, { label: 'Vanilla Ice Cream', price: 60 }, { label: 'Chocolate Sauce', price: 20 }] },
  ],
  size: [
    {
      name: 'Size', required: true,
      options: [{ label: 'Regular', price: 0 }, { label: 'Large', price: 40 }],
    },
    { name: 'Sweetness', options: [{ label: 'Regular Sugar', price: 0 }, { label: 'Less Sugar', price: 0 }] },
  ],
};

/** Add-on pools. */
const ADDONS = {
  food: [{ name: 'Extra Cheese', price: 60 }, { name: 'Butter Naan', price: 50 }, { name: 'Cold Drinks', price: 60 }],
  drink: [{ name: 'Extra Shot', price: 40 }, { name: 'Whipped Cream', price: 30 }, { name: 'Large Glass', price: 40 }],
  dessert: [{ name: 'Vanilla Ice Cream', price: 60 }, { name: 'Chocolate Sauce', price: 20 }, { name: 'Fresh Cream', price: 30 }],
};

const CAT_TAG = {
  Breakfast: 'breakfast', Starters: 'starters', Soups: 'warm-bowl', Salads: 'healthy',
  'Indian Cuisine': 'indian', 'Chinese Cuisine': 'wok-fried', 'Italian Cuisine': 'italian',
  'Continental Cuisine': 'continental', 'Main Course': 'hearty', 'Rice and Biryani': 'rice',
  'Indian Breads': 'tandoor', Pizza: 'pizza', Burgers: 'burger', Sandwiches: 'grab-and-go',
  Pasta: 'pasta', Snacks: 'snacks', 'Street Food': 'street-food', Desserts: 'sweet-tooth',
  Cakes: 'celebration', 'Ice Creams': 'frozen', Mocktails: 'no-alcohol', 'Fresh Juices': 'fresh-pressed',
  Milkshakes: 'thick-shake', Coffee: 'coffee', Tea: 'tea', 'Hot Beverages': 'hot-drink',
  'Cold Beverages': 'cold-drink', "Chef's Specials": 'signature', Combos: 'combo-meal',
  'Seasonal Specials': 'seasonal',
};

const TAG_POOL = ['must-try', 'comfort-food', 'house-favourite', 'kids-favourite', 'high-protein', 'best-value'];

/** Deterministic PRNG so re-seeds produce identical data. */
const rng = (seed) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const clone = (v) => JSON.parse(JSON.stringify(v));
const between = (r, [min, max]) => min + Math.floor(r() * (max - min + 1));
const round5 = (n) => Math.max(5, Math.round(n / 5) * 5);

/** Turns the raw FOODS list into full FoodItem documents (ids attached by the seed). */
export const buildFoods = (categories) => {
  const idByName = new Map(categories.map((c) => [c.name, c._id]));
  const metaByName = new Map(CATEGORY_META.map((c) => [c.name, c]));
  const seen = {};

  return FOODS.map((raw, i) => {
    const r = rng(9173 + i * 7919);
    const meta = metaByName.get(raw.category);
    const pool = POOLS[raw.category] || POOLS.Desserts;
    const nth = (seen[raw.category] = (seen[raw.category] || 0) + 1) - 1;

    const rating = Math.min(4.9, Math.round(((raw.best ? 4.5 : 3.9) + r() * (raw.best ? 0.4 : 1.0)) * 10) / 10);
    const numReviews = raw.best ? 140 + Math.floor(r() * 281) : 5 + Math.floor(r() * 416);
    const popularity = raw.best
      ? 620 + Math.floor(r() * 361)
      : raw.feat
        ? 300 + Math.floor(r() * 301)
        : 12 + Math.floor(r() * 389);

    let discountedPrice = null;
    if (raw.off) {
      discountedPrice = round5(raw.price * (1 - raw.off));
      if (discountedPrice >= raw.price) discountedPrice = round5(raw.price - 5);
    }

    const tags = [
      ...(raw.best ? ['bestseller'] : []),
      CAT_TAG[raw.category] || 'house-favourite',
      TAG_POOL[i % TAG_POOL.length],
      TAG_POOL[(i + 3) % TAG_POOL.length],
      ...(raw.spicy ? ['spicy'] : []),
      ...(raw.chef ? ['signature'] : []),
      ...(raw.seas ? ['seasonal'] : []),
    ].filter((t, idx, arr) => arr.indexOf(t) === idx).slice(0, 4);

    return {
      name: raw.name,
      slug: slugify(raw.name),
      description: raw.description,
      price: raw.price,
      discountedPrice,
      category: idByName.get(raw.category),
      cuisine: raw.cuisine || CUISINE_BY_CATEGORY[raw.category] || 'Other',
      image: raw.img ? img(raw.img) : img(pool[nth % pool.length]),
      isVeg: raw.veg !== false,
      isBestseller: !!raw.best,
      isSpicy: !!raw.spicy,
      isAvailable: !raw.noav,
      featured: !!raw.feat,
      chefSpecial: !!raw.chef,
      seasonal: !!raw.seas,
      rating,
      numReviews,
      popularity,
      tags,
      preparationTime: raw.prep || between(r, meta.prep),
      calories: raw.cal || between(r, meta.cal),
      customizations: raw.cx ? clone(CX[raw.cx]) : [],
      addOns: raw.add ? clone(ADDONS[raw.add]) : [],
    };
  });
};
