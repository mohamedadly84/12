/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/businessEngine.js
 * 
 * مسؤولية الملف:
 * --------------
 * الواجهة المركزية لطبقة الأعمال (BusinessEngine Facade - Phase 4).
 * يقوم هذا الملف بإعادة توجيه كافة الاستدعاءات للعمليات الحسابية والمالية إلى
 * المحركات الفرعية المتخصصة (Modular Engines) دون تغيير أي اسم دالة أو نتيجة مالية:
 * 
 * 1. BalanceEngine   -> حساب الأرصدة والإجماليات وميزانيات المشاريع
 * 2. VATEngine       -> حساب ضريبة القيمة المضافة
 * 3. DashboardEngine -> حساب إحصائيات لوحة التحكم
 * 4. AdvanceEngine   -> حساب أرصدة ومستحقات السلف
 * 5. StatementEngine -> حساب كشف الحساب الشامل
 * 6. ReportEngine    -> حساب التقارير المالية
 * 7. SortEngine       -> فرز وترتيب المعاملات المالية
 * ============================================================================
 */

import { BalanceEngine } from './engines/balanceEngine.js';
import { VATEngine } from './engines/vatEngine.js';
import { DashboardEngine } from './engines/dashboardEngine.js';
import { AdvanceEngine } from './engines/advanceEngine.js';
import { StatementEngine } from './engines/statementEngine.js';
import { ReportEngine } from './engines/reportEngine.js';
import { SortEngine } from './engines/sortEngine.js';

export {
  BalanceEngine,
  VATEngine,
  DashboardEngine,
  AdvanceEngine,
  StatementEngine,
  ReportEngine,
  SortEngine
};

export const BusinessEngine = {
  // --- BalanceEngine Delegations ---
  calculateTotals(...args) {
    return BalanceEngine.calculateTotals(...args);
  },

  calculateBalance(...args) {
    return BalanceEngine.calculateBalance(...args);
  },

  calculateNetProfit(...args) {
    return BalanceEngine.calculateNetProfit(...args);
  },

  calculateRunningBalance(...args) {
    return BalanceEngine.calculateRunningBalance(...args);
  },

  calculateProjectSummary(...args) {
    return BalanceEngine.calculateProjectSummary(...args);
  },

  // --- VATEngine Delegations ---
  calculateVAT(...args) {
    return VATEngine.calculateVAT(...args);
  },

  // --- AdvanceEngine Delegations ---
  calculateEmployeeAdvanceBalance(...args) {
    return AdvanceEngine.calculateEmployeeAdvanceBalance(...args);
  },

  // --- StatementEngine Delegations ---
  calculateStatement(...args) {
    return StatementEngine.calculateStatement(...args);
  },

  // --- DashboardEngine Delegations ---
  calculateDashboardSummary(...args) {
    return DashboardEngine.calculateDashboardSummary(...args);
  },

  calculateExecutiveSummary(...args) {
    return DashboardEngine.calculateExecutiveSummary(...args);
  },

  // --- ReportEngine Delegations ---
  calculateReport(...args) {
    return ReportEngine.calculateReport(...args);
  },

  // --- SortEngine Delegations ---
  sortTransactionsAscending(...args) {
    return SortEngine.sortTransactionsAscending(...args);
  },

  sortTransactionsDescending(...args) {
    return SortEngine.sortTransactionsDescending(...args);
  }
};

console.log('[BusinessEngine Facade] تم تحميل طبقة الأعمال المجزأة (Modular Business Engine v1.1.0) بنجاح.');
