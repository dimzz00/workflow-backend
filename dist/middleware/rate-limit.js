"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rateLimit = rateLimit;
const config_1 = require("../config");
const errors_1 = require("../shared/errors");
const store = new Map();
const CLEANUP_INTERVAL = 60_000;
setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store.entries()) {
        if (entry.resetAt <= now) {
            store.delete(key);
        }
    }
}, CLEANUP_INTERVAL);
function rateLimit(req, _res, next) {
    const key = `${req.context.tenantId || 'anonymous'}:${req.ip}`;
    const now = Date.now();
    const entry = store.get(key);
    if (!entry || entry.resetAt <= now) {
        store.set(key, { count: 1, resetAt: now + config_1.env.RATE_LIMIT_WINDOW_MS });
        next();
        return;
    }
    if (entry.count >= config_1.env.RATE_LIMIT_MAX) {
        next(new errors_1.RateLimitError());
        return;
    }
    entry.count++;
    next();
}
//# sourceMappingURL=rate-limit.js.map