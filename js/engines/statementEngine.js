/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/engines/statementEngine.js
 * 
 * مسؤولية الملف:
 * --------------
 * محرك كشف الحساب المالي المستقل (StatementEngine - Phase 4).
 * مسؤول حصرياً عن معالجة وتجهيز وتبويب كشف الحساب والتصفية والحساب التراكمي.
 * ============================================================================
 */

import { BalanceEngine } from './balanceEngine.js';
import { SortEngine } from './sortEngine.js';

export const StatementEngine = {
  /**
   * حساب كشف الحساب الشامل (Statement Logic)
   * @param {Array} incomes - كافة الإيرادات
   * @param {Array} expenses - كافة المصروفات
   * @param {Array} categories - كافة التصنيفات
   * @param {Object} filters - { fromDate, toDate, type, categoryId }
   * @returns {Object} { items, summary }
   */
  calculateStatement(incomes = [], expenses = [], categories = [], filters = {}) {
    const { fromDate = '', toDate = '', type = 'all', categoryId = 'all' } = filters;

    // خريطة أسماء التصنيفات
    const categoryMap = new Map();
    categories.forEach(cat => {
      categoryMap.set(Number(cat.id), cat.name);
    });

    // توحيد البنية
    const unifiedList = [];

    if (type === 'all' || type === 'income') {
      incomes.forEach(inc => {
        unifiedList.push({
          id: `income-${inc.id}`,
          rawId: inc.id,
          operationNumber: inc.operationNumber || `INC-${inc.id}`,
          date: inc.date,
          type: 'income',
          typeLabel: 'إيراد',
          categoryId: Number(inc.categoryId),
          categoryName: categoryMap.get(Number(inc.categoryId)) || 'غير محدد',
          description: inc.description || '',
          notes: inc.notes || '',
          incomeAmount: Number(inc.amount) || 0,
          expenseAmount: 0,
          amount: Number(inc.amount) || 0,
          createdAt: inc.createdAt || inc.date
        });
      });
    }

    if (type === 'all' || type === 'expense') {
      expenses.forEach(exp => {
        unifiedList.push({
          id: `expense-${exp.id}`,
          rawId: exp.id,
          operationNumber: exp.operationNumber || `EXP-${exp.id}`,
          date: exp.date,
          type: 'expense',
          typeLabel: 'مصروف',
          categoryId: Number(exp.categoryId),
          categoryName: categoryMap.get(Number(exp.categoryId)) || 'غير محدد',
          description: exp.description || '',
          notes: exp.notes || '',
          incomeAmount: 0,
          expenseAmount: Number(exp.amount) || 0,
          amount: Number(exp.amount) || 0,
          createdAt: exp.createdAt || exp.date
        });
      });
    }

    // التصفية بحسب التواريخ والتصنيف
    const filteredList = unifiedList.filter(item => {
      if (fromDate && item.date < fromDate) return false;
      if (toDate && item.date > toDate) return false;
      if (categoryId !== 'all' && categoryId !== '' && categoryId !== null) {
        if (Number(item.categoryId) !== Number(categoryId)) return false;
      }
      return true;
    });

    // الفرز تصاعدياً حسب التاريخ ووقت الإنشاء
    SortEngine.sortTransactionsAscending(filteredList);

    // حساب الرصيد التراكمي والإجماليات
    const { items: itemsWithBalance, totalIncome, totalExpense } = BalanceEngine.calculateRunningBalance(filteredList, 0);

    return {
      items: itemsWithBalance,
      summary: {
        totalIncome,
        totalExpense,
        netBalance: BalanceEngine.calculateBalance(totalIncome, totalExpense),
        totalCount: itemsWithBalance.length
      }
    };
  }
};
