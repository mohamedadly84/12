/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/treasury.js
 * 
 * مسؤولية الملف:
 * --------------
 * نموذج العمليات التجارية المالية (Financial Treasury Business Model).
 * يختص بالمنطق البرمجي المالي وعمليات الحساب فقط.
 * 
 * ملاحظة هامة (منهجية التطوير المرحلي):
 * -----------------------------------
 * يقتصر هذا الملف في المرحلة الأولى على تعريف الدوال الهيكلية الجاهزة للتوسع
 * مع توفير الربط الأساسي مع طبقة التخزين المعتمدة على IndexedDB.
 * ============================================================================
 */

import { StorageManager } from './storage.js';
import { DB_CONSTANTS } from './constants.js';
import { BusinessEngine } from './businessEngine.js';

export const TreasuryModel = {
  /**
   * استرجاع سجل الإيرادات أوفلاين من قاعدة البيانات IndexedDB
   * @returns {Promise<Array>} قائمة الإيرادات
   */
  async getIncomes() {
    return await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.INCOMES);
  },

  /**
   * استرجاع سجل المصروفات أوفلاين من قاعدة البيانات IndexedDB
   * @returns {Promise<Array>} قائمة المصروفات
   */
  async getExpenses() {
    return await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.EXPENSES);
  },

  /**
   * حساب الإجماليات الإيرادات والمصروفات والصافي عبر المحرك المركزي
   */
  async getTotals() {
    const incomes = await this.getIncomes();
    const expenses = await this.getExpenses();
    return BusinessEngine.calculateTotals(incomes, expenses);
  },

  /**
   * تهيئة وتأكيد جاهزية النموذج المالي
   */
  initModel() {
    console.log('[TreasuryModel] نموذج بيانات الخزينة جاهز للعمل مع المحرك المركزي BusinessEngine أوفلاين.');
  }
};

console.log('[TreasuryModel] تم تحميل ملف نموذج الخزينة بنجاح.');
