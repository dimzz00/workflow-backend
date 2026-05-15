"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.STEP_QUEUE_NAME = exports.EXECUTION_QUEUE_NAME = exports.DEFAULT_WORKFLOW_CONFIG = void 0;
exports.DEFAULT_WORKFLOW_CONFIG = {
    timeout: 300_000,
    retries: 3,
    retryDelay: 1_000,
    concurrency: 1,
};
exports.EXECUTION_QUEUE_NAME = 'workflow-executions';
exports.STEP_QUEUE_NAME = 'workflow-steps';
//# sourceMappingURL=types.js.map