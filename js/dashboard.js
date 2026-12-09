/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/dashboard.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة إدارة لوحة التحكم الرئيسية (Dashboard Manager) للمرحلة الثالثة.
 * 
 * القواعد والقيود الهيكلية المعمارية (Architecture Constraints):
 * -------------------------------------------------------------
 * 1. مسؤولة فقط عن إدارة وتوفير بيانات لوحة التحكم وبطاقات الإحصائيات.
 * 2. عدم وضع أي منطق خاص بالإيرادات أو المصروفات أو المعاملات المالية الحقيقية.
 * 3. في هذه المرحلة تكون جميع القيم الافتراضية للبطاقات 0.00 (أو 0 لعدد العمليات).
 * 4. إرجاع كائنات البيانات المنظمة ليتم عرضها بمرونة عبر UIManager داخل ui.js.
 * ============================================================================
 */

import { DB_CONSTANTS } from './constants.js';
import { StorageManager } from './storage.js';
import { BusinessEngine } from './businessEngine.js';

export const DashboardManager = {
  summaryCache: {
    totalIncome: 0.00,
    totalExpenses: 0.00,
    currentBalance: 0.00,
    totalTransactions: 0,
    currencySymbol: 'ج.م'
  },

  /**
   * تحميل وحساب البيانات المالية الحقيقية من IndexedDB عبر BusinessEngine
   */
  async loadSummaryData() {
    try {
      const incomes = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.INCOMES);
      const expenses = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.EXPENSES);

      this.summaryCache = BusinessEngine.calculateDashboardSummary(incomes, expenses);
    } catch (e) {
      console.error('[DashboardManager] خطأ أثناء تحميل بيانات الملخص:', e);
    }
    return this.summaryCache;
  },

  /**
   * جلب ملخص الإحصائيات الحالي للوحة التحكم
   * @returns {Object} كائن يحتوي على إحصائيات لوحة التحكم
   */
  getSummaryData() {
    return this.summaryCache;
  },

  /**
   * تحميل وحساب ملخص المؤشرات التنفيذية للبطاقات التسع
   * @param {string} filter 
   * @param {string|null} startDate 
   * @param {string|null} endDate 
   * @returns {Promise<Object>}
   */
  async loadExecutiveSummary(filter = 'today', startDate = null, endDate = null) {
    try {
      const incomes = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.INCOMES).catch(() => []);
      const expenses = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.EXPENSES).catch(() => []);
      const jobFiles = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.JOB_FILES).catch(() => []);
      const clients = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.CLIENTS).catch(() => []);
      const parcels = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.LAND_PARCELS).catch(() => []);

      return BusinessEngine.calculateExecutiveSummary(
        incomes,
        expenses,
        jobFiles,
        clients,
        parcels,
        filter,
        startDate,
        endDate
      );
    } catch (e) {
      console.error('[DashboardManager] خطأ أثناء تحميل ملخص المؤشرات التنفيذية:', e);
      return {
        totalIncome: 0,
        totalExpenses: 0,
        netProfit: 0,
        totalVAT: 0,
        jobFilesCount: 0,
        clientsCount: 0,
        landParcelsCount: 0,
        receiptVouchersCount: 0,
        paymentVouchersCount: 0,
        currentBalance: 0,
        totalTransactions: 0,
        currencySymbol: 'ج.م'
      };
    }
  },

  /**
   * تنسيق المبالغ المالية مع إرفاق رمز العملة
   * @param {number} amount - المبلغ المالي
   * @returns {string} النص المنسق (مثال: "0.00 ج.م")
   */
  formatCurrency(amount) {
    const num = Number(amount) || 0;
    const formatted = num.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    return `${formatted} ج.م`;
  }
};

console.log('[DashboardManager] تم تحميل وحدة لوحة التحكم (Dashboard) بنجاح.');
