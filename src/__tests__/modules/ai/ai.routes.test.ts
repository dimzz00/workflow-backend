import { describe, it, expect, vi, beforeEach } from 'vitest';
import express from 'express';
import request from 'supertest';

// Mock authenticate middleware to pass through
vi.mock('../../../middleware', () => ({
  authenticate: (_req: any, _res: any, next: any) => next(),
}));

// Mock the AI service
vi.mock('../../../modules/ai/ai.service', () => ({
  aiService: {
    generateWorkflow: vi.fn(),
    suggestSteps: vi.fn(),
    isConfigured: vi.fn(),
  },
}));

import { aiRouter } from '../../../modules/ai/ai.routes';
import { aiService } from '../../../modules/ai/ai.service';
import { ZodError } from 'zod';

const app = express();
app.use(express.json());
app.use('/ai', aiRouter);

// Error handler that mirrors how the real app handles Zod errors
app.use((err: any, _req: any, res: any, _next: any) => {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: 'Validation failed', issues: err.issues });
  }
  res.status(err.statusCode || 500).json({ error: err.message || 'Internal Server Error' });
});

describe('AI Routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('POST /ai/generate-workflow', () => {
    it('returns 200 with generated workflow', async () => {
      const mockResult = {
        name: 'Test Workflow',
        description: 'A test workflow',
        steps: [
          { type: 'trigger', label: 'Start', config: { triggerType: 'manual' }, dependencies: [] },
          { type: 'action', label: 'Complete', config: { actionType: 'log' }, dependencies: ['step1'] },
        ],
      };
      vi.mocked(aiService.generateWorkflow).mockResolvedValue(mockResult);
      vi.mocked(aiService.isConfigured).mockReturnValue(false);

      const res = await request(app)
        .post('/ai/generate-workflow')
        .send({ prompt: 'Create a simple test workflow' });

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual(mockResult);
      expect(res.body.aiConfigured).toBe(false);
      expect(aiService.generateWorkflow).toHaveBeenCalledWith('Create a simple test workflow');
    });

    it('returns aiConfigured true when API key is set', async () => {
      vi.mocked(aiService.generateWorkflow).mockResolvedValue({ name: 'Test', description: '', steps: [] });
      vi.mocked(aiService.isConfigured).mockReturnValue(true);

      const res = await request(app)
        .post('/ai/generate-workflow')
        .send({ prompt: 'Create a workflow with AI' });

      expect(res.status).toBe(200);
      expect(res.body.aiConfigured).toBe(true);
    });

    it('returns 400 for prompt shorter than 10 chars', async () => {
      const res = await request(app)
        .post('/ai/generate-workflow')
        .send({ prompt: 'short' });

      expect(res.status).toBe(400);
    });

    it('returns 400 for missing prompt', async () => {
      const res = await request(app)
        .post('/ai/generate-workflow')
        .send({});

      expect(res.status).toBe(400);
    });

    it('passes errors to error handler', async () => {
      vi.mocked(aiService.generateWorkflow).mockRejectedValue(new Error('AI failed'));

      // Express default error handler returns 500
      const res = await request(app)
        .post('/ai/generate-workflow')
        .send({ prompt: 'Create a workflow that fails' });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('POST /ai/suggest-steps', () => {
    const validUUID = '550e8400-e29b-41d4-a716-446655440000';

    it('returns 200 with suggestions', async () => {
      const mockResult = {
        suggestions: [
          { type: 'condition', label: 'Check', config: {}, reason: 'Validate data' },
        ],
      };
      vi.mocked(aiService.suggestSteps).mockResolvedValue(mockResult);

      const res = await request(app)
        .post('/ai/suggest-steps')
        .send({ workflowId: validUUID, prompt: 'Add validation' });

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual(mockResult);
      expect(aiService.suggestSteps).toHaveBeenCalledWith(validUUID, 'Add validation');
    });

    it('returns 400 for invalid UUID', async () => {
      const res = await request(app)
        .post('/ai/suggest-steps')
        .send({ workflowId: 'not-a-uuid', prompt: 'Add more steps' });

      expect(res.status).toBe(400);
    });

    it('returns 400 for prompt shorter than 5 chars', async () => {
      const res = await request(app)
        .post('/ai/suggest-steps')
        .send({ workflowId: validUUID, prompt: 'abc' });

      expect(res.status).toBe(400);
    });

    it('returns 400 for missing workflowId', async () => {
      const res = await request(app)
        .post('/ai/suggest-steps')
        .send({ prompt: 'Add more steps' });

      expect(res.status).toBe(400);
    });

    it('passes errors to error handler', async () => {
      vi.mocked(aiService.suggestSteps).mockRejectedValue(new Error('Not found'));

      const res = await request(app)
        .post('/ai/suggest-steps')
        .send({ workflowId: validUUID, prompt: 'Add more steps' });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });
});
