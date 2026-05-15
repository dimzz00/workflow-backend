import { GraphQLError } from 'graphql';
import { apiKeyService } from '../../modules/api-key/api-key.service';
import type { GraphQLContext } from '../context';

export const apiKeyResolvers = {
  Query: {
    apiKeys: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      if (!ctx.tenantId) {
        throw new GraphQLError('Authentication required');
      }
      return apiKeyService.list(ctx.tenantId);
    },
  },

  Mutation: {
    createApiKey: async (
      _: unknown,
      args: { name: string; expiresInDays?: number },
      ctx: GraphQLContext,
    ) => {
      if (!ctx.tenantId || !ctx.userId) {
        throw new GraphQLError('Authentication required');
      }
      return apiKeyService.create({
        name: args.name,
        expiresInDays: args.expiresInDays,
        tenantId: ctx.tenantId,
        createdById: ctx.userId,
      });
    },

    deleteApiKey: async (_: unknown, args: { id: string }, ctx: GraphQLContext) => {
      if (!ctx.tenantId) {
        throw new GraphQLError('Authentication required');
      }
      await apiKeyService.delete(args.id, ctx.tenantId);
      return true;
    },
  },
};
