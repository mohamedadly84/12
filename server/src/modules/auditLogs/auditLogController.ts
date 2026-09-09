import { Request, Response } from 'express';
import { db } from '../../database/db';
import { successResponse } from '../../utils/response';

export class AuditLogController {
  public static async getAll(req: Request, res: Response) {
    const logs = Array.from(db.auditLogs.values()).sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    return successResponse(res, logs);
  }
}
