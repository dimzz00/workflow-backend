import { workflowResolvers } from './workflow';
import { executionResolvers } from './execution';
import { apiKeyResolvers } from './api-key';

export const resolvers = {
  JSON: {
    __parseValue(value: string) {
      return typeof value === 'string' ? JSON.parse(value) : value;
    },
    __serialize(value: unknown) {
      return value;
    },
    __parseLiteral(ast: any) {
      return ast.value;
    },
  },

  Query: {
    ...workflowResolvers.Query,
    ...executionResolvers.Query,
    ...apiKeyResolvers.Query,
  },

  Mutation: {
    ...workflowResolvers.Mutation,
    ...executionResolvers.Mutation,
    ...apiKeyResolvers.Mutation,
  },

  Subscription: {
    ...executionResolvers.Subscription,
  },
};
