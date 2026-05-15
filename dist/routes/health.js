"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.healthRouter = void 0;
const express_1 = require("express");
const prisma_1 = require("../lib/prisma");
const redis_1 = require("../lib/redis");
const router = (0, express_1.Router)();
exports.healthRouter = router;
router.get('/', async (_req, res) => {
    const [dbOk, redisOk] = await Promise.all([
        (0, prisma_1.checkDatabaseConnection)(),
        (0, redis_1.checkRedisConnection)(),
    ]);
    const checks = {
        database: dbOk ? 'ok' : 'error',
        redis: redisOk ? 'ok' : 'error',
    };
    const status = checks.database === 'ok' && checks.redis === 'ok'
        ? 'ok'
        : 'degraded';
    const result = {
        status,
        timestamp: new Date().toISOString(),
        version: '1.0.0',
        checks,
    };
    const httpStatus = status === 'ok' ? 200 : 503;
    res.status(httpStatus).json(result);
});
//# sourceMappingURL=health.js.map