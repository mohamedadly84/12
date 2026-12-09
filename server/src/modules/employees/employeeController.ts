import { Request, Response } from 'express';
import { db } from '../../database/db';
import { successResponse, errorResponse } from '../../utils/response';

export class EmployeeController {
  public static async getAll(req: Request, res: Response) {
    return successResponse(res, Array.from(db.employees.values()));
  }

  public static async create(req: Request, res: Response) {
    try {
      const { name, phone, job_title, notes } = req.body;
      if (!name) return errorResponse(res, 'VALIDATION_ERROR', 400, 'اسم الموظف مطلوب');
      const record = db.createEmployee({ name, phone, job_title, notes });
      return successResponse(res, record, 'تم إضافة الموظف بنجاح', 201);
    } catch (error: any) {
      return errorResponse(res, 'CREATE_FAILED', 400, error.message);
    }
  }

  public static async update(req: Request, res: Response) {
    const id = parseInt(req.params.id, 10);
    const existing = db.employees.get(id);
    if (!existing) return errorResponse(res, 'NOT_FOUND', 404, 'الموظف غير موجود');
    const updated = { ...existing, ...req.body };
    db.employees.set(id, updated);
    db.saveToDisk();
    return successResponse(res, updated);
  }

  public static async delete(req: Request, res: Response) {
    const id = parseInt(req.params.id, 10);
    const success = db.employees.delete(id);
    if (!success) return errorResponse(res, 'NOT_FOUND', 404, 'الموظف غير موجود');
    db.saveToDisk();
    return successResponse(res, { id });
  }
}
