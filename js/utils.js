/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/utils.js
 * 
 * مسؤولية الملف:
 * --------------
 * يوفر هذا الملف الأدوات ودوال المساعدة العامة (Utility Functions) التي تُستخدم
 * عبر مختلف وحدات النظام، مثل:
 * - تنسيق المبالغ المالية بالشكل العربي والعملة الرسمية.
 * - تنسيق التواريخ والأوقات باللغة العربية.
 * - توليد المعرفات الفريدة (UUIDs / Unique IDs).
 * - أدوات التحقق من صحة المدخلات.
 * ============================================================================
 */

import { APP_CONFIG } from './config.js';

export const Utils = {
  /**
   * تنسيق المبلغ المالي مع الفواصل والرمز
   * @param {number} amount - المبلغ المالي
   * @returns {string} المبلغ المنسق
   */
  formatMoney(amount = 0) {
    const num = Number(amount) || 0;
    const formatted = num.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    const symbol = APP_CONFIG.APP_SETTINGS?.CURRENCY_SYMBOL || APP_CONFIG.CURRENCY_SYMBOL || 'ج.م';
    return `${formatted} ${symbol}`;
  },

  /**
   * الحصول على التاريخ الحالي بتنسيق عربي واضح
   * @returns {string} التاريخ الحالي
   */
  getFormattedDate(dateInput = new Date()) {
    const date = new Date(dateInput);
    return new Intl.DateTimeFormat('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(date);
  },

  /**
   * توليد معرف فريد للمعاملات أو العمليات
   * @returns {string} المعرف الفريد
   */
  generateUniqueId() {
    return 'tx_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 9);
  },

  /**
   * التحقق مما إذا كان التطبيق يعمل أوفلاين
   * @returns {boolean}
   */
  isOffline() {
    return !navigator.onLine;
  },

  /**
   * تطهير النصوص لمنع هجمات الحقن النصي XSS
   * @param {any} str - النص المراد تطهيره
   * @returns {string} النص المطهّر
   */
  escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
};

console.log('[Utils] تم تحميل وحدة الأدوات ودوال المساعدة بنجاح.');
