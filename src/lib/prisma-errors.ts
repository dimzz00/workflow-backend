import { Prisma } from '@prisma/client';
import { ConflictError, NotFoundError, InternalError } from '../shared/errors';

export function handlePrismaError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case 'P2002':
        throw new ConflictError(
          `Unique constraint violation on ${(error.meta?.target as string[])?.join(', ')}`,
        );
      case 'P2025':
        throw new NotFoundError('Record not found');
      case 'P2003':
        throw new ConflictError('Referenced record does not exist');
      case 'P2014':
        throw new ConflictError('Required relation violation');
      default:
        throw new InternalError(`Database error: ${error.code}`);
    }
  }

  if (error instanceof Prisma.PrismaClientValidationError) {
    throw new InternalError('Invalid database query');
  }

  throw error;
}

export function isUniqueConstraintError(error: unknown, fields?: string[]): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
    if (fields) {
      const target = (error.meta?.target as string[]) || [];
      return fields.some((f) => target.includes(f));
    }
    return true;
  }
  return false;
}
