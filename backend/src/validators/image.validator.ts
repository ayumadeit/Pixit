import { z } from 'zod';
import { env } from '../config/env.js';

export const supportedFormatsEnum = z.enum(['jpeg', 'jpg', 'png', 'webp', 'avif', 'original']);
export const compressionPresetEnum = z.enum(['BALANCED', 'HIGH_COMPRESSION', 'BEST_QUALITY']);

export const compressionOptionsSchema = z.object({
  outputFormat: supportedFormatsEnum.optional().default('original'),
  quality: z.coerce.number().int().min(1).max(100).optional(),
  preset: compressionPresetEnum.optional().default('BALANCED'),
  width: z.coerce.number().int().min(1).max(env.MAX_IMAGE_DIMENSION).optional(),
  height: z.coerce.number().int().min(1).max(env.MAX_IMAGE_DIMENSION).optional(),
  stripMetadata: z.coerce.boolean().optional().default(true),
  preventEnlargement: z.coerce.boolean().optional().default(true)
});

export const singleCompressionSchema = z.object({
  imageId: z.string().min(1, 'imageId is required'),
  outputFormat: supportedFormatsEnum.optional().default('original'),
  quality: z.coerce.number().int().min(1).max(100).optional(),
  preset: compressionPresetEnum.optional().default('BALANCED'),
  width: z.coerce.number().int().min(1).max(env.MAX_IMAGE_DIMENSION).optional(),
  height: z.coerce.number().int().min(1).max(env.MAX_IMAGE_DIMENSION).optional(),
  stripMetadata: z.coerce.boolean().optional().default(true),
  preventEnlargement: z.coerce.boolean().optional().default(true)
});

export const batchItemSchema = z.object({
  imageId: z.string().min(1, 'imageId is required'),
  outputFormat: supportedFormatsEnum.optional(),
  quality: z.coerce.number().int().min(1).max(100).optional(),
  preset: compressionPresetEnum.optional(),
  width: z.coerce.number().int().min(1).max(env.MAX_IMAGE_DIMENSION).optional(),
  height: z.coerce.number().int().min(1).max(env.MAX_IMAGE_DIMENSION).optional(),
  stripMetadata: z.coerce.boolean().optional(),
  preventEnlargement: z.coerce.boolean().optional()
});

export const batchCompressionSchema = z.union([
  z.object({
    images: z.array(batchItemSchema).min(1, 'At least one image is required'),
    sharedSettings: compressionOptionsSchema.optional()
  }),
  z.object({
    imageIds: z.array(z.string().min(1)).min(1, 'At least one imageId is required'),
    outputFormat: supportedFormatsEnum.optional().default('original'),
    quality: z.coerce.number().int().min(1).max(100).optional(),
    preset: compressionPresetEnum.optional().default('BALANCED'),
    width: z.coerce.number().int().min(1).max(env.MAX_IMAGE_DIMENSION).optional(),
    height: z.coerce.number().int().min(1).max(env.MAX_IMAGE_DIMENSION).optional(),
    stripMetadata: z.coerce.boolean().optional().default(true),
    preventEnlargement: z.coerce.boolean().optional().default(true)
  })
]);

export const zipDownloadSchema = z.object({
  imageIds: z.array(z.string().min(1)).min(1, 'At least one imageId is required'),
  archiveName: z.string().optional().default('pixit-optimized-images.zip')
});
