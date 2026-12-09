import { Request, Response } from 'express';
import { db } from '../../database/db';
import { successResponse, errorResponse } from '../../utils/response';

export class SettingsController {
  public static async getSettings(req: Request, res: Response) {
    const list = Array.from(db.settings.values());
    const result: Record<string, any> = {};
    for (const item of list) {
      result[item.key] = item.value;
    }
    return successResponse(res, result);
  }

  public static async updateSettings(req: Request, res: Response) {
    try {
      const { key, value } = req.body;
      if (!key || value === undefined) {
        return errorResponse(res, 'VALIDATION_ERROR', 400, 'المفتاح والقيمة مطلوبة');
      }

      const updatedRecord = {
        key,
        value,
        updated_at: new Date().toISOString(),
      };
      db.settings.set(key, updatedRecord);
      db.saveToDisk();
      return successResponse(res, updatedRecord, 'تم تحديث الإعدادات بنجاح');
    } catch (error: any) {
      return errorResponse(res, 'UPDATE_FAILED', 400, error.message);
    }
  }
}
