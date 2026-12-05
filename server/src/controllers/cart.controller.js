import mongoose from 'mongoose';
import { body } from 'express-validator';
import Cart from '../models/Cart.js';
import FoodItem from '../models/FoodItem.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { unitPrice, round2 } from '../utils/pricing.js';

/* ----------------------------- local helpers ----------------------------- */

const MAX_QTY = 50;

const fieldError = (field, message) => {
  throw new ApiError(400, 'Please check the highlighted fields.', { [field]: message });
};

const isObjectId = (v) => mongoose.Types.ObjectId.isValid(String(v));

/** Runs express-validator chains, collecting field errors into one ApiError. */
const runChecks = async (req, checks) => {
  const errors = {};
  for (const check of checks) {
    const result = await check.run(req);
    if (result.isEmpty()) continue;
    for (const err of result.array()) {
      const field = err.path || err.param || 'field';
      if (!errors[field]) errors[field] = err.msg;
    }
  }
  if (Object.keys(errors).length) throw new ApiError(400, 'Please check the highlighted fields.', errors);
};

/** Resolves requested customizations against the food document (strict: unknown -> 400). */
export const matchCustomizations = (food, selections = []) => {
  const out = [];
  for (const sel of selections || []) {
    const group = typeof sel?.group === 'string' ? sel.group.trim() : '';
    const label = typeof sel?.label === 'string' ? sel.label.trim() : '';
    if (!group || !label) throw new ApiError(400, 'Each customization needs a group and a label.');
    const groupDoc = (food.customizations || []).find((g) => g.name === group);
    if (!groupDoc) throw new ApiError(400, `"${group}" is not a valid option for ${food.name}.`);
    const option = (groupDoc.options || []).find((o) => o.label === label);
    if (!option) throw new ApiError(400, `"${label}" is not available under ${group}.`);
    out.push({ group, label, price: Number(option.price) || 0 }); // price resolved from FOOD DOC
  }
  return out;
};

/** Resolves requested add-ons against the food document (strict: unknown -> 400). */
export const matchAddOns = (food, selections = []) => {
  const out = [];
  for (const sel of selections || []) {
    const name = typeof sel === 'string' ? sel.trim() : typeof sel?.name === 'string' ? sel.name.trim() : '';
    if (!name) throw new ApiError(400, 'Each add-on needs a name.');
    const addOn = (food.addOns || []).find((a) => a.name === name);
    if (!addOn) throw new ApiError(400, `"${name}" is not a valid add-on for ${food.name}.`);
    out.push({ name, price: Number(addOn.price) || 0 }); // price resolved from FOOD DOC
  }
  return out;
};

/** Best-effort re-pricing for stored lines: drops options that no longer exist. */
export const repriceOptions = (food, customizations = [], addOns = []) => {
  const custom = [];
  for (const c of customizations || []) {
    const groupDoc = (food.customizations || []).find((g) => g.name === c.group);
    const option = groupDoc && (groupDoc.options || []).find((o) => o.label === c.label);
    if (option) custom.push({ group: c.group, label: c.label, price: Number(option.price) || 0 });
  }
  const add = [];
  for (const a of addOns || []) {
    const addOn = (food.addOns || []).find((x) => x.name === a.name);
    if (addOn) add.push({ name: a.name, price: Number(addOn.price) || 0 });
  }
  return { customizations: custom, addOns: add };
};

/** Identity of a cart line so identical configs merge. */
export const lineKey = (foodId, customizations, addOns, instructions) =>
  [
    String(foodId),
    (customizations || []).map((c) => `${c.group}::${c.label}`).sort().join('|'),
    (addOns || []).map((a) => a.name).sort().join('|'),
    String(instructions || '').trim(),
  ].join('#');

const basePrice = (food) => Number(food.discountedPrice || food.price) || 0; // discountedPrice || price

/**
 * Recomputes every line from the current FoodItem documents,
 * drops lines whose food was deleted, and returns the food map.
 */
const syncCart = async (cart) => {
  const ids = cart.items.map((i) => i.food).filter(Boolean);
  const foods = ids.length ? await FoodItem.find({ _id: { $in: ids } }) : [];
  const map = new Map(foods.map((f) => [String(f._id), f]));

  const kept = [];
  for (const item of cart.items) {
    const food = map.get(String(item.food));
    if (!food) continue; // food deleted -> drop the line
    const { customizations, addOns } = repriceOptions(food, item.customizations, item.addOns);
    item.customizations = customizations;
    item.addOns = addOns;
    item.name = food.name;
    item.image = food.image;
    item.isVeg = food.isVeg;
    item.price = unitPrice({ price: basePrice(food), customizations, addOns }); // always server-side from current DB
    kept.push(item);
  }
  cart.items = kept;
  await cart.save();
  return map;
};

