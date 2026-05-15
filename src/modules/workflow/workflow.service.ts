import { Prisma } from '@prisma/client';
import { workflowRepository } from './workflow.repository';
import { NotFoundError, ValidationError } from '../../shared/errors';
import { validateDag } from '../../engine/validation';
import type {
  WorkflowResponse,
  WorkflowStepResponse,
  WorkflowVersionResponse,
  WorkflowListFilter,
} from './workflow.types';
import type {
  CreateWorkflowInput,
  UpdateWorkflowInput,
  CreateStepInput,
  UpdateStepInput,
  ReorderStepsInput,
} from './workflow.schema';

function toWorkflowResponse(wf: any): WorkflowResponse {
  return {
    id: wf.id,
    tenantId: wf.tenantId,
    name: wf.name,
    description: wf.description,
    status: wf.status,
    version: wf.version,
    config: wf.config as Record<string, unknown>,
    createdById: wf.createdById,
    createdAt: wf.createdAt.toISOString(),
    updatedAt: wf.updatedAt.toISOString(),
    steps: wf.steps?.map(toStepResponse),
    versions: wf.versions?.map(toVersionResponse),
  };
}

function toStepResponse(step: any): WorkflowStepResponse {
  return {
    id: step.id,
    workflowId: step.workflowId,
    type: step.type,
    label: step.label,
    config: step.config as Record<string, unknown>,
    position: step.position as { x: number; y: number },
    dependencies: step.dependencies as string[],
    metadata: step.metadata as Record<string, unknown> | null,
    createdAt: step.createdAt.toISOString(),
    updatedAt: step.updatedAt.toISOString(),
  };
}

function toVersionResponse(v: any): WorkflowVersionResponse {
  return {
    id: v.id,
    workflowId: v.workflowId,
    version: v.version,
    snapshot: v.snapshot as Record<string, unknown>,
    createdBy: v.createdBy,
    createdAt: v.createdAt.toISOString(),
  };
}

