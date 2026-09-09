/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/backupService.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة إدارة الأعمال الخاصة بالنسخ الاحتياطي والاستعادة (Backup Service - Phase 9).
 * تقتصر مسؤولية هذا الملف حصرياً على:
 * - إنشاء النسخة الاحتياطية وتجهيز هيكل البيانات والملف.
 * - توليد اسم الملف بتنسيق Treasury_Backup_YYYY-MM-DD_HH-mm-ss.json.
 * - قراءة وتحليل محتوى الملف وسلامة JSON.
 * - التحقق من وجود metadata و applicationName و version.
 * - التحقق من توافق إصدار واسم البرنامج مع النسخة الاحتياطية.
 * - تفريغ وحذف البيانات الحالية من قاعدة البيانات IndexedDB.
 * - استعادة وإدراج البيانات من ملف النسخة الاحتياطية.
 * - حفظ واسترجاع تاريخ آخر نسخة احتياطية.
 * 
 * القواعد المعمارية:
 * ------------------
 * يمنع منعاً باتاً التعامل مع عناصر الواجهة (DOM) داخل هذا الملف.
 * ============================================================================
 */

import { DB_CONSTANTS } from './constants.js';
import { StorageManager } from './storage.js';
import { MESSAGES } from './messages.js';

const LAST_BACKUP_KEY = 'treasury_last_backup_timestamp';

export const BackupService = {
  /**
   * تجهيز بيانات النسخة الاحتياطية الكاملة واسم الملف
   * @returns {Promise<Object>} { jsonString, filename, createdAt }
   */
  async generateBackupData() {
    const now = new Date();
    const isoDate = now.toISOString();

    // 1. قراءة البيانات من كافة الـ Object Stores
    const storeNames = Object.values(DB_CONSTANTS.STORES);
    const storeEntries = await Promise.all(
      storeNames.map(async (storeName) => {
        const items = await StorageManager.getAllFromStore(storeName);
        return [storeName, items];
      })
    );

    const dataObj = Object.fromEntries(storeEntries);

    // 2. بناء الميتابايانات والبيانات بالتنسيق المطلوب
    const backupPayload = {
      metadata: {
        applicationName: 'برنامج إدارة الخزينة',
        version: 'V1.1.0 Stable',
        developer: 'أ/ محمد عدلي',
        createdAt: isoDate
      },
      data: dataObj
    };

    // 3. بناء اسم الملف بتنسيق Treasury_Backup_YYYY-MM-DD_HH-mm-ss.json
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');

    const filename = `Treasury_Backup_${year}-${month}-${day}_${hours}-${minutes}-${seconds}.json`;
    const jsonString = JSON.stringify(backupPayload, null, 2);

    // 4. حفظ تاريخ النسخة الاحتياطية
    this.saveLastBackupTimestamp(isoDate);

    return {
      jsonString,
      filename,
      createdAt: isoDate
    };
  },

  /**
   * التحقق من صحة وسلامة وتوافق ملف النسخة الاحتياطية
   * @param {Object} parsedData - الكائن الناتج عن تحليل ملف JSON
   * @returns {Object} الكائن المعتمد بعد الفحص
   */
  validateBackupData(parsedData) {
    if (!parsedData || typeof parsedData !== 'object') {
      throw new Error(MESSAGES.INVALID_BACKUP_FILE);
    }

    // التحقق من وجود الهيكل المعتمد
    const metadata = parsedData.metadata || parsedData;
    const { applicationName, version } = metadata;

    if (!metadata || !applicationName || !version) {
      throw new Error(MESSAGES.INVALID_BACKUP_FILE);
    }

    // التحقق من اسم وتوافق إصدار البرنامج
    const isAppMatch = applicationName === 'برنامج إدارة الخزينة' || applicationName.includes('إدارة الخزينة');
    const isVersionMatch = version === 'V1.0.0' || version === '1.0.0' || version === 'V1.1.0' || version === '1.1.0' || String(version).startsWith('V1.') || String(version).startsWith('1.');

    if (!isAppMatch || !isVersionMatch) {
      throw new Error(MESSAGES.INCOMPATIBLE_BACKUP_VERSION);
    }

    // التأكد من وجود البيانات
    const dataObj = parsedData.data || parsedData;
    if (!dataObj) {
      throw new Error(MESSAGES.INVALID_BACKUP_FILE);
    }

    return parsedData;
  },

  /**
   * استعادة البيانات من ملف النسخة الاحتياطية
   * @param {Object} parsedData 
   * @returns {Promise<boolean>}
   */
  async restoreBackupData(parsedData) {
    // 1. إعادة التأكيد والتحقق قبل التنفيذ
    const validData = this.validateBackupData(parsedData);
    const dataObj = validData.data || validData;

    const stores = Object.values(DB_CONSTANTS.STORES);

    // 2. حذف البيانات الحالية من جميع الجداول
    for (const storeName of stores) {
      await StorageManager.clearStore(storeName);
    }

    // 3. إضافة البيانات الجديدة المفرغة من الملف
    for (const storeName of stores) {
      const items = dataObj[storeName];
      if (items && Array.isArray(items) && items.length > 0) {
        await StorageManager.addBatchToStore(storeName, items);
      }
    }

    // 4. تحديث تاريخ آخر استعادة / نسخة احتياطية
    const restoreDate = validData.metadata?.createdAt || new Date().toISOString();
    this.saveLastBackupTimestamp(restoreDate);

    return true;
  },

  /**
   * حفظ تاريخ آخر نسخة احتياطية في LocalStorage
   * @param {string} timestamp 
   */
  saveLastBackupTimestamp(timestamp) {
    try {
      localStorage.setItem(LAST_BACKUP_KEY, timestamp);
    } catch (e) {
      console.error('[BackupServiceError] فشل حفظ تاريخ النسخة الاحتياطية:', e);
    }
  },

  /**
   * قراءة تاريخ آخر نسخة احتياطية
   * @returns {string|null}
   */
  getLastBackupTimestamp() {
    try {
      return localStorage.getItem(LAST_BACKUP_KEY) || null;
    } catch (e) {
      return null;
    }
  }
};

console.log('[BackupService] تم تحميل وحدة خدمة النسخ الاحتياطي المستقلة بنجاح.');
