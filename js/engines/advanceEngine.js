/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/engines/advanceEngine.js
 * 
 * مسؤولية الملف:
 * --------------
 * محرك السلف والمستحقات المستقل (AdvanceEngine - Phase 4).
 * مسؤول حصرياً عن حسابات أرصدة سلف الموظفين والتسويات والمستحقات.
 * ============================================================================
 */

export const AdvanceEngine = {
  /**
   * حساب رصيد سلف ومستحقات الموظف
   * @param {Array} advances - سلف الموظف (المبالغ الصادرة)
   * @param {Array} settlements - التسويات (المبالغ المسددة)
   * @returns {Object} { totalAdvances, totalSettlements, remainingBalance }
   */
  calculateEmployeeAdvanceBalance(advances = [], settlements = []) {
    const totalAdvances = advances.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
    const totalSettlements = settlements.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
    const remainingBalance = totalAdvances - totalSettlements;

    return {
      totalAdvances,
      totalSettlements,
      remainingBalance
    };
  }
};
