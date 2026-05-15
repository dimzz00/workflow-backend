import { EventEmitter } from 'events';
import { PrismaClient } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { pubSub } from './pubsub';
import type { Request } from 'express';

export interface GraphQLContext {
  prisma: PrismaClient;
  pubSub: EventEmitter;
  req: Request;
  tenantId: string | null;
  userId: string | null;
  roles: string[];
}

export async function createContext({ req }: { req: Request }): Promise<GraphQLContext> {
  return {
    prisma,
    pubSub,
    req,
    tenantId: req.context?.tenantId ?? null,
    userId: req.context?.userId ?? null,
    roles: req.context?.roles ?? [],
  };
}
