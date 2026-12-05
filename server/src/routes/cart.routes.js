import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import * as cart from '../controllers/cart.controller.js';

const router = Router();

// per-route protect (router is mounted at '/', so no router-wide use()!)
router.get('/cart', protect, cart.getCart);
router.post('/cart/items', protect, cart.addItem);
router.put('/cart/items/:itemId', protect, cart.updateItem);
router.delete('/cart/items/:itemId', protect, cart.removeItem);
router.delete('/cart', protect, cart.clearCart);

export default router;
