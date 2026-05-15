import http from 'http';
import { app } from './app';
import { env } from './config';
import { logger } from './shared/logger';
import { setupGraphQL } from './graphql';
import { authRepository } from './modules/auth/auth.repository';

async function main(): Promise<void> {
  const httpServer = http.createServer(app);

  await setupGraphQL(app, httpServer);

  authRepository.pruneExpiredTokens().then((count) => {
    if (count > 0) {
      logger.info({ count }, 'Pruned expired refresh tokens');
    }
  }).catch(() => {});

  httpServer.listen(env.PORT, () => {
    logger.info(
      { port: env.PORT, environment: env.NODE_ENV },
      'FlowForge backend server started',
    );
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Shutdown signal received');
    httpServer.close(() => {
      logger.info('Server closed');
      process.exit(0);
    });

    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  process.on('unhandledRejection', (reason) => {
    logger.error({ err: reason }, 'Unhandled rejection');
  });

  process.on('uncaughtException', (error) => {
    logger.error({ err: error }, 'Uncaught exception');
    process.exit(1);
  });
}

main().catch((error) => {
  logger.error({ err: error }, 'Failed to start server');
  process.exit(1);
});
