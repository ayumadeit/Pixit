import { Router } from 'express';
import {
  compressBatchImagesController,
  compressSingleImageController
} from '../controllers/compression.controller.js';
import {
  downloadSingleImageController,
  downloadZipController
} from '../controllers/download.controller.js';
import { uploadImagesController } from '../controllers/upload.controller.js';
import { uploadMiddleware } from '../middleware/upload.middleware.js';

const router = Router();

// Upload multiple or single images
router.post(
  '/upload',
  uploadMiddleware.fields([
    { name: 'images', maxCount: 20 },
    { name: 'files', maxCount: 20 },
    { name: 'file', maxCount: 1 }
  ]),
  uploadImagesController
);

// Single image compression
router.post('/compress', compressSingleImageController);

// Batch image compression
router.post('/compress/batch', compressBatchImagesController);

// Download compressed image
router.get('/:id/download', downloadSingleImageController);

// Download multiple compressed images as ZIP archive
router.post('/download/zip', downloadZipController);

export const imageRoutes = router;
