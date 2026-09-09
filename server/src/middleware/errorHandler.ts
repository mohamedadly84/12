import { Request, Response, NextFunction } from 'express';
import { errorResponse } from '../utils/response';

export function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  console.error('[GlobalErrorHandler]', err);
  const status = err.status || 500;
  const message = err.message || 'حدث خطأ داخلي في الخادم المركزي';
  return errorResponse(res, 'INTERNAL_SERVER_ERROR', status, message);
}
