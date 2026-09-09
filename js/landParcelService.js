/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/landParcelService.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة إدارة قطع الأراضي (Land Parcel Service - Phase 5).
 * - ربط القطعة بجهاز المدينة والمنطقة.
 * - شرط أساسي: رقم القطعة يمكن أن يتكرر في مناطق مختلفة، ويحظر تكراره في نفس المنطقة.
 * - يمنع حذف القطعة إذا كانت مرتبطة بأي بيان أعمال (Job File).
 * ============================================================================
 */

import { DB_CONSTANTS } from './constants.js';
import { StorageManager } from './storage.js';
import { MESSAGES } from './messages.js';
import { ApiClient } from './apiClient.js';

export const LandParcelService = {
  /**
   * جلب جميع قطع الأراضي
   * @returns {Promise<Array>}
   */
  async getAll() {
    try {
      const list = await ApiClient.getLandParcels();
      if (Array.isArray(list)) {
        return list.sort((a, b) => (a.parcelNumber || '').localeCompare(b.parcelNumber || '', 'ar', { numeric: true }));
      }
    } catch (e) {
      console.warn('[LandParcelService] تعذر الجلب من الخادم، استخدام التخزين المحلي:', e.message);
    }
    const list = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.LAND_PARCELS);
    return list.sort((a, b) => (a.parcelNumber || '').localeCompare(b.parcelNumber || '', 'ar', { numeric: true }));
  },

  /**
   * جلب قطع الأراضي التابعة لمنطقة معينة
   * @param {number|string} areaId 
   * @returns {Promise<Array>}
   */
  async getByArea(areaId) {
    const list = await this.getAll();
    return list.filter(parcel => Number(parcel.areaId) === Number(areaId));
  },

  /**
   * جلب قطعة أرض برقم المعرف
   * @param {number|string} id 
   * @returns {Promise<Object|null>}
   */
  async getById(id) {
    const numId = Number(id);
    try {
      const list = await this.getAll();
      const found = list.find(p => Number(p.id) === numId);
      if (found) return found;
    } catch (e) {}
    return await StorageManager.getRecordById(DB_CONSTANTS.STORES.LAND_PARCELS, numId);
  },

  /**
   * إضافة قطعة أرض جديدة
   * @param {Object} data - { cityAuthorityId, areaId, parcelNumber, status, notes }
   * @returns {Promise<Object>}
   */
  async add(data) {
    if (!data.areaId || !data.cityAuthorityId) {
      throw new Error(MESSAGES.LAND_PARCEL_AREA_REQUIRED);
    }

    const parcelNumber = (data.parcelNumber || '').trim();
    if (!parcelNumber) {
      throw new Error(MESSAGES.LAND_PARCEL_NUMBER_REQUIRED);
    }

    const areaParcels = await this.getByArea(data.areaId);
    const isDuplicate = areaParcels.some(p => p.parcelNumber.toLowerCase() === parcelNumber.toLowerCase());
    if (isDuplicate) {
      throw new Error(MESSAGES.LAND_PARCEL_DUPLICATE_IN_AREA);
    }

    const now = new Date().toISOString();
    const newRecord = {
      cityAuthorityId: Number(data.cityAuthorityId),
      areaId: Number(data.areaId),
      parcelNumber,
      clientId: data.clientId ? Number(data.clientId) : null,
      status: data.status || 'active',
      notes: (data.notes || '').trim(),
      createdAt: now,
      updatedAt: now
    };

    try {
      const serverCreated = await ApiClient.createLandParcel(newRecord);
      if (serverCreated && serverCreated.id) {
        await StorageManager.addRecord(DB_CONSTANTS.STORES.LAND_PARCELS, serverCreated).catch(() => {});
        return serverCreated;
      }
    } catch (e) {
      console.warn('[LandParcelService] تعذر الإضافة عبر الخادم، الحفظ المحلي:', e.message);
    }

    const id = await StorageManager.addRecord(DB_CONSTANTS.STORES.LAND_PARCELS, newRecord);
    return { ...newRecord, id };
  },

  /**
   * تعديل قطعة أرض
   * @param {number|string} id 
   * @param {Object} data - { cityAuthorityId, areaId, parcelNumber, status, notes }
   * @returns {Promise<Object>}
   */
  async update(id, data) {
    const numId = Number(id);
    const existing = await this.getById(numId);
    if (!existing) {
      throw new Error('قطعة الأرض غير موجودة');
    }

    if (!data.areaId || !data.cityAuthorityId) {
      throw new Error(MESSAGES.LAND_PARCEL_AREA_REQUIRED);
    }

    const parcelNumber = (data.parcelNumber || '').trim();
    if (!parcelNumber) {
      throw new Error(MESSAGES.LAND_PARCEL_NUMBER_REQUIRED);
    }

    const areaParcels = await this.getByArea(data.areaId);
    const isDuplicate = areaParcels.some(p => Number(p.id) !== numId && p.parcelNumber.toLowerCase() === parcelNumber.toLowerCase());
    if (isDuplicate) {
      throw new Error(MESSAGES.LAND_PARCEL_DUPLICATE_IN_AREA);
    }

    const updatedRecord = {
      ...existing,
      cityAuthorityId: Number(data.cityAuthorityId),
      areaId: Number(data.areaId),
      parcelNumber,
      clientId: data.clientId !== undefined ? (data.clientId ? Number(data.clientId) : null) : (existing.clientId || null),
      status: data.status || existing.status || 'active',
      notes: (data.notes || '').trim(),
      updatedAt: new Date().toISOString()
    };

    try {
      const serverUpdated = await ApiClient.updateLandParcel(numId, updatedRecord);
      if (serverUpdated) {
        await StorageManager.updateRecord(DB_CONSTANTS.STORES.LAND_PARCELS, serverUpdated).catch(() => {});
        return serverUpdated;
      }
    } catch (e) {
      console.warn('[LandParcelService] تعذر التعديل عبر الخادم، التعديل المحلي:', e.message);
    }

    await StorageManager.updateRecord(DB_CONSTANTS.STORES.LAND_PARCELS, updatedRecord);
    return updatedRecord;
  },

  /**
   * حذف قطعة أرض
   * @param {number|string} id 
   */
  async delete(id) {
    const numId = Number(id);

    const allJobs = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.JOB_FILES);
    const isLinked = allJobs.some(job => Number(job.landParcelId) === numId);
    if (isLinked) {
      throw new Error(MESSAGES.LAND_PARCEL_IN_USE);
    }

    try {
      await ApiClient.deleteLandParcel(numId);
    } catch (e) {
      console.warn('[LandParcelService] تعذر الحذف عبر الخادم، الحذف المحلي:', e.message);
    }

    await StorageManager.deleteRecord(DB_CONSTANTS.STORES.LAND_PARCELS, numId);
    return true;
  }
};
