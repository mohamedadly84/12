/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/incomeService.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة إدارة الأعمال للخدمات المالية الخاصة بالإيرادات (Income Service).
 * تقتصر مسؤولية هذا الملف حصرياً على:
 * - إضافة وتعديل وحذف وقراءة الإيرادات من IndexedDB.
 * - توليد رقم العملية المالي تلقائياً وبشكل تسلسلي وبدون تكرار.
 * - ترتيب الإيرادات من الأحدث للأقدم.
 * - جلب وسيد (Seed) تصنيفات الإيرادات من IndexedDB.
 * 
 * القواعد المعمارية:
 * ------------------
 * يمنع منعاً باتاً التعامل مع عناصر الواجهة (DOM) داخل هذا الملف.
 * ============================================================================
 */

import { DB_CONSTANTS } from './constants.js';
import { StorageManager } from './storage.js';
import { BusinessEngine } from './businessEngine.js';
import { NumberingService } from './numberingService.js';
import { FinancialClosingService } from './financialClosingService.js';
import { MESSAGES } from './messages.js';
import { ApiClient } from './apiClient.js';
import { CategoryService } from './categoryService.js';
import { JobFileService } from './jobFileService.js';
import { CityAuthorityService } from './cityAuthorityService.js';
import { AreaService } from './areaService.js';
import { LandParcelService } from './landParcelService.js';
import { ClientService } from './clientService.js';
import { EmployeeService } from './employeeService.js';