export const workflowService = {
  async create(
    input: CreateWorkflowInput & { tenantId: string; createdById: string },
  ): Promise<WorkflowResponse> {
    const workflow = await workflowRepository.create({
      name: input.name,
      description: input.description,
      tenant: { connect: { id: input.tenantId } },
      createdBy: { connect: { id: input.createdById } },
      config: (input.config ?? {}) as Prisma.InputJsonValue,
    });

    return toWorkflowResponse(workflow);
  },

  async getById(id: string, tenantId: string): Promise<WorkflowResponse> {
    const workflow = await workflowRepository.findById(id);

    if (!workflow || workflow.tenantId !== tenantId) {
      throw new NotFoundError('Workflow not found');
    }

    return toWorkflowResponse(workflow);
  },

  async list(filter: WorkflowListFilter) {
    const result = await workflowRepository.findByTenant(filter);
    return {
      ...result,
      data: result.data.map((wf: any) => ({
        id: wf.id,
        name: wf.name,
        description: wf.description,
        status: wf.status,
        version: wf.version,
        createdAt: wf.createdAt.toISOString(),
        updatedAt: wf.updatedAt.toISOString(),
        stepCount: wf._count?.steps ?? 0,
        executionCount: wf._count?.executions ?? 0,
      })),
    };
  },

  async update(
    id: string,
    tenantId: string,
    input: UpdateWorkflowInput,
  ): Promise<WorkflowResponse> {
    const existing = await workflowRepository.findById(id);

    if (!existing || existing.tenantId !== tenantId) {
      throw new NotFoundError('Workflow not found');
    }

    const data: Prisma.WorkflowUpdateInput = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.description !== undefined) data.description = input.description;
    if (input.status !== undefined) data.status = input.status;
    if (input.config !== undefined) data.config = input.config as Prisma.InputJsonValue;

    const updated = await workflowRepository.update(id, data);
    return toWorkflowResponse(updated);
  },

  async delete(id: string, tenantId: string): Promise<void> {
    const workflow = await workflowRepository.findById(id);

    if (!workflow || workflow.tenantId !== tenantId) {
      throw new NotFoundError('Workflow not found');
    }

    if (workflow.status === 'active') {
      throw new ValidationError('Cannot delete an active workflow. Deactivate it first.');
    }

    await workflowRepository.delete(id);
  },

  async activate(id: string, tenantId: string): Promise<WorkflowResponse> {
    const workflow = await workflowRepository.findById(id);

    if (!workflow || workflow.tenantId !== tenantId) {
      throw new NotFoundError('Workflow not found');
    }

    if (!workflow.steps || workflow.steps.length === 0) {
      throw new ValidationError('Cannot activate a workflow with no steps');
    }

    const dagNodes = workflow.steps.map((s: any) => ({
      id: s.id,
      type: s.type,
      label: s.label,
      config: s.config as Record<string, unknown>,
      dependencies: s.dependencies as string[],
      position: s.position as { x: number; y: number } | undefined,
      metadata: s.metadata as Record<string, unknown> | undefined,
    }));

    const validationResult = validateDag(dagNodes);
    if (!validationResult.valid) {
      throw new ValidationError(
        `DAG validation failed: ${validationResult.errors.map((e) => e.message).join('; ')}`,
      );
    }

    const updated = await workflowRepository.update(id, { status: 'active' });
    return toWorkflowResponse(updated);
  },

  async deactivate(id: string, tenantId: string): Promise<WorkflowResponse> {
    const existing = await workflowRepository.findById(id);

    if (!existing || existing.tenantId !== tenantId) {
      throw new NotFoundError('Workflow not found');
    }

    const updated = await workflowRepository.update(id, { status: 'inactive' });
    return toWorkflowResponse(updated);
  },

  async addStep(
    workflowId: string,
    tenantId: string,
    input: CreateStepInput,
  ): Promise<WorkflowStepResponse> {
    const workflow = await workflowRepository.findById(workflowId);

    if (!workflow || workflow.tenantId !== tenantId) {
      throw new NotFoundError('Workflow not found');
    }

    if (workflow.status === 'active') {
      throw new ValidationError('Cannot modify steps on an active workflow. Deactivate it first.');
    }

    const step = await workflowRepository.addStep(workflowId, {
      type: input.type,
      label: input.label,
      config: input.config as Prisma.InputJsonValue,
      position: input.position as Prisma.InputJsonValue,
      dependencies: input.dependencies as Prisma.InputJsonValue,
      metadata: input.metadata !== undefined ? input.metadata as Prisma.InputJsonValue : undefined,
    });

    return toStepResponse(step);
  },

  async updateStep(
    workflowId: string,
    stepId: string,
    tenantId: string,
    input: UpdateStepInput,
  ): Promise<WorkflowStepResponse> {
    const workflow = await workflowRepository.findById(workflowId);

    if (!workflow || workflow.tenantId !== tenantId) {
      throw new NotFoundError('Workflow not found');
    }

    const step = await workflowRepository.getStep(stepId);
    if (!step || step.workflowId !== workflowId) {
      throw new NotFoundError('Step not found');
    }

    if (workflow.status === 'active') {
      throw new ValidationError('Cannot modify steps on an active workflow. Deactivate it first.');
    }

    const data: Prisma.WorkflowStepUpdateInput = {};
    if (input.type !== undefined) data.type = input.type;
    if (input.label !== undefined) data.label = input.label;
    if (input.config !== undefined) data.config = input.config as Prisma.InputJsonValue;
    if (input.position !== undefined) data.position = input.position as Prisma.InputJsonValue;
    if (input.dependencies !== undefined) data.dependencies = input.dependencies as Prisma.InputJsonValue;
    if (input.metadata !== undefined) data.metadata = input.metadata as Prisma.InputJsonValue;

    const updated = await workflowRepository.updateStep(stepId, data);
    return toStepResponse(updated);
  },

  async deleteStep(
    workflowId: string,
    stepId: string,
    tenantId: string,
  ): Promise<void> {
    const workflow = await workflowRepository.findById(workflowId);

    if (!workflow || workflow.tenantId !== tenantId) {
      throw new NotFoundError('Workflow not found');
    }

    const step = await workflowRepository.getStep(stepId);
    if (!step || step.workflowId !== workflowId) {
      throw new NotFoundError('Step not found');
    }

    if (workflow.status === 'active') {
      throw new ValidationError('Cannot modify steps on an active workflow. Deactivate it first.');
    }

    const dependents = workflow.steps?.filter(
      (s: any) =>
        (s.dependencies as string[]).includes(stepId) && s.id !== stepId,
    );

    if (dependents && dependents.length > 0) {
      throw new ValidationError(
        `Cannot delete step: it is a dependency of ${dependents.length} other step(s). Remove dependencies first.`,
      );
    }

    await workflowRepository.deleteStep(stepId);
  },

  async reorderSteps(
    workflowId: string,
    tenantId: string,
    input: ReorderStepsInput,
  ): Promise<WorkflowStepResponse[]> {
    const workflow = await workflowRepository.findById(workflowId);

    if (!workflow || workflow.tenantId !== tenantId) {
      throw new NotFoundError('Workflow not found');
    }

    if (workflow.status === 'active') {
      throw new ValidationError('Cannot modify steps on an active workflow. Deactivate it first.');
    }

    const validIds = new Set((workflow.steps ?? []).map((s: any) => s.id));
    for (const s of input.steps) {
      if (!validIds.has(s.id)) {
        throw new NotFoundError(`Step ${s.id} not found in this workflow`);
      }
      for (const dep of s.dependencies) {
        if (!validIds.has(dep)) {
          throw new NotFoundError(`Dependency ${dep} not found in this workflow`);
        }
      }
    }

    for (const s of input.steps) {
      await workflowRepository.updateStep(s.id, {
        dependencies: s.dependencies as Prisma.InputJsonValue,
      });
    }

    const steps = await workflowRepository.listSteps(workflowId);
    return steps.map(toStepResponse);
  },

  async createVersion(
    workflowId: string,
    tenantId: string,
    createdBy: string,
  ): Promise<WorkflowVersionResponse> {
    const workflow = await workflowRepository.findById(workflowId);

    if (!workflow || workflow.tenantId !== tenantId) {
      throw new NotFoundError('Workflow not found');
    }

    const steps = workflow.steps ?? [];
    const snapshot = {
      name: workflow.name,
      description: workflow.description,
      config: workflow.config,
      steps: steps.map((s: any) => ({
        id: s.id,
        type: s.type,
        label: s.label,
        config: s.config,
        position: s.position,
        dependencies: s.dependencies,
        metadata: s.metadata,
      })),
    };

    const latestVersion = await workflowRepository.getLatestVersion(workflowId);
    const nextVersion = (latestVersion?.version ?? 0) + 1;

    const version = await workflowRepository.createVersion(workflowId, {
      version: nextVersion,
      snapshot: snapshot as Prisma.InputJsonValue,
      createdBy,
    });

    await workflowRepository.update(workflowId, {
      version: nextVersion,
    });

    return toVersionResponse(version);
  },

  async listVersions(
    workflowId: string,
    tenantId: string,
  ): Promise<WorkflowVersionResponse[]> {
    const workflow = await workflowRepository.findById(workflowId);

    if (!workflow || workflow.tenantId !== tenantId) {
      throw new NotFoundError('Workflow not found');
    }

    const versions = await workflowRepository.listVersions(workflowId);
    return versions.map(toVersionResponse);
  },

  async getVersion(
    workflowId: string,
    versionId: string,
    tenantId: string,
  ): Promise<WorkflowVersionResponse> {
    const workflow = await workflowRepository.findById(workflowId);

    if (!workflow || workflow.tenantId !== tenantId) {
      throw new NotFoundError('Workflow not found');
    }

    const version = await workflowRepository.getVersion(versionId);
    if (!version || version.workflowId !== workflowId) {
      throw new NotFoundError('Version not found');
    }

    return toVersionResponse(version);
  },

  async restoreVersion(
    workflowId: string,
    versionId: string,
    tenantId: string,
  ): Promise<WorkflowResponse> {
    const workflow = await workflowRepository.findById(workflowId);

    if (!workflow || workflow.tenantId !== tenantId) {
      throw new NotFoundError('Workflow not found');
    }

    const version = await workflowRepository.getVersion(versionId);
    if (!version || version.workflowId !== workflowId) {
      throw new NotFoundError('Version not found');
    }

    const snapshot = version.snapshot as any;
    const steps = snapshot.steps ?? [];

    const existingStepIds = new Set(
      (workflow.steps ?? []).map((s: any) => s.id),
    );
    const snapshotStepIds = new Set(steps.map((s: any) => s.id));

    for (const stepId of existingStepIds) {
      if (!snapshotStepIds.has(stepId)) {
        await workflowRepository.deleteStep(stepId);
      }
    }

    for (const stepData of steps) {
      const existing = await workflowRepository.getStep(stepData.id);
      if (existing) {
        const updateData: Prisma.WorkflowStepUpdateInput = {
          type: stepData.type,
          label: stepData.label,
          config: stepData.config as Prisma.InputJsonValue,
          position: stepData.position as Prisma.InputJsonValue,
          dependencies: stepData.dependencies as Prisma.InputJsonValue,
        };
        if (stepData.metadata !== undefined && stepData.metadata !== null) {
          updateData.metadata = stepData.metadata as Prisma.InputJsonValue;
        }
        await workflowRepository.updateStep(stepData.id, updateData);
      } else {
        await workflowRepository.addStep(workflowId, {
          type: stepData.type,
          label: stepData.label,
          config: stepData.config as Prisma.InputJsonValue,
          position: stepData.position as Prisma.InputJsonValue,
          dependencies: stepData.dependencies as Prisma.InputJsonValue,
          metadata: stepData.metadata !== undefined ? stepData.metadata as Prisma.InputJsonValue : undefined,
        });
      }
    }

    const updated = await workflowRepository.update(workflowId, {
      name: snapshot.name,
      description: snapshot.description,
      config: snapshot.config as Prisma.InputJsonValue,
    });

    return toWorkflowResponse(updated);
  },
};
