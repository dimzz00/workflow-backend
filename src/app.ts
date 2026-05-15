import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config';
import { requestContext, errorHandler, rateLimit } from './middleware';
import { healthRouter } from './routes/health';
import { authRouter } from './modules/auth/auth.routes';
import { tenantRouter } from './modules/tenant/tenant.routes';
import { workflowRouter } from './modules/workflow/workflow.routes';
import { executionRouter } from './modules/execution/execution.routes';
import { apiKeyRouter } from './modules/api-key/api-key.routes';
import { metricsRouter } from './modules/metrics/metrics.routes';
import { aiRouter } from './modules/ai/ai.routes';
import { workflowOrchestrator } from './engine/orchestrator';

const app = express();

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(requestContext);

app.use('/api/v1', (req, res, next) => {
  if (req.path === '/health' || req.path.startsWith('/health/')) {
    next();
    return;
  }
  void rateLimit(req, res, next);
});

app.use('/api/v1/health', healthRouter);
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/tenants', tenantRouter);
app.use('/api/v1/workflows', workflowRouter);
app.use('/api/v1/executions', executionRouter);
app.use('/api/v1/api-keys', apiKeyRouter);
app.use('/api/v1/metrics', metricsRouter);
app.use('/api/v1/ai', aiRouter);

app.use(errorHandler);

if (process.env.NODE_ENV !== 'test') {
  workflowOrchestrator.initialize().catch((err) => {
    console.error('Failed to initialize workflow orchestrator:', err);
  });
}

export { app };
