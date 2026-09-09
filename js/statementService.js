/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/statementService.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة إدارة الأعمال الخاصة بكشف الحساب (Statement Service - Phase 7).
 * تقتصر مسؤولية هذا الملف حصرياً على:
 * - قراءة الإيرادات والمصروفات والتصنيفات من IndexedDB.
 * - دمج الإيرادات والمصروفات في قائمة واحدة موحدة.
 * - إعمال قواعد الفلترة (من تاريخ، إلى تاريخ، نوع العملية، الفئة).
 * - التحقق من صحة نطاق التواريخ (من تاريخ <= إلى تاريخ).
 * - الفرز تصاعدياً حسب التاريخ ووقت الإنشاء.
 * - حساب الرصيد التراكمي (Running Balance) بدءاً من الصفر لكل عملية.
 * - حساب الإجماليات (إجمالي الإيرادات، إجمالي المصروفات، الرصيد النهائي، وعدد العمليات).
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

export const StatementService = {
  /**
   * جلب كافة بيانات كشف الحساب المفلترة والمنظمة عبر BusinessEngine
   * @param {Object} filters - معايير البحث
   * @param {string} filters.fromDate - تاريخ البداية (YYYY-MM-DD)
   * @param {string} filters.toDate - تاريخ النهاية (YYYY-MM-DD)
   * @param {string} filters.type - نوع العملية ('all' | 'income' | 'expense')
   * @param {string|number} filters.categoryId - الفئة المحددة ('all' أو ID)
   * @returns {Promise<Object>} { items, summary }
   */
  async getStatement(filters = {}) {
    const { fromDate = '', toDate = '' } = filters;

    // 1. التحقق من صحة التواريخ
    if (fromDate && toDate && fromDate > toDate) {
      throw new Error(MESSAGES.DATE_RANGE_INVALID);
    }

    // 2. قراءة كافة البيانات اللازمة من IndexedDB
    const [incomes, expenses, categories] = await Promise.all([
      StorageManager.getAllFromStore(DB_CONSTANTS.STORES.INCOMES),
      StorageManager.getAllFromStore(DB_CONSTANTS.STORES.EXPENSES),
      StorageManager.getAllFromStore(DB_CONSTANTS.STORES.CATEGORIES)
    ]);

    // 3. اعتماد محرك الأعمال المركزي لحساب وتجهيز كشف الحساب
    return BusinessEngine.calculateStatement(incomes, expenses, categories, filters);
  },

  /**
   * جلب التصنيفات المناسبة لخيارات القائمة المنسدلة بناءً على نوع العملية المحدد
   * @param {string} type - 'all' | 'income' | 'expense'
   * @returns {Promise<Array>} قائمة التصنيفات
   */
  async getCategoriesForFilter(type = 'all') {
    const categories = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.CATEGORIES);
    if (type === 'income') {
      return categories.filter(c => c.type === 'income');
    }
    if (type === 'expense') {
      return categories.filter(c => c.type === 'expense');
    }
    return categories;
  }
};

console.log('[StatementService] تم تحميل وحدة خدمات كشف الحساب المستقلة بنجاح.');
