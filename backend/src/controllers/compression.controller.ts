import { NextFunction, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { batchService } from '../services/batch.service.js';
import { compressionService } from '../services/compression.service.js';
import { jobService } from '../services/job.service.js';
import {
  batchCompressionSchema,
  singleCompressionSchema
} from '../validators/image.validator.js';

export async function compressSingleImageController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const validated = singleCompressionSchema.parse(req.body);

    const jobId = uuidv4();
    jobService.createJob(jobId, 'single', 1);

    try {
      const result = await compressionService.compressImage(validated.imageId, {
        outputFormat: validated.outputFormat,
        quality: validated.quality,
        preset: validated.preset,
        width: validated.width,
        height: validated.height,
        stripMetadata: validated.stripMetadata,
        preventEnlargement: validated.preventEnlargement
      });

      jobService.completeJob(jobId, result, result.downloadReference);

      res.status(200).json({
        success: true,
        data: {
          ...result,
          jobId
        }
      });
    } catch (compressionError: any) {
      jobService.failJob(
        jobId,
        'COMPRESSION_FAILED',
        compressionError.message || 'Image compression failed'
      );
      throw compressionError;
    }
  } catch (error) {
    next(error);
  }
}

export async function compressBatchImagesController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const validated = batchCompressionSchema.parse(req.body);

    const jobId = uuidv4();

    let tasks: Array<{ imageId: string; options: any }> = [];

    if ('images' in validated) {
      tasks = validated.images.map((img) => ({
        imageId: img.imageId,
        options: {
          outputFormat: img.outputFormat ?? validated.sharedSettings?.outputFormat,
          quality: img.quality ?? validated.sharedSettings?.quality,
          preset: img.preset ?? validated.sharedSettings?.preset,
          width: img.width ?? validated.sharedSettings?.width,
          height: img.height ?? validated.sharedSettings?.height,
          stripMetadata: img.stripMetadata ?? validated.sharedSettings?.stripMetadata,
          preventEnlargement: img.preventEnlargement ?? validated.sharedSettings?.preventEnlargement
        }
      }));
    } else {
      tasks = validated.imageIds.map((id) => ({
        imageId: id,
        options: {
          outputFormat: validated.outputFormat,
          quality: validated.quality,
          preset: validated.preset,
          width: validated.width,
          height: validated.height,
          stripMetadata: validated.stripMetadata,
          preventEnlargement: validated.preventEnlargement
        }
      }));
    }

    jobService.createJob(jobId, 'batch', tasks.length);

    try {
      const batchResult = await batchService.processBatch(tasks);

      jobService.completeJob(jobId, batchResult);

      res.status(200).json({
        success: true,
        data: {
          jobId,
          ...batchResult
        }
      });
    } catch (batchError: any) {
      jobService.failJob(
        jobId,
        'BATCH_FAILED',
        batchError.message || 'Batch compression encountered an error'
      );
      throw batchError;
    }
  } catch (error) {
    next(error);
  }
}
