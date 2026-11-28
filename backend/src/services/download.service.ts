import archiver from 'archiver';
import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { storageConfig } from '../config/env.js';
import { generateUserOutputFilename, safeUnlink, sanitizeFilename } from '../utils/file-utils.js';
import { compressionService } from './compression.service.js';
import { imageUploadService } from './image-upload.service.js';

class DownloadService {
  /**
   * Retrieves file path and safe download headers for a single processed image
   */
  async getSingleDownload(processedId: string): Promise<{
    filePath: string;
    downloadFilename: string;
    mimeType: string;
    fileSize: number;
  }> {
    const meta = compressionService.getProcessedImage(processedId);
    if (!meta) {
      throw new Error(`DOWNLOAD_NOT_FOUND: The requested image with ID "${processedId}" does not exist or has expired.`);
    }

    const filePath = compressionService.getProcessedFilePath(processedId);
    if (!filePath) {
      throw new Error(`STORAGE_ERROR: The file for image "${processedId}" cannot be located.`);
    }

    try {
      const stat = await fsp.stat(filePath);
      const originalMeta = imageUploadService.getImageMetadata(meta.originalImageId);
      const userFilename = generateUserOutputFilename(
        originalMeta?.originalName || 'image',
        meta.format
      );

      return {
        filePath,
        downloadFilename: userFilename,
        mimeType: meta.mimeType,
        fileSize: stat.size
      };
    } catch {
      throw new Error(`FILE_NOT_FOUND: Temporary processed image is no longer available on disk.`);
    }
  }

  /**
   * Creates a ZIP archive for a list of processed image IDs and returns its filepath
   */
  async createZipArchive(
    imageIds: string[],
    archiveName: string = 'pixit-images.zip'
  ): Promise<{ archivePath: string; filename: string; size: number }> {
    const archiveId = uuidv4();
    const cleanArchiveName = sanitizeFilename(archiveName) || 'pixit-images.zip';
    const finalArchiveName = cleanArchiveName.endsWith('.zip')
      ? cleanArchiveName
      : `${cleanArchiveName}.zip`;

    const archivePath = path.join(storageConfig.archives, `${archiveId}.zip`);
    const output = fs.createWriteStream(archivePath);
    const archive = archiver('zip', { zlib: { level: 6 } });

    await new Promise<void>((resolve, reject) => {
      output.on('close', resolve);
      output.on('error', reject);
      archive.on('error', reject);

      archive.pipe(output);

      const usedNames = new Set<string>();

      for (const id of imageIds) {
        const meta = compressionService.getProcessedImage(id);
        if (!meta) continue;

        const filePath = compressionService.getProcessedFilePath(id);
        if (!filePath) continue;

        const originalMeta = imageUploadService.getImageMetadata(meta.originalImageId);
        let filename = generateUserOutputFilename(
          originalMeta?.originalName || 'image',
          meta.format
        );

        // Deduplicate filename if necessary
        if (usedNames.has(filename)) {
          const parsed = path.parse(filename);
          let counter = 1;
          while (usedNames.has(`${parsed.name}-${counter}${parsed.ext}`)) {
            counter++;
          }
          filename = `${parsed.name}-${counter}${parsed.ext}`;
        }
        usedNames.add(filename);

        archive.file(filePath, { name: filename });
      }

      archive.finalize();
    });

    const stat = await fsp.stat(archivePath);
    return {
      archivePath,
      filename: finalArchiveName,
      size: stat.size
    };
  }
}

export const downloadService = new DownloadService();
