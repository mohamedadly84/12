import { Request, Response } from 'express';
import { db } from '../../database/db';
import { successResponse, errorResponse } from '../../utils/response';

export class LandParcelController {
  public static async getAll(req: Request, res: Response) {
    return successResponse(res, Array.from(db.landParcels.values()));
  }

  public static async create(req: Request, res: Response) {
    try {
      const { area_id, city_authority_id, parcel_number, notes } = req.body;
      if (!area_id || !city_authority_id || !parcel_number) {
        return errorResponse(res, 'VALIDATION_ERROR', 400, 'المنطقة والجهاز ورقم قطعة الأرض مطلوبة');
      }
      const record = db.createLandParcel({
        area_id: parseInt(area_id, 10),
        city_authority_id: parseInt(city_authority_id, 10),
        parcel_number,
        notes,
      });
      return successResponse(res, record, 'تم إضافة قطعة الأرض بنجاح', 201);
    } catch (error: any) {
      return errorResponse(res, 'CREATE_FAILED', 400, error.message);
    }
  }

  public static async update(req: Request, res: Response) {
    const id = parseInt(req.params.id, 10);
    const existing = db.landParcels.get(id);
    if (!existing) return errorResponse(res, 'NOT_FOUND', 404, 'قطعة الأرض غير موجودة');
    const updated = { ...existing, ...req.body };
    db.landParcels.set(id, updated);
    db.saveToDisk();
    return successResponse(res, updated);
  }

  public static async delete(req: Request, res: Response) {
    const id = parseInt(req.params.id, 10);
    const success = db.landParcels.delete(id);
    if (!success) return errorResponse(res, 'NOT_FOUND', 404, 'غير موجودة');
    db.saveToDisk();
    return successResponse(res, { id });
  }
}
