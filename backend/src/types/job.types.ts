import { CompressionResult, BatchCompressionResult } from './image.types.js';

export type JobStatus = 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'EXPIRED';

export interface JobRecord {
  jobId: string;
  type: 'single' | 'batch';
  status: JobStatus;
  progress: {
    total: number;
    processed: number;
    failed: number;
  };
  startTime: Date;
  completionTime?: Date;
  error?: {
    code: string;
    message: string;
  };
  result?: CompressionResult | BatchCompressionResult;
  downloadReference?: string;
  expiresAt: Date;
}
