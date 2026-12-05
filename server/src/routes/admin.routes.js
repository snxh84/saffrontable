import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { protect, authorize } from '../middleware/auth.js';
import { getStats, listCustomers, getCustomer, updateCustomer, getReports, exportCsv } from '../controllers/admin.controller.js';

const router = Router();
const admin = [protect, authorize('admin')];

router.get('/admin/stats', ...admin, asyncHandler(getStats));
router.get('/admin/customers', ...admin, asyncHandler(listCustomers));
router.get('/admin/customers/:id', ...admin, asyncHandler(getCustomer));
router.patch('/admin/customers/:id', ...admin, asyncHandler(updateCustomer));
router.get('/admin/reports', ...admin, asyncHandler(getReports));
router.get('/admin/export/:entity', ...admin, asyncHandler(exportCsv));

export default router;
