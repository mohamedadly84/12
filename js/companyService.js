/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/companyService.js
 * 
 * مسؤولية الملف:
 * --------------
 * خدمة إدارة بيانات وهوية الشركة (اسم الشركة وشعار/لوجو الشركة).
 * يتم تخزين هذه البيانات في جدول إعدادات النظام (SYSTEM_SETTINGS) في IndexedDB.
 * وتُستخدم في ترويسات كشوف الحسابات وأذون القبض والصرف والتقارير المطبوعة.
 * ============================================================================
 */

import { DB_CONSTANTS } from './constants.js';
import { StorageManager } from './storage.js';
import { ApiClient } from './apiClient.js';

export const CompanyService = {
  DEFAULT_COMPANY_INFO: {
    name: 'شركة بيت الخبرة للتصميمات الهندسية',
    logo: '/images/logo.jpg'
  },

  /**
   * جلب معلومات الشركة والحصول على الاسم واللوجو (PostgreSQL أولاً)
   * @returns {Promise<{name: string, logo: string}>}
   */
  async getCompanyInfo() {
    try {
      const settings = await ApiClient.getSettings();
      if (settings && (settings.company_info || settings.company_profile)) {
        const val = settings.company_info || settings.company_profile;
        const info = {
          name: val.name !== undefined ? val.name : (val.companyName !== undefined ? val.companyName : this.DEFAULT_COMPANY_INFO.name),
          logo: val.logo || val.logoPath || this.DEFAULT_COMPANY_INFO.logo
        };
        await StorageManager.updateRecord(DB_CONSTANTS.STORES.SYSTEM_SETTINGS, {
          key: 'company_info',
          value: info,
          updatedAt: new Date().toISOString()
        }).catch(() => {});
        return info;
      }
    } catch (e) {
      console.warn('[CompanyService] تعذر قراءة بيانات الشركة من الخادم، استخدام التخزين المحلي:', e.message);
    }

    try {
      const record = await StorageManager.getRecordById(
        DB_CONSTANTS.STORES.SYSTEM_SETTINGS,
        'company_info'
      );
      if (record && record.value) {
        return {
          name: record.value.name !== undefined ? record.value.name : this.DEFAULT_COMPANY_INFO.name,
          logo: record.value.logo || this.DEFAULT_COMPANY_INFO.logo
        };
      }
    } catch (e) {}

    return { ...this.DEFAULT_COMPANY_INFO };
  },

  /**
   * حفظ أو تحديث اسم ولوجو الشركة في PostgreSQL و IndexedDB
   * @param {Object} param0 
   * @param {string} param0.name 
   * @param {string} param0.logo 
   * @returns {Promise<Object>}
   */
  async saveCompanyInfo({ name, logo }) {
    const info = {
      name: (name || '').trim() || this.DEFAULT_COMPANY_INFO.name,
      logo: logo || ''
    };

    try {
      await ApiClient.updateSetting('company_info', info);
      await ApiClient.updateSetting('company_profile', {
        companyName: info.name,
        headerTitle: 'وحدة التمويل والمكافآت والتحصيل',
        logoPath: info.logo,
        taxNumber: '300000000000003'
      }).catch(() => {});
    } catch (e) {
      console.warn('[CompanyService] تعذر حفظ بيانات الشركة على الخادم:', e.message);
    }

    const updated = {
      key: 'company_info',
      value: info,
      updatedAt: new Date().toISOString()
    };
    await StorageManager.updateRecord(DB_CONSTANTS.STORES.SYSTEM_SETTINGS, updated);
    return info;
  }
};
