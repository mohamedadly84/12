/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/employeeService.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة إدارة خدمات الموظفين (Employee Service - الخاص بالعهد والسلف).
 * - تسجيل بيانات الموظفين (الاسم، الهاتف، الوظيفة، الملاحظات).
 * - التزام كامل بالمطلوب:
 *   - بدون حساب مستخدم للنظام.
 *   - بدون اسم دخول.
 *   - بدون كلمة مرور.
 *   - بدون صلاحيات.
 * - مخصص حصرياً لاختيار الموظف عند صرف العهدة أو تصفية العهدة.
 * - منع حذف الموظف إذا كان مرتبطاً بمعاملات مالية مسجلة.
 * ============================================================================
 */

import { DB_CONSTANTS } from './constants.js';
import { StorageManager } from './storage.js';
import { MESSAGES } from './messages.js';
import { ApiClient } from './apiClient.js';

export const EmployeeService = {
  /**
   * جلب كافة الموظفين مرتبين أبجدياً
   * @returns {Promise<Array>}
   */
  async getAll() {
    try {
      const list = await ApiClient.getEmployees();
      if (Array.isArray(list)) {
        return list.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar'));
      }
    } catch (e) {
      console.warn('[EmployeeService] تعذر الجلب من الخادم، استخدام التخزين المحلي:', e.message);
    }
    const list = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.EMPLOYEES);
    return list.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar'));
  },

  /**
   * جلب موظف بواسطة المعرف ID
   * @param {number|string} id 
   * @returns {Promise<Object|null>}
   */
  async getById(id) {
    const numId = Number(id);
    try {
      const list = await this.getAll();
      const found = list.find(e => Number(e.id) === numId);
      if (found) return found;
    } catch (e) {}
    return await StorageManager.getRecordById(DB_CONSTANTS.STORES.EMPLOYEES, numId);
  },

  /**
   * إضافة موظف جديد
   * @param {Object} data - { name, phone, jobTitle, notes }
   * @returns {Promise<Object>}
   */
  async add(data) {
    const name = (data.name || '').trim();
    if (!name) {
      throw new Error(MESSAGES.EMPLOYEE_NAME_REQUIRED);
    }

    const now = new Date().toISOString();
    const newRecord = {
      name,
      phone: (data.phone || '').trim(),
      jobTitle: (data.jobTitle || '').trim(),
      notes: (data.notes || '').trim(),
      createdAt: now,
      updatedAt: now
    };

    try {
      const serverCreated = await ApiClient.createEmployee(newRecord);
      if (serverCreated && serverCreated.id) {
        await StorageManager.addRecord(DB_CONSTANTS.STORES.EMPLOYEES, serverCreated).catch(() => {});
        return serverCreated;
      }
    } catch (e) {
      console.warn('[EmployeeService] تعذر الإضافة عبر الخادم، الحفظ المحلي:', e.message);
    }

    const id = await StorageManager.addRecord(DB_CONSTANTS.STORES.EMPLOYEES, newRecord);
    return { ...newRecord, id };
  },

  /**
   * تعديل بيانات موظف
   * @param {number|string} id 
   * @param {Object} data - { name, phone, jobTitle, notes }
   * @returns {Promise<Object>}
   */
  async update(id, data) {
    const numId = Number(id);
    const existing = await this.getById(numId);
    if (!existing) {
      throw new Error('الموظف غير موجود');
    }

    const name = (data.name || '').trim();
    if (!name) {
      throw new Error(MESSAGES.EMPLOYEE_NAME_REQUIRED);
    }

    const updatedRecord = {
      ...existing,
      name,
      phone: (data.phone || '').trim(),
      jobTitle: (data.jobTitle || '').trim(),
      notes: (data.notes || '').trim(),
      updatedAt: new Date().toISOString()
    };

    try {
      const serverUpdated = await ApiClient.updateEmployee(numId, updatedRecord);
      if (serverUpdated) {
        await StorageManager.updateRecord(DB_CONSTANTS.STORES.EMPLOYEES, serverUpdated).catch(() => {});
        return serverUpdated;
      }
    } catch (e) {
      console.warn('[EmployeeService] تعذر التعديل عبر الخادم، التعديل المحلي:', e.message);
    }

    await StorageManager.updateRecord(DB_CONSTANTS.STORES.EMPLOYEES, updatedRecord);
    return updatedRecord;
  },

  /**
   * حذف موظف
   * @param {number|string} id 
   */
  async delete(id) {
    const numId = Number(id);

    const expenses = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.EXPENSES);
    const incomes = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.INCOMES);

    const hasExpense = expenses.some(e => Number(e.employeeId) === numId);
    const hasIncome = incomes.some(i => Number(i.employeeId) === numId);

    if (hasExpense || hasIncome) {
      throw new Error(MESSAGES.EMPLOYEE_IN_USE);
    }

    try {
      await ApiClient.deleteEmployee(numId);
    } catch (e) {
      console.warn('[EmployeeService] تعذر الحذف عبر الخادم، الحذف المحلي:', e.message);
    }

    return await StorageManager.deleteRecord(DB_CONSTANTS.STORES.EMPLOYEES, numId);
  }
};

console.log('[EmployeeService] تم تحميل وحدة إدارة الموظفين بنجاح.');
