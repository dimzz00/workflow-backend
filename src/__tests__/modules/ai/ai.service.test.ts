import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock dependencies before importing the service
vi.mock('../../../config', () => ({
  env: {
    OPENAI_API_KEY: '',
    OPENAI_MODEL: 'gpt-4o-mini',
  },
}));

vi.mock('../../../shared/logger', () => ({
  logger: {
    error: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
  },
}));

vi.mock('../../../lib/prisma', () => ({
  prisma: {
    workflow: {
      findUnique: vi.fn(),
    },
  },
}));

vi.mock('openai', () => {
  return {
    default: class MockOpenAI {
      chat = {
        completions: {
          create: vi.fn(),
        },
      };
    },
  };
});

import { aiService } from '../../../modules/ai/ai.service';
import { env } from '../../../config';
import { prisma } from '../../../lib/prisma';

describe('aiService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset to no API key (local fallback mode)
    (env as any).OPENAI_API_KEY = '';
  });

  describe('generateWorkflowLocal', () => {
    it('generates a basic workflow with trigger and action', () => {
      const result = aiService.generateWorkflowLocal('Create a simple data pipeline for processing');
      expect(result.name).toBe('Create a simple data pipeline for processing');
      expect(result.description).toContain('AI-generated workflow');
      expect(result.steps.length).toBeGreaterThanOrEqual(2);
      expect(result.steps[0].type).toBe('trigger');
      expect(result.steps[0].dependencies).toEqual([]);
      expect(result.steps[result.steps.length - 1].type).toBe('action');
    });

    it('truncates long prompt names to 50 chars', () => {
      const longPrompt = 'A'.repeat(60);
      const result = aiService.generateWorkflowLocal(longPrompt);
      expect(result.name.length).toBeLessThanOrEqual(50);
      expect(result.name.endsWith('...')).toBe(true);
    });

    it('does not truncate short prompt names', () => {
      const shortPrompt = 'Short workflow name';
      const result = aiService.generateWorkflowLocal(shortPrompt);
      expect(result.name).toBe(shortPrompt);
    });

    it('adds condition step when prompt contains condition keywords', () => {
      const result = aiService.generateWorkflowLocal('Check if user data is valid before processing');
      const conditionStep = result.steps.find((s: any) => s.type === 'condition');
      expect(conditionStep).toBeDefined();
      expect(conditionStep!.label).toBe('Check Condition');
    });

    it('adds delay step when prompt contains delay keywords', () => {
      const result = aiService.generateWorkflowLocal('Wait for 5 seconds before sending notification');
      const delayStep = result.steps.find((s: any) => s.type === 'delay');
      expect(delayStep).toBeDefined();
      expect(delayStep!.config.durationMs).toBe(5000);
    });

    it('adds AI step when prompt contains AI keywords', () => {
      const result = aiService.generateWorkflowLocal('Analyze the data using AI and summarize');
      const aiStep = result.steps.find((s: any) => s.type === 'ai');
      expect(aiStep).toBeDefined();
      expect(aiStep!.config.model).toBe('gpt-4o-mini');
      expect(aiStep!.config.temperature).toBe(0.7);
    });

    it('adds webhook step when prompt contains webhook keywords', () => {
      const result = aiService.generateWorkflowLocal('Send a slack notification when done');
      const webhookStep = result.steps.find((s: any) => s.type === 'webhook');
      expect(webhookStep).toBeDefined();
      expect(webhookStep!.config.method).toBe('POST');
    });

    it('generates all step types when prompt contains all keywords', () => {
      const result = aiService.generateWorkflowLocal(
        'Check the condition, wait for a delay, analyze with AI, and send a slack webhook notification',
      );
      const types = result.steps.map((s: any) => s.type);
      expect(types).toContain('trigger');
      expect(types).toContain('condition');
      expect(types).toContain('delay');
      expect(types).toContain('ai');
      expect(types).toContain('webhook');
      expect(types).toContain('action');
    });

    it('maintains correct dependency chain', () => {
      const result = aiService.generateWorkflowLocal(
        'Check condition then wait delay then analyze with AI then notify via slack',
      );
      // First step has no dependencies
      expect(result.steps[0].dependencies).toEqual([]);
      // Each subsequent step depends on the previous
      for (let i = 1; i < result.steps.length; i++) {
        expect(result.steps[i].dependencies.length).toBe(1);
        expect(result.steps[i].dependencies[0]).toBe(`step${i}`);
      }
    });

    it('always ends with an action step', () => {
      const result = aiService.generateWorkflowLocal('Any kind of workflow');
      const lastStep = result.steps[result.steps.length - 1];
      expect(lastStep.type).toBe('action');
      expect(lastStep.label).toBe('Complete');
      expect(lastStep.config.actionType).toBe('log');
    });
  });

  describe('generateWorkflow', () => {
    it('falls back to local generation when no API key is set', async () => {
      (env as any).OPENAI_API_KEY = '';
      const result = await aiService.generateWorkflow('Create a simple workflow for testing');
      expect(result.name).toBeDefined();
      expect(result.steps).toBeDefined();
      expect(result.steps.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('suggestStepsLocal', () => {
    it('suggests condition when none exists', () => {
      const existing = [{ type: 'trigger', label: 'Start', dependencies: [] }];
      const result = aiService.suggestStepsLocal('Add more steps', existing);
      const conditionSuggestion = result.suggestions.find((s: any) => s.type === 'condition');
      expect(conditionSuggestion).toBeDefined();
      expect(conditionSuggestion!.reason).toBeTruthy();
    });

    it('suggests delay when none exists', () => {
      const existing = [{ type: 'trigger', label: 'Start', dependencies: [] }];
      const result = aiService.suggestStepsLocal('Add more steps', existing);
      const delaySuggestion = result.suggestions.find((s: any) => s.type === 'delay');
      expect(delaySuggestion).toBeDefined();
      expect(delaySuggestion!.config.durationMs).toBe(5000);
    });

    it('suggests AI step when none exists', () => {
      const existing = [{ type: 'trigger', label: 'Start', dependencies: [] }];
      const result = aiService.suggestStepsLocal('Add more steps', existing);
      const aiSuggestion = result.suggestions.find((s: any) => s.type === 'ai');
      expect(aiSuggestion).toBeDefined();
      expect(aiSuggestion!.config.model).toBe('gpt-4o-mini');
    });

    it('does not suggest types that already exist', () => {
      const existing = [
        { type: 'trigger', label: 'Start', dependencies: [] },
        { type: 'condition', label: 'Check', dependencies: ['step1'] },
        { type: 'delay', label: 'Wait', dependencies: ['step2'] },
        { type: 'ai', label: 'Process', dependencies: ['step3'] },
      ];
      const result = aiService.suggestStepsLocal('Add more steps', existing);
      const types = result.suggestions.map((s: any) => s.type);
      expect(types).not.toContain('condition');
      expect(types).not.toContain('delay');
      expect(types).not.toContain('ai');
    });

    it('returns empty suggestions when all types exist', () => {
      const existing = [
        { type: 'trigger', label: 'Start', dependencies: [] },
        { type: 'condition', label: 'Check', dependencies: ['step1'] },
        { type: 'delay', label: 'Wait', dependencies: ['step2'] },
        { type: 'ai', label: 'Process', dependencies: ['step3'] },
      ];
      const result = aiService.suggestStepsLocal('Add more steps', existing);
      expect(result.suggestions.length).toBe(0);
    });
  });

  describe('suggestSteps', () => {
    it('throws NotFoundError when workflow does not exist', async () => {
      vi.mocked(prisma.workflow.findUnique).mockResolvedValue(null);
      await expect(
        aiService.suggestSteps('550e8400-e29b-41d4-a716-446655440000', 'Add steps'),
      ).rejects.toThrow('Workflow not found');
    });

    it('uses local fallback when no API key is set', async () => {
      (env as any).OPENAI_API_KEY = '';
      vi.mocked(prisma.workflow.findUnique).mockResolvedValue({
        id: '550e8400-e29b-41d4-a716-446655440000',
        steps: [
          { type: 'trigger', label: 'Start', dependencies: [], createdAt: new Date() },
        ],
      } as any);

      const result = await aiService.suggestSteps(
        '550e8400-e29b-41d4-a716-446655440000',
        'Add more steps',
      );
      expect(result.suggestions).toBeDefined();
      expect(result.suggestions.length).toBeGreaterThan(0);
    });
  });

  describe('isConfigured', () => {
    it('returns false when no API key is set', () => {
      (env as any).OPENAI_API_KEY = '';
      expect(aiService.isConfigured()).toBe(false);
    });

    it('returns true when API key is set', () => {
      (env as any).OPENAI_API_KEY = 'sk-test-key-1234';
      expect(aiService.isConfigured()).toBe(true);
    });
  });
});
