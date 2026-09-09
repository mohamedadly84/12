/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/database.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة إدارة قاعدة البيانات الرئيسية (IndexedDB Manager).
 * يقتصر هذا الملف حصرياً على:
 * - فتح اتصال قاعدة البيانات IndexedDB.
 * - إعداد وإنشاء جميع الـ Object Stores المعرفة في constants.js عند الترقية (onupgradeneeded).
 * - التعامل مع التغيرات في الإصدار (Version Upgrade).
 * - إغلاق الاتصال بقاعدة البيانات بشكل أمن.
 * - إدارة الفهارس (Indexes) لكافة الجداول.
 * 
 * تحذير هام:
 * -----------
 * هذا الملف لا يحتوي على أي منطق تجاري (No Business Logic) ولا يكتب أي عمليات
 * خاصة بالإيرادات أو المصروفات أو التقارير.
 * ============================================================================
 */

import { DB_CONSTANTS } from './constants.js';

export class DatabaseManager {
  constructor() {
    this.dbName = DB_CONSTANTS.DB_NAME;
    this.version = DB_CONSTANTS.DB_VERSION;
    this.db = null;
  }

  /**
   * فتح الاتصال بقاعدة البيانات IndexedDB وإنشاء الجداول عند الحاجة
   * @returns {Promise<IDBDatabase>}
   */
  open() {
    // 1. إذا كان الاتصال مفتوحاً ونشطاً بالفعل
    if (this.db) {
      try {
        if (this.db.objectStoreNames) {
          return Promise.resolve(this.db);
        }
      } catch (e) {
        this.db = null;
      }
    }

    // 2. إذا كان هناك طلب فتح جاري حالياً لم يكتمل بعد (Race Condition Prevention)
    if (this.openingPromise) {
      return this.openingPromise;
    }

    // 3. إنشاء وعد جديد للفتح والتأكد من توحيد جميع الاستدعاءات المتزامنة
    this.openingPromise = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        const error = new Error('متصفحك لا يدعم قاعدة البيانات IndexedDB للعمل أوفلاين.');
        this.openingPromise = null;
        reject(error);
        return;
      }

      const request = indexedDB.open(this.dbName, this.version);

      /**
       * يتم استدعاء هذا الحدث عند إنشاء قاعدة البيانات لأول مرة أو ترقية الإصدار
       */
      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        console.log(`[Database] جاري إنشاء/ترقية جداول قاعدة البيانات إلى الإصدار ${this.version}...`);

        // 1. جدول المستخدمين (users)
        if (!db.objectStoreNames.contains(DB_CONSTANTS.STORES.USERS)) {
          const userStore = db.createObjectStore(DB_CONSTANTS.STORES.USERS, {
            keyPath: 'id',
            autoIncrement: true
          });
          userStore.createIndex('username', 'username', { unique: true });
          userStore.createIndex('role', 'role', { unique: false });
        } else {
          const transaction = event.target.transaction;
          const userStore = transaction.objectStore(DB_CONSTANTS.STORES.USERS);
          if (!userStore.indexNames.contains('username')) {
            userStore.createIndex('username', 'username', { unique: true });
          }
          if (!userStore.indexNames.contains('role')) {
            userStore.createIndex('role', 'role', { unique: false });
          }
        }

        // 2. جدول الإيرادات والمقبوضات (incomes)
        if (!db.objectStoreNames.contains(DB_CONSTANTS.STORES.INCOMES)) {
          const incomeStore = db.createObjectStore(DB_CONSTANTS.STORES.INCOMES, {
            keyPath: 'id',
            autoIncrement: true
          });
          incomeStore.createIndex('date', 'date', { unique: false });
          incomeStore.createIndex('categoryId', 'categoryId', { unique: false });
          incomeStore.createIndex('userId', 'userId', { unique: false });
          incomeStore.createIndex('jobFileId', 'jobFileId', { unique: false });
          incomeStore.createIndex('operationNumber', 'operationNumber', { unique: false });
        } else {
          const transaction = event.target.transaction;
          const incomeStore = transaction.objectStore(DB_CONSTANTS.STORES.INCOMES);
          if (!incomeStore.indexNames.contains('date')) {
            incomeStore.createIndex('date', 'date', { unique: false });
          }
          if (!incomeStore.indexNames.contains('categoryId')) {
            incomeStore.createIndex('categoryId', 'categoryId', { unique: false });
          }
          if (!incomeStore.indexNames.contains('userId')) {
            incomeStore.createIndex('userId', 'userId', { unique: false });
          }
          if (!incomeStore.indexNames.contains('jobFileId')) {
            incomeStore.createIndex('jobFileId', 'jobFileId', { unique: false });
          }
          if (!incomeStore.indexNames.contains('operationNumber')) {
            incomeStore.createIndex('operationNumber', 'operationNumber', { unique: false });
          }
        }

