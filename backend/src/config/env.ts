import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

// Load .env file from root or backend directory
dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(5000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  API_PREFIX: z.string().default('/api/v1'),
  
  // Security
  CORS_ORIGIN: z.string().default('*'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(15 * 60 * 1000), // 15 mins
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().default(500),

  // Upload limits
  MAX_FILE_SIZE_BYTES: z.coerce.number().default(50 * 1024 * 1024), // 50MB
  MAX_FILES_PER_REQUEST: z.coerce.number().default(20),

  // Storage
  STORAGE_ROOT: z.string().default(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME ? '/tmp/storage' : './storage'),
  TEMP_FILE_EXPIRATION_MS: z.coerce.number().default(60 * 60 * 1000), // 1 hour
  CLEANUP_INTERVAL_MS: z.coerce.number().default(10 * 60 * 1000), // 10 mins

  // Processing limits
  BATCH_CONCURRENCY: z.coerce.number().default(4),
  MAX_IMAGE_DIMENSION: z.coerce.number().default(16384),
  DEFAULT_QUALITY: z.coerce.number().min(1).max(100).default(75),

  // Logging
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info')
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error('Invalid environment variables:', parsedEnv.error.format());
  process.exit(1);
}

export const env = parsedEnv.data;

export const storageConfig = {
  root: path.resolve(process.cwd(), env.STORAGE_ROOT),
  originals: path.resolve(process.cwd(), env.STORAGE_ROOT, 'originals'),
  processed: path.resolve(process.cwd(), env.STORAGE_ROOT, 'processed'),
  archives: path.resolve(process.cwd(), env.STORAGE_ROOT, 'archives')
};
