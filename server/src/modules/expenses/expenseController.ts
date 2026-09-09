import { Request, Response } from 'express';
import { db } from '../../database/db';
import { successResponse, errorResponse } from '../../utils/response';
import { ClosingProtectionService } from '../../services/closingProtectionService';

export class ExpenseController {
  public static async getAll(req: Request, res: Response) {
    const list = Array.from(db.expenses.values());
    return successResponse(res, list);
  }

  public static async getById(req: Request, res: Response) {
    const id = parseInt(req.params.id, 10);
    const item = db.expenses.get(id);
    if (!item) return errorResponse(res, 'NOT_FOUND', 404, 'سند الصرف غير موجود');
    return successResponse(res, item);
  }

  public static async create(req: any, res: Response) {
    try {
      db.beginTransaction();

      const {
        operation_number,
        date,
        amount,
        vat_rate,
        category_id,
        job_file_id,
        employee_id,
        is_advance,
        statement,
      } = req.body;

      if (!date || amount === undefined) {
        db.rollbackTransaction();
        return errorResponse(res, 'VALIDATION_ERROR', 400, 'برجاء تقديم المبلغ والتاريخ');
      }

      ClosingProtectionService.assertNotClosed(date);

      const numAmount = parseFloat(amount);
      if (isNaN(numAmount) || !isFinite(numAmount) || numAmount <= 0) {
        db.rollbackTransaction();
        return errorResponse(res, 'VALIDATION_ERROR', 400, 'قيمة المبلغ يجب أن تكون رقماً موجباً أكبر من الصفر');
      }
      const numVatRate = vat_rate !== undefined ? parseFloat(vat_rate) : 0.14;
      const vatAmount = numAmount * numVatRate;
      const netAmount = numAmount + vatAmount;

      const record = db.createExpense({
        operation_number,
        date,
        amount: numAmount,
        vat_rate: numVatRate,
        vat_amount: parseFloat(vatAmount.toFixed(2)),
        net_amount: parseFloat(netAmount.toFixed(2)),
        category_id: category_id ? parseInt(category_id, 10) : undefined,
        user_id: req.user?.id,
        job_file_id: job_file_id ? parseInt(job_file_id, 10) : undefined,
        employee_id: employee_id ? parseInt(employee_id, 10) : undefined,
        is_advance: Boolean(is_advance),
        statement,
      });

      db.commitTransaction();
      return successResponse(res, record, 'تم تسجيل سند الصرف بنجاح', 201);
    } catch (error: any) {
      if ((db as any).inTransaction) db.rollbackTransaction();
      return errorResponse(res, 'CREATE_EXPENSE_FAILED', 400, error.message);
    }
  }

  public static async update(req: Request, res: Response) {
    try {
      db.beginTransaction();

      const id = parseInt(req.params.id, 10);
      const existing = db.expenses.get(id);
      if (!existing) {
        db.rollbackTransaction();
        return errorResponse(res, 'NOT_FOUND', 404, 'سند الصرف غير موجود');
      }

      ClosingProtectionService.assertNotClosed(existing.date);

      const {
        date,
        amount,
        vat_rate,
        category_id,
        job_file_id,
        employee_id,
        is_advance,
        statement,
        operation_number,
      } = req.body;

      if (date) ClosingProtectionService.assertNotClosed(date);

      const updatedDate = date || existing.date;
      let updatedAmount = existing.amount;
      if (amount !== undefined) {
        const numAmount = parseFloat(amount);
        if (isNaN(numAmount) || !isFinite(numAmount) || numAmount <= 0) {
          db.rollbackTransaction();
          return errorResponse(res, 'VALIDATION_ERROR', 400, 'قيمة المبلغ يجب أن تكون رقماً موجباً أكبر من الصفر');
        }
        updatedAmount = numAmount;
      }
      const updatedVatRate = vat_rate !== undefined ? parseFloat(vat_rate) : existing.vat_rate;
      const vatAmount = updatedAmount * updatedVatRate;
      const netAmount = updatedAmount + vatAmount;

      const updatedRecord = {
        ...existing,
        operation_number: operation_number !== undefined ? operation_number : existing.operation_number,
        date: updatedDate,
        amount: updatedAmount,
        vat_rate: updatedVatRate,
        vat_amount: parseFloat(vatAmount.toFixed(2)),
        net_amount: parseFloat(netAmount.toFixed(2)),
        category_id: category_id !== undefined ? parseInt(category_id, 10) : existing.category_id,
        job_file_id: job_file_id !== undefined ? parseInt(job_file_id, 10) : existing.job_file_id,
        employee_id: employee_id !== undefined ? parseInt(employee_id, 10) : existing.employee_id,
        is_advance: is_advance !== undefined ? Boolean(is_advance) : existing.is_advance,
        statement: statement !== undefined ? statement : existing.statement,
      };

      db.expenses.set(id, updatedRecord);
      db.commitTransaction();
      return successResponse(res, updatedRecord, 'تم تعديل سند الصرف بنجاح');
    } catch (error: any) {
      if ((db as any).inTransaction) db.rollbackTransaction();
      return errorResponse(res, 'UPDATE_EXPENSE_FAILED', 400, error.message);
    }
  }

  public static async delete(req: Request, res: Response) {
    try {
      db.beginTransaction();

      const id = parseInt(req.params.id, 10);
      const existing = db.expenses.get(id);
      if (!existing) {
        db.rollbackTransaction();
        return errorResponse(res, 'NOT_FOUND', 404, 'سند الصرف غير موجود');
      }

      ClosingProtectionService.assertNotClosed(existing.date);

      db.expenses.delete(id);
      db.commitTransaction();
      return successResponse(res, { id }, 'تم حذف سند الصرف بنجاح');
    } catch (error: any) {
      if ((db as any).inTransaction) db.rollbackTransaction();
      return errorResponse(res, 'DELETE_EXPENSE_FAILED', 400, error.message);
    }
  }
}
