import mongoose from 'mongoose';
import { body } from 'express-validator';
import FoodItem from '../models/FoodItem.js';
import Category from '../models/Category.js';
import Cart from '../models/Cart.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

/* ----------------------------- local helpers ----------------------------- */

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** 'true' | 'false' | undefined */
const parseBool = (v) => (v === 'true' ? true : v === 'false' ? false : undefined);

const fieldError = (field, message) => {
  throw new ApiError(400, 'Please check the highlighted fields.', { [field]: message });
};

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

const SORTS = {
  popularity: { popularity: -1, rating: -1, name: 1 },
  price_asc: { effectivePrice: 1, name: 1 },
  price_desc: { effectivePrice: -1, name: 1 },
  rating: { rating: -1, numReviews: -1, name: 1 },
  newest: { createdAt: -1 },
  name: { name: 1 },
};

const OPTIONAL_FOOD_FIELDS = [
  'cuisine', 'image', 'images', 'isVeg', 'isBestseller', 'isSpicy', 'isAvailable',
  'featured', 'chefSpecial', 'seasonal', 'tags', 'preparationTime', 'calories',
  'customizations', 'addOns',
];

const isObjectId = (v) => mongoose.Types.ObjectId.isValid(String(v));

const resolveCategory = async (value) => {
  if (!value) return null;
  const str = String(value).trim();
  if (isObjectId(str)) {
    const byId = await Category.findById(str);
    if (byId) return byId;
  }
  return Category.findOne({ slug: str });
};

/* --------------------------------- foods --------------------------------- */

export const listFoods = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 12));

  const filter = {};

  if (req.query.category) {
    const cat = await Category.findOne({ slug: String(req.query.category).trim() });
    // category may also be given as an id
    const str = String(req.query.category).trim();
    const catDoc = cat || (isObjectId(str) ? await Category.findById(str) : null);
    if (!catDoc) return sendSuccess(res, [], '', { page, pages: 1, total: 0 });
    filter.category = catDoc._id;
  }

  if (req.query.search) {
    const rx = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
    filter.$or = [{ name: rx }, { tags: rx }];
  }

  if (req.query.cuisine) filter.cuisine = String(req.query.cuisine).trim();

  const veg = parseBool(req.query.veg);
  if (veg !== undefined) filter.isVeg = veg;

  const minRating = Number(req.query.minRating);
  if (req.query.minRating !== undefined && Number.isFinite(minRating)) {
    filter.rating = { ...(filter.rating || {}), $gte: Math.max(0, Math.min(5, minRating)) };
  }

  const bestseller = parseBool(req.query.bestseller);
  if (bestseller) filter.isBestseller = true;

  if (req.query.available === 'true') filter.isAvailable = true;

  const featured = parseBool(req.query.featured);
  if (featured !== undefined) filter.featured = featured;

  const chefSpecial = parseBool(req.query.chefSpecial);
  if (chefSpecial !== undefined) filter.chefSpecial = chefSpecial;

  const seasonal = parseBool(req.query.seasonal);
  if (seasonal !== undefined) filter.seasonal = seasonal;

  if (req.query.tags) {
    const tags = String(req.query.tags).split(',').map((t) => t.trim().toLowerCase()).filter(Boolean);
    if (tags.length) filter.tags = { $all: tags }; // match all
  }

  // Effective price = discountedPrice (when > 0) || price
  const effective = {
    $cond: [{ $gt: [{ $ifNull: ['$discountedPrice', 0] }, 0] }, '$discountedPrice', '$price'],
  };
  const priceExprs = [];
  const minPrice = Number(req.query.minPrice);
  const maxPrice = Number(req.query.maxPrice);
  if (req.query.minPrice !== undefined && Number.isFinite(minPrice)) priceExprs.push({ $gte: [effective, minPrice] });
  if (req.query.maxPrice !== undefined && Number.isFinite(maxPrice)) priceExprs.push({ $lte: [effective, maxPrice] });
  if (priceExprs.length) filter.$expr = priceExprs.length === 1 ? priceExprs[0] : { $and: priceExprs };

  const sortKey = SORTS[req.query.sort] ? req.query.sort : 'popularity';

  const pipeline = [
    { $match: filter },
    { $addFields: { effectivePrice: effective } },
    { $sort: SORTS[sortKey] },
    {
      $lookup: {
        from: Category.collection.name,
        let: { categoryId: '$category' },
        pipeline: [{ $match: { $expr: { $eq: ['$_id', '$$categoryId'] } } }, { $project: { _id: 1, name: 1, slug: 1 } }],
        as: 'category',
      },
    },
    { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
    {
      $facet: {
        docs: [{ $skip: (page - 1) * limit }, { $limit: limit }],
        total: [{ $count: 'count' }],
      },
    },
  ];

  const [facet] = await FoodItem.aggregate(pipeline);
  const total = facet?.total?.[0]?.count || 0;
  const pages = Math.max(1, Math.ceil(total / limit));

  return sendSuccess(res, facet?.docs || [], '', { page, pages, total });
});

