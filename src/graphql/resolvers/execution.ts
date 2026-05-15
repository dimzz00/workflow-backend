import { GraphQLError } from 'graphql';
import { executionService } from '../../modules/execution/execution.service';
import { pubSub, EXECUTION_UPDATED, STEP_EXECUTION_UPDATED, publishExecutionUpdate } from '../pubsub';
import type { GraphQLContext } from '../context';

export const executionResolvers = {
  Query: {
    executions: async (
      _: unknown,
      args: { workflowId?: string; status?: string; page?: number; limit?: number },
      ctx: GraphQLContext,
    ) => {
      if (!ctx.tenantId) {
        throw new GraphQLError('Authentication required');
      }
      return executionService.listExecutions({
        workflowId: args.workflowId,
        status: args.status as any,
        page: args.page ?? 1,
        limit: args.limit ?? 20,
        tenantId: ctx.tenantId,
      });
    },

    execution: async (_: unknown, args: { id: string }, ctx: GraphQLContext) => {
      if (!ctx.tenantId) {
        throw new GraphQLError('Authentication required');
      }
      try {
        return await executionService.getExecution(args.id, ctx.tenantId);
      } catch {
        return null;
      }
    },

    stepExecutions: async (_: unknown, args: { executionId: string }, ctx: GraphQLContext) => {
      if (!ctx.tenantId) {
        throw new GraphQLError('Authentication required');
      }
      try {
        return await executionService.getStepExecutions(args.executionId, ctx.tenantId);
      } catch {
        return [];
      }
    },

    executionLogs: async (_: unknown, args: { executionId: string }, ctx: GraphQLContext) => {
      if (!ctx.tenantId) {
        throw new GraphQLError('Authentication required');
      }
      try {
        return await executionService.getExecutionLogs(args.executionId, ctx.tenantId, {
          limit: 500,
        });
      } catch {
        return [];
      }
    },
  },

  Mutation: {
    triggerExecution: async (
      _: unknown,
      args: { workflowId: string; triggerType?: string; input?: any },
      ctx: GraphQLContext,
    ) => {
      if (!ctx.tenantId || !ctx.userId) {
        throw new GraphQLError('Authentication required');
      }
      const execution = await executionService.trigger({
        workflowId: args.workflowId,
        triggerType: (args.triggerType as any) ?? 'manual',
        input: args.input ?? {},
        createdById: ctx.userId,
        tenantId: ctx.tenantId,
      });

      publishExecutionUpdate(execution);
      return execution;
    },

    cancelExecution: async (_: unknown, args: { id: string }, ctx: GraphQLContext) => {
      if (!ctx.tenantId) {
        throw new GraphQLError('Authentication required');
      }
      const execution = await executionService.cancelExecution(args.id, ctx.tenantId);
      publishExecutionUpdate(execution);
      return execution;
    },

    retryExecution: async (_: unknown, args: { executionId: string }, ctx: GraphQLContext) => {
      if (!ctx.tenantId || !ctx.userId) {
        throw new GraphQLError('Authentication required');
      }
      const execution = await executionService.retryExecution({
        executionId: args.executionId,
        tenantId: ctx.tenantId,
        createdById: ctx.userId,
      });
      publishExecutionUpdate(execution);
      return execution;
    },
  },

  Subscription: {
    executionUpdated: {
      subscribe: (_: unknown, args: { executionId: string }) => {
        const asyncIterator = {
          [Symbol.asyncIterator]() {
            return this;
          },
          next() {
            return new Promise<IteratorResult<any>>((resolve) => {
              const handler = (payload: any) => {
                const execution = payload[EXECUTION_UPDATED];
                if (!args.executionId || execution.id === args.executionId) {
                  pubSub.removeListener(EXECUTION_UPDATED, handler);
                  resolve({ value: payload, done: false });
                }
              };
              pubSub.on(EXECUTION_UPDATED, handler);
            });
          },
        };
        return asyncIterator;
      },
    },

    stepExecutionUpdated: {
      subscribe: (_: unknown, args: { executionId: string; stepId?: string }) => {
        const asyncIterator = {
          [Symbol.asyncIterator]() {
            return this;
          },
          next() {
            return new Promise<IteratorResult<any>>((resolve) => {
              const handler = (payload: any) => {
                const stepExec = payload[STEP_EXECUTION_UPDATED];
                if (
                  stepExec.executionId === args.executionId &&
                  (!args.stepId || stepExec.stepId === args.stepId)
                ) {
                  pubSub.removeListener(STEP_EXECUTION_UPDATED, handler);
                  resolve({ value: payload, done: false });
                }
              };
              pubSub.on(STEP_EXECUTION_UPDATED, handler);
            });
          },
        };
        return asyncIterator;
      },
    },
  },
};
