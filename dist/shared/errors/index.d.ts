export declare class AppError extends Error {
    readonly code: string;
    readonly statusCode: number;
    readonly details?: unknown[];
    readonly isOperational: boolean;
    constructor(message: string, code: string, statusCode: number, details?: unknown[], isOperational?: boolean);
}
export declare class ValidationError extends AppError {
    constructor(message?: string, details?: unknown[]);
}
export declare class AuthenticationError extends AppError {
    constructor(message?: string);
}
export declare class AuthorizationError extends AppError {
    constructor(message?: string);
}
export declare class NotFoundError extends AppError {
    constructor(message?: string);
}
export declare class ConflictError extends AppError {
    constructor(message?: string);
}
export declare class RateLimitError extends AppError {
    constructor(message?: string);
}
export declare class InternalError extends AppError {
    constructor(message?: string);
}
//# sourceMappingURL=index.d.ts.map