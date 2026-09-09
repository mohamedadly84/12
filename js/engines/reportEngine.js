/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/engines/reportEngine.js
 * 
 * مسؤولية الملف:
 * --------------
 * محرك التقارير المالية المستقل (ReportEngine - Phase 4).
 * مسؤول حصرياً عن معالجة وتوليد التقارير المالية المتنوعة (إيرادات، مصروفات، عام، تصنيفات).
 * ============================================================================
 */

import { BalanceEngine } from './balanceEngine.js';
import { SortEngine } from './sortEngine.js';

export const ReportEngine = {
  /**
   * حساب ومعالجة التقارير المالية المتنوعة (Report Logic Engine)
   * @param {string} reportType - ('income' | 'expense' | 'general' | 'category')
   * @param {Array} incomes 
   * @param {Array} expenses 
   * @param {Array} categories 
   * @param {Object} filters 
   * @returns {Object} { reportType, items, summary, selectedCategoryInfo }
   */
  calculateReport(reportType = 'income', incomes = [], expenses = [], categories = [], filters = {}) {
    const { fromDate = '', toDate = '', categoryId = 'all' } = filters;

    const categoryMap = new Map();
    categories.forEach(cat => {
      categoryMap.set(Number(cat.id), cat);
    });

    let items = [];
    let summary = {
      totalIncome: 0,
      totalExpense: 0,
      netBalance: 0,
      totalAmount: 0,
      totalCount: 0
    };
    let selectedCategoryInfo = null;

    switch (reportType) {
      case 'income': {
        const filteredIncomes = incomes.filter(inc => {
          if (fromDate && inc.date < fromDate) return false;
          if (toDate && inc.date > toDate) return false;
          return true;
        });

        items = filteredIncomes.map(inc => ({
          id: `income-${inc.id}`,
          date: inc.date,
          operationNumber: inc.operationNumber || `INC-${inc.id}`,
          type: 'income',
          typeLabel: 'إيراد',
          categoryId: Number(inc.categoryId),
          categoryName: categoryMap.get(Number(inc.categoryId))?.name || 'غير محدد',
          description: inc.description || '',
          amount: Number(inc.amount) || 0,
          incomeAmount: Number(inc.amount) || 0,
          expenseAmount: 0,
          notes: inc.notes || '',
          createdAt: inc.createdAt || inc.date
        }));

        SortEngine.sortTransactionsAscending(items);

        const totalIncome = items.reduce((sum, item) => sum + item.amount, 0);
        summary = {
          totalIncome,
          totalExpense: 0,
          netBalance: totalIncome,
          totalAmount: totalIncome,
          totalCount: items.length
        };
        break;
      }

      case 'expense': {
        const filteredExpenses = expenses.filter(exp => {
          if (fromDate && exp.date < fromDate) return false;
          if (toDate && exp.date > toDate) return false;
          return true;
        });

        items = filteredExpenses.map(exp => ({
          id: `expense-${exp.id}`,
          date: exp.date,
          operationNumber: exp.operationNumber || `EXP-${exp.id}`,
          type: 'expense',
          typeLabel: 'مصروف',
          categoryId: Number(exp.categoryId),
          categoryName: categoryMap.get(Number(exp.categoryId))?.name || 'غير محدد',
          description: exp.description || '',
          amount: Number(exp.amount) || 0,
          incomeAmount: 0,
          expenseAmount: Number(exp.amount) || 0,
          notes: exp.notes || '',
          createdAt: exp.createdAt || exp.date
        }));

        SortEngine.sortTransactionsAscending(items);

        const totalExpense = items.reduce((sum, item) => sum + item.amount, 0);
        summary = {
          totalIncome: 0,
          totalExpense,
          netBalance: -totalExpense,
          totalAmount: totalExpense,
          totalCount: items.length
        };
        break;
      }

      case 'general': {
        const combined = [];

        incomes.forEach(inc => {
          if (fromDate && inc.date < fromDate) return;
          if (toDate && inc.date > toDate) return;

          combined.push({
            id: `income-${inc.id}`,
            date: inc.date,
            operationNumber: inc.operationNumber || `INC-${inc.id}`,
            type: 'income',
            typeLabel: 'إيراد',
            categoryId: Number(inc.categoryId),
            categoryName: categoryMap.get(Number(inc.categoryId))?.name || 'غير محدد',
            description: inc.description || '',
            amount: Number(inc.amount) || 0,
            incomeAmount: Number(inc.amount) || 0,
            expenseAmount: 0,
            notes: inc.notes || '',
            createdAt: inc.createdAt || inc.date
          });
        });

        expenses.forEach(exp => {
          if (fromDate && exp.date < fromDate) return;
          if (toDate && exp.date > toDate) return;

          combined.push({
            id: `expense-${exp.id}`,
            date: exp.date,
            operationNumber: exp.operationNumber || `EXP-${exp.id}`,
            type: 'expense',
            typeLabel: 'مصروف',
            categoryId: Number(exp.categoryId),
            categoryName: categoryMap.get(Number(exp.categoryId))?.name || 'غير محدد',
            description: exp.description || '',
            amount: Number(exp.amount) || 0,
            incomeAmount: 0,
            expenseAmount: Number(exp.amount) || 0,
            notes: exp.notes || '',
            createdAt: exp.createdAt || exp.date
          });
        });

        items = combined;
        SortEngine.sortTransactionsAscending(items);

        const totals = BalanceEngine.calculateTotals(
          items.filter(i => i.type === 'income'),
          items.filter(i => i.type === 'expense')
        );

        summary = {
          totalIncome: totals.totalIncome,
          totalExpense: totals.totalExpense,
          netBalance: totals.netBalance,
          totalAmount: totals.totalAmount,
          totalCount: items.length
        };
        break;
      }

      case 'category': {
        if (categoryId && categoryId !== 'all') {
          selectedCategoryInfo = categoryMap.get(Number(categoryId)) || null;
        }

        const combined = [];

        incomes.forEach(inc => {
          if (fromDate && inc.date < fromDate) return;
          if (toDate && inc.date > toDate) return;
          if (categoryId && categoryId !== 'all' && Number(inc.categoryId) !== Number(categoryId)) return;

          combined.push({
            id: `income-${inc.id}`,
            date: inc.date,
            operationNumber: inc.operationNumber || `INC-${inc.id}`,
            type: 'income',
            typeLabel: 'إيراد',
            categoryId: Number(inc.categoryId),
            categoryName: categoryMap.get(Number(inc.categoryId))?.name || 'غير محدد',
            description: inc.description || '',
            amount: Number(inc.amount) || 0,
            incomeAmount: Number(inc.amount) || 0,
            expenseAmount: 0,
            notes: inc.notes || '',
            createdAt: inc.createdAt || inc.date
          });
        });

        expenses.forEach(exp => {
          if (fromDate && exp.date < fromDate) return;
          if (toDate && exp.date > toDate) return;
          if (categoryId && categoryId !== 'all' && Number(exp.categoryId) !== Number(categoryId)) return;

          combined.push({
            id: `expense-${exp.id}`,
            date: exp.date,
            operationNumber: exp.operationNumber || `EXP-${exp.id}`,
            type: 'expense',
            typeLabel: 'مصروف',
            categoryId: Number(exp.categoryId),
            categoryName: categoryMap.get(Number(exp.categoryId))?.name || 'غير محدد',
            description: exp.description || '',
            amount: Number(exp.amount) || 0,
            incomeAmount: 0,
            expenseAmount: Number(exp.amount) || 0,
            notes: exp.notes || '',
            createdAt: exp.createdAt || exp.date
          });
        });

        items = combined;
        SortEngine.sortTransactionsAscending(items);

        const totals = BalanceEngine.calculateTotals(
          items.filter(i => i.type === 'income'),
          items.filter(i => i.type === 'expense')
        );

        summary = {
          totalIncome: totals.totalIncome,
          totalExpense: totals.totalExpense,
          netBalance: totals.netBalance,
          totalAmount: totals.totalAmount,
          totalCount: items.length
        };
        break;
      }

      default:
        throw new Error('نوع التقرير غير معروف');
    }

    return {
      reportType,
      items,
      summary,
      selectedCategoryInfo
    };
  }
};
