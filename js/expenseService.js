/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/expenseService.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة إدارة الأعمال للخدمات المالية الخاصة بالمصروفات (Expense Service - Phase 5).
 * تقتصر مسؤولية هذا الملف حصرياً على:
 * - إضافة وتعديل وحذف وقراءة المصروفات من IndexedDB.
 * - توليد رقم العملية المالي للمصروفات تلقائياً وبشكل تسلسلي وبدون تكرار.
 * - ترتيب المصروفات من الأحدث للأقدم.
 * - جلب وسيد (Seed) تصنيفات المصروفات من IndexedDB.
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

export const ExpenseService = {
  /**
   * جلب تصنيفات المصروفات المتاحة
   * @returns {Promise<Array>} قائمة تصنيفات المصروفات
   */
  async getExpenseCategories() {
    try {
      const cats = await CategoryService.getCategoriesByType('expense');
      if (Array.isArray(cats) && cats.length > 0) {
        return cats;
      }
    } catch (e) {}
    let allCategories = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.CATEGORIES);
    let expenseCategories = allCategories.filter(cat => cat.type === 'expense');
    return expenseCategories;
  },

  /**
   * توليد رقم العملية (إذن الصرف) تلقائياً عبر NumberingService (PAY-000001)
   * @returns {Promise<string>} رقم العملية الفريد للمصروف
   */
  async generateOperationNumber() {
    return await NumberingService.generatePaymentVoucherNumber();
  },

  /**
   * جلب كافة المصروفات مرتبة من الأحدث إلى الأقدم (Newest first) مع إثراء بيانات الملف والجهاز والعميل
   * @returns {Promise<Array>}
   */
  async getAllExpenses() {
    let localExpenses = [];
    try {
      localExpenses = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.EXPENSES) || [];
    } catch (e) {
      localExpenses = [];
    }

    let expenses = [];
    try {
      expenses = await ApiClient.getExpenses();
      if (Array.isArray(expenses)) {
        // فحص ومزامنة أي سجلات مصروفات محلية غير موجودة على الخادم
        const serverOpNums = new Set(expenses.map(e => e.operationNumber).filter(Boolean));
        const serverIds = new Set(expenses.map(e => Number(e.id)).filter(Boolean));

        for (const local of localExpenses) {
          const exists = (local.operationNumber && serverOpNums.has(local.operationNumber)) ||
                         (local.id && serverIds.has(Number(local.id)));
          if (!exists) {
            try {
              const created = await ApiClient.createExpense(local);
              if (created && created.id) {
                expenses.push(created);
                serverOpNums.add(created.operationNumber);
                serverIds.add(Number(created.id));
              } else {
                expenses.push(local);
              }
            } catch (err) {
              expenses.push(local);
            }
          }
        }

        // تحديث النسخة الاحتياطية في التخزين المحلي
        for (const exp of expenses) {
          await StorageManager.updateRecord(DB_CONSTANTS.STORES.EXPENSES, exp).catch(() => {
            StorageManager.addRecord(DB_CONSTANTS.STORES.EXPENSES, exp).catch(() => {});
          });
        }
      }
    } catch (e) {
      console.warn('[ExpenseService] تعذر جلب المصروفات من الخادم، جاري استخدام التخزين المحلي:', e.message);
      expenses = localExpenses;
    }

    if (!Array.isArray(expenses) || expenses.length === 0) {
      if (localExpenses.length > 0) {
        expenses = localExpenses;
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

    const enrichedExpenses = expenses.map(exp => {
      const job = exp.jobFileId ? (jobFileMap.get(Number(exp.jobFileId)) || null) : null;
      const client = job ? clientMap.get(Number(job.clientId)) : null;
      const emp = exp.employeeId ? employeeMap.get(Number(exp.employeeId)) : null;

      return {
        ...exp,
        categoryName: categoryMap.get(Number(exp.categoryId)) || 'غير محدد',
        jobFileNumber: job ? job.fileNumber : 'عام / بدون بيان أعمال',
        jobStatement: job ? job.jobStatement : (emp ? `صرف عهدة (${emp.name})` : 'مصروف عام'),
        cityAuthorityName: job ? (cityMap.get(Number(job.cityAuthorityId)) || '') : '-',
        areaName: job ? (areaMap.get(Number(job.areaId)) || '') : '-',
        parcelNumber: job ? (parcelMap.get(Number(job.landParcelId)) || '') : '-',
        clientName: client ? client.name : (emp ? emp.name : '-'),
        clientPhone: client ? client.phone : (emp ? emp.phone : '-'),
        employeeName: emp ? emp.name : '',
        employeePhone: emp ? emp.phone : ''
      };
    });

    BusinessEngine.sortTransactionsDescending(enrichedExpenses);
    return enrichedExpenses;
  },

  /**
   * جلب مصروف محدد حسب المعرف ID
   * @param {number|string} id 
   * @returns {Promise<Object|null>}
   */
  async getExpenseById(id) {
    const numId = Number(id);
    try {
      const all = await ApiClient.getExpenses();
      const found = all.find(e => Number(e.id) === numId);
      if (found) return found;
    } catch (e) {
      // Fallback
    }
    return await StorageManager.getRecordById(DB_CONSTANTS.STORES.EXPENSES, numId);
  },

  /**
   * إضافة سجل مصروف جديد
   * @param {Object} data - البيانات المدخلة
   * @returns {Promise<Object>} السجل المحفوظ
   */
  async addExpense(data) {
    const targetDate = data.date || new Date().toISOString().split('T')[0];
    await FinancialClosingService.checkDateNotClosed(targetDate, 'إضافة مصروف جديد');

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
      const serverCreated = await ApiClient.createExpense(record);
      if (serverCreated && serverCreated.id) {
        await StorageManager.addRecord(DB_CONSTANTS.STORES.EXPENSES, serverCreated).catch(() => {});
        return serverCreated;
      }
    } catch (e) {
      console.warn('[ExpenseService] تعذر الإضافة عبر الخادم، جاري الحفظ المحلي:', e.message);
    }

    const newId = await StorageManager.addRecord(DB_CONSTANTS.STORES.EXPENSES, record);
    record.id = newId;
    return record;
  },

  /**
   * تعديل سجل مصروف موجود
   * @param {number|string} id 
   * @param {Object} data 
   * @returns {Promise<Object>} السجل بعد التعديل
   */
  async updateExpense(id, data) {
    const numId = Number(id);
    const existing = await this.getExpenseById(numId);
    if (!existing) {
      throw new Error('سجل المصروف غير موجود');
    }

    const targetDate = data.date || existing.date;
    await FinancialClosingService.checkDateNotClosed(existing.date, 'تعديل مصروف سابق');
    await FinancialClosingService.checkDateNotClosed(targetDate, 'تعديل مصروف سابق');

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
      const serverUpdated = await ApiClient.updateExpense(numId, updatedRecord);
      if (serverUpdated) {
        await StorageManager.updateRecord(DB_CONSTANTS.STORES.EXPENSES, serverUpdated).catch(() => {});
        return serverUpdated;
      }
    } catch (e) {
      console.warn('[ExpenseService] تعذر التعديل عبر الخادم، جاري الحفظ المحلي:', e.message);
    }

    await StorageManager.updateRecord(DB_CONSTANTS.STORES.EXPENSES, updatedRecord);
    return updatedRecord;
  },

  /**
   * حذف سجل مصروف من قاعدة البيانات
   * @param {number|string} id 
   * @returns {Promise<boolean>}
   */
  async deleteExpense(id) {
    const numId = Number(id);
    const existing = await this.getExpenseById(numId);
    if (existing) {
      await FinancialClosingService.checkDateNotClosed(existing.date, 'حذف مصروف');
    }

    try {
      await ApiClient.deleteExpense(numId);
    } catch (e) {
      console.warn('[ExpenseService] تعذر الحذف عبر الخادم، جاري الحذف المحلي:', e.message);
    }

    return await StorageManager.deleteRecord(DB_CONSTANTS.STORES.EXPENSES, numId);
  }
};

console.log('[ExpenseService] تم تحميل وحدة إدارة خدمات المصروفات المستقلة بنجاح.');
