import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import * as user from '../controllers/user.controller.js';

const router = Router();

/* per-route protect (router mounted at '/', so no router-wide use()) */

/* -------------------------------- addresses ------------------------------ */
router.get('/users/addresses', protect, user.listAddresses);
router.post('/users/addresses', protect, user.addAddress);
router.put('/users/addresses/:id', protect, user.updateAddress);
router.delete('/users/addresses/:id', protect, user.deleteAddress);

/* -------------------------------- favorites ------------------------------ */
router.post('/users/favorites/:foodId', protect, user.toggleFavorite);
router.get('/users/favorites', protect, user.listFavorites);

/* -------------------------------- preferences ---------------------------- */
router.put('/users/preferences', protect, user.updatePreferences);

/* --------------------------------- dashboard ----------------------------- */
router.get('/users/dashboard', protect, user.dashboard);

/* --------------------------------- loyalty ------------------------------- */
router.get('/loyalty', protect, user.loyalty);

export default router;
