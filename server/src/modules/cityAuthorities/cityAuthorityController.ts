import { Request, Response } from 'express';
import { db } from '../../database/db';
import { successResponse, errorResponse } from '../../utils/response';

export class CityAuthorityController {
  public static async getAll(req: Request, res: Response) {
    return successResponse(res, Array.from(db.cityAuthorities.values()));
  }

  public static async create(req: Request, res: Response) {
    try {
      const { name, status, notes } = req.body;
      if (!name) return errorResponse(res, 'VALIDATION_ERROR', 400, 'الاسم مطلوب');
      const record = db.createCityAuthority({ name, status: status || 'ACTIVE', notes });
      return successResponse(res, record, 'تم إضافة الجهاز بنجاح', 201);
    } catch (error: any) {
      return errorResponse(res, 'CREATE_FAILED', 400, error.message);
    }
  }

  public static async update(req: Request, res: Response) {
    const id = parseInt(req.params.id, 10);
    const existing = db.cityAuthorities.get(id);
    if (!existing) return errorResponse(res, 'NOT_FOUND', 404, 'جهاز المدينة غير موجود');
    const updated = { ...existing, ...req.body };
    db.cityAuthorities.set(id, updated);
    db.saveToDisk();
    return successResponse(res, updated);
  }

  public static async delete(req: Request, res: Response) {
    const id = parseInt(req.params.id, 10);
    const hasAreas = Array.from(db.areas.values()).some((a) => a.city_authority_id === id);
    if (hasAreas) return errorResponse(res, 'REFERENCE_ERROR', 400, 'لا يمكن حذف جهاز مرتبطة به مناطق');
    const success = db.cityAuthorities.delete(id);
    if (!success) return errorResponse(res, 'NOT_FOUND', 404, 'غير موجود');
    db.saveToDisk();
    return successResponse(res, { id });
  }
}
