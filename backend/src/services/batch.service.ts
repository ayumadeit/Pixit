import { env } from '../config/env.js';
import {
  BatchCompressionResult,
  CompressionRequestOptions,
  CompressionResult
} from '../types/image.types.js';
import { compressionService } from './compression.service.js';
import { imageUploadService } from './image-upload.service.js';

interface BatchItemTask {
  imageId: string;
  options: CompressionRequestOptions;
}

class BatchService {
  /**
   * Run tasks with controlled concurrency limit
   */
  private async runWithConcurrency<T, R>(
    items: T[],
    concurrency: number,
    worker: (item: T, index: number) => Promise<R>
  ): Promise<R[]> {
    const results: R[] = new Array(items.length);
    let currentIndex = 0;

    const executeNext = async (): Promise<void> => {
      while (currentIndex < items.length) {
        const index = currentIndex++;
        results[index] = await worker(items[index], index);
      }
    };

    const workers = Array.from(
      { length: Math.min(concurrency, items.length) },
      () => executeNext()
    );

    await Promise.all(workers);
    return results;
  }

  /**
   * Process a batch of images
   */
  async processBatch(tasks: BatchItemTask[]): Promise<BatchCompressionResult> {
    const concurrency = env.BATCH_CONCURRENCY || 4;

    const results = await this.runWithConcurrency<BatchItemTask, CompressionResult>(
      tasks,
      concurrency,
      async (task) => {
        try {
          return await compressionService.compressImage(task.imageId, task.options);
        } catch (error: any) {
          const originalMeta = imageUploadService.getImageMetadata(task.imageId);
          return {
            jobId: 'failed-job',
            imageId: task.imageId,
            original: {
              filename: originalMeta?.originalName || 'unknown',
              size: originalMeta?.size || 0,
              width: originalMeta?.width || 0,
              height: originalMeta?.height || 0,
              format: originalMeta?.format || 'jpeg'
            },
            optimized: {
              filename: 'unknown',
              size: 0,
              width: 0,
              height: 0,
              format: (task.options.outputFormat === 'original'
                ? originalMeta?.format
                : task.options.outputFormat) || 'jpeg'
            },
            bytesSaved: 0,
            percentageSaved: 0,
            processingTimeMs: 0,
            downloadReference: '',
            downloadUrl: '',
            status: 'FAILED',
            isOriginalRetained: false,
            error: error.message || 'Image compression failed'
          };
        }
      }
    );

    let successfullyCompressed = 0;
    let failedImages = 0;
    let totalOriginalSize = 0;
    let totalOptimizedSize = 0;

    for (const res of results) {
      if (res.status === 'COMPLETED') {
        successfullyCompressed++;
        totalOriginalSize += res.original.size;
        totalOptimizedSize += res.optimized.size;
      } else {
        failedImages++;
      }
    }

    const totalBytesSaved = Math.max(0, totalOriginalSize - totalOptimizedSize);
    const overallPercentageReduction =
      totalOriginalSize > 0
        ? Number((((totalOriginalSize - totalOptimizedSize) / totalOriginalSize) * 100).toFixed(2))
        : 0;

    return {
      totalImages: tasks.length,
      successfullyCompressed,
      failedImages,
      totalOriginalSize,
      totalOptimizedSize,
      totalBytesSaved,
      overallPercentageReduction: Math.max(0, overallPercentageReduction),
      items: results
    };
  }
}

export const batchService = new BatchService();
