import { Router } from 'express';
import Table from '../models/Table.js';
import Setting from '../models/Setting.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { ApiError } from '../utils/ApiError.js';

const router = Router();

/* GET /api/health -> { ok, name, time } */
router.get(
  '/health',
  asyncHandler(async (_req, res) => {
    let name = 'The Saffron Table';
    try {
      const settings = await Setting.get();
      if (settings?.restaurantName) name = settings.restaurantName;
    } catch {
      /* health should still respond */
    }
    return sendSuccess(res, { ok: true, name, time: new Date().toISOString() });
  })
);

/* GET /api/tables/public/:tableNumber -> active table or 404 (public QR table ordering) */
router.get(
  '/tables/public/:tableNumber',
  asyncHandler(async (req, res) => {
    const tableNumber = String(req.params.tableNumber || '').trim().toUpperCase();
    const table = await Table.findOne({ tableNumber, active: true });
    if (!table) throw new ApiError(404, 'Table not found.');
    return sendSuccess(res, { tableNumber: table.tableNumber, zone: table.zone, capacity: table.capacity });
  })
);

export default router;
