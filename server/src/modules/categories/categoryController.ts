import { Request, Response } from 'express';
import { db } from '../../database/db';
import { successResponse, errorResponse } from '../../utils/response';

export class CategoryController {
  public static async getAll(req: Request, res: Response) {
    const list = Array.from(db.categories.values());
    return successResponse(res, list);
  }

  public static async create(req: Request, res: Response) {
    try {
      const { name, type, notes } = req.body;
      if (!name || !type) return errorResponse(res, 'VALIDATION_ERROR', 400, 'الاسم والتوعية مطلوية');
      const cat = db.createCategory({ name, type, notes });
      return successResponse(res, cat, 'تم إضافة التصنيف بنجاح', 201);
    } catch (error: any) {
      return errorResponse(res, 'CREATE_FAILED', 400, error.message);
    }
  }

  public static async update(req: Request, res: Response) {
    const id = parseInt(req.params.id, 10);
    const cat = db.categories.get(id);
    if (!cat) return errorResponse(res, 'NOT_FOUND', 404, 'التصنيف غير موجود');
    const { name, type, notes } = req.body;
    const updated = {
      ...cat,
      ...(name && { name }),
      ...(type && { type }),
      ...(notes !== undefined && { notes }),
    };
    db.categories.set(id, updated);
    db.saveToDisk();
    return successResponse(res, updated);
  }

  public static async delete(req: Request, res: Response) {
    const id = parseInt(req.params.id, 10);
    // Check references
    const hasIncome = Array.from(db.incomes.values()).some((i) => i.category_id === id);
    const hasExpense = Array.from(db.expenses.values()).some((e) => e.category_id === id);
    if (hasIncome || hasExpense) {
      return errorResponse(res, 'REFERENCE_ERROR', 400, 'لا يمكن حذف تصنيف مرتبطة به معاملات مالية');
    }
    const success = db.categories.delete(id);
    if (!success) return errorResponse(res, 'NOT_FOUND', 404, 'التصنيف غير موجود');
    db.saveToDisk();
    return successResponse(res, { id });
  }
}
