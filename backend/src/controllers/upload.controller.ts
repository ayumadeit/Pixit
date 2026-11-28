import { NextFunction, Request, Response } from 'express';
import { imageUploadService } from '../services/image-upload.service.js';

export async function uploadImagesController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    let files: Express.Multer.File[] = [];

    if (Array.isArray(req.files)) {
      files = req.files;
    } else if (req.files && typeof req.files === 'object') {
      for (const field of Object.values(req.files)) {
        if (Array.isArray(field)) {
          files.push(...field);
        }
      }
    } else if (req.file) {
      files = [req.file];
    }

    if (!files || files.length === 0) {
      res.status(400).json({
        success: false,
        error: {
          code: 'NO_FILES_UPLOADED',
          message: 'No image files were provided in the request.'
        }
      });
      return;
    }

    const uploadResults = await Promise.all(
      files.map((file) => imageUploadService.processUploadedFile(file))
    );

    const hasAnySuccess = uploadResults.some((r) => r.uploadStatus === 'SUCCESS');

    if (!hasAnySuccess && uploadResults.length > 0) {
      res.status(400).json({
        success: false,
        error: {
          code: 'UPLOAD_ERROR',
          message: uploadResults[0].error || 'Failed to upload provided image files.'
        },
        data: {
          totalUploaded: files.length,
          successfulCount: 0,
          images: uploadResults
        }
      });
      return;
    }

    res.status(201).json({
      success: true,
      data: {
        totalUploaded: files.length,
        successfulCount: uploadResults.filter((r) => r.uploadStatus === 'SUCCESS').length,
        images: uploadResults
      }
    });
  } catch (error) {
    next(error);
  }
}
