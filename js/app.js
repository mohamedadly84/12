/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/app.js
 * 
 * مسؤولية الملف:
 * --------------
 * نقطة الانطلاق الرئيسية للتطبيق (App Entry Point & Bootstrapper).
 * يقوم هذا الملف بتنسيق تتابع تحميل الوحدات وإقلاع التطبيق:
 * 1. Config & Constants
 * 2. Utilities & Messages
 * 3. DatabaseManager (IndexedDB)
 * 4. StorageManager (LocalStorage Preferences)
 * 5. AuthService (Seed User Initialization & Login Logic)
 * 6. DashboardManager (Phase 3 Metrics)
 * 7. UIManager (DOM & View Rendering)
 * ============================================================================
 */

import { APP_CONFIG } from './config.js';
import { DB_CONSTANTS } from './constants.js';
import { dbManager } from './database.js';
import { Utils } from './utils.js';
import { StorageManager } from './storage.js';
import { BusinessEngine } from './businessEngine.js';
import { AuthService } from './auth.js';
import { DashboardManager } from './dashboard.js';
import { IncomeService } from './incomeService.js';
import { IncomeUI } from './incomeUI.js';
import { ExpenseService } from './expenseService.js';
import { ExpenseUI } from './expenseUI.js';
import { CategoryService } from './categoryService.js';
import { CategoryUI } from './categoryUI.js';
import { StatementService } from './statementService.js';
import { StatementUI } from './statementUI.js';
import { ReportService } from './reportService.js';
import { ReportUI } from './reportUI.js';
import { BackupService } from './backupService.js';
import { BackupUI } from './backupUI.js';
import { ExportService } from './exportService.js';
import { ExportUI } from './exportUI.js';
import { UserService } from './userService.js';
import { UserUI } from './userUI.js';
import { ExecutiveDashboardUI } from './executiveDashboardUI.js';
import { SmartSearchService } from './smartSearchService.js';
import { SmartSearchUI } from './smartSearchUI.js';
import { NumberingService } from './numberingService.js';
import { EmployeeService } from './employeeService.js';
import { EmployeeUI } from './employeeUI.js';
import { CompanyService } from './companyService.js';
import { UIManager } from './ui.js';

class TreasuryApp {
  constructor() {
    this.config = APP_CONFIG;
    this.dbConstants = DB_CONSTANTS;
    this.dbManager = dbManager;
    this.utils = Utils;
    this.storage = StorageManager;
    this.businessEngine = BusinessEngine;
    this.auth = AuthService;
    this.dashboard = DashboardManager;
    this.executiveDashboardUI = ExecutiveDashboardUI;
    this.smartSearchService = SmartSearchService;
    this.smartSearchUI = SmartSearchUI;
    this.numberingService = NumberingService;
    this.incomeService = IncomeService;
    this.incomeUI = IncomeUI;
    this.expenseService = ExpenseService;
    this.expenseUI = ExpenseUI;
    this.categoryService = CategoryService;
    this.categoryUI = CategoryUI;
    this.statementService = StatementService;
    this.statementUI = StatementUI;
    this.reportService = ReportService;
    this.reportUI = ReportUI;
    this.backupService = BackupService;
    this.backupUI = BackupUI;
    this.exportService = ExportService;
    this.exportUI = ExportUI;
    this.userService = UserService;
    this.userUI = UserUI;
    this.employeeService = EmployeeService;
    this.employeeUI = EmployeeUI;
    this.ui = UIManager;
  }

  /**
   * البدء بتهيئة التطبيق وقاعدة البيانات والمستخدم الافتراضي والتصنيفات
   */
  async init() {
    console.log('===================================================');
    console.log(`[App] بداية تشغيل: ${this.config.APP_NAME}`);
    console.log(`[App] الإصدار: ${this.config.APP_VERSION}`);
    console.log(`[App] المبرمج: ${this.config.PROGRAMMER}`);
    console.log('===================================================');

    try {
      // 1. فتح الاتصال بقاعدة البيانات IndexedDB وإنشاء الجداول
      await this.dbManager.open();

      // 2. فحص وإنشاء المستخدم الافتراضي (admin) في حال عدم وجوده فقط
      const seedResult = await this.auth.initSeedUser();

      // 3. فحص وبذر التصنيفات الافتراضية إذا كانت خالية
      await this.categoryService.seedDefaultCategories();

      // 4. تحديث حالة إعداد قاعدة البيانات والـ Seed User في الواجهة
      this.ui.updateDBStatusUI(true, this.dbConstants.DB_NAME, seedResult.messageKey);

      // 5. تهيئة واجهة التفاعل والمظهر والنسخ الاحتياطي والتصدير وإدارة المستخدمين والبحث الذكي ولوحة المؤشرات
      this.ui.initUI();
      this.employeeUI.init();
      this.backupUI.init();
      this.exportUI.init();
      this.executiveDashboardUI.init();
      this.smartSearchUI.init();

      console.log('[App] تم اكتمال إعداد وتأكيد المرحلة السابعة (لوحة المؤشرات التنفيذية والبحث الذكي - Phase 7 Enterprise) بنجاح.');

    } catch (error) {
      console.error('[AppError] فشل إقلاع التطبيق:', error);
      this.ui.updateDBStatusUI(false, this.dbConstants.DB_NAME, 'DB_ERROR');
    }
  }
}

// تشغيل التطبيق بعد تحميل المستند DOM
document.addEventListener('DOMContentLoaded', () => {
  const app = new TreasuryApp();
  app.init();
});
