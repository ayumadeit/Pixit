import fs from 'fs/promises';
import path from 'path';
import { env, storageConfig } from '../config/env.js';
import { safeUnlink } from './file-utils.js';

let cleanupTimer: NodeJS.Timeout | null = null;

/**
 * Scans a directory and deletes files older than maxAgeMs
 */
async function cleanDirectory(directory: string, maxAgeMs: number): Promise<number> {
  let count = 0;
  try {
    const entries = await fs.readdir(directory, { withFileTypes: true });
    const now = Date.now();

    for (const entry of entries) {
      if (entry.name === '.gitkeep') continue;
      const fullPath = path.join(directory, entry.name);

      try {
        const stat = await fs.stat(fullPath);
        if (entry.isFile()) {
          const age = now - stat.mtimeMs;
          if (age > maxAgeMs) {
            await safeUnlink(fullPath);
            count++;
          }
        }
      } catch {
        // Skip individual errors
      }
    }
  } catch {
    // Ignore missing directory
  }
  return count;
}

/**
 * Runs a full cleanup cycle across originals, processed, and archive folders
 */
export async function runStorageCleanup(): Promise<{ deleted: number }> {
  const maxAge = env.TEMP_FILE_EXPIRATION_MS;
  const deletedOriginals = await cleanDirectory(storageConfig.originals, maxAge);
  const deletedProcessed = await cleanDirectory(storageConfig.processed, maxAge);
  const deletedArchives = await cleanDirectory(storageConfig.archives, maxAge);

  const total = deletedOriginals + deletedProcessed + deletedArchives;
  return { deleted: total };
}

/**
 * Starts periodic cleanup timer
 */
export function startPeriodicCleanup(): void {
  if (cleanupTimer) return;
  cleanupTimer = setInterval(async () => {
    try {
      await runStorageCleanup();
    } catch {
      // Background cleanup error ignored
    }
  }, env.CLEANUP_INTERVAL_MS);
}

/**
 * Stops periodic cleanup timer
 */
export function stopPeriodicCleanup(): void {
  if (cleanupTimer) {
    clearInterval(cleanupTimer);
    cleanupTimer = null;
  }
}
