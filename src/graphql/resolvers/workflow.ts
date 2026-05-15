import { GraphQLError } from 'graphql';
import { workflowService } from '../../modules/workflow/workflow.service';
import type { GraphQLContext } from '../context';

export const workflowResolvers = {
  Query: {
    workflows: async (
      _: unknown,
      args: { status?: string; page?: number; limit?: number },
      ctx: GraphQLContext,
    ) => {
      if (!ctx.tenantId) {
        throw new GraphQLError('Authentication required');
      }
      return workflowService.list({
        status: args.status as any,
        page: args.page ?? 1,
        limit: args.limit ?? 20,
        tenantId: ctx.tenantId,
      });
    },

    workflow: async (_: unknown, args: { id: string }, ctx: GraphQLContext) => {
      if (!ctx.tenantId) {
        throw new GraphQLError('Authentication required');
      }
      try {
        return await workflowService.getById(args.id, ctx.tenantId);
      } catch {
        return null;
      }
    },

    workflowVersions: async (_: unknown, args: { workflowId: string }, ctx: GraphQLContext) => {
      if (!ctx.tenantId) {
        throw new GraphQLError('Authentication required');
      }
      try {
        return await workflowService.listVersions(args.workflowId, ctx.tenantId);
      } catch {
        return [];
      }
    },

    workflowVersion: async (
      _: unknown,
      args: { workflowId: string; versionId: string },
      ctx: GraphQLContext,
    ) => {
      if (!ctx.tenantId) {
        throw new GraphQLError('Authentication required');
      }
      try {
        return await workflowService.getVersion(args.workflowId, args.versionId, ctx.tenantId);
      } catch {
        return null;
      }
    },
  },

  Mutation: {
    createWorkflow: async (
      _: unknown,
      args: { name: string; description?: string; config?: any },
      ctx: GraphQLContext,
    ) => {
      if (!ctx.tenantId || !ctx.userId) {
        throw new GraphQLError('Authentication required');
      }
      return workflowService.create({
        name: args.name,
        description: args.description,
        config: args.config,
        tenantId: ctx.tenantId,
        createdById: ctx.userId,
      });
    },

    updateWorkflow: async (
      _: unknown,
      args: { id: string; name?: string; description?: string; status?: string; config?: any },
      ctx: GraphQLContext,
    ) => {
      if (!ctx.tenantId) {
        throw new GraphQLError('Authentication required');
      }
      return workflowService.update(args.id, ctx.tenantId, {
        name: args.name,
        description: args.description,
        status: args.status as any,
        config: args.config,
      });
    },

    deleteWorkflow: async (_: unknown, args: { id: string }, ctx: GraphQLContext) => {
      if (!ctx.tenantId) {
        throw new GraphQLError('Authentication required');
      }
      await workflowService.delete(args.id, ctx.tenantId);
      return true;
    },

    activateWorkflow: async (_: unknown, args: { id: string }, ctx: GraphQLContext) => {
      if (!ctx.tenantId) {
        throw new GraphQLError('Authentication required');
      }
      return workflowService.activate(args.id, ctx.tenantId);
    },

    deactivateWorkflow: async (_: unknown, args: { id: string }, ctx: GraphQLContext) => {
      if (!ctx.tenantId) {
        throw new GraphQLError('Authentication required');
      }
      return workflowService.deactivate(args.id, ctx.tenantId);
    },

    addStep: async (
      _: unknown,
      args: { workflowId: string; type: string; label: string; config?: any; position?: any; dependencies?: string[]; metadata?: any },
      ctx: GraphQLContext,
    ) => {
      if (!ctx.tenantId) {
        throw new GraphQLError('Authentication required');
      }
      return workflowService.addStep(args.workflowId, ctx.tenantId, {
        type: args.type,
        label: args.label,
        config: args.config,
        position: args.position,
        dependencies: args.dependencies ?? [],
        metadata: args.metadata,
      });
    },

    updateStep: async (
      _: unknown,
      args: { workflowId: string; stepId: string; type?: string; label?: string; config?: any; position?: any; dependencies?: string[]; metadata?: any },
      ctx: GraphQLContext,
    ) => {
      if (!ctx.tenantId) {
        throw new GraphQLError('Authentication required');
      }
      return workflowService.updateStep(args.workflowId, args.stepId, ctx.tenantId, {
        type: args.type,
        label: args.label,
        config: args.config,
        position: args.position,
        dependencies: args.dependencies,
        metadata: args.metadata,
      });
    },

    deleteStep: async (
      _: unknown,
      args: { workflowId: string; stepId: string },
      ctx: GraphQLContext,
    ) => {
      if (!ctx.tenantId) {
        throw new GraphQLError('Authentication required');
      }
      await workflowService.deleteStep(args.workflowId, args.stepId, ctx.tenantId);
      return true;
    },

    reorderSteps: async (
      _: unknown,
      args: { workflowId: string; steps: Array<{ id: string; dependencies: string[] }> },
      ctx: GraphQLContext,
    ) => {
      if (!ctx.tenantId) {
        throw new GraphQLError('Authentication required');
      }
      return workflowService.reorderSteps(args.workflowId, ctx.tenantId, {
        steps: args.steps,
      });
    },

    createWorkflowVersion: async (
      _: unknown,
      args: { workflowId: string },
      ctx: GraphQLContext,
    ) => {
      if (!ctx.tenantId || !ctx.userId) {
        throw new GraphQLError('Authentication required');
      }
      return workflowService.createVersion(args.workflowId, ctx.tenantId, ctx.userId);
    },

    restoreWorkflowVersion: async (
      _: unknown,
      args: { workflowId: string; versionId: string },
      ctx: GraphQLContext,
    ) => {
      if (!ctx.tenantId) {
        throw new GraphQLError('Authentication required');
      }
      return workflowService.restoreVersion(args.workflowId, args.versionId, ctx.tenantId);
    },
  },
};
