import multer from 'multer';
import { IMAGE_EXTENSIONS } from '../services/storage.service';
import { ApiError } from '../utils/ApiError';

export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME = Object.keys(IMAGE_EXTENSIONS);

/**
 * Multer keeps the file in memory (Buffer); the storage service then streams it to
 * Cloudinary (or local disk in development). Nothing is written to the server's temp folder.
 */
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 4 },
  fileFilter(_req, file, cb) {
    if (ALLOWED_MIME.includes(file.mimetype)) return cb(null, true);
    cb(ApiError.badRequest('Only JPEG, PNG, WEBP or HEIC images are allowed'));
  },
});
