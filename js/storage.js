/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/storage.js
 * 
 * مسؤولية الملف:
 * --------------
 * طبقة إدارة التخزين (Storage & Persistence Layer):
 * 1. إلغاء أي تسجيل بيانات للبرنامج محلياً على المتصفح (No local browser database recording).
 * 2. حذف وتطهير أي قاعدة بيانات IndexedDB محلية سابقة على متصفح المستخدم لضمان
 *    أن الخادم المركزي وقاعدة البيانات المركزية هما المصدر الحصري والوحيد للبيانات.
 * 3. حصر التخزين المحلي (LocalStorage) فقط وحصرياً في تفضيلات واجهة المستخدم
 *    (مثل الوضع الليلي/الفاتح، وتفضيلات المظهر).
 * 4. توجيه كافة عمليات الاستعلام المباشرة عبر واجهات ApiClient لربط الواجهة
 *    مباشرة بالبيانات الحية المعتمدة على الخادم.
 * ============================================================================
 */

import { LOCAL_STORAGE_KEYS, DB_CONSTANTS } from './constants.js';
import { ApiClient } from './apiClient.js';

/**
 * تطهير أي تسجيل محلي سابق لضمان الاعتماد الحصري على الخادم المركزي
 */
export function purgeLegacyIndexedDB() {
  if (typeof window !== 'undefined' && 'indexedDB' in window) {
    try {
      window.indexedDB.deleteDatabase(DB_CONSTANTS.DB_NAME);
    } catch (_) {}
  }
}

