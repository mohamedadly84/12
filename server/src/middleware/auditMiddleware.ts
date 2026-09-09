import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './authMiddleware';
import { db } from '../database/db';

export function auditMiddleware(action: string, entity: string) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const originalSend = res.send;

    res.send = function (body?: any): Response {
      if (res.statusCode >= 200 && res.statusCode < 300 && req.user) {
        try {
          db.createAuditLog({
            user_id: req.user.id,
            username: req.user.username,
            action,
            entity,
            entity_id: req.params.id || req.body?.id?.toString() || undefined,
            details: {
              method: req.method,
              url: req.originalUrl,
              params: req.params,
              query: req.query,
              body: req.method !== 'GET' ? req.body : undefined,
            },
            ip_address: req.ip || req.socket.remoteAddress,
          });
        } catch (e) {
          console.error('[AuditMiddleware] Error writing audit log:', e);
        }
      }
      return originalSend.call(this, body);
    };

    next();
  };
}
