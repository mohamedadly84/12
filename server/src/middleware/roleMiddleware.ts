import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './authMiddleware';
import { errorResponse } from '../utils/response';
import { UserRole } from '../database/schema';

export function roleMiddleware(allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return errorResponse(res, 'UNAUTHORIZED', 401, 'لم يتم التحقق من هويتك');
    }

    if (!allowedRoles.includes(req.user.role)) {
      return errorResponse(
        res,
        'FORBIDDEN',
        403,
        `غير مصرح لدورك (${req.user.role}) بالوصول إلى هذه العملية`
      );
    }

    next();
  };
}
