/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/executiveDashboardUI.js
 * 
 * مسؤولية الملف:
 * --------------
 * واجهة تفاعل لوحة المؤشرات التنفيذية (Executive Dashboard UI - Phase 7).
 * مسؤولة عن:
 * - ربط أزرار المرشحات الزمنية (اليوم، الأسبوع، الشهر، السنة، مخصص).
 * - تحديث البطاقات التسع ومؤشرات الأداء بناءً على نتائج BusinessEngine.
 * - دعم التحديث التلقائي واليدوي عند تغيير التصفية.
 * ============================================================================
 */

import { DashboardManager } from './dashboard.js';

export const ExecutiveDashboardUI = {
  currentFilter: 'month',
  startDate: null,
  endDate: null,

  init() {
    this.bindEvents();
    this.refreshDashboard();
    console.log('[ExecutiveDashboardUI] تم تهيئة واجهة لوحة المؤشرات التنفيذية بنجاح.');
  },

  /**
   * ربط أحداث أزرار المرشحات الزمنية
   */
  bindEvents() {
    const filterBtnsContainer = document.getElementById('dash-filter-buttons');
    if (filterBtnsContainer) {
      filterBtnsContainer.addEventListener('click', (e) => {
        const btn = e.target.closest('.filter-btn');
        if (!btn) return;

        const filter = btn.getAttribute('data-filter');
        filterBtnsContainer.querySelectorAll('.filter-btn').forEach(b => {
          b.classList.remove('active');
          b.style.background = 'transparent';
          b.style.color = 'var(--color-text)';
        });
        btn.classList.add('active');
        btn.style.background = 'var(--color-primary)';
        btn.style.color = '#ffffff';

        const customBox = document.getElementById('dash-custom-date-box');
        if (filter === 'custom') {
          if (customBox) customBox.style.display = 'flex';
        } else {
          if (customBox) customBox.style.display = 'none';
          this.currentFilter = filter;
          this.refreshDashboard();
        }
      });
    }

    const applyCustomBtn = document.getElementById('dash-apply-custom-filter');
    if (applyCustomBtn) {
      applyCustomBtn.addEventListener('click', () => {
        const startInput = document.getElementById('dash-start-date');
        const endInput = document.getElementById('dash-end-date');

        this.startDate = startInput ? startInput.value : null;
        this.endDate = endInput ? endInput.value : null;
        this.currentFilter = 'custom';
        this.refreshDashboard();
      });
    }
  },

  /**
   * إعادات حساب وعرض المؤشرات في البطاقات التسع
   */
  async refreshDashboard() {
    try {
      const summary = await DashboardManager.loadExecutiveSummary(
        this.currentFilter, 
        this.startDate, 
        this.endDate
      );

      // 1. إجمالي الإيرادات
      const incEl = document.getElementById('exec-total-income');
      if (incEl) incEl.textContent = DashboardManager.formatCurrency(summary.totalIncome);

      // 2. إجمالي المصروفات
      const expEl = document.getElementById('exec-total-expense');
      if (expEl) expEl.textContent = DashboardManager.formatCurrency(summary.totalExpenses);

      // 3. رصيد الخزينة
      const treasuryEl = document.getElementById('exec-treasury-balance');
      if (treasuryEl) {
        treasuryEl.textContent = DashboardManager.formatCurrency(summary.treasuryBalance);
        treasuryEl.style.color = summary.treasuryBalance < 0 ? '#dc2626' : '#1d4ed8';
      }

      // 4. رصيد عهد الموظفين
      const custodyEl = document.getElementById('exec-employee-custody');
      if (custodyEl) {
        custodyEl.textContent = DashboardManager.formatCurrency(summary.employeeCustodyBalance);
        custodyEl.style.color = summary.employeeCustodyBalance > 0 ? '#d97706' : '#16a34a';
      }

      // 5. صافي الربح
      const profitEl = document.getElementById('exec-net-profit');
      if (profitEl) {
        profitEl.textContent = DashboardManager.formatCurrency(summary.netProfit);
        if (summary.netProfit < 0) {
          profitEl.style.color = '#dc2626';
        } else {
          profitEl.style.color = '#16a34a';
        }
      }

      // 6. عدد ملفات الأعمال
      const jobFilesEl = document.getElementById('exec-job-files-count');
      if (jobFilesEl) jobFilesEl.textContent = (summary.jobFilesCount || 0).toString();

      // 7. عدد قطع الأراضي
      const parcelsEl = document.getElementById('exec-land-parcels-count');
      if (parcelsEl) parcelsEl.textContent = (summary.landParcelsCount || 0).toString();

      // 8. عدد أذون القبض
      const receiptsEl = document.getElementById('exec-receipt-vouchers-count');
      if (receiptsEl) receiptsEl.textContent = (summary.receiptVouchersCount || 0).toString();

      // 9. عدد أذون الصرف
      const paymentsEl = document.getElementById('exec-payment-vouchers-count');
      if (paymentsEl) paymentsEl.textContent = (summary.paymentVouchersCount || 0).toString();

      // تحديث العناصر القديمة للوحة إن وجدت توافقياً
      const legacyIncome = document.getElementById('dash-income');
      const legacyExpense = document.getElementById('dash-expenses');
      const legacyBalance = document.getElementById('dash-balance');
      const legacyTrans = document.getElementById('dash-transactions');

      if (legacyIncome) legacyIncome.textContent = DashboardManager.formatCurrency(summary.totalIncome);
      if (legacyExpense) legacyExpense.textContent = DashboardManager.formatCurrency(summary.totalExpenses);
      if (legacyBalance) legacyBalance.textContent = DashboardManager.formatCurrency(summary.currentBalance);
      if (legacyTrans) legacyTrans.textContent = (summary.totalTransactions || 0).toString();

    } catch (err) {
      console.error('[ExecutiveDashboardUI] خطأ أثناء تحديث المؤشرات التنفيذية:', err);
    }
  }
};
