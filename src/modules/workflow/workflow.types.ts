export interface WorkflowResponse {
  id: string;
  tenantId: string;
  name: string;
  description: string | null;
  status: 'draft' | 'active' | 'inactive';
  version: number;
  config: Record<string, unknown>;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  steps?: WorkflowStepResponse[];
  versions?: WorkflowVersionResponse[];
}

export interface WorkflowStepResponse {
  id: string;
  workflowId: string;
  type: string;
  label: string;
  config: Record<string, unknown>;
  position: { x: number; y: number };
  dependencies: string[];
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowVersionResponse {
  id: string;
  workflowId: string;
  version: number;
  snapshot: Record<string, unknown>;
  createdBy: string;
  createdAt: string;
}

export interface WorkflowListFilter {
  status?: 'draft' | 'active' | 'inactive';
  page: number;
  limit: number;
  tenantId: string;
}
