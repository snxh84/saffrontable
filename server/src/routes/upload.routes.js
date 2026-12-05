import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { ApiError } from '../utils/ApiError.js';
import { uploadImage } from '../controllers/upload.controller.js';

const router = Router();

/** Wraps multer so its errors (esp. LIMIT_FILE_SIZE) become a 400 ApiError. */
const singleImage = (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return next(new ApiError(400, 'Image is too large. Maximum size is 5 MB.'));
    if (err instanceof ApiError) return next(err);
    return next(new ApiError(400, err.message || 'File upload failed.'));
  });
};

/* POST /api/uploads (auth) — multipart field `image` -> { url } */
router.post('/uploads', protect, singleImage, uploadImage);

export default router;
