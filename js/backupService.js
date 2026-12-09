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
import { ApiClient } from './apiClient.js';

const LAST_BACKUP_KEY = 'treasury_last_backup_timestamp';

export const BackupService = {
  /**
   * تجهيز بيانات النسخة الاحتياطية الكاملة والشاملة لكافة بيانات البرنامج واسم الملف
   * @returns {Promise<Object>} { jsonString, filename, createdAt }
   */
  async generateBackupData() {
    const now = new Date();
    const isoDate = now.toISOString();

    let backupPayload = null;
    try {
      backupPayload = await ApiClient.getBackup();
    } catch (err) {
      console.warn('[BackupService] جاري تجميع النسخة الاحتياطية مباشرة من الخدمات:', err.message);
    }

    if (!backupPayload || !backupPayload.data) {
      // استخراج كافة البيانات عبر واجهات ApiClient لضمان شمولية كل سجلات البرنامج
      const [
        cityAuthorities,
        areas,
        landParcels,
        jobFiles,
        clients,
        incomes,
        expenses,
        employees,
        categories,
        users,
        settings,
        auditLogs
      ] = await Promise.all([
        ApiClient.getCityAuthorities().catch(() => []),
        ApiClient.getAreas().catch(() => []),
        ApiClient.getLandParcels().catch(() => []),
        ApiClient.getJobFiles().catch(() => []),
        ApiClient.getClients().catch(() => []),
        ApiClient.getIncomes().catch(() => []),
        ApiClient.getExpenses().catch(() => []),
        ApiClient.getEmployees().catch(() => []),
        ApiClient.getCategories().catch(() => []),
        ApiClient.getUsers().catch(() => []),
        ApiClient.getSettings().catch(() => ({})),
        ApiClient.getAuditLogs().catch(() => [])
      ]);

      backupPayload = {
        metadata: {
          applicationName: 'برنامج إدارة الخزينة',
          version: 'V1.1.0 Stable',
          developer: 'أ/ محمد عدلي',
          createdAt: isoDate,
          counts: {
            cityAuthorities: cityAuthorities.length,
            areas: areas.length,
            landParcels: landParcels.length,
            jobFiles: jobFiles.length,
            clients: clients.length,
            incomes: incomes.length,
            expenses: expenses.length,
            employees: employees.length,
            categories: categories.length,
            users: users.length,
            auditLogs: auditLogs.length
          }
        },
        data: {
          city_authorities: cityAuthorities,
          areas,
          land_parcels: landParcels,
          job_files: jobFiles,
          clients,
          incomes,
          expenses,
          employees,
          categories,
          users,
          settings,
          audit_logs: auditLogs,
          cityAuthorities,
          landParcels,
          jobFiles
        }
      };
    }

    // بناء اسم الملف بتنسيق Treasury_Backup_YYYY-MM-DD_HH-mm-ss.json
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');

    const filename = `Treasury_Backup_${year}-${month}-${day}_${hours}-${minutes}-${seconds}.json`;
    const jsonString = JSON.stringify(backupPayload, null, 2);

    // حفظ تاريخ النسخة الاحتياطية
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
   * استعادة البيانات من ملف النسخة الاحتياطية وتحديث السيرفر المركزي
   * @param {Object} parsedData 
   * @returns {Promise<boolean>}
   */
  async restoreBackupData(parsedData) {
    // 1. إعادة التأكيد والتحقق قبل التنفيذ
    const validData = this.validateBackupData(parsedData);
    
    // 2. إرسال النسخة الاحتياطية للخادم المركزي لاستعادة كافة البيانات
    await ApiClient.restoreBackup(validData);

    // 3. تحديث تاريخ آخر استعادة / نسخة احتياطية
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
