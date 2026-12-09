import { Request, Response } from 'express';
import { db } from '../../database/db';
import { successResponse, errorResponse } from '../../utils/response';

export class BackupController {
  /**
   * تصدير نسخة احتياطية شاملة لكافة بيانات البرنامج وقاعدة البيانات
   */
  public static async getBackup(req: Request, res: Response) {
    try {
      const now = new Date();
      const isoDate = now.toISOString();

      const cityAuthorities = Array.from(db.cityAuthorities.values());
      const areas = Array.from(db.areas.values());
      const landParcels = Array.from(db.landParcels.values());
      const jobFiles = Array.from(db.jobFiles.values()).map(j => ({
        ...j,
        jobStatement: j.job_statement || (j as any).statement || '',
        statement: j.job_statement || (j as any).statement || '',
        openDate: j.open_date || (j as any).openDate || ''
      }));
      const clients = Array.from(db.clients.values());
      const incomes = Array.from(db.incomes.values());
      const expenses = Array.from(db.expenses.values());
      const employees = Array.from(db.employees.values());
      const categories = Array.from(db.categories.values());
      const users = Array.from(db.users.values()).map(u => ({
        id: u.id,
        username: u.username,
        role: u.role,
        active: u.active,
        created_at: u.created_at
      }));
      const settings = Array.from(db.settings.values());
      const auditLogs = Array.from(db.auditLogs.values());

      const backupPayload = {
        metadata: {
          applicationName: 'برنامج إدارة الخزينة',
          version: 'V1.1.0 Stable',
          developer: 'أ/ محمد عدلي',
          createdAt: isoDate,
          counts: {
            cityAuthorities: cityAuthorities.length,
            areas: areas.length,
            landParcels: landParcels.length,
            jobFiles: jobFiles.length,
            clients: clients.length,
            incomes: incomes.length,
            expenses: expenses.length,
            employees: employees.length,
            categories: categories.length,
            users: users.length,
            settings: settings.length,
            auditLogs: auditLogs.length
          }
        },
        data: {
          city_authorities: cityAuthorities,
          areas: areas,
          land_parcels: landParcels,
          job_files: jobFiles,
          clients: clients,
          incomes: incomes,
          expenses: expenses,
          employees: employees,
          categories: categories,
          users: users,
          settings: settings,
          audit_logs: auditLogs,
          // أسماء الكائنات المتوافقة مع IndexedDB stores السابقة
          cityAuthorities,
          landParcels,
          jobFiles
        }
      };

      return successResponse(res, backupPayload, 'تم تصدير النسخة الاحتياطية الشاملة بنجاح');
    } catch (error: any) {
      return errorResponse(res, 'BACKUP_FAILED', 500, error.message || 'فشل إنشاء النسخة الاحتياطية');
    }
  }

