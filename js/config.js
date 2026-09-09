/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/config.js
 * 
 * مسؤولية الملف:
 * --------------
 * يحتوي هذا الملف فقط على البيانات التعريفية والإعدادات العامة للتطبيق:
 * - اسم البرنامج
 * - الإصدار
 * - اسم المبرمج
 * - إعدادات التطبيق العامة (اللغة، الاتجاه، وضع أوفلاين)
 * ============================================================================
 */

export const APP_CONFIG = {
  APP_NAME: 'برنامج إدارة الخزينة',
  APP_VERSION: 'V1.1.0 Stable',
  PROGRAMMER: 'أ/ محمد عدلي',
  LANGUAGE: 'ar',
  DIRECTION: 'rtl',
  OFFLINE_MODE: true,

  // إعدادات التطبيق العامة
  APP_SETTINGS: {
    DEFAULT_CURRENCY: 'EGP',
    CURRENCY_SYMBOL: 'ج.م',
    TIMEZONE: 'Africa/Cairo'
  }
};

console.log(`[Config] تم تحميل إعدادات ${APP_CONFIG.APP_NAME} - الإصدار ${APP_CONFIG.APP_VERSION}`);