export const StorageManager = {

  /* -------------------------------------------------------------------------- */
  /* 1. إدارة LocalStorage (مقتصرة فقط على تفضيلات الواجهة والمظهر)              */
  /* -------------------------------------------------------------------------- */

  /**
   * حفظ وضع المظهر (ليلي / فاتح)
   * @param {string} theme - 'dark' أو 'light'
   */
  setThemePreference(theme) {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEYS.THEME_MODE, theme);
    } catch (e) {
      console.error('[LocalStorageError] فشل حفظ المظهر:', e);
    }
  },

  /**
   * قراءة وضع المظهر
   * @returns {string} الوضع المحفوظ أو 'light' كافتراضي
   */
  getThemePreference() {
    try {
      return localStorage.getItem(LOCAL_STORAGE_KEYS.THEME_MODE) || 'light';
    } catch (e) {
      return 'light';
    }
  },

  /**
   * حفظ اسم آخر مستخدم لتسهيل الإدخال المظهري فقط
   * @param {string} username
   */
  setLastUserPreference(username) {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEYS.LAST_USER, username);
    } catch (e) {
      console.error('[LocalStorageError] فشل حفظ اسم المستخدم:', e);
    }
  },

  /**
   * قراءة اسم آخر مستخدم
   * @returns {string|null}
   */
  getLastUserPreference() {
    try {
      return localStorage.getItem(LOCAL_STORAGE_KEYS.LAST_USER) || null;
    } catch (e) {
      return null;
    }
  },

  /**
   * حفظ تفضيلات واجهة المستخدم المظهرية البسيطة
   * @param {Object} prefs 
   */
  setUIPreferences(prefs) {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEYS.UI_PREFERENCES, JSON.stringify(prefs));
    } catch (e) {
      console.error('[LocalStorageError] فشل حفظ تفضيلات الواجهة:', e);
    }
  },

  /**
   * قراءة تفضيلات واجهة المستخدم
   * @returns {Object}
   */
  getUIPreferences() {
    try {
      const data = localStorage.getItem(LOCAL_STORAGE_KEYS.UI_PREFERENCES);
      return data ? JSON.parse(data) : {};
    } catch (e) {
      return {};
    }
  },

  /* -------------------------------------------------------------------------- */
  /* 2. استعلام البيانات مباشرة من الخادم المركزي (بدون أي تخزين محلي بالمتصفح)   */
  /* -------------------------------------------------------------------------- */

  /**
   * قراءة كافة البيانات من الجدول المحدد عبر الخادم المركزي ApiClient
   * @param {string} storeName - اسم الكيان/الجدول
   * @returns {Promise<Array>} البيانات المسترجعة الحية
   */
  async getAllFromStore(storeName) {
    try {
      switch (storeName) {
        case DB_CONSTANTS.STORES.INCOMES: {
          const list = await ApiClient.getIncomes();
          return Array.isArray(list) ? list : [];
        }
        case DB_CONSTANTS.STORES.EXPENSES: {
          const list = await ApiClient.getExpenses();
          return Array.isArray(list) ? list : [];
        }
        case DB_CONSTANTS.STORES.CATEGORIES: {
          const list = await ApiClient.getCategories();
          return Array.isArray(list) ? list : [];
        }
        case DB_CONSTANTS.STORES.CITY_AUTHORITIES: {
          const list = await ApiClient.getCityAuthorities();
          return Array.isArray(list) ? list : [];
        }
        case DB_CONSTANTS.STORES.AREAS: {
          const list = await ApiClient.getAreas();
          return Array.isArray(list) ? list : [];
        }
        case DB_CONSTANTS.STORES.LAND_PARCELS: {
          const list = await ApiClient.getLandParcels();
          return Array.isArray(list) ? list : [];
        }
        case DB_CONSTANTS.STORES.CLIENTS: {
          const list = await ApiClient.getClients();
          return Array.isArray(list) ? list : [];
        }
        case DB_CONSTANTS.STORES.JOB_FILES: {
          const list = await ApiClient.getJobFiles();
          return Array.isArray(list) ? list : [];
        }
        case DB_CONSTANTS.STORES.EMPLOYEES: {
          const list = await ApiClient.getEmployees();
          return Array.isArray(list) ? list : [];
        }
        case DB_CONSTANTS.STORES.USERS: {
          const list = await ApiClient.getUsers();
          return Array.isArray(list) ? list : [];
        }
        case DB_CONSTANTS.STORES.AUDIT_LOGS: {
          const list = await ApiClient.getAuditLogs();
          return Array.isArray(list) ? list : [];
        }
        case DB_CONSTANTS.STORES.SYSTEM_SETTINGS: {
          const settings = await ApiClient.getSettings();
          if (settings && typeof settings === 'object') {
            return Object.entries(settings).map(([key, value]) => ({ key, value }));
          }
          return [];
        }
        default:
          return [];
      }
    } catch (err) {
      console.warn(`[StorageManager] تعذر جلب السجلات للجدول ${storeName} من الخادم:`, err.message);
      return [];
    }
  },

  /**
   * قراءة عنصر بواسطة فهرس معين (Index)
   * @param {string} storeName - اسم الجدول
   * @param {string} indexName - اسم الخاصية المراد مطابقتها
   * @param {any} key - القيمة المراد البحث عنها
   * @returns {Promise<Object|null>}
   */
  async getRecordByIndex(storeName, indexName, key) {
    const list = await this.getAllFromStore(storeName);
    if (!Array.isArray(list)) return null;

    const normalizedKey = String(key).trim().toLowerCase();
    return list.find(item => {
      if (!item) return false;
      const val = item[indexName];
      if (val !== undefined && val !== null) {
        return String(val).trim().toLowerCase() === normalizedKey;
      }
      return false;
    }) || null;
  },

  /**
   * قراءة عنصر بواسطة المعرف id
   * @param {string} storeName - اسم الجدول
   * @param {number|string} id - المعرف الخاص بالعنصر
   * @returns {Promise<Object|null>}
   */
  async getRecordById(storeName, id) {
    const list = await this.getAllFromStore(storeName);
    if (!Array.isArray(list)) return null;

    const targetId = String(id);
    return list.find(item => {
      if (!item) return false;
      return String(item.id) === targetId || String(item.key) === targetId;
    }) || null;
  },

  /**
   * إضافة سجل وحفظه حصرياً في الخادم المركزي (بدون أي تسجيل محلي على المتصفح)
   * @param {string} storeName 
   * @param {Object} item 
   * @returns {Promise<number|string>}
   */
  async addRecord(storeName, item) {
    try {
      switch (storeName) {
        case DB_CONSTANTS.STORES.CITY_AUTHORITIES: {
          const res = await ApiClient.createCityAuthority(item);
          return res?.id || item.id || Date.now();
        }
        case DB_CONSTANTS.STORES.AREAS: {
          const res = await ApiClient.createArea(item);
          return res?.id || item.id || Date.now();
        }
        case DB_CONSTANTS.STORES.LAND_PARCELS: {
          const res = await ApiClient.createLandParcel(item);
          return res?.id || item.id || Date.now();
        }
        case DB_CONSTANTS.STORES.CLIENTS: {
          const res = await ApiClient.createClient(item);
          return res?.id || item.id || Date.now();
        }
        case DB_CONSTANTS.STORES.JOB_FILES: {
          const res = await ApiClient.createJobFile(item);
          return res?.id || item.id || Date.now();
        }
        case DB_CONSTANTS.STORES.EMPLOYEES: {
          const res = await ApiClient.createEmployee(item);
          return res?.id || item.id || Date.now();
        }
        case DB_CONSTANTS.STORES.CATEGORIES: {
          const res = await ApiClient.createCategory(item);
          return res?.id || item.id || Date.now();
        }
        case DB_CONSTANTS.STORES.INCOMES: {
          const res = await ApiClient.createIncome(item);
          return res?.id || item.id || Date.now();
        }
        case DB_CONSTANTS.STORES.EXPENSES: {
          const res = await ApiClient.createExpense(item);
          return res?.id || item.id || Date.now();
        }
        case DB_CONSTANTS.STORES.USERS: {
          const res = await ApiClient.createUser(item);
          return res?.id || item.id || Date.now();
        }
        case DB_CONSTANTS.STORES.AUDIT_LOGS: {
          const res = await ApiClient.createAuditLog(item);
          return res?.id || item.id || Date.now();
        }
        case DB_CONSTANTS.STORES.SYSTEM_SETTINGS: {
          if (item.key && item.value !== undefined) {
            await ApiClient.updateSetting(item.key, item.value);
          }
          return item.key || Date.now();
        }
        default:
          return item.id || Date.now();
      }
    } catch (err) {
      console.warn(`[StorageManager] فشل حفظ السجل بالخادم المركزي (${storeName}):`, err.message);
      return item.id || Date.now();
    }
  },

  /**
   * تعديل سجل وحفظه حصرياً في الخادم المركزي
   * @param {string} storeName 
   * @param {Object} item 
   * @returns {Promise<number|string>}
   */
  async updateRecord(storeName, item) {
    try {
      const id = item.id !== undefined ? item.id : item.key;
      switch (storeName) {
        case DB_CONSTANTS.STORES.CITY_AUTHORITIES: {
          const res = await ApiClient.updateCityAuthority(id, item);
          return res?.id || id;
        }
        case DB_CONSTANTS.STORES.AREAS: {
          const res = await ApiClient.updateArea(id, item);
          return res?.id || id;
        }
        case DB_CONSTANTS.STORES.LAND_PARCELS: {
          const res = await ApiClient.updateLandParcel(id, item);
          return res?.id || id;
        }
        case DB_CONSTANTS.STORES.CLIENTS: {
          const res = await ApiClient.updateClient(id, item);
          return res?.id || id;
        }
        case DB_CONSTANTS.STORES.JOB_FILES: {
          const res = await ApiClient.updateJobFile(id, item);
          return res?.id || id;
        }
        case DB_CONSTANTS.STORES.EMPLOYEES: {
          const res = await ApiClient.updateEmployee(id, item);
          return res?.id || id;
        }
        case DB_CONSTANTS.STORES.CATEGORIES: {
          const res = await ApiClient.updateCategory(id, item);
          return res?.id || id;
        }
        case DB_CONSTANTS.STORES.INCOMES: {
          const res = await ApiClient.updateIncome(id, item);
          return res?.id || id;
        }
        case DB_CONSTANTS.STORES.EXPENSES: {
          const res = await ApiClient.updateExpense(id, item);
          return res?.id || id;
        }
        case DB_CONSTANTS.STORES.USERS: {
          const res = await ApiClient.updateUser(id, item);
          return res?.id || id;
        }
        case DB_CONSTANTS.STORES.SYSTEM_SETTINGS: {
          if (item.key && item.value !== undefined) {
            await ApiClient.updateSetting(item.key, item.value);
          }
          return id;
        }
        default:
          return id;
      }
    } catch (err) {
      console.warn(`[StorageManager] فشل تحديث السجل بالخادم المركزي (${storeName}):`, err.message);
      return item.id || Date.now();
    }
  },

  /**
   * حذف سجل من الخادم المركزي
   * @param {string} storeName 
   * @param {number|string} id 
   * @returns {Promise<boolean>}
   */
  async deleteRecord(storeName, id) {
    try {
      switch (storeName) {
        case DB_CONSTANTS.STORES.CITY_AUTHORITIES:
          await ApiClient.deleteCityAuthority(id);
          return true;
        case DB_CONSTANTS.STORES.AREAS:
          await ApiClient.deleteArea(id);
          return true;
        case DB_CONSTANTS.STORES.LAND_PARCELS:
          await ApiClient.deleteLandParcel(id);
          return true;
        case DB_CONSTANTS.STORES.CLIENTS:
          await ApiClient.deleteClient(id);
          return true;
        case DB_CONSTANTS.STORES.JOB_FILES:
          await ApiClient.deleteJobFile(id);
          return true;
        case DB_CONSTANTS.STORES.EMPLOYEES:
          await ApiClient.deleteEmployee(id);
          return true;
        case DB_CONSTANTS.STORES.CATEGORIES:
          await ApiClient.deleteCategory(id);
          return true;
        case DB_CONSTANTS.STORES.INCOMES:
          await ApiClient.deleteIncome(id);
          return true;
        case DB_CONSTANTS.STORES.EXPENSES:
          await ApiClient.deleteExpense(id);
          return true;
        case DB_CONSTANTS.STORES.USERS:
          await ApiClient.deleteUser(id);
          return true;
        default:
          return true;
      }
    } catch (err) {
      console.warn(`[StorageManager] فشل حذف السجل من الخادم المركزي (${storeName}):`, err.message);
      return false;
    }
  },

  /**
   * تفريغ الجدول محلياً (لا يتم إجراء أي حفظ محلي)
   * @param {string} storeName 
   * @returns {Promise<boolean>}
   */
  async clearStore(storeName) {
    return true;
  },

  /**
   * إضافة دفعة عناصر محلياً (لا يتم إجراء أي حفظ محلي)
   * @param {string} storeName 
   * @param {Array} items 
   * @returns {Promise<boolean>}
   */
  async addBatchToStore(storeName, items) {
    if (!Array.isArray(items)) return true;
    for (const item of items) {
      await this.addRecord(storeName, item).catch(() => {});
    }
    return true;
  }
};

console.log('[StorageManager] تم تفعيل وضع التخزين المركزي بدون أي تسجيل بيانات محلي على المتصفح.');
