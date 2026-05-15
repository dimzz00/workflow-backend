export interface ExecutionStats {
  totalExecutions: number;
  byStatus: {
    pending: number;
    running: number;
    completed: number;
    failed: number;
    cancelled: number;
  };
  successRate: number;
  failedToday: number;
  avgDuration: number;
  minDuration: number;
  maxDuration: number;
  activeWorkflows: number;
  recentFailures: RecentFailure[];
}

export interface RecentFailure {
  id: string;
  workflowName: string;
  error: string;
  failedAt: string;
  durationMs: number | null;
}

export interface WorkflowStats {
  total: number;
  active: number;
  draft: number;
  inactive: number;
}
