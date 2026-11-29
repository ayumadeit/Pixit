import cors from 'cors';
import express, { Express } from 'express';
import fs from 'fs';
import helmet from 'helmet';
import path from 'path';
import { pino } from 'pino';
import { corsConfig } from './config/cors.js';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import { apiRateLimiter } from './middleware/rate-limit.middleware.js';
import { imageRoutes } from './routes/image.routes.js';
import { jobRoutes } from './routes/job.routes.js';
import { ensureStorageDirectoriesSync } from './utils/file-utils.js';

export const logger = pino({
  level: env.LOG_LEVEL,
  transport:
    env.NODE_ENV === 'development'
      ? {
          target: 'pino-pretty',
          options: { colorize: true }
        }
      : undefined
});

export function createApp(): Express {
  // Ensure writable storage directories exist (e.g. /tmp/storage on Vercel)
  ensureStorageDirectoriesSync();

  const app = express();

  // Security Headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false // Allow inline scripts in index.html when served
    })
  );

  // CORS
  app.use(cors(corsConfig));

  // Body Parsing
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Serve existing frontend if running combined or on Vercel
  const staticRoots = [
    process.cwd(),
    path.join(process.cwd(), 'public'),
    path.resolve(process.cwd(), '..'),
    path.resolve(process.cwd(), '..', 'public')
  ];

  for (const root of staticRoots) {
    try {
      if (fs.existsSync(root)) {
        app.use(express.static(root, { index: 'index.html' }));
      }
    } catch (_) {}
  }

  // Explicit root handler for single-page application
  app.get(['/', '/index.html'], (req, res, next) => {
    const candidates = [
      path.join(process.cwd(), 'public', 'index.html'),
      path.join(process.cwd(), 'index.html'),
      path.resolve(process.cwd(), '..', 'public', 'index.html'),
      path.resolve(process.cwd(), '..', 'index.html')
    ];
    for (const p of candidates) {
      if (fs.existsSync(p)) {
        return res.sendFile(path.resolve(p));
      }
    }
    next();
  });

  // Health check endpoint
  app.get('/health', (req, res) => {
    res.status(200).json({
      status: 'UP',
      service: 'PIXIT Backend API',
      timestamp: new Date().toISOString()
    });
  });

  app.get(`${env.API_PREFIX}/health`, (req, res) => {
    res.status(200).json({
      status: 'UP',
      service: 'PIXIT Backend API',
      version: '1.0.0',
      timestamp: new Date().toISOString()
    });
  });

  // Apply rate limiter to API routes
  app.use(env.API_PREFIX, apiRateLimiter);

  // Mount API Routes
  app.use(`${env.API_PREFIX}/images`, imageRoutes);
  app.use(`${env.API_PREFIX}/jobs`, jobRoutes);

  // 404 handler
  app.use(notFoundHandler);

  // Centralized Error handler
  app.use(errorHandler);

  return app;
}

const defaultApp = createApp();
export default defaultApp;

// Compatibility for Vercel Serverless Function loader
if (typeof module !== 'undefined' && module.exports) {
  module.exports = defaultApp;
  (module.exports as any).default = defaultApp;
}


