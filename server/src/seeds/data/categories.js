import { POOLS, img } from './images.js';

/**
 * The 30 menu categories (exact names are part of the product contract).
 * `prep` / `cal` are per-category defaults the food builder uses so the menu
 * feels coherent (a coffee never takes 40 minutes, a biryani never 8).
 */
const C = (name, description, prep, cal) => ({
  name,
  description,
  image: img(POOLS[name][0]),
  prep,
  cal,
});

export const CATEGORY_META = [
  C('Breakfast', 'Slow mornings done right — eggs, griddled breads and steaming South Indian classics.', [8, 22], [220, 640]),
  C('Starters', 'Small plates that open the appetite — from the tandoor, the wok and the grill.', [12, 25], [180, 520]),
  C('Soups', 'Bowls of comfort, from silky crèmes to fiery broth, ladled to order.', [8, 15], [90, 260]),
  C('Salads', 'Garden-fresh greens tossed with grain, citrus and cold-pressed dressings.', [6, 14], [120, 380]),
  C('Indian Cuisine', 'The heart of our kitchen — regional curries, slow-cooked and deeply spiced.', [18, 35], [320, 720]),
  C('Chinese Cuisine', 'Wok-fired favourites with glossy sauces and a generous chilli kick.', [14, 26], [300, 620]),
  C('Italian Cuisine', 'Handmade pastas and risottos finished the way Rome intended.', [16, 30], [340, 760]),
  C('Continental Cuisine', 'Grilled, roasted and plated — European classics with a light touch.', [18, 32], [330, 700]),
  C('Main Course', 'Hearty centrepieces for the hungry — curry, grill and slow-cooked comfort.', [20, 38], [380, 780]),
  C('Rice and Biryani', 'Long-grain rice, layered slow and sealed with saffron steam.', [20, 40], [420, 860]),
  C('Indian Breads', 'Straight from the tandoor — blistered, buttered and best shared.', [8, 14], [140, 320]),
  C('Pizza', 'Stone-baked bases, molten cheese and toppings worth arguing over.', [14, 24], [420, 880]),
  C('Burgers', 'Stacked high, cooked to order and served with crisp fries.', [12, 20], [420, 780]),
  C('Sandwiches', 'Toasted, stacked and satisfying — quick plates for any hour.', [8, 16], [280, 540]),
  C('Pasta', 'Twirl-worthy tubes and strands in sauce that clings just right.', [15, 28], [420, 780]),
  C('Snacks', 'Crunchy companions for conversation — fries, fingers and loaded bites.', [8, 18], [260, 560]),
  C('Street Food', 'The flavours of the lane — tangy, crunchy and joyfully messy.', [6, 16], [150, 460]),
  C('Desserts', 'A sweet finale, plated with restraint and a little theatre.', [6, 14], [180, 520]),
  C('Cakes', 'Celebration cakes baked to order with real butter, cream and patience.', [20, 40], [320, 560]),
  C('Ice Creams', 'Churned, frozen and scooped — from kulfi to gelato.', [4, 8], [150, 380]),
  C('Mocktails', 'Shaken, muddled and fizzed — all of the ceremony, none of the alcohol.', [6, 12], [70, 190]),
  C('Fresh Juices', 'Pressed to order, never from concentrate.', [4, 8], [70, 160]),
  C('Milkshakes', 'Thick, cold and unapologetically indulgent.', [5, 10], [240, 520]),
  C('Coffee', 'Single-origin beans, pulled slow and poured with care.', [5, 12], [80, 260]),
  C('Tea', 'Leaf-first brews, from the Irani café to the Kashmiri kettle.', [4, 10], [30, 140]),
  C('Hot Beverages', 'Steaming cups for cooler evenings and slow conversations.', [4, 9], [110, 260]),
  C('Cold Beverages', 'Ice, fizz and chill — coolers, sodas and shikanji.', [3, 8], [60, 220]),
  C("Chef's Specials", "Chef Arjun's signatures, plated only at The Saffron Table.", [25, 40], [420, 820]),
  C('Combos', 'Well-matched meals that make choosing easy — and eating better.', [15, 30], [520, 980]),
  C('Seasonal Specials', 'Short-lived menus built around what the market gives us this week.', [12, 28], [180, 540]),
];

export const CATEGORY_NAMES = CATEGORY_META.map((c) => c.name);