export const suggestions = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return sendSuccess(res, []);

  const rx = new RegExp(escapeRegex(q), 'i');
  const items = await FoodItem.find({ isAvailable: true, name: rx })
    .select('_id name price discountedPrice image category')
    .sort({ popularity: -1, rating: -1 })
    .limit(8)
    .populate('category', '_id name slug');

  return sendSuccess(res, items);
});

export const getFoodById = asyncHandler(async (req, res) => {
  if (!isObjectId(req.params.id)) throw new ApiError(404, 'Dish not found.');
  const food = await FoodItem.findById(req.params.id).populate('category', '_id name slug');
  if (!food) throw new ApiError(404, 'Dish not found.');
  return sendSuccess(res, food);
});

export const getFoodBySlug = asyncHandler(async (req, res) => {
  const food = await FoodItem.findOne({ slug: String(req.params.slug).toLowerCase() }).populate('category', '_id name slug');
  if (!food) throw new ApiError(404, 'Dish not found.');
  return sendSuccess(res, food);
});

export const related = asyncHandler(async (req, res) => {
  if (!isObjectId(req.params.id)) throw new ApiError(404, 'Dish not found.');
  const food = await FoodItem.findById(req.params.id);
  if (!food) throw new ApiError(404, 'Dish not found.');

  const items = await FoodItem.find({ category: food.category, _id: { $ne: food._id } })
    .sort({ popularity: -1, rating: -1 })
    .limit(4);

  if (items.length < 4) {
    const chosen = new Set(items.map((i) => String(i._id)));
    const fill = await FoodItem.find({
      featured: true,
      _id: { $ne: food._id, $nin: [...chosen] },
    })
      .sort({ popularity: -1 })
      .limit(4 - items.length);
    items.push(...fill);
  }

  await FoodItem.populate(items, { path: 'category', select: '_id name slug' });
  return sendSuccess(res, items.slice(0, 4));
});

/* ------------------------------ admin: foods ------------------------------ */

const foodChecks = (req, { requireAll = false } = {}) => {
  const checks = [];
  const reqOpt = requireAll ? (c) => c : (c) => c.optional({ checkFalsy: true });
  checks.push(
    reqOpt(body('name')).trim().notEmpty().withMessage('Dish name is required.').isLength({ max: 100 }).withMessage('Dish name is too long.'),
    reqOpt(body('description')).trim().notEmpty().withMessage('Description is required.').isLength({ max: 600 }).withMessage('Description is too long.'),
  );
  if (requireAll || req.body.price !== undefined) {
    checks.push(
      body('price').notEmpty().withMessage('A valid price is required.').isFloat({ min: 0 }).withMessage('A valid price is required.'),
    );
  }
  checks.push(
    body('discountedPrice').optional({ checkFalsy: true, nullable: true }).isFloat({ min: 0 }).withMessage('A valid discounted price is required.'),
    body('cuisine').optional({ checkFalsy: true }).isIn(['Indian', 'Chinese', 'Italian', 'Continental', 'Mexican', 'Cafe', 'Bakery', 'Beverages', 'Other']).withMessage('Invalid cuisine.'),
  );
  return checks;
};

export const createFood = asyncHandler(async (req, res) => {
  await runChecks(req, foodChecks(req, { requireAll: true }));
  if (!req.body.category) fieldError('category', 'Category is required.');

  const price = Number(req.body.price);
  let discountedPrice = null;
  const hasDiscount = req.body.discountedPrice !== undefined && req.body.discountedPrice !== null && req.body.discountedPrice !== '';
  if (hasDiscount) {
    discountedPrice = Number(req.body.discountedPrice);
    if (!Number.isFinite(discountedPrice) || discountedPrice < 0) {
      fieldError('discountedPrice', 'A valid discounted price is required.');
    } else if (discountedPrice >= price) {
      fieldError('discountedPrice', 'Discounted price must be lower than the regular price.');
    }
  }

  const cat = await resolveCategory(req.body.category);
  if (!cat) fieldError('category', 'Category not found. Please pick a valid category.');

  const food = new FoodItem({
    name: String(req.body.name).trim(),
    description: String(req.body.description).trim(),
    price,
    category: cat._id,
  });
  if (hasDiscount) food.discountedPrice = discountedPrice;
  for (const key of OPTIONAL_FOOD_FIELDS) {
    if (req.body[key] !== undefined) food[key] = req.body[key];
  }

  await food.save(); // slug auto-generated by model hook
  await food.populate('category', '_id name slug');
  return sendSuccess(res, food, 'Dish created.');
});

