import { Request, Response } from 'express';
import { db } from '../../database/db';
import { successResponse, errorResponse } from '../../utils/response';

export class AreaController {
  public static async getAll(req: Request, res: Response) {
    return successResponse(res, Array.from(db.areas.values()));
  }

  public static async create(req: Request, res: Response) {
    try {
      const { city_authority_id, name, status, notes } = req.body;
      if (!city_authority_id || !name) return errorResponse(res, 'VALIDATION_ERROR', 400, 'الجهاز والاسم مطلوبان');
      const record = db.createArea({ city_authority_id: parseInt(city_authority_id, 10), name, status: status || 'ACTIVE', notes });
      return successResponse(res, record, 'تم إضافة المنطقة بنجاح', 201);
    } catch (error: any) {
      return errorResponse(res, 'CREATE_FAILED', 400, error.message);
    }
  }

  public static async update(req: Request, res: Response) {
    const id = parseInt(req.params.id, 10);
    const existing = db.areas.get(id);
    if (!existing) return errorResponse(res, 'NOT_FOUND', 404, 'المنطقة غير موجودة');
    const updated = { ...existing, ...req.body };
    db.areas.set(id, updated);
    db.saveToDisk();
    return successResponse(res, updated);
  }

  public static async delete(req: Request, res: Response) {
    const id = parseInt(req.params.id, 10);
    const hasParcels = Array.from(db.landParcels.values()).some((p) => p.area_id === id);
    if (hasParcels) return errorResponse(res, 'REFERENCE_ERROR', 400, 'لا يمكن حذف منطقة مرتبطة بها قطع أراضي');
    const success = db.areas.delete(id);
    if (!success) return errorResponse(res, 'NOT_FOUND', 404, 'غير موجودة');
    db.saveToDisk();
    return successResponse(res, { id });
  }
}
