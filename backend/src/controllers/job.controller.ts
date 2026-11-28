import { NextFunction, Request, Response } from 'express';
import { jobService } from '../services/job.service.js';

export function getJobStatusController(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const jobIdParam = req.params.jobId;
    const jobId = Array.isArray(jobIdParam) ? jobIdParam[0] : jobIdParam;
    if (!jobId) {
      res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_JOB_ID',
          message: 'Job ID parameter is required.'
        }
      });
      return;
    }

    const job = jobService.getJob(jobId);
    if (!job) {
      res.status(404).json({
        success: false,
        error: {
          code: 'JOB_NOT_FOUND',
          message: `No active or recent job found with ID "${jobId}".`
        }
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        jobId: job.jobId,
        type: job.type,
        status: job.status,
        progress: job.progress,
        startTime: job.startTime,
        completionTime: job.completionTime || null,
        error: job.error || null,
        downloadReference: job.downloadReference || null,
        result: job.result || null
      }
    });
  } catch (error) {
    next(error);
  }
}
