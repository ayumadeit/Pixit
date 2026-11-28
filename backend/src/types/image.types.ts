export type SupportedFormat = 'jpeg' | 'jpg' | 'png' | 'webp' | 'avif';

export type CompressionPreset = 'BALANCED' | 'HIGH_COMPRESSION' | 'BEST_QUALITY';

export interface ImageMetadata {
  id: string;
  originalName: string;
  storageFilename: string;
  size: number;
  width: number;
  height: number;
  format: SupportedFormat;
  mimeType: string;
  hasAlpha: boolean;
  isAnimated: boolean;
  uploadedAt: Date;
  expiresAt: Date;
}

export interface ImageUploadResponse {
  id: string;
  originalFilename: string;
  fileSize: number;
  width: number;
  height: number;
  format: SupportedFormat;
  mimeType: string;
  uploadStatus: 'SUCCESS' | 'FAILED';
  error?: string;
}

export interface CompressionRequestOptions {
  outputFormat?: SupportedFormat | 'original';
  quality?: number;
  preset?: CompressionPreset;
  width?: number;
  height?: number;
  stripMetadata?: boolean;
  preventEnlargement?: boolean;
}

export interface ProcessedImageMetadata {
  id: string;
  originalImageId: string;
  filename: string;
  fileSize: number;
  width: number;
  height: number;
  format: SupportedFormat;
  mimeType: string;
  bytesSaved: number;
  percentageSaved: number;
  processingTimeMs: number;
  isOriginalRetained: boolean;
  note?: string;
  downloadUrl: string;
  createdAt: Date;
  expiresAt: Date;
}

export interface CompressionResult {
  jobId: string;
  imageId: string;
  original: {
    filename: string;
    size: number;
    width: number;
    height: number;
    format: SupportedFormat;
  };
  optimized: {
    filename: string;
    size: number;
    width: number;
    height: number;
    format: SupportedFormat;
  };
  bytesSaved: number;
  percentageSaved: number;
  processingTimeMs: number;
  downloadReference: string;
  downloadUrl: string;
  status: 'COMPLETED' | 'FAILED';
  isOriginalRetained: boolean;
  note?: string;
  error?: string;
}

export interface BatchCompressionResult {
  totalImages: number;
  successfullyCompressed: number;
  failedImages: number;
  totalOriginalSize: number;
  totalOptimizedSize: number;
  totalBytesSaved: number;
  overallPercentageReduction: number;
  items: CompressionResult[];
}
