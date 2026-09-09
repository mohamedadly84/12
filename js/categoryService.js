/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/categoryService.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة إدارة الأعمال للخدمات الخاصة بالتصنيفات المالية (Category Service - Phase 6).
 * تقتصر مسؤولية هذا الملف حصرياً على:
 * - إضافة وتعديل وحذف وقراءة التصنيفات من IndexedDB.
 * - التحقق من عدم تكرار اسم التصنيف داخل نفس النوع (income / expense).
 * - التحقق من عدم حذف تصنيف مستخدم في الإيرادات أو المصروفات.
 * - توليد وبذر البيانات الافتراضية (Seed Data) عند التشغيل لأول مرة فقط.
 * 
 * القواعد المعمارية:
 * ------------------
 * يمنع منعاً باتاً التعامل مع عناصر الواجهة (DOM) داخل هذا الملف.
 * ============================================================================
 */

import { DB_CONSTANTS } from './constants.js';
import { StorageManager } from './storage.js';
import { MESSAGES } from './messages.js';
import { ApiClient } from './apiClient.js';

export const CategoryService = {
  /**
   * بذر التصنيفات الافتراضية إذا كانت قاعدة البيانات خالية تماماً من التصنيفات
   * يتم التنفيذ مرة واحدة فقط عند البداية إذا كان المتجر فارغاً.
   */
  async seedDefaultCategories() {
    const allCategories = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.CATEGORIES);
    if (allCategories.length === 0) {
      const now = new Date().toISOString();
      const defaultCategories = [
        // تصنيفات الإيرادات
        { name: 'مبيعات', type: 'income', description: 'إيرادات المبيعات والمنتجات', createdAt: now, updatedAt: now },
        { name: 'خدمات', type: 'income', description: 'إيرادات أجور الخدمات والاستشارات', createdAt: now, updatedAt: now },
        { name: 'إيرادات أخرى', type: 'income', description: 'إيرادات متفرقة أو غير عادية', createdAt: now, updatedAt: now },
        
        // تصنيفات المصروفات
        { name: 'رواتب', type: 'expense', description: 'رواتب وأجور الموظفين والمكافآت', createdAt: now, updatedAt: now },
        { name: 'إيجارات', type: 'expense', description: 'إيجارات مقرات العمل والمخازن', createdAt: now, updatedAt: now },
        { name: 'مصروفات تشغيل', type: 'expense', description: 'تكاليف ومصروفات التشغيل المباشرة', createdAt: now, updatedAt: now },
        { name: 'مصروفات أخرى', type: 'expense', description: 'مصروفات ونثريات متفرقة', createdAt: now, updatedAt: now }
      ];

      for (const cat of defaultCategories) {
        await StorageManager.addRecord(DB_CONSTANTS.STORES.CATEGORIES, cat);
      }
      console.log('[CategoryService] تم بذر التصنيفات الافتراضية (Seed Data) بنجاح ولمرة واحدة فقط.');
    }
  },

  /**
   * جلب التصنيفات بحسب النوع (income أو expense)
   * @param {string} type - 'income' أو 'expense'
   * @returns {Promise<Array>}
   */
  async getCategoriesByType(type) {
    const allCategories = await this.getAllCategories();
    const filtered = allCategories.filter(cat => String(cat.type || '').toLowerCase() === String(type || '').toLowerCase());
    return filtered.sort((a, b) => (b.id || 0) - (a.id || 0));
  },

  /**
   * جلب كافة التصنيفات الموجودة في قاعدة البيانات (السيرفر المركزي أولاً)
   * @returns {Promise<Array>}
   */
  async getAllCategories() {
    let local = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.CATEGORIES).catch(() => []);
    try {
      const list = await ApiClient.getCategories();
      if (Array.isArray(list) && list.length > 0) {
        // تحديث الذاكرة المحلية الاحتياطية
        for (const cat of list) {
          await StorageManager.updateRecord(DB_CONSTANTS.STORES.CATEGORIES, cat).catch(() => {
            StorageManager.addRecord(DB_CONSTANTS.STORES.CATEGORIES, cat).catch(() => {});
          });
        }
        return list;
      }
    } catch (e) {
      console.warn('[CategoryService] تعذر جلب التصنيفات من الخادم، جاري استخدام التخزين المحلي:', e.message);
    }
    if (!local || local.length === 0) {
      await this.seedDefaultCategories();
      local = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.CATEGORIES);
    }
    return local;
  },

  /**
   * جلب تصنيف محدد حسب المعرف ID
   * @param {number|string} id 
   * @returns {Promise<Object|null>}
   */
  async getCategoryById(id) {
    const numId = Number(id);
    try {
      const all = await this.getAllCategories();
      const found = all.find(c => Number(c.id) === numId);
      if (found) return found;
    } catch (e) {}
    return await StorageManager.getRecordById(DB_CONSTANTS.STORES.CATEGORIES, numId);
  },

  /**
   * التحقق مما إذا كان اسم التصنيف مكرراً داخل نفس النوع
   * (يسمح بتكرار الاسم إذا كان النوع مختلفاً)
   * @param {string} name 
   * @param {string} type - 'income' أو 'expense'
   * @param {number|string|null} excludeId - معرف التصنيف المراد استثناؤه عند التعديل
   * @returns {Promise<boolean>}
   */
  async isDuplicateName(name, type, excludeId = null) {
    const allCategories = await this.getAllCategories();
    const trimmedName = name.trim().toLowerCase();

    return allCategories.some(cat => {
      if (cat.type !== type) return false;
      if (excludeId !== null && excludeId !== undefined && Number(cat.id) === Number(excludeId)) return false;
      return cat.name.trim().toLowerCase() === trimmedName;
    });
  },

  /**
   * التحقق مما إذا كان التصنيف مستخدماً في جدول الإيرادات أو جدول المصروفات
   * @param {number|string} categoryId 
   * @returns {Promise<boolean>}
   */
  async isCategoryInUse(categoryId) {
    const numId = Number(categoryId);

    // 1. فحص جدول الإيرادات من السيرفر المركزي
    let incomes = [];
    try {
      incomes = await ApiClient.getIncomes();
    } catch (e) {
      incomes = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.INCOMES);
    }
    const usedInIncomes = incomes.some(inc => Number(inc.categoryId) === numId);
    if (usedInIncomes) return true;

    // 2. فحص جدول المصروفات من السيرفر المركزي
    let expenses = [];
    try {
      expenses = await ApiClient.getExpenses();
    } catch (e) {
      expenses = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.EXPENSES);
    }
    const usedInExpenses = expenses.some(exp => Number(exp.categoryId) === numId);
    if (usedInExpenses) return true;

    return false;
  },

  /**
   * إضافة تصنيف جديد
   * @param {Object} data { type, name, description }
   * @returns {Promise<Object>}
   */
  async addCategory(data) {
    if (!data.name || !data.name.trim()) {
      throw new Error(MESSAGES.CATEGORY_NAME_REQUIRED);
    }

    const isDuplicate = await this.isDuplicateName(data.name, data.type);
    if (isDuplicate) {
      throw new Error(MESSAGES.CATEGORY_DUPLICATE_NAME);
    }

    const now = new Date().toISOString();
    const record = {
      type: data.type, // 'income' or 'expense'
      name: data.name.trim(),
      description: data.description ? data.description.trim() : '',
      createdAt: now,
      updatedAt: now
    };

    try {
      const serverCreated = await ApiClient.createCategory(record);
      if (serverCreated && serverCreated.id) {
        await StorageManager.addRecord(DB_CONSTANTS.STORES.CATEGORIES, serverCreated).catch(() => {});
        return serverCreated;
      }
    } catch (e) {
      console.warn('[CategoryService] تعذر إضافة التصنيف عبر الخادم، جاري الحفظ المحلي:', e.message);
    }

    const newId = await StorageManager.addRecord(DB_CONSTANTS.STORES.CATEGORIES, record);
    record.id = newId;
    return record;
  },

  /**
   * تعديل بيانات تصنيف موجود
   * @param {number|string} id 
   * @param {Object} data { name, description }
   * @returns {Promise<Object>}
   */
  async updateCategory(id, data) {
    const numId = Number(id);
    const existing = await this.getCategoryById(numId);
    if (!existing) {
      throw new Error('التصنيف المراد تعديله غير موجود');
    }

    if (!data.name || !data.name.trim()) {
      throw new Error(MESSAGES.CATEGORY_NAME_REQUIRED);
    }

    const isDuplicate = await this.isDuplicateName(data.name, existing.type, numId);
    if (isDuplicate) {
      throw new Error(MESSAGES.CATEGORY_DUPLICATE_NAME);
    }

    const updatedRecord = {
      ...existing,
      name: data.name.trim(),
      description: data.description ? data.description.trim() : '',
      updatedAt: new Date().toISOString()
    };

    try {
      const serverUpdated = await ApiClient.updateCategory(numId, updatedRecord);
      if (serverUpdated) {
        await StorageManager.updateRecord(DB_CONSTANTS.STORES.CATEGORIES, serverUpdated).catch(() => {});
        return serverUpdated;
      }
    } catch (e) {
      console.warn('[CategoryService] تعذر تعديل التصنيف عبر الخادم، جاري الحفظ المحلي:', e.message);
    }

    await StorageManager.updateRecord(DB_CONSTANTS.STORES.CATEGORIES, updatedRecord);
    return updatedRecord;
  },

  /**
   * حذف تصنيف مع فحص شرط عدم الاستخدام في العمليات المالية
   * @param {number|string} id 
   * @returns {Promise<boolean>}
   */
  async deleteCategory(id) {
    const numId = Number(id);

    // فحص الاستخدام
    const inUse = await this.isCategoryInUse(numId);
    if (inUse) {
      throw new Error(MESSAGES.CATEGORY_IN_USE);
    }

    try {
      await ApiClient.deleteCategory(numId);
    } catch (e) {
      console.warn('[CategoryService] تعذر حذف التصنيف عبر الخادم، جاري الحفظ المحلي:', e.message);
    }

    return await StorageManager.deleteRecord(DB_CONSTANTS.STORES.CATEGORIES, numId);
  }
};

console.log('[CategoryService] تم تحميل وحدة خدمات التصنيفات المستقلة بنجاح.');