export const IncomeService = {
  /**
   * جلب تصنيفات الإيرادات المتاحة
   * @returns {Promise<Array>} قائمة تصنيفات الإيرادات
   */
  async getIncomeCategories() {
    try {
      const cats = await CategoryService.getCategoriesByType('income');
      if (Array.isArray(cats) && cats.length > 0) {
        return cats;
      }
    } catch (e) {}
    let allCategories = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.CATEGORIES);
    let incomeCategories = allCategories.filter(cat => cat.type === 'income');
    return incomeCategories;
  },

  /**
   * توليد رقم العملية (إذن القبض) تلقائياً عبر NumberingService (REC-000001)
   * @returns {Promise<string>} رقم العملية الفريد
   */
  async generateOperationNumber() {
    return await NumberingService.generateReceiptVoucherNumber();
  },

  /**
   * جلب كافة الإيرادات مرتبة من الأحدث إلى الأقدم (Newest first) مع إثراء بيانات الملف والجهاز والعميل
   * @returns {Promise<Array>}
   */
  async getAllIncomes() {
    let localIncomes = [];
    try {
      localIncomes = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.INCOMES) || [];
    } catch (e) {
      localIncomes = [];
    }

    let incomes = [];
    try {
      incomes = await ApiClient.getIncomes();
      if (Array.isArray(incomes)) {
        // فحص ومزامنة أي سجلات محلية غير موجودة على الخادم (لتفادي فقدان بيانات المستخدم)
        const serverOpNums = new Set(incomes.map(i => i.operationNumber).filter(Boolean));
        const serverIds = new Set(incomes.map(i => Number(i.id)).filter(Boolean));

        for (const local of localIncomes) {
          const exists = (local.operationNumber && serverOpNums.has(local.operationNumber)) ||
                         (local.id && serverIds.has(Number(local.id)));
          if (!exists) {
            try {
              const created = await ApiClient.createIncome(local);
              if (created && created.id) {
                incomes.push(created);
                serverOpNums.add(created.operationNumber);
                serverIds.add(Number(created.id));
              } else {
                incomes.push(local);
              }
            } catch (err) {
              incomes.push(local);
            }
          }
        }

        // تحديث النسخة الاحتياطية في التخزين المحلي
        for (const inc of incomes) {
          await StorageManager.updateRecord(DB_CONSTANTS.STORES.INCOMES, inc).catch(() => {
            StorageManager.addRecord(DB_CONSTANTS.STORES.INCOMES, inc).catch(() => {});
          });
        }
      }
    } catch (e) {
      console.warn('[IncomeService] تعذر جلب المقبوضات من الخادم، جاري استخدام التخزين المحلي:', e.message);
      incomes = localIncomes;
    }

    if (!Array.isArray(incomes) || incomes.length === 0) {
      if (localIncomes.length > 0) {
        incomes = localIncomes;
      }
    }

    let categories = [], jobFiles = [], cities = [], areas = [], parcels = [], clients = [], employees = [];
    try {
      [categories, jobFiles, cities, areas, parcels, clients, employees] = await Promise.all([
        CategoryService.getAllCategories().catch(() => []),
        JobFileService.getAll().catch(() => []),
        CityAuthorityService.getAll().catch(() => []),
        AreaService.getAll().catch(() => []),
        LandParcelService.getAll().catch(() => []),
        ClientService.getAll().catch(() => []),
        EmployeeService.getAll().catch(() => [])
      ]);
    } catch (e) {
      categories = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.CATEGORIES).catch(() => []);
      jobFiles = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.JOB_FILES).catch(() => []);
      cities = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.CITY_AUTHORITIES).catch(() => []);
      areas = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.AREAS).catch(() => []);
      parcels = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.LAND_PARCELS).catch(() => []);
      clients = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.CLIENTS).catch(() => []);
      employees = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.EMPLOYEES).catch(() => []);
    }

    const categoryMap = new Map();
    categories.forEach(c => categoryMap.set(Number(c.id), c.name));

    const jobFileMap = new Map();
    jobFiles.forEach(j => jobFileMap.set(Number(j.id), j));

    const cityMap = new Map();
    cities.forEach(c => cityMap.set(Number(c.id), c.name));

    const areaMap = new Map();
    areas.forEach(a => areaMap.set(Number(a.id), a.name));

    const parcelMap = new Map();
    parcels.forEach(p => parcelMap.set(Number(p.id), p.parcelNumber));

    const clientMap = new Map();
    clients.forEach(cl => clientMap.set(Number(cl.id), cl));

    const employeeMap = new Map();
    employees.forEach(emp => employeeMap.set(Number(emp.id), emp));

    const enrichedIncomes = incomes.map(inc => {
      const job = inc.jobFileId ? (jobFileMap.get(Number(inc.jobFileId)) || null) : null;
      const client = job ? clientMap.get(Number(job.clientId)) : null;
      const emp = inc.employeeId ? employeeMap.get(Number(inc.employeeId)) : null;

      return {
        ...inc,
        categoryName: categoryMap.get(Number(inc.categoryId)) || 'غير محدد',
        jobFileNumber: job ? job.fileNumber : 'عام / بدون بيان أعمال',
        jobStatement: job ? job.jobStatement : (emp ? `تصفية عهدة (${emp.name})` : 'إيراد عام'),
        cityAuthorityName: job ? (cityMap.get(Number(job.cityAuthorityId)) || '') : '-',
        areaName: job ? (areaMap.get(Number(job.areaId)) || '') : '-',
        parcelNumber: job ? (parcelMap.get(Number(job.landParcelId)) || '') : '-',
        clientName: client ? client.name : (emp ? emp.name : '-'),
        clientPhone: client ? client.phone : (emp ? emp.phone : '-'),
        employeeName: emp ? emp.name : '',
        employeePhone: emp ? emp.phone : ''
      };
    });

    BusinessEngine.sortTransactionsDescending(enrichedIncomes);
    return enrichedIncomes;
  },

  /**
   * جلب إيراد محدد حسب المعرف ID
   * @param {number|string} id 
   * @returns {Promise<Object|null>}
   */
  async getIncomeById(id) {
    const numId = Number(id);
    try {
      const all = await ApiClient.getIncomes();
      const found = all.find(i => Number(i.id) === numId);
      if (found) return found;
    } catch (e) {
      // Fallback
    }
    return await StorageManager.getRecordById(DB_CONSTANTS.STORES.INCOMES, numId);
  },

  /**
   * إضافة سجل إيراد جديد
   * @param {Object} data - البيانات المدخلة
   * @returns {Promise<Object>} السجل المحفوظ
   */
  async addIncome(data) {
    const targetDate = data.date || new Date().toISOString().split('T')[0];
    await FinancialClosingService.checkDateNotClosed(targetDate, 'إضافة إيراد جديد');

    const opNumber = await this.generateOperationNumber();
    const now = new Date().toISOString();

    const record = {
      operationNumber: opNumber,
      jobFileId: data.jobFileId ? Number(data.jobFileId) : null,
      employeeId: data.employeeId ? Number(data.employeeId) : null,
      date: targetDate,
      categoryId: Number(data.categoryId),
      description: data.description.trim(),
      amount: parseFloat(data.amount),
      notes: data.notes ? data.notes.trim() : '',
      createdAt: now,
      updatedAt: now
    };

    try {
      const serverCreated = await ApiClient.createIncome(record);
      if (serverCreated && serverCreated.id) {
        await StorageManager.addRecord(DB_CONSTANTS.STORES.INCOMES, serverCreated).catch(() => {});
        return serverCreated;
      }
    } catch (e) {
      console.warn('[IncomeService] تعذر الإضافة عبر الخادم، جاري الحفظ المحلي:', e.message);
    }

    const newId = await StorageManager.addRecord(DB_CONSTANTS.STORES.INCOMES, record);
    record.id = newId;
    return record;
  },

  /**
   * تعديل سجل إيراد موجود
   * @param {number|string} id 
   * @param {Object} data 
   * @returns {Promise<Object>} السجل بعد التعديل
   */
  async updateIncome(id, data) {
    const numId = Number(id);
    const existing = await this.getIncomeById(numId);
    if (!existing) {
      throw new Error('سجل الإيراد غير موجود');
    }

    const targetDate = data.date || existing.date;
    await FinancialClosingService.checkDateNotClosed(existing.date, 'تعديل إيراد سابق');
    await FinancialClosingService.checkDateNotClosed(targetDate, 'تعديل إيراد سابق');

    const updatedRecord = {
      ...existing,
      jobFileId: data.jobFileId ? Number(data.jobFileId) : null,
      employeeId: data.employeeId ? Number(data.employeeId) : null,
      date: targetDate,
      categoryId: Number(data.categoryId),
      description: data.description.trim(),
      amount: parseFloat(data.amount),
      notes: data.notes ? data.notes.trim() : '',
      updatedAt: new Date().toISOString()
    };

    try {
      const serverUpdated = await ApiClient.updateIncome(numId, updatedRecord);
      if (serverUpdated) {
        await StorageManager.updateRecord(DB_CONSTANTS.STORES.INCOMES, serverUpdated).catch(() => {});
        return serverUpdated;
      }
    } catch (e) {
      console.warn('[IncomeService] تعذر التعديل عبر الخادم، جاري الحفظ المحلي:', e.message);
    }

    await StorageManager.updateRecord(DB_CONSTANTS.STORES.INCOMES, updatedRecord);
    return updatedRecord;
  },

  /**
   * حذف سجل إيراد من قاعدة البيانات
   * @param {number|string} id 
   * @returns {Promise<boolean>}
   */
  async deleteIncome(id) {
    const numId = Number(id);
    const existing = await this.getIncomeById(numId);
    if (existing) {
      await FinancialClosingService.checkDateNotClosed(existing.date, 'حذف إيراد');
    }

    try {
      await ApiClient.deleteIncome(numId);
    } catch (e) {
      console.warn('[IncomeService] تعذر الحذف عبر الخادم، جاري الحذف المحلي:', e.message);
    }

    return await StorageManager.deleteRecord(DB_CONSTANTS.STORES.INCOMES, numId);
  }
};

console.log('[IncomeService] تم تحميل وحدة إدارة خدمات الإيرادات المستقلة بنجاح.');