const shape = (cart, map) => {
  const items = cart.items.map((i) => {
    const food = map.get(String(i.food));
    return {
      _id: i._id,
      food: i.food,
      name: i.name,
      image: i.image,
      price: round2(i.price),
      qty: i.qty,
      customizations: i.customizations || [],
      addOns: i.addOns || [],
      instructions: i.instructions || '',
      isVeg: i.isVeg,
      available: food ? food.isAvailable !== false : false, // mark unavailable; line kept
    };
  });
  return {
    items,
    subtotal: round2(items.reduce((s, i) => s + i.price * i.qty, 0)),
    count: items.reduce((s, i) => s + i.qty, 0),
  };
};

/** Loads (or creates) the user's cart, syncs it and returns the API payload. */
export const refreshCart = async (user) => {
  let cart = await Cart.findOne({ user: user._id });
  if (!cart) cart = new Cart({ user: user._id, items: [] });
  const map = await syncCart(cart);
  return shape(cart, map);
};

/* -------------------------------- controllers ------------------------------ */

export const getCart = asyncHandler(async (req, res) => {
  const payload = await refreshCart(req.user);
  return sendSuccess(res, payload);
});

export const addItem = asyncHandler(async (req, res) => {
  await runChecks(req, [
    body('foodId').notEmpty().withMessage('Dish is required.'),
    body('qty').optional().isInt({ min: 1, max: MAX_QTY }).withMessage(`Quantity must be between 1 and ${MAX_QTY}.`),
  ]);

  const { foodId, customizations, addOns, instructions } = req.body;

  let qty = req.body.qty === undefined || req.body.qty === null ? 1 : Number(req.body.qty);
  if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
    fieldError('qty', `Quantity must be between 1 and ${MAX_QTY}.`);
  }
  if (!foodId) fieldError('foodId', 'Dish is required.');
  if (!isObjectId(foodId)) throw new ApiError(400, 'That dish could not be found. Please refresh the menu.');

  const food = await FoodItem.findById(foodId);
  if (!food) throw new ApiError(400, 'That dish could not be found. Please refresh the menu.');
  if (!food.isAvailable) throw new ApiError(409, `${food.name} is currently unavailable.`);

  const resolvedCustomizations = matchCustomizations(food, Array.isArray(customizations) ? customizations : []);
  const resolvedAddOns = matchAddOns(food, Array.isArray(addOns) ? addOns : []);
  const note = typeof instructions === 'string' ? instructions.trim().slice(0, 300) : '';
  const unit = unitPrice({ price: basePrice(food), customizations: resolvedCustomizations, addOns: resolvedAddOns });

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) cart = new Cart({ user: req.user._id, items: [] });

  const key = lineKey(food._id, resolvedCustomizations, resolvedAddOns, note);
  const existing = cart.items.find((i) => lineKey(i.food, i.customizations, i.addOns, i.instructions) === key);

  if (existing) {
    existing.qty = Math.min(existing.qty + qty, MAX_QTY); // cap 50
    existing.price = unit;
    existing.image = food.image;
    existing.isVeg = food.isVeg;
    existing.name = food.name;
  } else {
    cart.items.push({
      food: food._id,
      name: food.name,
      image: food.image,
      isVeg: food.isVeg,
      price: unit,
      qty,
      customizations: resolvedCustomizations,
      addOns: resolvedAddOns,
      instructions: note,
    });
  }

  await cart.save();
  const payload = await refreshCart(req.user);
  return sendSuccess(res, payload, `${food.name} added to cart.`);
});

export const updateItem = asyncHandler(async (req, res) => {
  await runChecks(req, [body('qty').isInt({ min: 1, max: MAX_QTY }).withMessage(`Quantity must be between 1 and ${MAX_QTY}.`)]);

  const qty = Number(req.body.qty);
  if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
    fieldError('qty', `Quantity must be between 1 and ${MAX_QTY}.`);
  }

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) cart = new Cart({ user: req.user._id, items: [] });
  const item = cart.items.id(req.params.itemId);
  if (!item) throw new ApiError(404, 'That item is no longer in your cart.');

  const food = await FoodItem.findById(item.food);
  if (food) {
    const { customizations, addOns } = repriceOptions(food, item.customizations, item.addOns);
    item.customizations = customizations;
    item.addOns = addOns;
    item.price = unitPrice({ price: basePrice(food), customizations, addOns });
    item.name = food.name;
    item.image = food.image;
    item.isVeg = food.isVeg;
  }
  item.qty = qty;

  await cart.save();
  const payload = await refreshCart(req.user);
  return sendSuccess(res, payload, 'Cart updated.');
});

export const removeItem = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new ApiError(404, 'Your cart is empty.');

  const item = cart.items.id(req.params.itemId);
  if (!item) throw new ApiError(404, 'That item is no longer in your cart.');

  item.deleteOne();
  await cart.save();

  const payload = await refreshCart(req.user);
  return sendSuccess(res, payload, 'Item removed from cart.');
});

export const clearCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (cart) {
    cart.items = [];
    await cart.save();
  }
  const payload = await refreshCart(req.user);
  return sendSuccess(res, payload, 'Cart cleared.');
});
