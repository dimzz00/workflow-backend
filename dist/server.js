"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("./app");
const config_1 = require("./config");
const logger_1 = require("./shared/logger");
async function main() {
    const server = app_1.app.listen(config_1.env.PORT, () => {
        logger_1.logger.info({ port: config_1.env.PORT, environment: config_1.env.NODE_ENV }, 'FlowForge backend server started');
    });
    const shutdown = async (signal) => {
        logger_1.logger.info({ signal }, 'Shutdown signal received');
        server.close(() => {
            logger_1.logger.info('Server closed');
            process.exit(0);
        });
        setTimeout(() => {
            logger_1.logger.error('Forced shutdown after timeout');
            process.exit(1);
        }, 10000);
    };
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('unhandledRejection', (reason) => {
        logger_1.logger.error({ err: reason }, 'Unhandled rejection');
    });
    process.on('uncaughtException', (error) => {
        logger_1.logger.error({ err: error }, 'Uncaught exception');
        process.exit(1);
    });
}
main().catch((error) => {
    logger_1.logger.error({ err: error }, 'Failed to start server');
    process.exit(1);
});
//# sourceMappingURL=server.js.map