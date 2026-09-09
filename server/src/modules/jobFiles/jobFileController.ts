import { Request, Response } from 'express';
import { db } from '../../database/db';
import { successResponse, errorResponse } from '../../utils/response';

export class JobFileController {
  public static async getAll(req: Request, res: Response) {
    return successResponse(res, Array.from(db.jobFiles.values()));
  }

  public static async create(req: Request, res: Response) {
    try {
      const { file_number, city_authority_id, area_id, land_parcel_id, client_id, status, notes } = req.body;
      if (!file_number) return errorResponse(res, 'VALIDATION_ERROR', 400, 'رقم الملف مطلوب');
      const record = db.createJobFile({
        file_number,
        city_authority_id: city_authority_id ? parseInt(city_authority_id, 10) : undefined,
        area_id: area_id ? parseInt(area_id, 10) : undefined,
        land_parcel_id: land_parcel_id ? parseInt(land_parcel_id, 10) : undefined,
        client_id: client_id ? parseInt(client_id, 10) : undefined,
        status: status || 'OPEN',
        notes,
      });
      return successResponse(res, record, 'تم إنشاء ملف العمل بنجاح', 201);
    } catch (error: any) {
      return errorResponse(res, 'CREATE_FAILED', 400, error.message);
    }
  }

  public static async update(req: Request, res: Response) {
    const id = parseInt(req.params.id, 10);
    const existing = db.jobFiles.get(id);
    if (!existing) return errorResponse(res, 'NOT_FOUND', 404, 'ملف العمل غير موجود');
    const updated = { ...existing, ...req.body };
    db.jobFiles.set(id, updated);
    return successResponse(res, updated);
  }

  public static async delete(req: Request, res: Response) {
    const id = parseInt(req.params.id, 10);
    const success = db.jobFiles.delete(id);
    if (!success) return errorResponse(res, 'NOT_FOUND', 404, 'ملف العمل غير موجود');
    return successResponse(res, { id });
  }
}
