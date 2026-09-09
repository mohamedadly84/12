/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/jobFileService.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة إدارة بيانات الأعمال (Job File Service - Phase 5).
 * - ربط بيانات الأعمال بجهاز المدينة، المنطقة، قطعة الأرض، والعميل.
 * - رقم الملف فريد ولا يمكن تكراره.
 * - يمكن إنشاء أكثر من بيان أعمال لنفس قطعة الأرض بشكل مستقل.
 * - لا تحتوي على أي معالجة مالية أو إيرادات أو مصروفات.
 * ============================================================================
 */

import { DB_CONSTANTS } from './constants.js';
import { StorageManager } from './storage.js';
import { NumberingService } from './numberingService.js';
import { FinancialClosingService } from './financialClosingService.js';
import { MESSAGES } from './messages.js';
import { ApiClient } from './apiClient.js';

export const JobFileService = {
  /**
   * توليد رقم ملف أعمال تلقائياً (مثال: JOB-000001)
   */
  async generateNextFileNumber() {
    return await NumberingService.generateJobFileNumber();
  },
  /**
   * جلب كافة بيانات الأعمال
   * @returns {Promise<Array>}
   */
  async getAll() {
    let local = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.JOB_FILES).catch(() => []);
    try {
      const list = await ApiClient.getJobFiles();
      if (Array.isArray(list) && list.length > 0) {
        // تحديث التخزين المحلي
        for (const job of list) {
          await StorageManager.updateRecord(DB_CONSTANTS.STORES.JOB_FILES, job).catch(() => {
            StorageManager.addRecord(DB_CONSTANTS.STORES.JOB_FILES, job).catch(() => {});
          });
        }
        return list.sort((a, b) => new Date(b.openDate || b.createdAt) - new Date(a.openDate || a.createdAt));
      }
    } catch (e) {
      console.warn('[JobFileService] تعذر الجلب من الخادم، استخدام التخزين المحلي:', e.message);
    }
    return local.sort((a, b) => new Date(b.openDate || b.createdAt) - new Date(a.openDate || a.createdAt));
  },

  /**
   * دالة مطابقة لـ getAll للرجوع السريع
   */
  async getAllJobFiles() {
    return await this.getAll();
  },

  /**
   * جلب بيانات الأعمال التابعة لقطعة أرض معينة
   * @param {number|string} landParcelId 
   * @returns {Promise<Array>}
   */
  async getByLandParcel(landParcelId) {
    const list = await this.getAll();
    return list.filter(job => Number(job.landParcelId) === Number(landParcelId));
  },

  /**
   * جلب بيان أعمال بلمعرف
   * @param {number|string} id 
   * @returns {Promise<Object|null>}
   */
  async getById(id) {
    const numId = Number(id);
    try {
      const list = await this.getAll();
      const found = list.find(j => Number(j.id) === numId);
      if (found) return found;
    } catch (e) {}
    return await StorageManager.getRecordById(DB_CONSTANTS.STORES.JOB_FILES, numId);
  },

  /**
   * إضافة بيان أعمال جديد
   * @param {Object} data - { fileNumber, cityAuthorityId, areaId, landParcelId, clientId, jobStatement, openDate, status, notes }
   * @returns {Promise<Object>}
   */
  async add(data) {
    let fileNumber = (data.fileNumber || '').trim();
    if (!fileNumber) {
      fileNumber = await this.generateNextFileNumber();
    }

    const jobStatement = (data.jobStatement || '').trim();
    if (!jobStatement) {
      throw new Error(MESSAGES.JOB_FILE_STATEMENT_REQUIRED);
    }

    if (!data.landParcelId) {
      throw new Error(MESSAGES.JOB_FILE_PARCEL_REQUIRED);
    }

    if (!data.clientId) {
      throw new Error(MESSAGES.JOB_FILE_CLIENT_REQUIRED);
    }

    const allJobs = await this.getAll();
    const isDuplicateNumber = allJobs.some(j => j.fileNumber.toLowerCase() === fileNumber.toLowerCase());
    if (isDuplicateNumber) {
      throw new Error(MESSAGES.JOB_FILE_DUPLICATE_NUMBER);
    }

    const targetDate = data.openDate || new Date().toISOString().split('T')[0];
    await FinancialClosingService.checkDateNotClosed(targetDate, 'فتح بيان أعمال جديد');

    const now = new Date().toISOString();
    const newRecord = {
      fileNumber,
      cityAuthorityId: Number(data.cityAuthorityId),
      areaId: Number(data.areaId),
      landParcelId: Number(data.landParcelId),
      clientId: Number(data.clientId),
      jobStatement,
      openDate: data.openDate || new Date().toISOString().split('T')[0],
      status: data.status || 'active',
      notes: (data.notes || '').trim(),
      createdAt: now,
      updatedAt: now
    };

    try {
      const serverCreated = await ApiClient.createJobFile(newRecord);
      if (serverCreated && serverCreated.id) {
        await StorageManager.addRecord(DB_CONSTANTS.STORES.JOB_FILES, serverCreated).catch(() => {});
        return serverCreated;
      }
    } catch (e) {
      console.warn('[JobFileService] تعذر الإضافة عبر الخادم، الحفظ المحلي:', e.message);
    }

    const id = await StorageManager.addRecord(DB_CONSTANTS.STORES.JOB_FILES, newRecord);
    return { ...newRecord, id };
  },

  /**
   * تعديل بيان أعمال
   * @param {number|string} id 
   * @param {Object} data 
   * @returns {Promise<Object>}
   */
  async update(id, data) {
    const numId = Number(id);
    const existing = await this.getById(numId);
    if (!existing) {
      throw new Error('بيان الأعمال غير موجود');
    }

    const fileNumber = (data.fileNumber || '').trim();
    if (!fileNumber) {
      throw new Error(MESSAGES.JOB_FILE_NUMBER_REQUIRED);
    }

    const jobStatement = (data.jobStatement || '').trim();
    if (!jobStatement) {
      throw new Error(MESSAGES.JOB_FILE_STATEMENT_REQUIRED);
    }

    if (!data.landParcelId) {
      throw new Error(MESSAGES.JOB_FILE_PARCEL_REQUIRED);
    }

    if (!data.clientId) {
      throw new Error(MESSAGES.JOB_FILE_CLIENT_REQUIRED);
    }

    const allJobs = await this.getAll();
    const isDuplicateNumber = allJobs.some(j => Number(j.id) !== numId && j.fileNumber.toLowerCase() === fileNumber.toLowerCase());
    if (isDuplicateNumber) {
      throw new Error(MESSAGES.JOB_FILE_DUPLICATE_NUMBER);
    }

    const targetDate = data.openDate || existing.openDate;
    await FinancialClosingService.checkDateNotClosed(existing.openDate, 'تعديل بيان أعمال');
    await FinancialClosingService.checkDateNotClosed(targetDate, 'تعديل بيان أعمال');

    const updatedRecord = {
      ...existing,
      fileNumber,
      cityAuthorityId: Number(data.cityAuthorityId),
      areaId: Number(data.areaId),
      landParcelId: Number(data.landParcelId),
      clientId: Number(data.clientId),
      jobStatement,
      openDate: data.openDate || existing.openDate,
      status: data.status || existing.status || 'active',
      notes: (data.notes || '').trim(),
      updatedAt: new Date().toISOString()
    };

    try {
      const serverUpdated = await ApiClient.updateJobFile(numId, updatedRecord);
      if (serverUpdated) {
        await StorageManager.updateRecord(DB_CONSTANTS.STORES.JOB_FILES, serverUpdated).catch(() => {});
        return serverUpdated;
      }
    } catch (e) {
      console.warn('[JobFileService] تعذر التعديل عبر الخادم، التعديل المحلي:', e.message);
    }

    await StorageManager.updateRecord(DB_CONSTANTS.STORES.JOB_FILES, updatedRecord);
    return updatedRecord;
  },

  /**
   * حذف بيان أعمال
   * @param {number|string} id 
   */
  async delete(id) {
    const numId = Number(id);
    const existing = await this.getById(numId);
    if (existing) {
      await FinancialClosingService.checkDateNotClosed(existing.openDate, 'حذف بيان أعمال');
    }

    const incomes = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.INCOMES);
    const expenses = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.EXPENSES);

    const hasIncomes = incomes.some(inc => Number(inc.jobFileId) === numId);
    const hasExpenses = expenses.some(exp => Number(exp.jobFileId) === numId);

    if (hasIncomes || hasExpenses) {
      throw new Error(MESSAGES.JOB_FILE_IN_USE);
    }

    try {
      await ApiClient.deleteJobFile(numId);
    } catch (e) {
      console.warn('[JobFileService] تعذر الحذف عبر الخادم، الحذف المحلي:', e.message);
    }

    await StorageManager.deleteRecord(DB_CONSTANTS.STORES.JOB_FILES, numId);
    return true;
  }
};
