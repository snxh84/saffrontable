import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * POST /api/uploads (protect) — multipart field `image`.
 * no file -> 400. Returns `{ url: '/uploads/<file>' }`.
 * Multer LIMIT_FILE_SIZE is converted to a 400 ApiError in the route wrapper.
 */
export const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'No image file provided. Use multipart field "image".');
  const url = `/uploads/${req.file.filename}`;
  return sendSuccess(res, { url }, 'File uploaded.');
});
