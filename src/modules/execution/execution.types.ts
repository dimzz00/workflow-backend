import type { ExecutionStatus, StepStatus, TriggerType } from '@prisma/client';

export interface CreateExecutionInput {
  workflowId: string;
  triggerType: TriggerType;
  input: Record<string, unknown>;
  createdById: string;
}

export interface RetryExecutionInput {
  executionId: string;
  createdById: string;
  tenantId: string;
}

export interface ExecutionFilter {
  workflowId?: string;
  status?: ExecutionStatus;
  tenantId: string;
  page: number;
  limit: number;
}

export interface ExecutionResponse {
  id: string;
  workflowId: string;
  tenantId: string;
  status: ExecutionStatus;
  triggerType: TriggerType;
  input: Record<string, unknown>;
  output: Record<string, unknown> | null;
  error: string | null;
  startedAt: string | null;
  completedAt: string | null;
  durationMs: number | null;
  retryOf: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  workflow?: { id: string; name: string };
  stepExecutions?: StepExecutionResponse[];
}

export interface StepExecutionResponse {
  id: string;
  executionId: string;
  stepId: string;
  status: StepStatus;
  input: Record<string, unknown> | null;
  output: Record<string, unknown> | null;
  error: string | null;
  attempt: number;
  maxAttempts: number;
  startedAt: string | null;
  completedAt: string | null;
  durationMs: number | null;
  step?: { id: string; label: string; type: string };
}

export interface ExecutionLogResponse {
  id: string;
  executionId: string;
  stepId: string | null;
  level: string;
  message: string;
  metadata: Record<string, unknown> | null;
  timestamp: string;
}

export interface StepCompletionEvent {
  executionId: string;
  stepId: string;
  status: StepStatus;
  output: Record<string, unknown>;
  error?: string;
  durationMs?: number;
  attempt?: number;
}

export interface ExecutionCompletionEvent {
  executionId: string;
  workflowId: string;
  status: ExecutionStatus;
  output: Record<string, unknown>;
  error?: string;
  durationMs?: number;
}