  /**
   * استعادة نسخة احتياطية شاملة وتحديث قاعدة البيانات المركزية
   */
  public static async restoreBackup(req: Request, res: Response) {
    try {
      const payload = req.body;
      if (!payload || typeof payload !== 'object') {
        return errorResponse(res, 'INVALID_BACKUP', 400, 'ملف النسخة الاحتياطية غير صالح أو فارغ');
      }

      const metadata = payload.metadata;
      if (!metadata || !metadata.applicationName) {
        return errorResponse(res, 'INVALID_BACKUP', 400, 'بيانات وصف النسخة الاحتياطية (Metadata) مفقودة أو غير متوافقة');
      }

      const dataObj = payload.data || payload;

      // 1. استعادة أجهزة المدن
      const citiesList = dataObj.city_authorities || dataObj.cityAuthorities || [];
      if (Array.isArray(citiesList) && citiesList.length > 0) {
        db.cityAuthorities.clear();
        let maxCityId = 0;
        for (const city of citiesList) {
          const id = Number(city.id);
          if (id > maxCityId) maxCityId = id;
          db.cityAuthorities.set(id, {
            id,
            name: city.name,
            notes: city.notes || '',
            created_at: city.created_at || new Date().toISOString()
          });
        }
        (db as any).sequences.cityAuthorities = Math.max(maxCityId + 1, 1);
      }

      // 2. استعادة المناطق
      const areasList = dataObj.areas || [];
      if (Array.isArray(areasList) && areasList.length > 0) {
        db.areas.clear();
        let maxAreaId = 0;
        for (const area of areasList) {
          const id = Number(area.id);
          if (id > maxAreaId) maxAreaId = id;
          db.areas.set(id, {
            id,
            city_authority_id: Number(area.city_authority_id || area.cityAuthorityId),
            name: area.name,
            notes: area.notes || '',
            created_at: area.created_at || new Date().toISOString()
          });
        }
        (db as any).sequences.areas = Math.max(maxAreaId + 1, 1);
      }

      // 3. استعادة قطع الأراضي
      const parcelsList = dataObj.land_parcels || dataObj.landParcels || [];
      if (Array.isArray(parcelsList) && parcelsList.length > 0) {
        db.landParcels.clear();
        let maxParcelId = 0;
        for (const p of parcelsList) {
          const id = Number(p.id);
          if (id > maxParcelId) maxParcelId = id;
          db.landParcels.set(id, {
            id,
            city_authority_id: Number(p.city_authority_id || p.cityAuthorityId),
            area_id: Number(p.area_id || p.areaId),
            parcel_number: p.parcel_number || p.parcelNumber,
            notes: p.notes || '',
            created_at: p.created_at || new Date().toISOString()
          });
        }
        (db as any).sequences.landParcels = Math.max(maxParcelId + 1, 1);
      }

      // 4. استعادة العملاء
      const clientsList = dataObj.clients || [];
      if (Array.isArray(clientsList) && clientsList.length > 0) {
        db.clients.clear();
        let maxClientId = 0;
        for (const c of clientsList) {
          const id = Number(c.id);
          if (id > maxClientId) maxClientId = id;
          db.clients.set(id, {
            id,
            name: c.name,
            phone: c.phone || '',
            notes: c.notes || '',
            created_at: c.created_at || new Date().toISOString()
          });
        }
        (db as any).sequences.clients = Math.max(maxClientId + 1, 1);
      }

      // 5. استعادة ملفات وبيانات الأعمال
      const jobFilesList = dataObj.job_files || dataObj.jobFiles || [];
      if (Array.isArray(jobFilesList) && jobFilesList.length > 0) {
        db.jobFiles.clear();
        let maxJobId = 0;
        for (const j of jobFilesList) {
          const id = Number(j.id);
          if (id > maxJobId) maxJobId = id;
          const stmt = (j.job_statement || j.statement || j.jobStatement || '').trim();
          const openDate = j.open_date || j.openDate || (j.created_at ? j.created_at.split('T')[0] : '');
          db.jobFiles.set(id, {
            id,
            file_number: j.file_number || j.fileNumber,
            city_authority_id: Number(j.city_authority_id || j.cityAuthorityId || 0),
            area_id: Number(j.area_id || j.areaId || 0),
            land_parcel_id: Number(j.land_parcel_id || j.landParcelId || 0),
            client_id: Number(j.client_id || j.clientId || 0),
            job_statement: stmt,
            open_date: openDate,
            status: j.status || 'OPEN',
            notes: j.notes || '',
            created_at: j.created_at || new Date().toISOString()
          });
        }
        (db as any).sequences.jobFiles = Math.max(maxJobId + 1, 1);
      }

      // 6. استعادة التصنيفات
      const categoriesList = dataObj.categories || [];
      if (Array.isArray(categoriesList) && categoriesList.length > 0) {
        db.categories.clear();
        let maxCatId = 0;
        for (const cat of categoriesList) {
          const id = Number(cat.id);
          if (id > maxCatId) maxCatId = id;
          db.categories.set(id, {
            id,
            name: cat.name,
            type: cat.type,
            notes: cat.notes || '',
            created_at: cat.created_at || new Date().toISOString()
          });
        }
        (db as any).sequences.categories = Math.max(maxCatId + 1, 1);
      }

      // 7. استعادة الموظفين
      const employeesList = dataObj.employees || [];
      if (Array.isArray(employeesList) && employeesList.length > 0) {
        db.employees.clear();
        let maxEmpId = 0;
        for (const e of employeesList) {
          const id = Number(e.id);
          if (id > maxEmpId) maxEmpId = id;
          db.employees.set(id, {
            id,
            name: e.name,
            phone: e.phone || '',
            job_title: e.job_title || e.jobTitle || '',
            notes: e.notes || '',
            created_at: e.created_at || new Date().toISOString()
          });
        }
        (db as any).sequences.employees = Math.max(maxEmpId + 1, 1);
      }

      // 8. استعادة الإيرادات وأذون القبض
      const incomesList = dataObj.incomes || [];
      if (Array.isArray(incomesList) && incomesList.length > 0) {
        db.incomes.clear();
        let maxIncId = 0;
        for (const inc of incomesList) {
          const id = Number(inc.id);
          if (id > maxIncId) maxIncId = id;
          const amount = Number(inc.amount || 0);
          const vatRate = Number(inc.vat_rate || inc.vatRate || 0);
          const vatAmount = Number(inc.vat_amount || inc.vatAmount || 0);
          const netAmount = Number(inc.net_amount || inc.netAmount || (amount - vatAmount));
          const stmt = inc.statement || inc.description || inc.jobStatement || '';
          db.incomes.set(id, {
            id,
            operation_number: inc.operation_number || inc.operationNumber,
            date: inc.date,
            amount,
            vat_rate: vatRate,
            vat_amount: vatAmount,
            net_amount: netAmount,
            category_id: inc.category_id || inc.categoryId ? Number(inc.category_id || inc.categoryId) : undefined,
            user_id: Number(inc.user_id || inc.userId || inc.created_by || 1),
            job_file_id: inc.job_file_id || inc.jobFileId ? Number(inc.job_file_id || inc.jobFileId) : undefined,
            statement: stmt,
            created_at: inc.created_at || new Date().toISOString()
          });
        }
        (db as any).sequences.incomes = Math.max(maxIncId + 1, 1);
      }

      // 9. استعادة المصروفات وأذون الصرف
      const expensesList = dataObj.expenses || [];
      if (Array.isArray(expensesList) && expensesList.length > 0) {
        db.expenses.clear();
        let maxExpId = 0;
        for (const exp of expensesList) {
          const id = Number(exp.id);
          if (id > maxExpId) maxExpId = id;
          const amount = Number(exp.amount || 0);
          const vatRate = Number(exp.vat_rate || exp.vatRate || 0);
          const vatAmount = Number(exp.vat_amount || exp.vatAmount || 0);
          const netAmount = Number(exp.net_amount || exp.netAmount || (amount - vatAmount));
          const stmt = exp.statement || exp.description || exp.jobStatement || '';
          db.expenses.set(id, {
            id,
            operation_number: exp.operation_number || exp.operationNumber,
            date: exp.date,
            amount,
            vat_rate: vatRate,
            vat_amount: vatAmount,
            net_amount: netAmount,
            category_id: exp.category_id || exp.categoryId ? Number(exp.category_id || exp.categoryId) : undefined,
            user_id: Number(exp.user_id || exp.userId || exp.created_by || 1),
            job_file_id: exp.job_file_id || exp.jobFileId ? Number(exp.job_file_id || exp.jobFileId) : undefined,
            employee_id: exp.employee_id || exp.employeeId ? Number(exp.employee_id || exp.employeeId) : undefined,
            is_advance: Boolean(exp.is_advance || exp.isAdvance),
            statement: stmt,
            created_at: exp.created_at || new Date().toISOString()
          });
        }
        (db as any).sequences.expenses = Math.max(maxExpId + 1, 1);
      }

      // 10. استعادة الإعدادات
      const settingsList = dataObj.settings || [];
      if (Array.isArray(settingsList) && settingsList.length > 0) {
        for (const s of settingsList) {
          if (s && s.key) {
            db.settings.set(s.key, {
              key: s.key,
              value: s.value,
              updated_at: s.updated_at || new Date().toISOString()
            });
          }
        }
      }

      // حفظ التغييرات على القرص
      db.saveToDisk();

      // تسجيل العملية في سجل العمليات الرقابي
      db.createAuditLog({
        user_id: (req as any).user?.id || 1,
        action: 'RESTORE_BACKUP',
        entity: 'system',
        details: `تمت استعادة النسخة الاحتياطية الشاملة بنجاح (${citiesList.length} جهاز، ${areasList.length} منطقة، ${parcelsList.length} قطعة، ${jobFilesList.length} ملف عمل، ${incomesList.length} إذن قبض، ${expensesList.length} إذن صرف)`
      });
      db.saveToDisk();

      return successResponse(res, {
        restored: true,
        counts: {
          cityAuthorities: citiesList.length,
          areas: areasList.length,
          landParcels: parcelsList.length,
          jobFiles: jobFilesList.length,
          clients: clientsList.length,
          incomes: incomesList.length,
          expenses: expensesList.length,
          employees: employeesList.length,
          categories: categoriesList.length
        }
      }, 'تمت استعادة كافة بيانات البرنامج والبيانات المالية وأجهزة المدن وبيانات الأعمال بنجاح');
    } catch (error: any) {
      return errorResponse(res, 'RESTORE_FAILED', 500, error.message || 'فشلت عملية استعادة النسخة الاحتياطية');
    }
  }
}
