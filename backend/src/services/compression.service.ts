import fs from 'fs/promises';
import path from 'path';
import sharp from 'sharp';
import { v4 as uuidv4 } from 'uuid';
import { env, storageConfig } from '../config/env.js';
import {
  CompressionPreset,
  CompressionRequestOptions,
  CompressionResult,
  ProcessedImageMetadata,
  SupportedFormat
} from '../types/image.types.js';
import {
  EXT_MAP,
  FORMAT_TO_MIME,
  generateStorageFilename,
  generateUserOutputFilename,
  safeUnlink
} from '../utils/file-utils.js';
import { imageUploadService } from './image-upload.service.js';

class CompressionService {
  private processedRegistry = new Map<string, ProcessedImageMetadata>();

  /**
   * Determine effective quality based on quality parameter and preset
   */
  private resolveQuality(
    preset: CompressionPreset = 'BALANCED',
    explicitQuality?: number
  ): number {
    const baseQuality = explicitQuality ?? env.DEFAULT_QUALITY;

    switch (preset) {
      case 'HIGH_COMPRESSION':
        return Math.max(1, Math.min(100, Math.round(baseQuality * 0.75)));
      case 'BEST_QUALITY':
        return Math.max(88, Math.min(100, Math.max(baseQuality, 92)));
      case 'BALANCED':
      default:
        return Math.max(1, Math.min(100, baseQuality));
    }
  }

