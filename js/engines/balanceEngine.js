/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/engines/balanceEngine.js
 * 
 * مسؤولية الملف:
 * --------------
 * محرك الأرصدة والإجماليات المالي المستقل (BalanceEngine - Phase 4).
 * مسؤول حصرياً عن حساب الأرصدة، صافي الربح، الرصيد التراكمي وميزانيات المشاريع.
 * ============================================================================
 */

export const BalanceEngine = {
  /**
   * حساب صافي الرصيد (الإيرادات - المصروفات)
   * @param {number} totalIncome - إجمالي الإيرادات
   * @param {number} totalExpense - إجمالي المصروفات
   * @returns {number} صافي الرصيد
   */
  calculateBalance(totalIncome = 0, totalExpense = 0) {
    return (Number(totalIncome) || 0) - (Number(totalExpense) || 0);
  },

  /**
   * حساب صافي الربح (Net Profit)
   * @param {number} totalIncome 
   * @param {number} totalExpense 
   * @returns {number}
   */
  calculateNetProfit(totalIncome = 0, totalExpense = 0) {
    return this.calculateBalance(totalIncome, totalExpense);
  },

  /**
   * حساب إجمالي الإيرادات والمصروفات وصافي الرصيد
   * @param {Array} incomes - قائمة الإيرادات
   * @param {Array} expenses - قائمة المصروفات
   * @returns {Object} { totalIncome, totalExpense, netBalance, totalAmount, totalCount }
   */
  calculateTotals(incomes = [], expenses = []) {
    const totalIncome = incomes.reduce((sum, item) => sum + (parseFloat(item.amount || item.incomeAmount) || 0), 0);
    const totalExpense = expenses.reduce((sum, item) => sum + (parseFloat(item.amount || item.expenseAmount) || 0), 0);
    const netBalance = this.calculateBalance(totalIncome, totalExpense);
    const totalAmount = totalIncome + totalExpense;
    const totalCount = incomes.length + expenses.length;

    return {
      totalIncome,
      totalExpense,
      netBalance,
      totalAmount,
      totalCount
    };
  },

  /**
   * حساب الرصيد التراكمي (Running Balance) لقائمة عمليات مدمجة ومفرزة
   * @param {Array} items - المعاملات المفرزة تصاعدياً حسب التاريخ
   * @param {number} initialBalance - الرصيد الابتدائي (افتراضي 0)
   * @returns {Object} { items: itemsWithBalance, finalBalance, totalIncome, totalExpense }
   */
  calculateRunningBalance(items = [], initialBalance = 0) {
    let runningBalance = Number(initialBalance) || 0;
    let totalIncome = 0;
    let totalExpense = 0;

    const itemsWithBalance = items.map(item => {
      const incAmt = Number(item.incomeAmount || (item.type === 'income' ? item.amount : 0)) || 0;
      const expAmt = Number(item.expenseAmount || (item.type === 'expense' ? item.amount : 0)) || 0;

      if (item.type === 'income' || incAmt > 0) {
        runningBalance += incAmt;
        totalIncome += incAmt;
      } else if (item.type === 'expense' || expAmt > 0) {
        runningBalance -= expAmt;
        totalExpense += expAmt;
      }

      return {
        ...item,
        runningBalance
      };
    });

    return {
      items: itemsWithBalance,
      finalBalance: runningBalance,
      totalIncome,
      totalExpense
    };
  },

  /**
   * حساب ملخص مشروع أو فئة معينة
   * @param {Array} items - قائمة العمليات الخاصة بالمشروع/الفئة
   * @returns {Object} { totalIncome, totalExpense, netBalance, totalCount }
   */
  calculateProjectSummary(items = []) {
    let totalIncome = 0;
    let totalExpense = 0;

    items.forEach(item => {
      if (item.type === 'income') {
        totalIncome += (Number(item.amount || item.incomeAmount) || 0);
      } else if (item.type === 'expense') {
        totalExpense += (Number(item.amount || item.expenseAmount) || 0);
      }
    });

    return {
      totalIncome,
      totalExpense,
      netBalance: this.calculateBalance(totalIncome, totalExpense),
      totalCount: items.length
    };
  }
};
