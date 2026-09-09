/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/areaService.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة إدارة المناطق (Area Service - Phase 5).
 * - ربط المنطقة بجهاز المدينة.
 * - إضافة، تعديل، حذف، وقراءة المناطق.
 * - منع حذف المنطقة إذا كانت مرتبطة بقطع أراضي مسجلة.
 * ============================================================================
 */

import { DB_CONSTANTS } from './constants.js';
import { StorageManager } from './storage.js';
import { MESSAGES } from './messages.js';
import { ApiClient } from './apiClient.js';
import { LandParcelService } from './landParcelService.js';

export const AreaService = {
  /**
   * جلب جميع المناطق
   * @returns {Promise<Array>}
   */
  async getAll() {
    try {
      const list = await ApiClient.getAreas();
      if (Array.isArray(list)) {
        return list.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar'));
      }
    } catch (e) {
      console.warn('[AreaService] تعذر الجلب من الخادم، استخدام التخزين المحلي:', e.message);
    }
    const list = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.AREAS);
    return list.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar'));
  },

  /**
   * جلب المناطق التابعة لجهاز مدينة معين
   * @param {number|string} cityAuthorityId 
   * @returns {Promise<Array>}
   */
  async getByCityAuthority(cityAuthorityId) {
    const list = await this.getAll();
    return list.filter(area => Number(area.cityAuthorityId) === Number(cityAuthorityId));
  },

  /**
   * جلب منطقة برقم المعرف
   * @param {number|string} id 
   * @returns {Promise<Object|null>}
   */
  async getById(id) {
    const numId = Number(id);
    try {
      const list = await this.getAll();
      const found = list.find(a => Number(a.id) === numId);
      if (found) return found;
    } catch (e) {}
    return await StorageManager.getRecordById(DB_CONSTANTS.STORES.AREAS, numId);
  },

  /**
   * إضافة منطقة جديدة
   * @param {Object} data - { cityAuthorityId, name, status, notes }
   * @returns {Promise<Object>}
   */
  async add(data) {
    if (!data.cityAuthorityId) {
      throw new Error(MESSAGES.AREA_CITY_REQUIRED);
    }
    const name = (data.name || '').trim();
    if (!name) {
      throw new Error(MESSAGES.AREA_NAME_REQUIRED);
    }

    const now = new Date().toISOString();
    const newRecord = {
      cityAuthorityId: Number(data.cityAuthorityId),
      name,
      status: data.status || 'active',
      notes: (data.notes || '').trim(),
      createdAt: now,
      updatedAt: now
    };

    try {
      const serverCreated = await ApiClient.createArea(newRecord);
      if (serverCreated && serverCreated.id) {
        await StorageManager.addRecord(DB_CONSTANTS.STORES.AREAS, serverCreated).catch(() => {});
        return serverCreated;
      }
    } catch (e) {
      console.warn('[AreaService] تعذر الإضافة عبر الخادم، الحفظ المحلي:', e.message);
    }

    const id = await StorageManager.addRecord(DB_CONSTANTS.STORES.AREAS, newRecord);
    return { ...newRecord, id };
  },

  /**
   * تعديل منطقة
   * @param {number|string} id 
   * @param {Object} data - { cityAuthorityId, name, status, notes }
   * @returns {Promise<Object>}
   */
  async update(id, data) {
    const numId = Number(id);
    const existing = await this.getById(numId);
    if (!existing) {
      throw new Error('المنطقة غير موجودة');
    }

    if (!data.cityAuthorityId) {
      throw new Error(MESSAGES.AREA_CITY_REQUIRED);
    }
    const name = (data.name || '').trim();
    if (!name) {
      throw new Error(MESSAGES.AREA_NAME_REQUIRED);
    }

    const updatedRecord = {
      ...existing,
      cityAuthorityId: Number(data.cityAuthorityId),
      name,
      status: data.status || existing.status || 'active',
      notes: (data.notes || '').trim(),
      updatedAt: new Date().toISOString()
    };

    try {
      const serverUpdated = await ApiClient.updateArea(numId, updatedRecord);
      if (serverUpdated) {
        await StorageManager.updateRecord(DB_CONSTANTS.STORES.AREAS, serverUpdated).catch(() => {});
        return serverUpdated;
      }
    } catch (e) {
      console.warn('[AreaService] تعذر التعديل عبر الخادم، التعديل المحلي:', e.message);
    }

    await StorageManager.updateRecord(DB_CONSTANTS.STORES.AREAS, updatedRecord);
    return updatedRecord;
  },

  /**
   * حذف منطقة
   * @param {number|string} id 
   */
  async delete(id) {
    const numId = Number(id);

    let allParcels = [];
    try {
      allParcels = await LandParcelService.getAll();
    } catch (e) {
      allParcels = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.LAND_PARCELS);
    }
    const isLinked = allParcels.some(parcel => Number(parcel.areaId) === numId);
    if (isLinked) {
      throw new Error(MESSAGES.AREA_IN_USE);
    }

    try {
      await ApiClient.deleteArea(numId);
    } catch (e) {
      console.warn('[AreaService] تعذر الحذف عبر الخادم، الحذف المحلي:', e.message);
    }

    await StorageManager.deleteRecord(DB_CONSTANTS.STORES.AREAS, numId);
    return true;
  }
};
