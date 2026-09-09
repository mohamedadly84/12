/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/storage.js
 * 
 * مسؤولية الملف:
 * --------------
 * طبقة وسيطة للتخزين (Storage Abstraction Layer):
 * 1. إدارة LocalStorage حصرياً لتخزين الإعدادات الشاشية والتفضلية البسيطة:
 *    - الوضع الليلي (Dark/Light Theme)
 *    - اسم آخر مستخدم
 *    - تفضيلات الواجهة المظهرية
 * 
 * 2. توفير واجهة الاستعلام والعمليات العامة العامة لقاعدة البيانات IndexedDB 
 *    (Generic IndexedDB Async Helper Operations) للتعامل أوفلاين دون تداخل مع المنطق التجاري.
 * 
 * يمنع منعاً باتاً استخدام LocalStorage لحفظ البيانات المالية أو المستخدمين أو السجلات.
 * ============================================================================
 */

import { LOCAL_STORAGE_KEYS } from './constants.js';
import { dbManager } from './database.js';

export const StorageManager = {

  /* -------------------------------------------------------------------------- */
  /* 1. إدارة LocalStorage (مقتصرة فقط على التفضيلات البسيطة)                  */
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
   * حفظ اسم آخر مستخدم لتسهيل الإدخال المظهرية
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
  /* 2. عمليات IndexedDB العامة (Generic Database Operations)                   */
  /* -------------------------------------------------------------------------- */

  /**
   * قراءة كافة البيانات من Object Store معين في IndexedDB
   * @param {string} storeName - اسم الجدول في IndexedDB
   * @returns {Promise<Array>} البيانات المسترجعة
   */
  async getAllFromStore(storeName) {
    const db = await dbManager.open();
    if (!db.objectStoreNames.contains(storeName)) {
      throw new Error(`جدول التخزين "${storeName}" غير موجود في قاعدة البيانات.`);
    }
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.getAll();
      let result = [];

      request.onsuccess = () => {
        result = request.result || [];
      };

      transaction.oncomplete = () => {
        resolve(result);
      };

      transaction.onerror = (event) => {
        const err = transaction.error || request.error || (event && event.target && event.target.error);
        console.error(`[StorageManagerError] خطأ أثناء القراءة من ${storeName}:`, err);
        reject(err);
      };

      transaction.onabort = (event) => {
        const err = transaction.error || request.error || (event && event.target && event.target.error);
        console.error(`[StorageManagerError] تم إلغاء معاملة القراءة من ${storeName}:`, err);
        reject(err);
      };
    });
  },

  /**
   * قراءة عنصر من Object Store باستخدام فهرس معين (Index)
   * @param {string} storeName - اسم الجدول
   * @param {string} indexName - اسم الفهرس
   * @param {any} key - القيمة المراد البحث عنها
   * @returns {Promise<Object|null>} العنصر المسترجع أو null
   */
  async getRecordByIndex(storeName, indexName, key) {
    const db = await dbManager.open();
    if (!db.objectStoreNames.contains(storeName)) {
      throw new Error(`جدول التخزين "${storeName}" غير موجود في قاعدة البيانات.`);
    }
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);

      if (!store.indexNames.contains(indexName)) {
        reject(new Error(`الفهرس "${indexName}" غير موجود في جدول "${storeName}".`));
        return;
      }

      const index = store.index(indexName);
      const request = index.get(key);
      let result = null;

      request.onsuccess = () => {
        result = request.result || null;
      };

      transaction.oncomplete = () => {
        resolve(result);
      };

      transaction.onerror = (event) => {
        const err = transaction.error || request.error || (event && event.target && event.target.error);
        console.error(`[StorageManagerError] خطأ أثناء الاستعلام بالفهرس (${indexName}) من ${storeName}:`, err);
        reject(err);
      };

      transaction.onabort = (event) => {
        const err = transaction.error || request.error || (event && event.target && event.target.error);
        console.error(`[StorageManagerError] تم إلغاء معاملة الاستعلام بالفهرس من ${storeName}:`, err);
        reject(err);
      };
    });
  },

  /**
   * قراءة عنصر من Object Store باستخدام id
   * @param {string} storeName - اسم الجدول
   * @param {number|string} id - المعرف الخاص بالعنصر
   * @returns {Promise<Object|null>} العنصر المسترجع أو null
   */
  async getRecordById(storeName, id) {
    const db = await dbManager.open();
    if (!db.objectStoreNames.contains(storeName)) {
      throw new Error(`جدول التخزين "${storeName}" غير موجود في قاعدة البيانات.`);
    }
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.get(id);
      let result = null;

      request.onsuccess = () => {
        result = request.result || null;
      };

      transaction.oncomplete = () => {
        resolve(result);
      };

      transaction.onerror = (event) => {
        const err = transaction.error || request.error || (event && event.target && event.target.error);
        console.error(`[StorageManagerError] خطأ أثناء القراءة بالـ ID من ${storeName}:`, err);
        reject(err);
      };

      transaction.onabort = (event) => {
        const err = transaction.error || request.error || (event && event.target && event.target.error);
        console.error(`[StorageManagerError] تم إلغاء معاملة القراءة بالـ ID من ${storeName}:`, err);
        reject(err);
      };
    });
  },

  /**
   * إدراج عنصر جديد في Object Store معين
   * @param {string} storeName - اسم الجدول
   * @param {Object} item - العنصر المراد إدراجه
   * @returns {Promise<number|string>} المعرف الخاص بالعنصر
   */
  async addRecord(storeName, item) {
    const db = await dbManager.open();
    if (!db.objectStoreNames.contains(storeName)) {
      throw new Error(`جدول التخزين "${storeName}" غير موجود في قاعدة البيانات.`);
    }
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.add(item);
      let insertedId = null;

      request.onsuccess = (event) => {
        insertedId = event.target.result;
      };

      transaction.oncomplete = () => {
        resolve(insertedId);
      };

      transaction.onerror = (event) => {
        const err = transaction.error || request.error || (event && event.target && event.target.error);
        console.error(`[StorageManagerError] خطأ أثناء الإضافة في ${storeName}:`, err);
        reject(err);
      };

      transaction.onabort = (event) => {
        const err = transaction.error || request.error || (event && event.target && event.target.error);
        console.error(`[StorageManagerError] تم إلغاء معاملة الإضافة في ${storeName}:`, err);
        reject(err);
      };
    });
  },

  /**
   * تحديث عنصر موجود في Object Store معين
   * @param {string} storeName - اسم الجدول
   * @param {Object} item - العنصر المحدث مع معرفه
   * @returns {Promise<number|string>} المعرف الخاص بالعنصر
   */
  async updateRecord(storeName, item) {
    const db = await dbManager.open();
    if (!db.objectStoreNames.contains(storeName)) {
      throw new Error(`جدول التخزين "${storeName}" غير موجود في قاعدة البيانات.`);
    }
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.put(item);
      let updatedId = null;

      request.onsuccess = (event) => {
        updatedId = event.target.result;
      };

      transaction.oncomplete = () => {
        resolve(updatedId);
      };

      transaction.onerror = (event) => {
        const err = transaction.error || request.error || (event && event.target && event.target.error);
        console.error(`[StorageManagerError] خطأ أثناء التحديث في ${storeName}:`, err);
        reject(err);
      };

      transaction.onabort = (event) => {
        const err = transaction.error || request.error || (event && event.target && event.target.error);
        console.error(`[StorageManagerError] تم إلغاء معاملة التحديث في ${storeName}:`, err);
        reject(err);
      };
    });
  },

  /**
   * حذف عنصر من Object Store معين باستخدام id
   * @param {string} storeName - اسم الجدول
   * @param {number|string} id - المعرف الخاص بالعنصر
   * @returns {Promise<boolean>} نجاح العملية
   */
  async deleteRecord(storeName, id) {
    const db = await dbManager.open();
    if (!db.objectStoreNames.contains(storeName)) {
      throw new Error(`جدول التخزين "${storeName}" غير موجود في قاعدة البيانات.`);
    }
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      store.delete(id);

      transaction.oncomplete = () => {
        resolve(true);
      };

      transaction.onerror = (event) => {
        const err = transaction.error || (event && event.target && event.target.error);
        console.error(`[StorageManagerError] خطأ أثناء الحذف من ${storeName}:`, err);
        reject(err);
      };

      transaction.onabort = (event) => {
        const err = transaction.error || (event && event.target && event.target.error);
        console.error(`[StorageManagerError] تم إلغاء معاملة الحذف في ${storeName}:`, err);
        reject(err);
      };
    });
  },

  /**
   * تفريغ كافة البيانات من Object Store معين
   * @param {string} storeName - اسم الجدول
   * @returns {Promise<boolean>}
   */
  async clearStore(storeName) {
    const db = await dbManager.open();
    if (!db.objectStoreNames.contains(storeName)) {
      throw new Error(`جدول التخزين "${storeName}" غير موجود في قاعدة البيانات.`);
    }
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      store.clear();

      transaction.oncomplete = () => {
        resolve(true);
      };

      transaction.onerror = (event) => {
        const err = transaction.error || (event && event.target && event.target.error);
        console.error(`[StorageManagerError] خطأ أثناء تفريغ ${storeName}:`, err);
        reject(err);
      };

      transaction.onabort = (event) => {
        const err = transaction.error || (event && event.target && event.target.error);
        console.error(`[StorageManagerError] تم إلغاء معاملة تفريغ ${storeName}:`, err);
        reject(err);
      };
    });
  },

  /**
   * إضافة مصفوفة من العناصر إلى Object Store دفعة واحدة
   * @param {string} storeName - اسم الجدول
   * @param {Array} items - قائمة العناصر المراد إدراجها/تحديثها
   * @returns {Promise<boolean>}
   */
  async addBatchToStore(storeName, items) {
    if (!items || !Array.isArray(items) || items.length === 0) return true;
    const db = await dbManager.open();
    if (!db.objectStoreNames.contains(storeName)) {
      throw new Error(`جدول التخزين "${storeName}" غير موجود في قاعدة البيانات.`);
    }
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);

      transaction.oncomplete = () => resolve(true);

      transaction.onerror = (event) => {
        const err = transaction.error || (event && event.target && event.target.error);
        console.error(`[StorageManagerError] خطأ أثناء إدراج الدفعة في ${storeName}:`, err);
        reject(err);
      };

      transaction.onabort = (event) => {
        const err = transaction.error || (event && event.target && event.target.error);
        console.error(`[StorageManagerError] تم إلغاء معاملة إدراج الدفعة في ${storeName}:`, err);
        reject(err);
      };

      items.forEach(item => {
        store.put(item);
      });
    });
  }
};

console.log('[StorageManager] تم تحميل طبقة التخزين المحدثة (LocalStorage للتفضيلات فقط + IndexedDB للبيانات الرئيسية).');
