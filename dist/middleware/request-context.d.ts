import { Request, Response, NextFunction } from 'express';
import { RequestContext } from '../shared/types';
declare global {
    namespace Express {
        interface Request {
            context: RequestContext;
        }
    }
}
export declare function requestContext(req: Request, _res: Response, next: NextFunction): void;
//# sourceMappingURL=request-context.d.ts.map