/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/numberingService.js
 * 
 * مسؤولية الملف:
 * --------------
 * خدمة الترقيم التلقائي الاحترافي والمستقلة (NumberingService - Phase 7).
 * تتيح توليد الأرقام المرجعية والتسلسلية لكل من:
 * - ملفات الأعمال (Job Files)
 * - أذون القبض / الإيرادات (Receipt Vouchers)
 * - أذون الصرف / المصروفات (Payment Vouchers)
 * مع دعم قراءة وتحديث البادئات (Prefixes) من إعدادات النظام في IndexedDB.
 * ============================================================================
 */

import { DB_CONSTANTS } from './constants.js';
import { StorageManager } from './storage.js';
import { ApiClient } from './apiClient.js';

export const NumberingService = {
  // البادئات الافتراضية للترقيم
  DEFAULT_PREFIXES: {
    jobPrefix: 'JOB-',
    receiptPrefix: 'REC-',
    paymentPrefix: 'PAY-'
  },

  /**
   * جلب البادئات الحالية من إعدادات النظام في PostgreSQL / IndexedDB
   * @returns {Promise<Object>} { jobPrefix, receiptPrefix, paymentPrefix }
   */
  async getPrefixes() {
    try {
      const settings = await ApiClient.getSettings();
      if (settings && settings.numbering_prefixes) {
        const val = settings.numbering_prefixes.value || settings.numbering_prefixes;
        return {
          jobPrefix: val.jobPrefix || this.DEFAULT_PREFIXES.jobPrefix,
          receiptPrefix: val.receiptPrefix || this.DEFAULT_PREFIXES.receiptPrefix,
          paymentPrefix: val.paymentPrefix || this.DEFAULT_PREFIXES.paymentPrefix
        };
      }
    } catch (e) {
      console.warn('[NumberingService] تعذر قراءة البادئات من الخادم، استخدام التخزين المحلي:', e.message);
    }

    try {
      const setting = await StorageManager.getRecordById(
        DB_CONSTANTS.STORES.SYSTEM_SETTINGS, 
        'numbering_prefixes'
      );
      if (setting && setting.value) {
        return {
          jobPrefix: setting.value.jobPrefix || this.DEFAULT_PREFIXES.jobPrefix,
          receiptPrefix: setting.value.receiptPrefix || this.DEFAULT_PREFIXES.receiptPrefix,
          paymentPrefix: setting.value.paymentPrefix || this.DEFAULT_PREFIXES.paymentPrefix
        };
      }
    } catch (e) {}

    return { ...this.DEFAULT_PREFIXES };
  },

  /**
   * حفظ البادئات المخصصة في إعدادات النظام في PostgreSQL و IndexedDB
   * @param {Object} prefixes 
   */
  async savePrefixes(prefixes) {
    const updated = {
      key: 'numbering_prefixes',
      value: {
        jobPrefix: (prefixes.jobPrefix || this.DEFAULT_PREFIXES.jobPrefix).trim(),
        receiptPrefix: (prefixes.receiptPrefix || this.DEFAULT_PREFIXES.receiptPrefix).trim(),
        paymentPrefix: (prefixes.paymentPrefix || this.DEFAULT_PREFIXES.paymentPrefix).trim()
      },
      updatedAt: new Date().toISOString()
    };

    try {
      await ApiClient.updateSetting('numbering_prefixes', updated.value);
    } catch (e) {
      console.warn('[NumberingService] تعذر حفظ البادئات على الخادم:', e.message);
    }

    await StorageManager.updateRecord(DB_CONSTANTS.STORES.SYSTEM_SETTINGS, updated);
    return updated.value;
  },

  /**
   * توليد رقم تسلسلي لبيان أعمال جديد (مثال: JOB-000001) من بيانات PostgreSQL المركزية
   * @returns {Promise<string>}
   */
  async generateJobFileNumber() {
    const { jobPrefix } = await this.getPrefixes();
    let jobs = [];
    try {
      jobs = await ApiClient.getJobFiles();
    } catch (e) {
      jobs = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.JOB_FILES);
    }

    let maxSeq = 0;
    jobs.forEach(job => {
      if (job.fileNumber && typeof job.fileNumber === 'string') {
        const val = job.fileNumber.trim();
        if (val.startsWith(jobPrefix)) {
          const numPart = parseInt(val.substring(jobPrefix.length), 10);
          if (!isNaN(numPart) && numPart > maxSeq) {
            maxSeq = numPart;
          }
        } else {
          const matches = val.match(/\d+/g);
          if (matches) {
            const lastNum = parseInt(matches[matches.length - 1], 10);
            if (!isNaN(lastNum) && lastNum > maxSeq) {
              maxSeq = lastNum;
            }
          }
        }
      }
    });

    const nextSeq = (maxSeq + 1).toString().padStart(6, '0');
    return `${jobPrefix}${nextSeq}`;
  },

  /**
   * توليد رقم إذن قبض / إيراد جديد (مثال: REC-000001) من بيانات PostgreSQL المركزية
   * @returns {Promise<string>}
   */
  async generateReceiptVoucherNumber() {
    const { receiptPrefix } = await this.getPrefixes();
    let incomes = [];
    try {
      incomes = await ApiClient.getIncomes();
    } catch (e) {
      incomes = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.INCOMES);
    }

    let maxSeq = 0;
    incomes.forEach(inc => {
      if (inc.operationNumber && typeof inc.operationNumber === 'string') {
        const val = inc.operationNumber.trim();
        if (val.startsWith(receiptPrefix)) {
          const numPart = parseInt(val.substring(receiptPrefix.length), 10);
          if (!isNaN(numPart) && numPart > maxSeq) {
            maxSeq = numPart;
          }
        } else {
          const matches = val.match(/\d+/g);
          if (matches) {
            const lastNum = parseInt(matches[matches.length - 1], 10);
            if (!isNaN(lastNum) && lastNum > maxSeq) {
              maxSeq = lastNum;
            }
          }
        }
      }
    });

    const nextSeq = (maxSeq + 1).toString().padStart(6, '0');
    return `${receiptPrefix}${nextSeq}`;
  },

  /**
   * توليد رقم إذن صرف / مصروف جديد (مثال: PAY-000001) من بيانات PostgreSQL المركزية
   * @returns {Promise<string>}
   */
  async generatePaymentVoucherNumber() {
    const { paymentPrefix } = await this.getPrefixes();
    let expenses = [];
    try {
      expenses = await ApiClient.getExpenses();
    } catch (e) {
      expenses = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.EXPENSES);
    }

    let maxSeq = 0;
    expenses.forEach(exp => {
      if (exp.operationNumber && typeof exp.operationNumber === 'string') {
        const val = exp.operationNumber.trim();
        if (val.startsWith(paymentPrefix)) {
          const numPart = parseInt(val.substring(paymentPrefix.length), 10);
          if (!isNaN(numPart) && numPart > maxSeq) {
            maxSeq = numPart;
          }
        } else {
          const matches = val.match(/\d+/g);
          if (matches) {
            const lastNum = parseInt(matches[matches.length - 1], 10);
            if (!isNaN(lastNum) && lastNum > maxSeq) {
              maxSeq = lastNum;
            }
          }
        }
      }
    });

    const nextSeq = (maxSeq + 1).toString().padStart(6, '0');
    return `${paymentPrefix}${nextSeq}`;
  }
};

console.log('[NumberingService] تم تحميل وحدة الترقيم الاحترافي التلقائي المستقلة بنجاح.');
