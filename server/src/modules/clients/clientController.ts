import { Request, Response } from 'express';
import { db } from '../../database/db';
import { successResponse, errorResponse } from '../../utils/response';

export class ClientController {
  public static async getAll(req: Request, res: Response) {
    return successResponse(res, Array.from(db.clients.values()));
  }

  public static async create(req: Request, res: Response) {
    try {
      const { name, phone, notes } = req.body;
      if (!name) return errorResponse(res, 'VALIDATION_ERROR', 400, 'اسم العميل مطلوب');
      const record = db.createClient({ name, phone, notes });
      return successResponse(res, record, 'تم إضافة العميل بنجاح', 201);
    } catch (error: any) {
      return errorResponse(res, 'CREATE_FAILED', 400, error.message);
    }
  }

  public static async update(req: Request, res: Response) {
    const id = parseInt(req.params.id, 10);
    const existing = db.clients.get(id);
    if (!existing) return errorResponse(res, 'NOT_FOUND', 404, 'العميل غير موجود');
    const updated = { ...existing, ...req.body };
    db.clients.set(id, updated);
    db.saveToDisk();
    return successResponse(res, updated);
  }

  public static async delete(req: Request, res: Response) {
    const id = parseInt(req.params.id, 10);
    const success = db.clients.delete(id);
    if (!success) return errorResponse(res, 'NOT_FOUND', 404, 'العميل غير موجود');
    db.saveToDisk();
    return successResponse(res, { id });
  }
}
