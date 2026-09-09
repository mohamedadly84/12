import { db } from '../database/db';

export class ClosingProtectionService {
  public static isDateClosed(transactionDate: string): boolean {
    const setting = db.settings.get('financial_closing');
    if (!setting || !setting.value) return false;

    const { lastClosedDate, closings } = setting.value;

    if (lastClosedDate && transactionDate <= lastClosedDate) {
      return true;
    }

    if (Array.isArray(closings)) {
      for (const closing of closings) {
        if (closing.startDate && closing.endDate) {
          if (transactionDate >= closing.startDate && transactionDate <= closing.endDate) {
            return true;
          }
        }
      }
    }

    return false;
  }

  public static assertNotClosed(transactionDate: string) {
    if (this.isDateClosed(transactionDate)) {
      throw new Error(`لا يمكن إضافة أو تعديل أو حذف المعاملات المالية في الفترة المغلقة (${transactionDate})`);
    }
  }
}