export const updateFood = asyncHandler(async (req, res) => {
  if (!isObjectId(req.params.id)) throw new ApiError(404, 'Dish not found.');
  const food = await FoodItem.findById(req.params.id);
  if (!food) throw new ApiError(404, 'Dish not found.');

  await runChecks(req, foodChecks(req, { requireAll: false }));

  // Partial update of scalar fields
  if (typeof req.body.name === 'string' && req.body.name.trim()) {
    const next = req.body.name.trim();
    if (next !== food.name) food.name = next; // slug regenerated by model hook only when name changes
  }
  if (typeof req.body.description === 'string' && req.body.description.trim()) food.description = req.body.description.trim();
  if (req.body.price !== undefined && req.body.price !== null && req.body.price !== '') food.price = Number(req.body.price);
  if (req.body.discountedPrice !== undefined) {
    if (req.body.discountedPrice === null || req.body.discountedPrice === '') food.discountedPrice = null;
    else food.discountedPrice = Number(req.body.discountedPrice);
  }
  if (req.body.category) {
    const cat = await resolveCategory(req.body.category);
    if (!cat) throw new ApiError(400, 'Please check the highlighted fields.', { category: 'Category not found.' });
    food.category = cat._id;
  }
  for (const key of OPTIONAL_FOOD_FIELDS) {
    if (req.body[key] !== undefined) food[key] = req.body[key];
  }

  // discountedPrice must remain strictly below price when set
  if (food.discountedPrice !== null && food.discountedPrice !== undefined && food.discountedPrice !== '' && Number(food.discountedPrice) >= food.price) {
    fieldError('discountedPrice', 'Discounted price must be lower than the regular price.');
  }

  await food.save();
  await food.populate('category', '_id name slug');
  return sendSuccess(res, food, 'Dish updated.');
});

export const deleteFood = asyncHandler(async (req, res) => {
  if (!isObjectId(req.params.id)) throw new ApiError(404, 'Dish not found.');
  const food = await FoodItem.findById(req.params.id);
  if (!food) throw new ApiError(404, 'Dish not found.');

  await FoodItem.deleteOne({ _id: food._id });
  await Cart.updateMany({}, { $pull: { items: { food: food._id } } }); // remove from every cart

  return sendSuccess(res, null, 'Dish deleted.');
});

/* ----------------------------- categories ------------------------------ */

export const listCategories = asyncHandler(async (_req, res) => {
  const cats = await Category.find({ active: true }).sort({ order: 1, name: 1 });
  const counts = await FoodItem.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

  const data = cats.map((c) => {
    const obj = c.toObject();
    delete obj.__v;
    const n = countMap.get(String(c._id)) || 0;
    obj.itemCount = n;
    obj.itemCounts = n; // alias
    obj.count = n;
    return obj;
  });

  return sendSuccess(res, data);
});

export const createCategory = asyncHandler(async (req, res) => {
  await runChecks(req, [
    body('name').trim().notEmpty().withMessage('Category name is required.').isLength({ max: 60 }).withMessage('Category name is too long.'),
    body('order').optional({ checkFalsy: true }).isInt().withMessage('Order must be a number.'),
  ]);

  const cat = new Category({ name: String(req.body.name).trim() }); // slug auto via hook
  for (const key of ['image', 'description', 'icon', 'order', 'active', 'slug']) {
    if (req.body[key] !== undefined) cat[key] = req.body[key];
  }
  await cat.save();

  return sendSuccess(res, cat, 'Category created.');
});

export const updateCategory = asyncHandler(async (req, res) => {
  if (!isObjectId(req.params.id)) throw new ApiError(404, 'Category not found.');
  const cat = await Category.findById(req.params.id);
  if (!cat) throw new ApiError(404, 'Category not found.');

  await runChecks(req, [
    body('name').optional({ checkFalsy: true }).trim().notEmpty().withMessage('Category name is required.').isLength({ max: 60 }).withMessage('Category name is too long.'),
    body('order').optional({ checkFalsy: true }).isInt().withMessage('Order must be a number.'),
  ]);

  if (typeof req.body.name === 'string' && req.body.name.trim() && req.body.name.trim() !== cat.name) {
    cat.name = req.body.name.trim(); // slug regenerated by hook
  }
  for (const key of ['image', 'description', 'icon', 'order', 'active', 'slug']) {
    if (req.body[key] !== undefined) cat[key] = req.body[key];
  }
  await cat.save();

  return sendSuccess(res, cat, 'Category updated.');
});

export const deleteCategory = asyncHandler(async (req, res) => {
  if (!isObjectId(req.params.id)) throw new ApiError(404, 'Category not found.');
  const cat = await Category.findById(req.params.id);
  if (!cat) throw new ApiError(404, 'Category not found.');

  const force = req.body?.force === true || req.query.force === 'true' || req.query.force === true;
  const used = await FoodItem.countDocuments({ category: cat._id });
  if (used > 0 && !force) {
    throw new ApiError(
      409,
      `Cannot delete "${cat.name}" — ${used} dish${used === 1 ? '' : 'es'} still ${used === 1 ? 'references' : 'reference'} it. Reassign those dishes first, or pass force.`
    );
  }

  await Category.deleteOne({ _id: cat._id });
  return sendSuccess(res, null, 'Category deleted.');
});
