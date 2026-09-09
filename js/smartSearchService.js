/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/smartSearchService.js
 * 
 * مسؤولية الملف:
 * --------------
 * محرك البحث الذكي الشامل والسريع (SmartSearchService - Phase 7).
 * يتيح البحث الموحد والسريع في أجزاء من الثانية عبر كافة السجلات:
 * - رقم الملف (fileNumber)
 * - رقم القطعة (parcelNumber)
 * - اسم العميل (clientName)
 * - رقم الهاتف (clientPhone)
 * - بيان الأعمال (jobStatement)
 * - اسم المنطقة (areaName)
 * - اسم جهاز المدينة (cityName)
 * - رقم إذن القبض (receiptVoucherNumber)
 * - رقم إذن الصرف (paymentVoucherNumber)
 * ============================================================================
 */

import { DB_CONSTANTS } from './constants.js';
import { StorageManager } from './storage.js';

export const SmartSearchService = {
  searchCache: null,
  lastCacheTime: 0,
  CACHE_TTL: 30000, // 30 ثانية لتجديد الكاش تلقائياً

  /**
   * بناء الفهرس الذكي للبحث في الذاكرة لسرعة استجابة فائقة
   */
  async buildSearchIndex() {
    try {
      const jobFiles = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.JOB_FILES);
      const incomes = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.INCOMES);
      const expenses = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.EXPENSES);
      const clients = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.CLIENTS);
      const parcels = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.LAND_PARCELS);
      const areas = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.AREAS);
      const cities = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.CITY_AUTHORITIES);

      // الخرائط التوضيحية
      const cityMap = new Map();
      cities.forEach(c => cityMap.set(Number(c.id), c.name || ''));

      const areaMap = new Map();
      areas.forEach(a => areaMap.set(Number(a.id), a.name || ''));

      const parcelMap = new Map();
      parcels.forEach(p => parcelMap.set(Number(p.id), p.parcelNumber || ''));

      const clientMap = new Map();
      clients.forEach(cl => clientMap.set(Number(cl.id), cl));

      const jobFileMap = new Map();
      jobFiles.forEach(j => jobFileMap.set(Number(j.id), j));

      const searchIndex = [];

      // 1. فهرسة بيانات الأعمال (Job Files)
      jobFiles.forEach(job => {
        const client = clientMap.get(Number(job.clientId));
        const cityName = cityMap.get(Number(job.cityAuthorityId)) || '';
        const areaName = areaMap.get(Number(job.areaId)) || '';
        const parcelNumber = parcelMap.get(Number(job.landParcelId)) || '';
        const clientName = client ? client.name : '';
        const clientPhone = client ? client.phone : '';

        const searchTerms = [
          job.fileNumber,
          job.jobStatement,
          parcelNumber,
          areaName,
          cityName,
          clientName,
          clientPhone,
          job.notes
        ].filter(Boolean).join(' ').toLowerCase();

        searchIndex.push({
          type: 'job_file',
          typeLabel: '📁 بيان أعمال',
          id: job.id,
          badgeColor: '#0284c7',
          title: `ملف أعمال #${job.fileNumber}`,
          subtitle: `${job.jobStatement || 'بدون بيان'} | قطعة: ${parcelNumber} (${areaName} - ${cityName}) | عميل: ${clientName} (${clientPhone})`,
          navView: 'job-files',
          entityId: job.id,
          searchTerms
        });
      });

      // 2. فهرسة أذون القبض / الإيرادات (Receipt Vouchers / Incomes)
      incomes.forEach(inc => {
        const job = jobFileMap.get(Number(inc.jobFileId));
        const client = job ? clientMap.get(Number(job.clientId)) : null;
        const cityName = job ? (cityMap.get(Number(job.cityAuthorityId)) || '') : '';
        const areaName = job ? (areaMap.get(Number(job.areaId)) || '') : '';
        const parcelNumber = job ? (parcelMap.get(Number(job.landParcelId)) || '') : '';
        const clientName = client ? client.name : '';
        const clientPhone = client ? client.phone : '';

        const searchTerms = [
          inc.operationNumber,
          job ? job.fileNumber : '',
          job ? job.jobStatement : '',
          parcelNumber,
          areaName,
          cityName,
          clientName,
          clientPhone,
          inc.description,
          inc.notes
        ].filter(Boolean).join(' ').toLowerCase();

        searchIndex.push({
          type: 'receipt_voucher',
          typeLabel: '📄 إذن قبض',
          id: inc.id,
          badgeColor: '#16a34a',
          title: `إذن قبض #${inc.operationNumber}`,
          subtitle: `${inc.description || 'إيراد'} | المبلغ: ${inc.amount} ج.م | ملف: ${job ? job.fileNumber : '-'} | عميل: ${clientName}`,
          navView: 'income',
          entityId: inc.id,
          searchTerms
        });
      });

      // 3. فهرسة أذون الصرف / المصروفات (Payment Vouchers / Expenses)
      expenses.forEach(exp => {
        const job = jobFileMap.get(Number(exp.jobFileId));
        const client = job ? clientMap.get(Number(exp.clientId || job?.clientId)) : null;
        const cityName = job ? (cityMap.get(Number(job.cityAuthorityId)) || '') : '';
        const areaName = job ? (areaMap.get(Number(job.areaId)) || '') : '';
        const parcelNumber = job ? (parcelMap.get(Number(job.landParcelId)) || '') : '';
        const clientName = client ? client.name : '';
        const clientPhone = client ? client.phone : '';

        const searchTerms = [
          exp.operationNumber,
          job ? job.fileNumber : '',
          job ? job.jobStatement : '',
          parcelNumber,
          areaName,
          cityName,
          clientName,
          clientPhone,
          exp.description,
          exp.notes
        ].filter(Boolean).join(' ').toLowerCase();

        searchIndex.push({
          type: 'payment_voucher',
          typeLabel: '💳 إذن صرف',
          id: exp.id,
          badgeColor: '#dc2626',
          title: `إذن صرف #${exp.operationNumber}`,
          subtitle: `${exp.description || 'مصروف'} | المبلغ: ${exp.amount} ج.م | ملف: ${job ? job.fileNumber : '-'} | عميل: ${clientName}`,
          navView: 'expenses',
          entityId: exp.id,
          searchTerms
        });
      });

      // 4. فهرسة العملاء (Clients)
      clients.forEach(cl => {
        const searchTerms = [cl.name, cl.phone, cl.address, cl.notes].filter(Boolean).join(' ').toLowerCase();
        searchIndex.push({
          type: 'client',
          typeLabel: '🤝 عميل',
          id: cl.id,
          badgeColor: '#8b5cf6',
          title: `العميل: ${cl.name}`,
          subtitle: `هاتف: ${cl.phone || 'غير مسجل'} | العنوان: ${cl.address || '-'}`,
          navView: 'clients',
          entityId: cl.id,
          searchTerms
        });
      });

      // 5. فهرسة قطع الأراضي (Land Parcels)
      parcels.forEach(p => {
        const cityName = cityMap.get(Number(p.cityAuthorityId)) || '';
        const areaName = areaMap.get(Number(p.areaId)) || '';

        const searchTerms = [p.parcelNumber, areaName, cityName, p.notes].filter(Boolean).join(' ').toLowerCase();
        searchIndex.push({
          type: 'land_parcel',
          typeLabel: '📐 قطعة أرض',
          id: p.id,
          badgeColor: '#d97706',
          title: `قطعة أرض رقم ${p.parcelNumber}`,
          subtitle: `المنطقة: ${areaName} | جهاز المدينة: ${cityName}`,
          navView: 'land-parcels',
          entityId: p.id,
          searchTerms
        });
      });

      this.searchCache = searchIndex;
      this.lastCacheTime = Date.now();
      return searchIndex;
    } catch (e) {
      console.error('[SmartSearchService] خطأ أثناء بناء فهرس البحث الذكي:', e);
      return [];
    }
  },

  /**
   * تنفيذ البحث الذكي السريع
   * @param {string} query 
   * @param {number} limit 
   * @returns {Promise<Array>}
   */
  async search(query = '', limit = 15) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return [];

    // إعادة تجديد الفهرس إذا انقضت مدة الكاش أو كان فارغاً
    if (!this.searchCache || (Date.now() - this.lastCacheTime) > this.CACHE_TTL) {
      await this.buildSearchIndex();
    }

    // مطابقة الكلمات والعبارات
    const terms = q.split(/\s+/).filter(Boolean);

    const matches = this.searchCache.filter(item => {
      return terms.every(term => item.searchTerms.includes(term));
    });

    return matches.slice(0, limit);
  },

  /**
   * مسح الكاش لإعادة الفهرسة الفورية عند إضافة أو تعديل سجلات جديدة
   */
  clearCache() {
    this.searchCache = null;
    this.lastCacheTime = 0;
  }
};

console.log('[SmartSearchService] تم تحميل محرك البحث الذكي الشامل بنجاح.');
