/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/cityAuthorityService.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة إدارة أجهزة المدن (City Authority Service - Phase 5).
 * - إضافة، تعديل، حذف، وقراءة أجهزة المدن من IndexedDB.
 * - منع حذف جهاز المدينة إذا كان مرتبطاً بمناطق مسجلة.
 * - معالجة القيود بدون التعديل على أي طبقة مالية.
 * ============================================================================
 */

import { DB_CONSTANTS } from './constants.js';
import { StorageManager } from './storage.js';
import { MESSAGES } from './messages.js';
import { ApiClient } from './apiClient.js';
import { AreaService } from './areaService.js';

export const CityAuthorityService = {
  /**
   * جلب كافة أجهزة المدن
   * @returns {Promise<Array>}
   */
  async getAll() {
    try {
      const list = await ApiClient.getCityAuthorities();
      if (Array.isArray(list)) {
        return list.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar'));
      }
    } catch (e) {
      console.warn('[CityAuthorityService] تعذر الجلب من الخادم، استخدام المحفظة المحلية:', e.message);
    }
    const list = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.CITY_AUTHORITIES);
    return list.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar'));
  },

  /**
   * جلب جهاز مدينة حسب المعرف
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
    return await StorageManager.getRecordById(DB_CONSTANTS.STORES.CITY_AUTHORITIES, numId);
  },

  /**
   * إضافة جهاز مدينة جديد
   * @param {Object} data - { name, status, notes }
   * @returns {Promise<Object>}
   */
  async add(data) {
    const name = (data.name || '').trim();
    if (!name) {
      throw new Error(MESSAGES.CITY_AUTHORITY_NAME_REQUIRED);
    }

    const now = new Date().toISOString();
    const newRecord = {
      name,
      status: data.status || 'active',
      notes: (data.notes || '').trim(),
      createdAt: now,
      updatedAt: now
    };

    try {
      const serverCreated = await ApiClient.createCityAuthority(newRecord);
      if (serverCreated && serverCreated.id) {
        await StorageManager.addRecord(DB_CONSTANTS.STORES.CITY_AUTHORITIES, serverCreated).catch(() => {});
        return serverCreated;
      }
    } catch (e) {
      console.warn('[CityAuthorityService] تعذر الإضافة عبر الخادم، الحفظ المحلي:', e.message);
    }

    const id = await StorageManager.addRecord(DB_CONSTANTS.STORES.CITY_AUTHORITIES, newRecord);
    return { ...newRecord, id };
  },

  /**
   * تعديل جهاز مدينة قائم
   * @param {number|string} id 
   * @param {Object} data - { name, status, notes }
   * @returns {Promise<Object>}
   */
  async update(id, data) {
    const numId = Number(id);
    const existing = await this.getById(numId);
    if (!existing) {
      throw new Error('جهاز المدينة غير موجود');
    }

    const name = (data.name || '').trim();
    if (!name) {
      throw new Error(MESSAGES.CITY_AUTHORITY_NAME_REQUIRED);
    }

    const updatedRecord = {
      ...existing,
      name,
      status: data.status || existing.status || 'active',
      notes: (data.notes || '').trim(),
      updatedAt: new Date().toISOString()
    };

    try {
      const serverUpdated = await ApiClient.updateCityAuthority(numId, updatedRecord);
      if (serverUpdated) {
        await StorageManager.updateRecord(DB_CONSTANTS.STORES.CITY_AUTHORITIES, serverUpdated).catch(() => {});
        return serverUpdated;
      }
    } catch (e) {
      console.warn('[CityAuthorityService] تعذر التعديل عبر الخادم، التعديل المحلي:', e.message);
    }

    await StorageManager.updateRecord(DB_CONSTANTS.STORES.CITY_AUTHORITIES, updatedRecord);
    return updatedRecord;
  },

  /**
   * حذف جهاز مدينة
   * @param {number|string} id 
   */
  async delete(id) {
    const numId = Number(id);

    let allAreas = [];
    try {
      allAreas = await AreaService.getAll();
    } catch (e) {
      allAreas = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.AREAS);
    }
    const isLinked = allAreas.some(area => Number(area.cityAuthorityId) === numId);
    if (isLinked) {
      throw new Error(MESSAGES.CITY_AUTHORITY_IN_USE);
    }

    try {
      await ApiClient.deleteCityAuthority(numId);
    } catch (e) {
      console.warn('[CityAuthorityService] تعذر الحذف عبر الخادم، الحذف المحلي:', e.message);
    }

    await StorageManager.deleteRecord(DB_CONSTANTS.STORES.CITY_AUTHORITIES, numId);
    return true;
  }
};
