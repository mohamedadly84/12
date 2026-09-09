/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/engines/vatEngine.js
 * 
 * مسؤولية الملف:
 * --------------
 * محرك ضريبة القيمة المضافة المستقل (VATEngine - Phase 4).
 * مسؤول حصرياً عن حسابات الضرائب والقيمة المضافة للعمليات والفواتير.
 * ============================================================================
 */

export const VATEngine = {
  /**
   * حساب ضريبة القيمة المضافة (VAT)
   * @param {number} amount - المبلغ الصافي
   * @param {number} rate - نسبة الضريبة (افتراضي 0.14 = 14%)
   * @returns {Object} { amount, rate, vatAmount, totalWithVat }
   */
  calculateVAT(amount = 0, rate = 0.14) {
    const baseAmount = Number(amount) || 0;
    const taxRate = Number(rate) || 0;
    const vatAmount = Math.round((baseAmount * taxRate) * 100) / 100;
    const totalWithVat = Math.round((baseAmount + vatAmount) * 100) / 100;

    return {
      amount: baseAmount,
      rate: taxRate,
      vatAmount,
      totalWithVat
    };
  }
};
