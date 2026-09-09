/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/reportService.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة إدارة الأعمال الخاصة بالتقارير (Report Service - Phase 8).
 * تقتصر مسؤولية هذا الملف حصرياً على:
 * - قراءة بيانات الإيرادات والمصروفات والتصنيفات من IndexedDB.
 * - تطبيق فلاتر البحث (من تاريخ، إلى تاريخ، نوع التقرير، التصنيف).
 * - التحقق من صحة التواريخ (من تاريخ <= إلى تاريخ).
 * - توليد كافة أنواع التقارير (تقرير الإيرادات، تقرير المصروفات، التقرير المالي العام، تقرير حسب التصنيف).
 * - فرز النتائج تصاعدياً حسب التاريخ ووقت الإنشاء.
 * - حساب الإجماليات بدقة (إجمالي الإيرادات، إجمالي المصروفات، صافي الرصيد، وعدد العمليات).
 * 
 * القواعد المعمارية:
 * ------------------
 * يمنع منعاً باتاً التعامل مع عناصر الواجهة (DOM) داخل هذا الملف.
 * ============================================================================
 */

import { DB_CONSTANTS } from './constants.js';
import { StorageManager } from './storage.js';
import { MESSAGES } from './messages.js';
import { BusinessEngine } from './businessEngine.js';

export const ReportService = {
  /**
   * توليد التقرير المالي المطلوب بناءً على الفلاتر المدخلة عبر BusinessEngine
   * @param {Object} filters 
   * @param {string} filters.fromDate - تاريخ البداية (YYYY-MM-DD)
   * @param {string} filters.toDate - تاريخ النهاية (YYYY-MM-DD)
   * @param {string} filters.reportType - نوع التقرير ('income' | 'expense' | 'general' | 'category')
   * @param {string|number} filters.categoryId - المعرف الفريد للتصنيف في تقرير التصنيفات
   * @returns {Promise<Object>} { reportType, items, summary, selectedCategoryInfo }
   */
  async generateReport(filters = {}) {
    const { fromDate = '', toDate = '', reportType = 'income' } = filters;

    // 1. التحقق من صحة نطاق التواريخ
    if (fromDate && toDate && fromDate > toDate) {
      throw new Error(MESSAGES.DATE_RANGE_INVALID);
    }

    // 2. قراءة البيانات المرجعية من قاعدة البيانات
    const [incomes, expenses, categories] = await Promise.all([
      StorageManager.getAllFromStore(DB_CONSTANTS.STORES.INCOMES),
      StorageManager.getAllFromStore(DB_CONSTANTS.STORES.EXPENSES),
      StorageManager.getAllFromStore(DB_CONSTANTS.STORES.CATEGORIES)
    ]);

    // 3. اعتماد محرك الأعمال المركزي لحساب واستخراج التقارير
    return BusinessEngine.calculateReport(reportType, incomes, expenses, categories, filters);
  },

  /**
   * فرز المصفوفة تصاعدياً عبر المحرك المركزي BusinessEngine
   * @param {Array} array 
   */
  sortItemsAscending(array) {
    BusinessEngine.sortTransactionsAscending(array);
  },

  /**
   * جلب التصنيفات المتاحة لقائمة الخيارات في الفلاتر
   * @returns {Promise<Array>} قائمة كافة التصنيفات
   */
  async getAllCategories() {
    return await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.CATEGORIES);
  }
};

console.log('[ReportService] تم تحميل وحدة خدمات التقارير المستقلة بنجاح.');
