import { env } from '../config/env.js';
import { JobRecord, JobStatus } from '../types/job.types.js';

class JobService {
  private jobs = new Map<string, JobRecord>();

  createJob(jobId: string, type: 'single' | 'batch', totalItems: number = 1): JobRecord {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + env.TEMP_FILE_EXPIRATION_MS);

    const record: JobRecord = {
      jobId,
      type,
      status: 'PROCESSING',
      progress: {
        total: totalItems,
        processed: 0,
        failed: 0
      },
      startTime: now,
      expiresAt
    };

    this.jobs.set(jobId, record);
    return record;
  }

  updateProgress(jobId: string, processed: number, failed: number = 0): void {
    const job = this.jobs.get(jobId);
    if (!job) return;

    job.progress.processed = processed;
    job.progress.failed = failed;
  }

  completeJob(jobId: string, result: any, downloadRef?: string): void {
    const job = this.jobs.get(jobId);
    if (!job) return;

    job.status = 'COMPLETED';
    job.completionTime = new Date();
    job.result = result;
    job.downloadReference = downloadRef;
  }

  failJob(jobId: string, code: string, message: string): void {
    const job = this.jobs.get(jobId);
    if (!job) return;

    job.status = 'FAILED';
    job.completionTime = new Date();
    job.error = { code, message };
  }

  getJob(jobId: string): JobRecord | null {
    const job = this.jobs.get(jobId);
    if (!job) return null;

    if (new Date() > job.expiresAt) {
      job.status = 'EXPIRED';
    }

    return job;
  }

  cleanExpiredJobs(): number {
    const now = new Date();
    let cleaned = 0;
    for (const [id, job] of this.jobs.entries()) {
      if (now > job.expiresAt) {
        this.jobs.delete(id);
        cleaned++;
      }
    }
    return cleaned;
  }
}

export const jobService = new JobService();
