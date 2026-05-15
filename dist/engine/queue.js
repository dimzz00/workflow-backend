"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.executionQueueEvents = exports.stepQueueEvents = exports.executionQueue = exports.stepQueue = void 0;
exports.closeQueues = closeQueues;
const bullmq_1 = require("bullmq");
const ioredis_1 = __importDefault(require("ioredis"));
const config_1 = require("../config");
const types_1 = require("./types");
const createConnection = () => new ioredis_1.default(config_1.env.REDIS_URL, {
    maxRetriesPerRequest: null,
    enableOfflineQueue: false,
});
exports.stepQueue = new bullmq_1.Queue(types_1.STEP_QUEUE_NAME, {
    connection: createConnection(),
    defaultJobOptions: {
        removeOnComplete: {
            age: 24 * 60 * 60,
            count: 1000,
        },
        removeOnFail: {
            age: 7 * 24 * 60 * 60,
            count: 5000,
        },
    },
});
exports.executionQueue = new bullmq_1.Queue(types_1.EXECUTION_QUEUE_NAME, {
    connection: createConnection(),
    defaultJobOptions: {
        removeOnComplete: {
            age: 7 * 24 * 60 * 60,
        },
        removeOnFail: {
            age: 30 * 24 * 60 * 60,
        },
    },
});
exports.stepQueueEvents = new bullmq_1.QueueEvents(types_1.STEP_QUEUE_NAME, {
    connection: createConnection(),
});
exports.executionQueueEvents = new bullmq_1.QueueEvents(types_1.EXECUTION_QUEUE_NAME, {
    connection: createConnection(),
});
async function closeQueues() {
    await Promise.all([
        exports.stepQueue.close(),
        exports.executionQueue.close(),
        exports.stepQueueEvents.close(),
        exports.executionQueueEvents.close(),
    ]);
}
//# sourceMappingURL=queue.js.map