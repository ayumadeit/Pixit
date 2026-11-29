import fsSync from 'fs';
import fs from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { storageConfig } from '../config/env.js';
import { SupportedFormat } from '../types/image.types.js';

export const MIME_MAP: Record<string, SupportedFormat> = {
  'image/jpeg': 'jpeg',
  'image/jpg': 'jpeg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif'
};

export const EXT_MAP: Record<SupportedFormat, string> = {
  jpeg: '.jpg',
  jpg: '.jpg',
  png: '.png',
  webp: '.webp',
  avif: '.avif'
};

export const FORMAT_TO_MIME: Record<SupportedFormat, string> = {
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  avif: 'image/avif'
};

/**
 * Ensures storage directories exist synchronously
 */
export function ensureStorageDirectoriesSync(): void {
  try {
    fsSync.mkdirSync(storageConfig.originals, { recursive: true });
    fsSync.mkdirSync(storageConfig.processed, { recursive: true });
    fsSync.mkdirSync(storageConfig.archives, { recursive: true });
  } catch (_) {}
}

/**
 * Ensures storage directories exist
 */
export async function ensureStorageDirectories(): Promise<void> {
  await fs.mkdir(storageConfig.originals, { recursive: true });
  await fs.mkdir(storageConfig.processed, { recursive: true });
  await fs.mkdir(storageConfig.archives, { recursive: true });
}

/**
 * Validates path is strictly within base directory (prevents path traversal)
 */
export function isPathSafe(baseDir: string, targetPath: string): boolean {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  const relative = path.relative(resolvedBase, resolvedTarget);
  return !relative.startsWith('..') && !path.isAbsolute(relative);
}

/**
 * Generates an internal unique filename
 */
export function generateStorageFilename(id: string, format: SupportedFormat): string {
  const ext = EXT_MAP[format] || `.${format}`;
  return `${id}${ext}`;
}

/**
 * Strips dangerous characters from user filenames
 */
export function sanitizeFilename(filename: string): string {
  return filename
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/^\.+/, '')
    .slice(0, 200);
}

/**
 * Generates an output filename for the user, appending -pixit
 */
export function generateUserOutputFilename(
  originalFilename: string,
  targetFormat: SupportedFormat
): string {
  const parsed = path.parse(originalFilename);
  const cleanBase = sanitizeFilename(parsed.name || 'image');
  const targetExt = EXT_MAP[targetFormat] || `.${targetFormat}`;
  return `${cleanBase}-pixit${targetExt}`;
}

/**
 * Safely removes a file if it exists
 */
export async function safeUnlink(filePath: string): Promise<void> {
  try {
    await fs.unlink(filePath);
  } catch (error: any) {
    if (error.code !== 'ENOENT') {
      // Ignore if already deleted
    }
  }
}
