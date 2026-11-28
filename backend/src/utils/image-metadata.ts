import fs from 'fs/promises';
import sharp from 'sharp';
import { SupportedFormat } from '../types/image.types.js';

export interface ValidatedImageInfo {
  format: SupportedFormat;
  mimeType: string;
  width: number;
  height: number;
  size: number;
  hasAlpha: boolean;
  isAnimated: boolean;
  pages?: number;
}

/**
 * Validates file signature (magic bytes) to ensure file content matches real image types
 */
export async function validateImageSignature(filePath: string): Promise<SupportedFormat | null> {
  const handle = await fs.open(filePath, 'r');
  const buffer = Buffer.alloc(64);
  const { bytesRead } = await handle.read(buffer, 0, 64, 0);
  await handle.close();

  if (bytesRead < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }

  // WebP: RIFF....WEBP
  if (
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'webp';
  }

  // AVIF: ISOBMFF box with 'ftyp' at bytes 4-8 and brand containing avif/avis/mif1
  const boxType = buffer.toString('ascii', 4, 8);
  const brands = buffer.toString('ascii', 8, bytesRead);
  if (
    boxType === 'ftyp' &&
    (brands.includes('avif') ||
      brands.includes('avis') ||
      brands.includes('mif1') ||
      brands.includes('msf1') ||
      brands.includes('miaf'))
  ) {
    return 'avif';
  }

  return null;
}

/**
 * Parses and validates full image metadata via Sharp
 */
export async function inspectImageFile(filePath: string): Promise<ValidatedImageInfo> {
  const detectedFormat = await validateImageSignature(filePath);
  if (!detectedFormat) {
    throw new Error('INVALID_SIGNATURE: File content does not match supported image format signatures.');
  }

  const stat = await fs.stat(filePath);
  if (stat.size === 0) {
    throw new Error('CORRUPTED_FILE: Uploaded file is empty.');
  }

  let metadata: sharp.Metadata;
  try {
    const fileBuffer = await fs.readFile(filePath);
    metadata = await sharp(fileBuffer, { failOnError: true }).metadata();
  } catch (err: any) {
    throw new Error(`CORRUPTED_FILE: Sharp failed to decode image: ${err.message}`);
  }

  if (!metadata.width || !metadata.height) {
    throw new Error('INVALID_DIMENSIONS: Could not extract valid image dimensions.');
  }

  const isAnimated = Boolean(metadata.pages && metadata.pages > 1);

  if (isAnimated) {
    throw new Error('ANIMATED_IMAGE_UNSUPPORTED: Pixit is designed for static image compression. Multi-frame animated images are not supported.');
  }

  let format: SupportedFormat = detectedFormat;
  if (metadata.format === 'jpg' || metadata.format === 'jpeg') {
    format = 'jpeg';
  } else if (metadata.format === 'png') {
    format = 'png';
  } else if (metadata.format === 'webp') {
    format = 'webp';
  } else if (metadata.format === 'avif' || metadata.format === 'heif') {
    format = 'avif';
  }

  if (!['jpeg', 'png', 'webp', 'avif'].includes(format)) {
    throw new Error(`UNSUPPORTED_FORMAT: Decoded format "${format}" is not supported.`);
  }

  const mimeMap: Record<SupportedFormat, string> = {
    jpeg: 'image/jpeg',
    jpg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    avif: 'image/avif'
  };

  return {
    format,
    mimeType: mimeMap[format] || 'application/octet-stream',
    width: metadata.width,
    height: metadata.height,
    size: stat.size,
    hasAlpha: Boolean(metadata.hasAlpha),
    isAnimated: false,
    pages: metadata.pages || 1
  };
}
