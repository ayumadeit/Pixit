import fs from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { env, storageConfig } from '../config/env.js';
import { ImageMetadata, ImageUploadResponse } from '../types/image.types.js';
import { generateStorageFilename, safeUnlink, sanitizeFilename } from '../utils/file-utils.js';
import { inspectImageFile } from '../utils/image-metadata.js';

class ImageUploadService {
  private originalsRegistry = new Map<string, ImageMetadata>();

  /**
   * Process and validate an uploaded file from Multer
   */
  async processUploadedFile(file: Express.Multer.File): Promise<ImageUploadResponse> {
    const id = uuidv4();
    const tempPath = file.path;

    try {
      if ((file as any).filterError) {
        throw new Error((file as any).filterError);
      }

      // 1. Inspect and validate image contents (magic bytes + sharp metadata)
      const imageInfo = await inspectImageFile(tempPath);

      // 2. Generate safe storage filename and destination path
      const storageFilename = generateStorageFilename(id, imageInfo.format);
      const destinationPath = path.join(storageConfig.originals, storageFilename);

      // 3. Move file to originals storage
      await fs.copyFile(tempPath, destinationPath);
      await safeUnlink(tempPath);

      // 4. Create metadata entry
      const now = new Date();
      const expiresAt = new Date(now.getTime() + env.TEMP_FILE_EXPIRATION_MS);

      const metadata: ImageMetadata = {
        id,
        originalName: sanitizeFilename(file.originalname) || `image-${id}`,
        storageFilename,
        size: imageInfo.size,
        width: imageInfo.width,
        height: imageInfo.height,
        format: imageInfo.format,
        mimeType: imageInfo.mimeType,
        hasAlpha: imageInfo.hasAlpha,
        isAnimated: imageInfo.isAnimated,
        uploadedAt: now,
        expiresAt
      };

      this.originalsRegistry.set(id, metadata);

      return {
        id,
        originalFilename: metadata.originalName,
        fileSize: metadata.size,
        width: metadata.width,
        height: metadata.height,
        format: metadata.format,
        mimeType: metadata.mimeType,
        uploadStatus: 'SUCCESS'
      };
    } catch (error: any) {
      // Clean up uploaded file if validation failed
      await safeUnlink(tempPath);

      return {
        id,
        originalFilename: sanitizeFilename(file.originalname),
        fileSize: file.size,
        width: 0,
        height: 0,
        format: 'jpeg',
        mimeType: file.mimetype,
        uploadStatus: 'FAILED',
        error: error.message || 'Image validation failed'
      };
    }
  }

  /**
   * Retrieves image metadata by ID
   */
  getImageMetadata(id: string): ImageMetadata | null {
    const meta = this.originalsRegistry.get(id);
    if (!meta) return null;

    if (new Date() > meta.expiresAt) {
      this.originalsRegistry.delete(id);
      return null;
    }

    return meta;
  }

  /**
   * Gets absolute filesystem path to original image
   */
  getOriginalFilePath(id: string): string | null {
    const meta = this.getImageMetadata(id);
    if (!meta) return null;
    return path.join(storageConfig.originals, meta.storageFilename);
  }

  /**
   * Delete original image and metadata
   */
  async deleteOriginal(id: string): Promise<boolean> {
    const meta = this.originalsRegistry.get(id);
    if (!meta) return false;

    const filePath = path.join(storageConfig.originals, meta.storageFilename);
    await safeUnlink(filePath);
    this.originalsRegistry.delete(id);
    return true;
  }

  /**
   * Clean expired entries from memory registry
   */
  cleanExpiredMemoryEntries(): number {
    const now = new Date();
    let cleaned = 0;
    for (const [id, meta] of this.originalsRegistry.entries()) {
      if (now > meta.expiresAt) {
        this.originalsRegistry.delete(id);
        cleaned++;
      }
    }
    return cleaned;
  }
}

export const imageUploadService = new ImageUploadService();