        // 3. جدول المصروفات والسحوبات (expenses)
        if (!db.objectStoreNames.contains(DB_CONSTANTS.STORES.EXPENSES)) {
          const expenseStore = db.createObjectStore(DB_CONSTANTS.STORES.EXPENSES, {
            keyPath: 'id',
            autoIncrement: true
          });
          expenseStore.createIndex('date', 'date', { unique: false });
          expenseStore.createIndex('categoryId', 'categoryId', { unique: false });
          expenseStore.createIndex('userId', 'userId', { unique: false });
          expenseStore.createIndex('jobFileId', 'jobFileId', { unique: false });
          expenseStore.createIndex('operationNumber', 'operationNumber', { unique: false });
        } else {
          const transaction = event.target.transaction;
          const expenseStore = transaction.objectStore(DB_CONSTANTS.STORES.EXPENSES);
          if (!expenseStore.indexNames.contains('date')) {
            expenseStore.createIndex('date', 'date', { unique: false });
          }
          if (!expenseStore.indexNames.contains('categoryId')) {
            expenseStore.createIndex('categoryId', 'categoryId', { unique: false });
          }
          if (!expenseStore.indexNames.contains('userId')) {
            expenseStore.createIndex('userId', 'userId', { unique: false });
          }
          if (!expenseStore.indexNames.contains('jobFileId')) {
            expenseStore.createIndex('jobFileId', 'jobFileId', { unique: false });
          }
          if (!expenseStore.indexNames.contains('operationNumber')) {
            expenseStore.createIndex('operationNumber', 'operationNumber', { unique: false });
          }
        }

        // 4. جدول التصنيفات المالية (categories)
        if (!db.objectStoreNames.contains(DB_CONSTANTS.STORES.CATEGORIES)) {
          const categoryStore = db.createObjectStore(DB_CONSTANTS.STORES.CATEGORIES, {
            keyPath: 'id',
            autoIncrement: true
          });
          categoryStore.createIndex('name', 'name', { unique: false });
          categoryStore.createIndex('type', 'type', { unique: false });
        } else {
          const transaction = event.target.transaction;
          const categoryStore = transaction.objectStore(DB_CONSTANTS.STORES.CATEGORIES);
          if (!categoryStore.indexNames.contains('name')) {
            categoryStore.createIndex('name', 'name', { unique: false });
          }
          if (!categoryStore.indexNames.contains('type')) {
            categoryStore.createIndex('type', 'type', { unique: false });
          }
        }

        // 5. جدول إعدادات النظام (settings)
        if (!db.objectStoreNames.contains(DB_CONSTANTS.STORES.SYSTEM_SETTINGS)) {
          db.createObjectStore(DB_CONSTANTS.STORES.SYSTEM_SETTINGS, {
            keyPath: 'key'
          });
        }

        // 6. جدول سجل العمليات والتدقيق (audit_logs)
        if (!db.objectStoreNames.contains(DB_CONSTANTS.STORES.AUDIT_LOGS)) {
          const logStore = db.createObjectStore(DB_CONSTANTS.STORES.AUDIT_LOGS, {
            keyPath: 'id',
            autoIncrement: true
          });
          logStore.createIndex('timestamp', 'timestamp', { unique: false });
          logStore.createIndex('userId', 'userId', { unique: false });
        } else {
          const transaction = event.target.transaction;
          const logStore = transaction.objectStore(DB_CONSTANTS.STORES.AUDIT_LOGS);
          if (!logStore.indexNames.contains('timestamp')) {
            logStore.createIndex('timestamp', 'timestamp', { unique: false });
          }
          if (!logStore.indexNames.contains('userId')) {
            logStore.createIndex('userId', 'userId', { unique: false });
          }
        }

        // 7. جدول أجهزة المدن (city_authorities) - Phase 5
        if (!db.objectStoreNames.contains(DB_CONSTANTS.STORES.CITY_AUTHORITIES)) {
          const cityStore = db.createObjectStore(DB_CONSTANTS.STORES.CITY_AUTHORITIES, {
            keyPath: 'id',
            autoIncrement: true
          });
          cityStore.createIndex('name', 'name', { unique: false });
          cityStore.createIndex('status', 'status', { unique: false });
        }

        // 8. جدول المناطق (areas) - Phase 5
        if (!db.objectStoreNames.contains(DB_CONSTANTS.STORES.AREAS)) {
          const areaStore = db.createObjectStore(DB_CONSTANTS.STORES.AREAS, {
            keyPath: 'id',
            autoIncrement: true
          });
          areaStore.createIndex('cityAuthorityId', 'cityAuthorityId', { unique: false });
          areaStore.createIndex('name', 'name', { unique: false });
          areaStore.createIndex('status', 'status', { unique: false });
        }

