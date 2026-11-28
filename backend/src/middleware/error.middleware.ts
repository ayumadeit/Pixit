import { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { env } from '../config/env.js';

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // Multer errors
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({
        success: false,
        error: {
          code: 'FILE_TOO_LARGE',
          message: `File exceeds maximum allowed size of ${env.MAX_FILE_SIZE_BYTES / (1024 * 1024)} MB.`
        }
      });
      return;
    }

    if (err.code === 'LIMIT_FILE_COUNT') {
      res.status(400).json({
        success: false,
        error: {
          code: 'TOO_MANY_FILES',
          message: `Exceeded maximum upload limit of ${env.MAX_FILES_PER_REQUEST} files per request.`
        }
      });
      return;
    }

    res.status(400).json({
      success: false,
      error: {
        code: 'UPLOAD_ERROR',
        message: err.message
      }
    });
    return;
  }

  // Zod validation errors
  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: firstIssue ? `${firstIssue.path.join('.')}: ${firstIssue.message}` : 'Invalid input parameters.'
      }
    });
    return;
  }

  // Custom application errors (e.g. "IMAGE_NOT_FOUND: ...")
  const message = err.message || 'Internal server error';
  const match = message.match(/^([A-Z_]+):\s*(.+)$/);

  if (match) {
    const code = match[1];
    const cleanMsg = match[2];

    let statusCode = 400;
    if (code.includes('NOT_FOUND')) statusCode = 404;
    else if (code.includes('UNSUPPORTED') || code.includes('INVALID')) statusCode = 422;
    else if (code.includes('STORAGE')) statusCode = 500;

    res.status(statusCode).json({
      success: false,
      error: {
        code,
        message: cleanMsg
      }
    });
    return;
  }

  // Generic 500 fallback: never leak internal stack or paths
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred while processing your request.'
    }
  });
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `The requested endpoint "${req.method} ${req.originalUrl}" was not found.`
    }
  });
}
