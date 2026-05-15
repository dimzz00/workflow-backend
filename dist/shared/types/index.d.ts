import { Request } from 'express';
export interface RequestContext {
    correlationId: string;
    tenantId: string | null;
    userId: string | null;
    roles: string[];
    startTime: number;
}
export interface AuthenticatedRequest extends Request {
    context: RequestContext;
}
export interface PaginationParams {
    cursor?: string;
    perPage: number;
}
export interface PaginatedResponse<T> {
    data: T[];
    meta: {
        nextCursor: string | null;
        hasMore: boolean;
        perPage: number;
        total: number;
    };
}
export interface ApiResponse<T> {
    data: T;
}
export interface ApiErrorResponse {
    error: {
        code: string;
        message: string;
        details?: unknown[];
        correlationId?: string;
    };
}
export interface HealthCheckResult {
    status: 'ok' | 'degraded' | 'unhealthy';
    timestamp: string;
    version: string;
    checks: {
        database: 'ok' | 'error';
        redis: 'ok' | 'error';
    };
}
//# sourceMappingURL=index.d.ts.map