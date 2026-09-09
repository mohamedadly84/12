/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/activityService.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة إدارة وتسجيل مراقبة النشاط وسجلات التدقيق بالكامل (Activity Monitor & Audit Logs Service).
 * تقتصر مسؤوليتها على:
 * - تسجيل أصل وحركة وتفاصيل جميع العمليات (Login, Logout, Add, Edit, Delete, Print, Export...).
 * - حفظ بيانات الجهاز، المتصفح، التاريخ، الوقت، المستخدم، الدور، والحالة (نجاح / فشل).
 * - قراءة وتصفية السجلات من جدول audit_logs في IndexedDB لمدير النظام (ADMIN).
 * ============================================================================
 */

import { DB_CONSTANTS } from './constants.js';
import { StorageManager } from './storage.js';
import { SessionManager } from './sessionManager.js';
import { ApiClient } from './apiClient.js';

export const ActivityService = {
  /**
   * تسجيل حركة نشاط أو عملية في جدول التدقيق audit_logs
   * @param {Object} param0 
   */
  async logActivity({
    actionType = 'عام',
    screen = 'النظام',
    actionTitle = '',
    details = '',
    status = 'نجاح',
    errorMessage = ''
  }) {
    try {
      const currentUser = SessionManager.getCurrentUser() || {
        id: null,
        username: StorageManager.getLastUserPreference() || 'غير معروف',
        fullName: 'زائر',
        role: 'VIEWER'
      };

      const browserInfo = this.getBrowserInfo();
      const now = new Date();

      const logRecord = {
        userId: currentUser.id || currentUser.username,
        username: currentUser.username,
        fullName: currentUser.fullName || currentUser.username,
        role: currentUser.role || 'VIEWER',
        actionType: actionType,
        screen: screen,
        actionTitle: actionTitle || actionType,
        details: details,
        status: status,
        errorMessage: errorMessage,
        device: browserInfo,
        timestamp: now.toISOString(),
        date: now.toISOString().split('T')[0],
        time: now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      };

      await StorageManager.addRecord(DB_CONSTANTS.STORES.AUDIT_LOGS, logRecord);
    } catch (e) {
      console.error('[ActivityService] فشل تسجيل حركة التدقيق:', e);
    }
  },

  /**
   * جلب معلومات المتصفح والجهاز بشكل مختصر
   * @returns {string}
   */
  getBrowserInfo() {
    const ua = navigator.userAgent;
    let browser = 'متصفح مجهول';
    if (ua.includes('Firefox')) browser = 'Firefox';
    else if (ua.includes('Chrome')) browser = 'Chrome';
    else if (ua.includes('Safari')) browser = 'Safari';
    else if (ua.includes('Edge')) browser = 'Edge';

    const platform = navigator.platform || 'غير محدد';
    return `${browser} (${platform})`;
  },

  /**
   * جلب جميع حركات السجل المكتوبة وتصفيتها لمدير النظام (PostgreSQL أولاً)
   * @param {Object} filters { query, actionType, startDate, endDate }
   * @returns {Promise<Array>}
   */
  async getActivities(filters = {}) {
    let allLogs = [];
    try {
      const serverLogs = await ApiClient.getAuditLogs();
      if (Array.isArray(serverLogs) && serverLogs.length > 0) {
        allLogs = serverLogs.map(log => {
          const dt = log.timestamp ? new Date(log.timestamp) : new Date();
          let detailsStr = typeof log.details === 'object' ? JSON.stringify(log.details) : (log.details || '');
          return {
            id: log.id,
            userId: log.user_id || log.userId,
            username: log.username || 'نظام',
            fullName: log.fullName || log.username || 'نظام',
            role: log.role || 'USER',
            actionType: log.action || log.actionType || 'عملية',
            screen: log.entity || log.screen || 'النظام',
            actionTitle: log.action || log.actionTitle || 'إجراء',
            details: detailsStr,
            status: log.status || 'نجاح',
            errorMessage: log.errorMessage || '',
            device: log.ip_address || 'Central Backend',
            timestamp: dt.toISOString(),
            date: dt.toISOString().split('T')[0],
            time: dt.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
          };
        });
      } else {
        allLogs = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.AUDIT_LOGS);
      }
    } catch (e) {
      console.warn('[ActivityService] تعذر قراءة سجلات التدقيق من الخادم، استخدام التخزين المحلي:', e.message);
      allLogs = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.AUDIT_LOGS);
    }
    
    // ترتيب تنازلي حسب التاريخ والوقت
    let result = allLogs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    if (filters.query && filters.query.trim()) {
      const q = filters.query.trim().toLowerCase();
      result = result.filter(log =>
        (log.username && log.username.toLowerCase().includes(q)) ||
        (log.fullName && log.fullName.toLowerCase().includes(q)) ||
        (log.actionTitle && log.actionTitle.toLowerCase().includes(q)) ||
        (log.details && log.details.toLowerCase().includes(q)) ||
        (log.screen && log.screen.toLowerCase().includes(q))
      );
    }

    if (filters.actionType && filters.actionType !== 'ALL') {
      result = result.filter(log => log.actionType === filters.actionType);
    }

    if (filters.startDate) {
      result = result.filter(log => (log.date || log.timestamp.split('T')[0]) >= filters.startDate);
    }

    if (filters.endDate) {
      result = result.filter(log => (log.date || log.timestamp.split('T')[0]) <= filters.endDate);
    }

    return result;
  }
};
