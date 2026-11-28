import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { env, storageConfig } from '../config/env.js';

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif'
]);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, storageConfig.originals);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '.tmp';
    cb(null, `upload_${uuidv4()}${safeExt}`);
  }
});

const fileFilter: multer.Options['fileFilter'] = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();

  if (!ALLOWED_EXTENSIONS.has(ext)) {
    (file as any).filterError = `INVALID_EXTENSION: File extension "${ext}" is not supported. Use JPG, PNG, WebP or AVIF.`;
  } else if (file.mimetype && !ALLOWED_MIME_TYPES.has(file.mimetype.toLowerCase())) {
    (file as any).filterError = `INVALID_MIME: MIME type "${file.mimetype}" is not supported.`;
  }

  cb(null, true);
};

export const uploadMiddleware = multer({
  storage,
  limits: {
    fileSize: env.MAX_FILE_SIZE_BYTES,
    files: env.MAX_FILES_PER_REQUEST
  },
  fileFilter
});
