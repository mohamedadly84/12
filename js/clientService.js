/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/clientService.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة إدارة العملاء (Client Service - Phase 5).
 * - تسجيل بيانات العملاء (الاسم، الهاتف، الملاحظات).
 * - التزام كامل: لا توجد أي حسابات استخدام أو تسجيل دخول للعملاء.
 * - يمنع حذف العميل إذا كان مرتبطاً ببيانات أعمال مسجلة.
 * ============================================================================
 */

import { DB_CONSTANTS } from './constants.js';
import { StorageManager } from './storage.js';
import { MESSAGES } from './messages.js';
import { ApiClient } from './apiClient.js';

export const ClientService = {
  /**
   * جلب كافة العملاء
   * @returns {Promise<Array>}
   */
  async getAll() {
    try {
      const list = await ApiClient.getClients();
      if (Array.isArray(list)) {
        return list.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar'));
      }
    } catch (e) {
      console.warn('[ClientService] تعذر الجلب من الخادم، استخدام التخزين المحلي:', e.message);
    }
    const list = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.CLIENTS);
    return list.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar'));
  },

  /**
   * جلب عميل بواسطة المعرف
   * @param {number|string} id 
   * @returns {Promise<Object|null>}
   */
  async getById(id) {
    const numId = Number(id);
    try {
      const list = await this.getAll();
      const found = list.find(c => Number(c.id) === numId);
      if (found) return found;
    } catch (e) {}
    return await StorageManager.getRecordById(DB_CONSTANTS.STORES.CLIENTS, numId);
  },

  /**
   * جلب عميل بواسطة رقم الهاتف
   * @param {string} phone 
   * @returns {Promise<Object|null>}
   */
  async getByPhone(phone) {
    if (!phone) return null;
    const cleanPhone = String(phone).trim();
    if (!cleanPhone) return null;
    const list = await this.getAll();
    return list.find(c => c.phone && String(c.phone).trim() === cleanPhone) || null;
  },

  /**
   * إضافة عميل جديد
   * @param {Object} data - { name, phone, secondaryPhone, address, notes }
   * @returns {Promise<Object>}
   */
  async add(data) {
    const name = (data.name || '').trim();
    if (!name) {
      throw new Error(MESSAGES.CLIENT_NAME_REQUIRED);
    }

    const phone = (data.phone || '').trim();
    if (phone) {
      const existing = await this.getByPhone(phone);
      if (existing) {
        throw new Error('يوجد عميل مسجل بالفعل بنفس رقم الهاتف');
      }
    }

    const now = new Date().toISOString();
    const newRecord = {
      name,
      phone,
      secondaryPhone: (data.secondaryPhone || '').trim(),
      address: (data.address || '').trim(),
      notes: (data.notes || '').trim(),
      createdAt: now,
      updatedAt: now
    };

    try {
      const serverCreated = await ApiClient.createClient(newRecord);
      if (serverCreated && serverCreated.id) {
        await StorageManager.addRecord(DB_CONSTANTS.STORES.CLIENTS, serverCreated).catch(() => {});
        return serverCreated;
      }
    } catch (e) {
      console.warn('[ClientService] تعذر الإضافة عبر الخادم، الحفظ المحلي:', e.message);
    }

    const id = await StorageManager.addRecord(DB_CONSTANTS.STORES.CLIENTS, newRecord);
    return { ...newRecord, id };
  },

  /**
   * تعديل بيانات عميل
   * @param {number|string} id 
   * @param {Object} data - { name, phone, secondaryPhone, address, notes }
   * @returns {Promise<Object>}
   */
  async update(id, data) {
    const numId = Number(id);
    const existing = await this.getById(numId);
    if (!existing) {
      throw new Error('العميل غير موجود');
    }

    const name = (data.name || '').trim();
    if (!name) {
      throw new Error(MESSAGES.CLIENT_NAME_REQUIRED);
    }

    const phone = (data.phone || '').trim();
    if (phone && phone !== String(existing.phone || '').trim()) {
      const otherWithPhone = await this.getByPhone(phone);
      if (otherWithPhone && Number(otherWithPhone.id) !== numId) {
        throw new Error('يوجد عميل آخر مسجل بنفس رقم الهاتف');
      }
    }

    const updatedRecord = {
      ...existing,
      name,
      phone,
      secondaryPhone: data.secondaryPhone !== undefined ? (data.secondaryPhone || '').trim() : (existing.secondaryPhone || ''),
      address: data.address !== undefined ? (data.address || '').trim() : (existing.address || ''),
      notes: data.notes !== undefined ? (data.notes || '').trim() : (existing.notes || ''),
      updatedAt: new Date().toISOString()
    };

    try {
      const serverUpdated = await ApiClient.updateClient(numId, updatedRecord);
      if (serverUpdated) {
        await StorageManager.updateRecord(DB_CONSTANTS.STORES.CLIENTS, serverUpdated).catch(() => {});
        return serverUpdated;
      }
    } catch (e) {
      console.warn('[ClientService] تعذر التعديل عبر الخادم، التعديل المحلي:', e.message);
    }

    await StorageManager.updateRecord(DB_CONSTANTS.STORES.CLIENTS, updatedRecord);
    return updatedRecord;
  },

  /**
   * حذف عميل
   * @param {number|string} id 
   */
  async delete(id) {
    const numId = Number(id);

    const allJobs = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.JOB_FILES);
    const isLinked = allJobs.some(job => Number(job.clientId) === numId);
    if (isLinked) {
      throw new Error(MESSAGES.CLIENT_IN_USE);
    }

    try {
      await ApiClient.deleteClient(numId);
    } catch (e) {
      console.warn('[ClientService] تعذر الحذف عبر الخادم، الحذف المحلي:', e.message);
    }

    await StorageManager.deleteRecord(DB_CONSTANTS.STORES.CLIENTS, numId);
    return true;
  }
};