        // 9. جدول قطع الأراضي (land_parcels) - Phase 5
        if (!db.objectStoreNames.contains(DB_CONSTANTS.STORES.LAND_PARCELS)) {
          const parcelStore = db.createObjectStore(DB_CONSTANTS.STORES.LAND_PARCELS, {
            keyPath: 'id',
            autoIncrement: true
          });
          parcelStore.createIndex('areaId', 'areaId', { unique: false });
          parcelStore.createIndex('cityAuthorityId', 'cityAuthorityId', { unique: false });
          parcelStore.createIndex('parcelNumber', 'parcelNumber', { unique: false });
        }

        // 10. جدول العملاء (clients) - Phase 5
        if (!db.objectStoreNames.contains(DB_CONSTANTS.STORES.CLIENTS)) {
          const clientStore = db.createObjectStore(DB_CONSTANTS.STORES.CLIENTS, {
            keyPath: 'id',
            autoIncrement: true
          });
          clientStore.createIndex('name', 'name', { unique: false });
          clientStore.createIndex('phone', 'phone', { unique: false });
        }

        // 11. جدول بيانات الأعمال (job_files) - Phase 5
        if (!db.objectStoreNames.contains(DB_CONSTANTS.STORES.JOB_FILES)) {
          const jobStore = db.createObjectStore(DB_CONSTANTS.STORES.JOB_FILES, {
            keyPath: 'id',
            autoIncrement: true
          });
          jobStore.createIndex('fileNumber', 'fileNumber', { unique: true });
          jobStore.createIndex('cityAuthorityId', 'cityAuthorityId', { unique: false });
          jobStore.createIndex('areaId', 'areaId', { unique: false });
          jobStore.createIndex('landParcelId', 'landParcelId', { unique: false });
          jobStore.createIndex('clientId', 'clientId', { unique: false });
          jobStore.createIndex('status', 'status', { unique: false });
        }

        // 12. جدول الموظفين (employees) - الخاص بالعهد والسلف
        if (!db.objectStoreNames.contains(DB_CONSTANTS.STORES.EMPLOYEES)) {
          const empStore = db.createObjectStore(DB_CONSTANTS.STORES.EMPLOYEES, {
            keyPath: 'id',
            autoIncrement: true
          });
          empStore.createIndex('name', 'name', { unique: false });
          empStore.createIndex('phone', 'phone', { unique: false });
        } else {
          const transaction = event.target.transaction;
          const empStore = transaction.objectStore(DB_CONSTANTS.STORES.EMPLOYEES);
          if (!empStore.indexNames.contains('name')) {
            empStore.createIndex('name', 'name', { unique: false });
          }
          if (!empStore.indexNames.contains('phone')) {
            empStore.createIndex('phone', 'phone', { unique: false });
          }
        }
      };

      /**
       * عند نجاح فتح الاتصال بقاعدة البيانات
       */
      request.onsuccess = (event) => {
        this.db = event.target.result;
        this.openingPromise = null;

        // الاستماع لأحداث غلق أو تغير إصدار قاعدة البيانات لمنع التعارضات
        this.db.onversionchange = () => {
          console.warn('[Database] تم طلب تغيير إصدار قاعدة البيانات من تبويب آخر. جاري إغلاق الاتصال...');
          this.close();
        };

        this.db.onclose = () => {
          console.warn('[Database] تم إغلاق اتصال قاعدة البيانات.');
          this.db = null;
        };

        this.db.onerror = (evt) => {
          console.error('[DatabaseError] خطأ غير متوقع في قاعدة البيانات:', evt.target?.error);
        };

        console.log(`[Database] تم الاتصال بنجاح بقاعدة البيانات IndexedDB: (${this.dbName})`);
        resolve(this.db);
      };

      /**
       * عند منع فتح قاعدة البيانات (مثلاً بسبب الترقية في تبويب آخر)
       */
      request.onblocked = () => {
        console.warn('[Database] فتح قاعدة البيانات معطل مؤقتاً بسبب ترقية سابقة في تبويب آخر.');
      };

      /**
       * عند حدوث خطأ أثناء فتح قاعدة البيانات
       */
      request.onerror = (event) => {
        this.openingPromise = null;
        this.db = null;
        console.error('[DatabaseError] فشل فتح قاعدة البيانات IndexedDB:', event.target.error);
        reject(event.target.error);
      };
    });

    return this.openingPromise;
  }

  /**
   * إغلاق الاتصال بقاعدة البيانات بشكل أمن
   */
  close() {
    if (this.db) {
      try {
        this.db.close();
      } catch (e) {
        console.error('[Database] خطأ أثناء إغلاق قاعدة البيانات:', e);
      }
      this.db = null;
      console.log('[Database] تم إغلاق الاتصال بقاعدة البيانات أوفلاين.');
    }
    this.openingPromise = null;
  }

  /**
   * الحصول على الكائن الحالي لقاعدة البيانات
   * @returns {IDBDatabase | null}
   */
  getDB() {
    return this.db;
  }
}

// إنشاء نسخة واحدة مفردة (Singleton) للوحدة
export const dbManager = new DatabaseManager();

console.log('[DatabaseManager] تم تحميل وحدة إدارة قاعدة البيانات IndexedDB بنجاح.');
