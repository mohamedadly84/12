/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/financialClosingService.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة إدارة وحكم الإقفال المالي للفترات (Financial Closing Service - Phase 9).
 * مسؤوليتها حظر إضافة أو تعديل أو حذف أي حركة مالية في الفترة المغلقة:
 * - إقفال يوم (Day Closing)
 * - إقفال شهر (Month Closing)
 * - إقفال سنة مالية (Year Closing)
 * - إعادة فتح الفترة الحالية حصرياً لمدير النظام (Admin Reopen).
 * - تسجيل محاولات الاختراق والتعديل على فترات مغلقة في Audit Logs.
 * ============================================================================
 */

import { DB_CONSTANTS } from './constants.js';
import { StorageManager } from './storage.js';
import { SessionManager } from './sessionManager.js';
import { ActivityService } from './activityService.js';
import { ApiClient } from './apiClient.js';

export const FinancialClosingService = {
  SETTING_KEY: 'closed_periods_list',

  /**
   * جلب قائمة الفترات المغلقة (PostgreSQL أولاً)
   * @returns {Promise<Array>}
   */
  async getClosedPeriods() {
    try {
      const settings = await ApiClient.getSettings();
      if (settings && settings[this.SETTING_KEY]) {
        const val = settings[this.SETTING_KEY];
        const periods = Array.isArray(val) ? val : (val.periods && Array.isArray(val.periods) ? val.periods : []);
        await StorageManager.updateRecord(DB_CONSTANTS.STORES.SYSTEM_SETTINGS, {
          key: this.SETTING_KEY,
          periods: periods,
          updatedAt: new Date().toISOString()
        }).catch(() => {});
        return periods;
      }
    } catch (e) {
      console.warn('[FinancialClosingService] تعذر قراءة الفترات المغلقة من الخادم، استخدام التخزين المحلي:', e.message);
    }

    try {
      const setting = await StorageManager.getRecordById(
        DB_CONSTANTS.STORES.SYSTEM_SETTINGS, 
        this.SETTING_KEY
      );
      if (setting && Array.isArray(setting.periods)) {
        return setting.periods;
      }
    } catch (err) {
      console.warn('[FinancialClosingService] تعذر قراءة الفترات المغلقة:', err);
    }
    return [];
  },

  /**
   * حفظ قائمة الفترات المغلقة في PostgreSQL و IndexedDB
   * @param {Array} periods 
   */
  async saveClosedPeriods(periods) {
    const recordPayload = {
      key: this.SETTING_KEY,
      periods: periods,
      updatedAt: new Date().toISOString()
    };

    try {
      await ApiClient.updateSetting(this.SETTING_KEY, recordPayload);
    } catch (e) {
      console.warn('[FinancialClosingService] تعذر حفظ الفترات المغلقة على الخادم:', e.message);
    }

    await StorageManager.updateRecord(DB_CONSTANTS.STORES.SYSTEM_SETTINGS, recordPayload);
    return periods;
  },

  /**
   * فحص ما إذا كان تاريخ معين يقع داخل فترة مغلقة
   * @param {string} dateStr - صيغة YYYY-MM-DD أو ISO String
   * @returns {Promise<{isClosed: boolean, period: Object|null}>}
   */
  async isDateClosed(dateStr) {
    if (!dateStr) return { isClosed: false, period: null };

    const formattedDate = dateStr.split('T')[0];
    const parts = formattedDate.split('-');
    if (parts.length < 3) return { isClosed: false, period: null };

    const year = parts[0];
    const month = `${parts[0]}-${parts[1]}`;
    const day = formattedDate;

    const closedPeriods = await this.getClosedPeriods();

    for (const p of closedPeriods) {
      if (p.type === 'day' && p.value === day) {
        return { isClosed: true, period: p };
      }
      if (p.type === 'month' && p.value === month) {
        return { isClosed: true, period: p };
      }
      if (p.type === 'year' && p.value === year) {
        return { isClosed: true, period: p };
      }
    }

    return { isClosed: false, period: null };
  },

  /**
   * التحقق المباشر قبل أي عملية إضافة أو تعديل أو حذف
   * يرمي خطأ ويسجل في سجلات التدقيق عند الانتهاك
   * @param {string} dateStr 
   * @param {string} actionTitle 
   */
  async checkDateNotClosed(dateStr, actionTitle = 'تعديل بيانات مالية') {
    const check = await this.isDateClosed(dateStr);
    if (check.isClosed) {
      const currentUser = SessionManager.getCurrentUser();
      await ActivityService.logActivity({
        actionType: 'محاولة تعديل فترة مغلقة',
        screen: 'الإقفال المالي',
        actionTitle: actionTitle,
        details: `محاولة اجراء (${actionTitle}) بتاريخ [${dateStr}] التابع للفترة المغلقة [${check.period.type}: ${check.period.value}] بواسطة (${currentUser ? currentUser.username : 'غير معروف'})`,
        status: 'فشل',
        errorMessage: 'الفترة مغلقة رسمياً'
      });

      throw new Error(`🔒 هذه الفترة المالية (${check.period.value}) مغلقة رسمياً. يمنع إضافة أو تعديل أو حذف أي حركة مالية داخلها.`);
    }
  },

  /**
   * إقفال فترة زمنية جديدة (مدير النظام فقط)
   * @param {Object} param0 { type: 'day'|'month'|'year', value: string, notes: string }
   */
  async closePeriod({ type, value, notes = '' }) {
    const currentUser = SessionManager.getCurrentUser();
    if (!currentUser || currentUser.role !== 'ADMIN') {
      await ActivityService.logActivity({
        actionType: 'إقفال مالية',
        screen: 'الإقفال المالي',
        actionTitle: 'طلب إقفال فترة',
        details: `محاولة إقفال الفترة (${type}: ${value}) بدون صلاحيات مدير نظام`,
        status: 'فشل',
        errorMessage: 'صلاحيات غير كافية'
      });
      throw new Error('عذراً، صلاحيات مدير النظام (Admin) مطلوبة لإقفال الفترات المالية.');
    }

    if (!type || !value) {
      throw new Error('يرجى تحديد نوع وقيمة الفترة المراد إقفالها.');
    }

    const periods = await this.getClosedPeriods();
    const periodId = `${type}_${value}`;

    if (periods.some(p => p.id === periodId)) {
      throw new Error(`الفترة (${value}) مغلقة بالفعل سابقاً.`);
    }

    const newClosed = {
      id: periodId,
      type,
      value,
      notes: notes ? notes.trim() : '',
      closedAt: new Date().toISOString(),
      closedBy: currentUser.username || currentUser.fullName || 'Admin'
    };

    periods.push(newClosed);
    await this.saveClosedPeriods(periods);

    await ActivityService.logActivity({
      actionType: 'إقفال مالية',
      screen: 'الإقفال المالي',
      actionTitle: `إقفال ${type === 'day' ? 'يوم' : type === 'month' ? 'شهر' : 'سنة مالية'}`,
      details: `تم إقفال الفترة المالية [${value}] بنجاح بواسطة (${currentUser.username}). ملاحظات: ${notes || 'لا يوجد'}`,
      status: 'نجاح'
    });

    return periods;
  },

  /**
   * إعادة فتح فترة مغلقة (مدير النظام فقط)
   * @param {string} periodId 
   */
  async reopenPeriod(periodId) {
    const currentUser = SessionManager.getCurrentUser();
    if (!currentUser || currentUser.role !== 'ADMIN') {
      await ActivityService.logActivity({
        actionType: 'إعادة فتح فترة',
        screen: 'الإقفال المالي',
        actionTitle: 'طلب إعادة فتح فترة',
        details: `محاولة فتح الفترة [${periodId}] بدون صلاحيات مدير نظام`,
        status: 'فشل',
        errorMessage: 'صلاحيات غير كافية'
      });
      throw new Error('عذراً، صلاحيات مدير النظام (Admin) مطلوبة لإعادة فتح الفترات المالية.');
    }

    let periods = await this.getClosedPeriods();
    const target = periods.find(p => p.id === periodId);

    if (!target) {
      throw new Error('الفترة المحددة غير موجودة في سجل الفترات المغلقة.');
    }

    periods = periods.filter(p => p.id !== periodId);
    await this.saveClosedPeriods(periods);

    await ActivityService.logActivity({
      actionType: 'إعادة فتح فترة',
      screen: 'الإقفال المالي',
      actionTitle: 'فك إقفال فترة مالية',
      details: `تم إعادة فتح الفترة المالية [${target.type}: ${target.value}] بنجاح بواسطة (${currentUser.username}).`,
      status: 'نجاح'
    });

    return periods;
  }
};

console.log('[FinancialClosingService] تم تحميل وحدة الإقفال المالي المستقلة V1.1.0 Enterprise بنجاح.');
