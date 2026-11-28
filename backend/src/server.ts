import { createApp, logger } from './app.js';
import { env } from './config/env.js';
import { startPeriodicCleanup, stopPeriodicCleanup } from './utils/cleanup.js';
import { ensureStorageDirectories } from './utils/file-utils.js';

async function bootstrap(): Promise<void> {
  try {
    // 1. Ensure storage folders exist
    await ensureStorageDirectories();

    // 2. Start background cleanup routine
    startPeriodicCleanup();

    // 3. Create Express app
    const app = createApp();

    const server = app.listen(env.PORT, () => {
      logger.info(`✨ PIXIT Backend running on http://localhost:${env.PORT}`);
      logger.info(`🚀 API base: http://localhost:${env.PORT}${env.API_PREFIX}`);
      logger.info(`📸 Ready to optimize images. Less weight. More pixels.`);
    });

    const shutdown = async (signal: string) => {
      logger.info(`${signal} received. Gracefully shutting down...`);
      stopPeriodicCleanup();
      server.close(() => {
        logger.info('Server closed. Exiting process.');
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    logger.error({ err: error }, 'Failed to start PIXIT backend');
    process.exit(1);
  }
}

bootstrap();