  /**
   * Compress a single image by original image ID
   */
  async compressImage(
    imageId: string,
    options: CompressionRequestOptions = {}
  ): Promise<CompressionResult> {
    const startTime = Date.now();
    const jobId = uuidv4();
    const processedId = uuidv4();

    // 1. Fetch original metadata and file
    const originalMeta = imageUploadService.getImageMetadata(imageId);
    const originalFilePath = imageUploadService.getOriginalFilePath(imageId);

    if (!originalMeta || !originalFilePath) {
      throw new Error(`IMAGE_NOT_FOUND: Image reference "${imageId}" does not exist or has expired.`);
    }

    // Verify original file exists on disk
    try {
      await fs.access(originalFilePath);
    } catch {
      throw new Error(`STORAGE_ERROR: Original image file for "${imageId}" is missing from storage.`);
    }

    // 2. Resolve target format
    let targetFormat: SupportedFormat = originalMeta.format;
    if (options.outputFormat && options.outputFormat !== 'original') {
      const normalized = options.outputFormat.toLowerCase();
      targetFormat = (normalized === 'jpg' ? 'jpeg' : normalized) as SupportedFormat;
    }

    const quality = this.resolveQuality(options.preset, options.quality);
    const stripMetadata = options.stripMetadata ?? true;
    const preventEnlargement = options.preventEnlargement ?? true;

    // 3. Initialize Sharp pipeline
    let pipeline = sharp(originalFilePath, { failOnError: false });

    // Rotate based on EXIF orientation before stripping metadata
    pipeline = pipeline.rotate();

    // 4. Handle Resizing
    let isResized = false;
    if (options.width || options.height) {
      const targetW = options.width;
      const targetH = options.height;

      pipeline = pipeline.resize({
        width: targetW,
        height: targetH,
        fit: 'inside',
        withoutEnlargement: preventEnlargement
      });
      isResized = true;
    }

    // 5. Handle Transparency for formats without alpha channel (e.g. JPEG)
    if (targetFormat === 'jpeg' && originalMeta.hasAlpha) {
      pipeline = pipeline.flatten({ background: '#ffffff' });
    }

    // 6. Configure format-specific encoders
    switch (targetFormat) {
      case 'jpeg':
        pipeline = pipeline.jpeg({
          quality,
          progressive: true,
          mozjpeg: true,
          chromaSubsampling: quality >= 90 ? '4:4:4' : '4:2:0'
        });
        break;

      case 'png':
        if (options.preset === 'HIGH_COMPRESSION') {
          pipeline = pipeline.png({
            compressionLevel: 9,
            effort: 8,
            palette: true,
            quality: Math.max(10, Math.min(100, quality))
          });
        } else {
          pipeline = pipeline.png({
            compressionLevel: 9,
            effort: 7,
            palette: quality < 80
          });
        }
        break;

      case 'webp':
        pipeline = pipeline.webp({
          quality,
          effort: options.preset === 'HIGH_COMPRESSION' ? 6 : 4,
          lossless: targetFormat === 'webp' && options.preset === 'BEST_QUALITY' && quality === 100
        });
        break;

      case 'avif':
        pipeline = pipeline.avif({
          quality,
          effort: options.preset === 'HIGH_COMPRESSION' ? 6 : 4,
          chromaSubsampling: quality >= 90 ? '4:4:4' : '4:2:0'
        });
        break;
    }

    // 7. Strip metadata if requested
    if (!stripMetadata) {
      pipeline = pipeline.withMetadata();
    }

    // 8. Generate output paths and save
    const outputFilename = generateStorageFilename(processedId, targetFormat);
    const outputFilePath = path.join(storageConfig.processed, outputFilename);

    const tempOutputPath = `${outputFilePath}.tmp`;
    const info = await pipeline.toFile(tempOutputPath);

    // Read real compressed file size
    const compressedStat = await fs.stat(tempOutputPath);
    const compressedSize = compressedStat.size;
    const originalSize = originalMeta.size;

    let finalSize = compressedSize;
    let finalWidth = info.width;
    let finalHeight = info.height;
    let isOriginalRetained = false;
    let note: string | undefined;

    // 9. Intelligent Handling when Compressed File is Larger
    const sameFormat = targetFormat === originalMeta.format;
    if (sameFormat && !isResized && compressedSize >= originalSize) {
      // Revert to original file
      await safeUnlink(tempOutputPath);
      await fs.copyFile(originalFilePath, outputFilePath);
      finalSize = originalSize;
      finalWidth = originalMeta.width;
      finalHeight = originalMeta.height;
      isOriginalRetained = true;
      note = 'Already well-optimized. The original image was retained to prevent file size increase.';
    } else {
      await fs.copyFile(tempOutputPath, outputFilePath);
      await safeUnlink(tempOutputPath);
      if (compressedSize >= originalSize) {
        note = 'Output format or requested settings resulted in a larger file than the original.';
      }
    }

    // 10. Accurate Calculation of Savings
    const bytesSaved = Math.max(0, originalSize - finalSize);
    const percentageSaved =
      originalSize > 0
        ? Number((((originalSize - finalSize) / originalSize) * 100).toFixed(2))
        : 0;

    const processingDuration = Date.now() - startTime;
    const userFilename = generateUserOutputFilename(originalMeta.originalName, targetFormat);

    const now = new Date();
    const expiresAt = new Date(now.getTime() + env.TEMP_FILE_EXPIRATION_MS);

    // 11. Register processed image in registry
    const processedRecord: ProcessedImageMetadata = {
      id: processedId,
      originalImageId: imageId,
      filename: outputFilename,
      fileSize: finalSize,
      width: finalWidth,
      height: finalHeight,
      format: targetFormat,
      mimeType: FORMAT_TO_MIME[targetFormat] || 'application/octet-stream',
      bytesSaved,
      percentageSaved: Math.max(0, percentageSaved),
      processingTimeMs: processingDuration,
      isOriginalRetained,
      note,
      downloadUrl: `${env.API_PREFIX}/images/${processedId}/download`,
      createdAt: now,
      expiresAt
    };

    this.processedRegistry.set(processedId, processedRecord);

    return {
      jobId,
      imageId,
      original: {
        filename: originalMeta.originalName,
        size: originalSize,
        width: originalMeta.width,
        height: originalMeta.height,
        format: originalMeta.format
      },
      optimized: {
        filename: userFilename,
        size: finalSize,
        width: finalWidth,
        height: finalHeight,
        format: targetFormat
      },
      bytesSaved,
      percentageSaved: Math.max(0, percentageSaved),
      processingTimeMs: processingDuration,
      downloadReference: processedId,
      downloadUrl: `${env.API_PREFIX}/images/${processedId}/download`,
      status: 'COMPLETED',
      isOriginalRetained,
      note
    };
  }

  /**
   * Retrieves processed image metadata by processedId
   */
  getProcessedImage(processedId: string): ProcessedImageMetadata | null {
    const meta = this.processedRegistry.get(processedId);
    if (!meta) return null;

    if (new Date() > meta.expiresAt) {
      this.processedRegistry.delete(processedId);
      return null;
    }

    return meta;
  }

  /**
   * Gets absolute filesystem path to processed image
   */
  getProcessedFilePath(processedId: string): string | null {
    const meta = this.getProcessedImage(processedId);
    if (!meta) return null;
    return path.join(storageConfig.processed, meta.filename);
  }

  /**
   * Clean expired entries from memory registry
   */
  cleanExpiredMemoryEntries(): number {
    const now = new Date();
    let cleaned = 0;
    for (const [id, meta] of this.processedRegistry.entries()) {
      if (now > meta.expiresAt) {
        this.processedRegistry.delete(id);
        cleaned++;
      }
    }
    return cleaned;
  }
}

export const compressionService = new CompressionService();
