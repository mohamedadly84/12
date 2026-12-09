/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/engines/dashboardEngine.js
 * 
 * مسؤولية الملف:
 * --------------
 * محرك إحصائيات لوحة التحكم المستقل (DashboardEngine - Phase 4).
 * مسؤول حصرياً عن تجميع وحساب مؤشرات الأداء والملخص الإحصائي للوحة التحكم.
 * ============================================================================
 */

import { BalanceEngine } from './balanceEngine.js';
import { VATEngine } from './vatEngine.js';

export const DashboardEngine = {
  /**
   * حساب ملخص إحصائيات لوحة التحكم الرئيسيّة
   * @param {Array} incomes - قائمة الإيرادات
   * @param {Array} expenses - قائمة المصروفات
   * @returns {Object} { totalIncome, totalExpenses, currentBalance, totalTransactions, currencySymbol }
   */
  calculateDashboardSummary(incomes = [], expenses = []) {
    const totalIncome = incomes.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
    const totalExpenses = expenses.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
    const currentBalance = BalanceEngine.calculateBalance(totalIncome, totalExpenses);
    const totalTransactions = incomes.length + expenses.length;

    return {
      totalIncome,
      totalExpenses,
      currentBalance,
      totalTransactions,
      currencySymbol: 'ج.م'
    };
  },

  /**
   * حساب ملخص المؤشرات التنفيذية المتقدمة (Executive Dashboard Summary)
   * @param {Array} incomes 
   * @param {Array} expenses 
   * @param {Array} jobFiles 
   * @param {Array} clients 
   * @param {Array} parcels 
   * @param {string} filter - ('today' | 'week' | 'month' | 'year' | 'all' | 'custom')
   * @param {string|null} startDate 
   * @param {string|null} endDate 
   * @returns {Object}
   */
  calculateExecutiveSummary(incomes = [], expenses = [], jobFiles = [], clients = [], parcels = [], filter = 'today', startDate = null, endDate = null) {
    let filteredIncomes = incomes;
    let filteredExpenses = expenses;

    const getDateStr = (item) => {
      if (!item || !item.date) return '';
      return String(item.date).split('T')[0];
    };

    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const todayStr = `${year}-${month}-${day}`;

    if (filter === 'today') {
      filteredIncomes = incomes.filter(inc => getDateStr(inc) === todayStr);
      filteredExpenses = expenses.filter(exp => getDateStr(exp) === todayStr);
    } else if (filter === 'week') {
      const weekAgo = new Date(now);
      weekAgo.setDate(weekAgo.getDate() - 6);
      const weekAgoStr = `${weekAgo.getFullYear()}-${String(weekAgo.getMonth() + 1).padStart(2, '0')}-${String(weekAgo.getDate()).padStart(2, '0')}`;
      filteredIncomes = incomes.filter(inc => {
        const d = getDateStr(inc);
        return d >= weekAgoStr && d <= todayStr;
      });
      filteredExpenses = expenses.filter(exp => {
        const d = getDateStr(exp);
        return d >= weekAgoStr && d <= todayStr;
      });
    } else if (filter === 'month') {
      const monthStartStr = `${year}-${month}-01`;
      filteredIncomes = incomes.filter(inc => getDateStr(inc) >= monthStartStr);
      filteredExpenses = expenses.filter(exp => getDateStr(exp) >= monthStartStr);
    } else if (filter === 'year') {
      const yearStartStr = `${year}-01-01`;
      filteredIncomes = incomes.filter(inc => getDateStr(inc) >= yearStartStr);
      filteredExpenses = expenses.filter(exp => getDateStr(exp) >= yearStartStr);
    } else if (filter === 'all') {
      filteredIncomes = incomes;
      filteredExpenses = expenses;
    } else if (filter === 'custom') {
      if (startDate) {
        filteredIncomes = filteredIncomes.filter(inc => getDateStr(inc) >= startDate);
        filteredExpenses = filteredExpenses.filter(exp => getDateStr(exp) >= startDate);
      }
      if (endDate) {
        filteredIncomes = filteredIncomes.filter(inc => getDateStr(inc) <= endDate);
        filteredExpenses = filteredExpenses.filter(exp => getDateStr(exp) <= endDate);
      }
    }

    // إجمالي الفترات المحددة
    const totalIncome = filteredIncomes.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
    const totalExpenses = filteredExpenses.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
    const netProfit = BalanceEngine.calculateBalance(totalIncome, totalExpenses);

    // حساب رصيد الخزينة الكلي الحالي (إجمالي الإيرادات الكلية - إجمالي المصروفات الكلية)
    const allTotalIncome = incomes.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
    const allTotalExpenses = expenses.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
    const treasuryBalance = BalanceEngine.calculateBalance(allTotalIncome, allTotalExpenses);

    // حساب رصيد عهد الموظفين المتبقية (إجمالي العهد الصادرة للموظفين - إجمالي التسويات المسددة)
    const totalAdvances = expenses
      .filter(e => e.employeeId && Number(e.employeeId) > 0)
      .reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
    const totalSettlements = incomes
      .filter(i => i.employeeId && Number(i.employeeId) > 0)
      .reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
    const employeeCustodyBalance = totalAdvances - totalSettlements;

    const receiptVouchersCount = filteredIncomes.length;
    const paymentVouchersCount = filteredExpenses.length;
    const totalTransactions = receiptVouchersCount + paymentVouchersCount;

    return {
      totalIncome,
      totalExpenses,
      netProfit,
      treasuryBalance,
      employeeCustodyBalance,
      jobFilesCount: jobFiles.length,
      landParcelsCount: parcels.length,
      receiptVouchersCount,
      paymentVouchersCount,
      currentBalance: treasuryBalance,
      totalTransactions,
      currencySymbol: 'ج.م'
    };
  }
};
