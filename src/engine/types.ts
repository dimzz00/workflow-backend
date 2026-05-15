import { StepStatus } from '@prisma/client';

export interface DagNode {
  id: string;
  type: string;
  label: string;
  config: Record<string, unknown>;
  dependencies: string[];
  position?: { x: number; y: number };
  metadata?: Record<string, unknown>;
}

export interface DagEdge {
  from: string;
  to: string;
}

export interface Dag {
  nodes: Map<string, DagNode>;
  edges: DagEdge[];
}

export interface ExecutionLevel {
  level: number;
  nodeIds: string[];
}

export interface TopologicalSortResult {
  sorted: string[];
  levels: ExecutionLevel[];
}

export interface ValidationError {
  type: 'cycle' | 'missing_dependency' | 'unreachable_node' | 'no_entry_point';
  message: string;
  nodeIds?: string[];
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

export interface StepOutput {
  stepId: string;
  output: Record<string, unknown>;
  status: StepStatus;
  error?: string;
  durationMs?: number;
  attempt?: number;
}

export interface WorkflowExecutionContext {
  executionId: string;
  workflowId: string;
  tenantId: string;
  triggerType: string;
  input: Record<string, unknown>;
  stepResults: Map<string, StepOutput>;
  startedAt: Date;
  config: {
    timeout: number;
    retries: number;
    retryDelay: number;
    concurrency: number;
  };
}

export interface StepHandlerParams {
  step: DagNode;
  context: WorkflowExecutionContext;
  logger: Record<string, unknown>;
}

export type StepHandler = (params: StepHandlerParams) => Promise<Record<string, unknown>>;

export interface StepHandlerRegistry {
  [key: string]: StepHandler;
}

export const DEFAULT_WORKFLOW_CONFIG = {
  timeout: 300_000,
  retries: 3,
  retryDelay: 1_000,
  concurrency: 1,
};

export const EXECUTION_QUEUE_NAME = 'workflow-executions';
export const STEP_QUEUE_NAME = 'workflow-steps';

export const TRANSIENT_ERROR_PATTERNS = [
  /timed? ?out/i,
  /timeout/i,
  /connection/i,
  /ECONNREFUSED/i,
  /ECONNRESET/i,
  /ETIMEDOUT/i,
  /rate.?limit/i,
  /too many requests/i,
  /5\d{2}/,
  /service unavailable/i,
  /internal server error/i,
  /bad gateway/i,
  /gateway timeout/i,
  /network/i,
  /socket/i,
  /econnrefused/i,
  /econnreset/i,
  /enotfound/i,
  /eaddrinfo/i,
];

export function isTransientError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return TRANSIENT_ERROR_PATTERNS.some((pattern) => pattern.test(message));
}

export function calculateBackoff(
  attempt: number,
  baseDelay: number,
  maxDelay: number = 60_000,
): number {
  const delay = Math.min(baseDelay * Math.pow(2, attempt - 1), maxDelay);
  const jitter = Math.random() * baseDelay;
  return Math.floor(delay + jitter);
}
