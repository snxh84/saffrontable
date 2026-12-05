import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import * as food from '../controllers/food.controller.js';

const router = Router();

/* ---------------------------------- foods --------------------------------- */
router.get('/foods', food.listFoods);
router.get('/foods/suggestions', food.suggestions); // before /foods/:id
router.get('/foods/slug/:slug', food.getFoodBySlug);
router.get('/foods/related/:id', food.related); // before /foods/:id
router.get('/foods/:id', food.getFoodById);

router.post('/foods', protect, authorize('admin'), food.createFood);
router.put('/foods/:id', protect, authorize('admin'), food.updateFood);
router.delete('/foods/:id', protect, authorize('admin'), food.deleteFood);

/* ------------------------------- categories ------------------------------- */
router.get('/categories', food.listCategories);
router.post('/categories', protect, authorize('admin'), food.createCategory);
router.put('/categories/:id', protect, authorize('admin'), food.updateCategory);
router.delete('/categories/:id', protect, authorize('admin'), food.deleteCategory);

export default router;
