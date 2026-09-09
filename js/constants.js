/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/constants.js
 * 
 * مسؤولية الملف:
 * --------------
 * يقتصر هذا الملف على تعريف كافة الثوابت الهيكلية للمشروع:
 * - أسماء ومفاتيح جداول قاعدة البيانات المحلية IndexedDB (Object Stores).
 * - مفاتيح التخزين المسموحة فقط في LocalStorage (الإعدادات البسيطة).
 * - أسماء الأحداث العامة (Event Names).
 * - الثوابت التشغيلية العامة (App Constants).
 * ============================================================================
 */

export const DB_CONSTANTS = {
  // اسم وإصدار قاعدة البيانات
  DB_NAME: 'TreasuryDB_V1',
  DB_VERSION: 4,

  // أسماء الجداول المحلية (Object Stores)
  STORES: {
    USERS: 'users',                  // المستخدمين
    INCOMES: 'incomes',              // الإيرادات والمقبوضات
    EXPENSES: 'expenses',            // المصروفات والسحوبات
    CATEGORIES: 'categories',        // تصنيفات الحركة المالية
    SYSTEM_SETTINGS: 'settings',     // إعدادات البرنامج
    AUDIT_LOGS: 'audit_logs',        // سجل العمليات
    
    // جداول وحدة إدارة المشاريع وبيانات الأعمال (Phase 5)
    CITY_AUTHORITIES: 'city_authorities', // أجهزة المدن
    AREAS: 'areas',                       // المناطق
    LAND_PARCELS: 'land_parcels',         // قطع الأراضي
    CLIENTS: 'clients',                   // العملاء
    JOB_FILES: 'job_files',               // بيانات الأعمال
    EMPLOYEES: 'employees'                // الموظفين (سلف وعهد)
  }
};

export const LOCAL_STORAGE_KEYS = {
  // المسموح به فقط في LocalStorage
  THEME_MODE: 'treasury_theme_mode',       // الوضع الليلي / الفاتح
  LAST_USER: 'treasury_last_user',         // اسم آخر مستخدم
  UI_PREFERENCES: 'treasury_ui_prefs'      // تفضيلات الواجهة البسيطة
};

export const APP_EVENTS = {
  // أسماء الأحداث العامة للنظام
  DB_READY: 'treasury:db_ready',
  DB_ERROR: 'treasury:db_error',
  STATE_CHANGE: 'treasury:state_change'
};

console.log('[Constants] تم تحميل ملف الثوابت وأسماء Object Stores بنجاح.');
