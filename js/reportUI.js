/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/reportUI.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة واجهة المستخدم الخاصة بالتقارير (Report UI - Phase 8).
 * تقتصر مسؤولية هذا الملف حصرياً على:
 * - التحكم بفلاتر البحث (من تاريخ، إلى تاريخ، نوع التقرير، التصنيف).
 * - إظهار/إخفاء القائمة المنسدلة للتصنيفات تلقائياً فقط عند اختيار "تقرير حسب التصنيف".
 * - معالجة زر "عرض التقرير" وزر "إعادة تعيين".
 * - رسم هيكل وجدول البيانات المناسب بحسب نوع التقرير المختار.
 * - عرض بطاقات ملخص الإجماليات أسفل الجدول.
 * - إظهار الرسائل والتنبيهات العربية المناسبة عند الخطأ أو عدم وجود نتائج.
 * 
 * القواعد المعمارية:
 * ------------------
 * يمنع منعاً باتاً كتابة أية استعلامات مباشرة لقاعدة البيانات داخل هذا الملف.
 * ============================================================================
 */

import { ReportService } from './reportService.js';
import { MESSAGES } from './messages.js';
import { UIManager } from './ui.js';

export const ReportUI = {
  /**
   * تهيئة الأحداث والمستمعات الخاصة بشاشة التقارير
   */
  init() {
    this.bindEvents();
    console.log('[ReportUI] تم تهيئة واجهة التقارير بنجاح.');
  },

  /**
   * ربط أحداث التغيير في نوع التقرير وأزرار الفلترة
   */
  bindEvents() {
    const reportTypeSelect = document.getElementById('report-type-filter');
    if (reportTypeSelect) {
      reportTypeSelect.addEventListener('change', (e) => {
        this.toggleCategoryFilterVisibility(e.target.value);
      });
    }

    const searchBtn = document.getElementById('report-search-btn');
    if (searchBtn) {
      searchBtn.addEventListener('click', () => {
        this.handleGenerateReport();
      });
    }

    const resetBtn = document.getElementById('report-reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        this.handleReset();
      });
    }
  },

  /**
   * إظهار حقل التصنيف فقط عند اختيار "تقرير حسب التصنيف"
   * @param {string} reportType 
   */
  toggleCategoryFilterVisibility(reportType) {
    const categoryGroup = document.getElementById('report-category-group');
    if (categoryGroup) {
      if (reportType === 'category') {
        categoryGroup.style.display = 'block';
      } else {
        categoryGroup.style.display = 'none';
      }
    }
  },

  /**
   * تعبئة القائمة المنسدلة للتصنيفات
   */
  async populateCategoriesDropdown() {
    const categorySelect = document.getElementById('report-category-filter');
    if (!categorySelect) return;

    try {
      const categories = await ReportService.getAllCategories();
      let html = '<option value="all">جميع التصنيفات</option>';
      categories.forEach(cat => {
        const typeBadge = cat.type === 'income' ? ' [إيراد]' : ' [مصروف]';
        html += `<option value="${cat.id}">${this.escapeHtml(cat.name)}${typeBadge}</option>`;
      });
      categorySelect.innerHTML = html;
    } catch (error) {
      console.error('[ReportUIError] خطأ تعبئة التصنيفات:', error);
      categorySelect.innerHTML = '<option value="all">جميع التصنيفات</option>';
    }
  },

  /**
   * تهيئة وعرض شاشة التقارير
   */
  async renderView() {
    await this.populateCategoriesDropdown();
    
    const reportTypeSelect = document.getElementById('report-type-filter');
    const currentType = reportTypeSelect ? reportTypeSelect.value : 'income';
    this.toggleCategoryFilterVisibility(currentType);

    await this.handleGenerateReport();
  },

  /**
   * معالجة زر "عرض التقرير"
   */
  async handleGenerateReport() {
    const fromDate = document.getElementById('report-from-date')?.value || '';
    const toDate = document.getElementById('report-to-date')?.value || '';
    const reportType = document.getElementById('report-type-filter')?.value || 'income';
    const categoryId = document.getElementById('report-category-filter')?.value || 'all';

    const alertBox = document.getElementById('report-alert-box');
    if (alertBox) {
      alertBox.style.display = 'none';
      alertBox.textContent = '';
    }

    const tableHead = document.getElementById('report-table-head');
    const tableBody = document.getElementById('report-table-body');
    const emptyState = document.getElementById('report-empty-state');

    if (!tableHead || !tableBody) return;

    try {
      tableBody.innerHTML = `
        <tr>
          <td colspan="8" class="text-center p-4">
            <i class="fas fa-spinner fa-spin text-primary"></i> جاري إعداد التقرير...
          </td>
        </tr>
      `;

      // طلب بيانات التقرير من الخدمة
      const reportResult = await ReportService.generateReport({
        fromDate,
        toDate,
        reportType,
        categoryId
      });

      const { items, summary } = reportResult;

      if (!items || items.length === 0) {
        tableHead.innerHTML = this.getTableHeaderHTML(reportType);
        tableBody.innerHTML = '';
        if (emptyState) emptyState.style.display = 'block';
        this.renderSummaryCards(reportType, { totalIncome: 0, totalExpense: 0, netBalance: 0, totalAmount: 0, totalCount: 0 });
        return;
      }

      if (emptyState) emptyState.style.display = 'none';

      // 1. ترويسة الجدول حسب نوع التقرير
      tableHead.innerHTML = this.getTableHeaderHTML(reportType);

      // 2. صفوف الجدول
      tableBody.innerHTML = items.map(item => this.getTableRowHTML(reportType, item)).join('');

      // 3. ملخص الإجماليات
      this.renderSummaryCards(reportType, summary);

    } catch (error) {
      console.error('[ReportUIError] خطأ أثناء توليد التقرير:', error);

      if (alertBox) {
        alertBox.textContent = error.message || MESSAGES.SYSTEM_ERROR;
        alertBox.style.display = 'block';
      } else {
        this.showToast(error.message || MESSAGES.SYSTEM_ERROR, 'danger');
      }

      tableHead.innerHTML = this.getTableHeaderHTML(reportType);
      tableBody.innerHTML = '';
      if (emptyState) emptyState.style.display = 'none';
      this.renderSummaryCards(reportType, { totalIncome: 0, totalExpense: 0, netBalance: 0, totalAmount: 0, totalCount: 0 });
    }
  },

  /**
   * توليد HTML لترويسة الجدول بناءً على نوع التقرير
   * @param {string} reportType 
   * @returns {string}
   */
  getTableHeaderHTML(reportType) {
    if (reportType === 'income') {
      return `
        <tr>
          <th>التاريخ</th>
          <th>رقم العملية</th>
          <th>التصنيف</th>
          <th>البيان</th>
          <th>المبلغ (ج.م)</th>
          <th>الملاحظات</th>
        </tr>
      `;
    }

    if (reportType === 'expense') {
      return `
        <tr>
          <th>التاريخ</th>
          <th>رقم العملية</th>
          <th>التصنيف</th>
          <th>البيان</th>
          <th>المبلغ (ج.م)</th>
          <th>الملاحظات</th>
        </tr>
      `;
    }

    if (reportType === 'general') {
      return `
        <tr>
          <th>التاريخ</th>
          <th>رقم العملية</th>
          <th>النوع</th>
          <th>التصنيف</th>
          <th>البيان</th>
          <th>الوارد</th>
          <th>المنصرف</th>
          <th>الملاحظات</th>
        </tr>
      `;
    }

    if (reportType === 'category') {
      return `
        <tr>
          <th>التاريخ</th>
          <th>رقم العملية</th>
          <th>النوع</th>
          <th>التصنيف</th>
          <th>البيان</th>
          <th>الوارد</th>
          <th>المنصرف</th>
          <th>الملاحظات</th>
        </tr>
      `;
    }

    return '';
  },

  /**
   * توليد HTML لصف الجدول بناءً على نوع التقرير والبيانات
   * @param {string} reportType 
   * @param {Object} item 
   * @returns {string}
   */
  getTableRowHTML(reportType, item) {
    const formattedDate = this.formatDate(item.date);
    const notesText = item.notes ? this.escapeHtml(item.notes) : '<span class="text-muted">-</span>';

    if (reportType === 'income' || reportType === 'expense') {
      const amountClass = reportType === 'income' ? 'amount-income' : 'amount-expense';
      return `
        <tr>
          <td><strong>${formattedDate}</strong></td>
          <td><code class="code-op-number">${this.escapeHtml(item.operationNumber)}</code></td>
          <td>${this.escapeHtml(item.categoryName)}</td>
          <td>${this.escapeHtml(item.description)}</td>
          <td class="${amountClass}"><strong>${this.formatCurrency(item.amount)} ج.م</strong></td>
          <td>${notesText}</td>
        </tr>
      `;
    }

    if (reportType === 'general' || reportType === 'category') {
      const isIncome = item.type === 'income';
      const typeBadgeClass = isIncome ? 'badge-op-income' : 'badge-op-expense';
      const incomeFormatted = isIncome ? `${this.formatCurrency(item.incomeAmount)} ج.م` : '-';
      const expenseFormatted = !isIncome ? `${this.formatCurrency(item.expenseAmount)} ج.م` : '-';

      return `
        <tr>
          <td><strong>${formattedDate}</strong></td>
          <td><code class="code-op-number">${this.escapeHtml(item.operationNumber)}</code></td>
          <td><span class="badge-op-type ${typeBadgeClass}">${item.typeLabel}</span></td>
          <td>${this.escapeHtml(item.categoryName)}</td>
          <td>${this.escapeHtml(item.description)}</td>
          <td class="amount-income">${incomeFormatted}</td>
          <td class="amount-expense">${expenseFormatted}</td>
          <td>${notesText}</td>
        </tr>
      `;
    }

    return '';
  },

  /**
   * عرض بطاقات ملخص الإجماليات أسفل الجدول
   * @param {string} reportType 
   * @param {Object} summary 
   */
  renderSummaryCards(reportType, summary) {
    const summaryContainer = document.getElementById('report-summary-container');
    if (!summaryContainer) return;

    if (reportType === 'income') {
      summaryContainer.innerHTML = `
        <div class="summary-card card-income">
          <div class="summary-card-title">إجمالي الإيرادات</div>
          <div class="summary-card-value text-success">${this.formatCurrency(summary.totalIncome)} ج.م</div>
        </div>
        <div class="summary-card card-count">
          <div class="summary-card-title">عدد العمليات</div>
          <div class="summary-card-value">${summary.totalCount}</div>
        </div>
      `;
    } else if (reportType === 'expense') {
      summaryContainer.innerHTML = `
        <div class="summary-card card-expense">
          <div class="summary-card-title">إجمالي المصروفات</div>
          <div class="summary-card-value text-danger">${this.formatCurrency(summary.totalExpense)} ج.م</div>
        </div>
        <div class="summary-card card-count">
          <div class="summary-card-title">عدد العمليات</div>
          <div class="summary-card-value">${summary.totalCount}</div>
        </div>
      `;
    } else if (reportType === 'general' || reportType === 'category') {
      const netSign = summary.netBalance < 0 ? '-' : '';
      const netClass = summary.netBalance > 0 ? 'text-success' : (summary.netBalance < 0 ? 'text-danger' : '');

      summaryContainer.innerHTML = `
        <div class="summary-card card-income">
          <div class="summary-card-title">إجمالي الإيرادات</div>
          <div class="summary-card-value text-success">${this.formatCurrency(summary.totalIncome)} ج.م</div>
        </div>
        <div class="summary-card card-expense">
          <div class="summary-card-title">إجمالي المصروفات</div>
          <div class="summary-card-value text-danger">${this.formatCurrency(summary.totalExpense)} ج.م</div>
        </div>
        <div class="summary-card card-net">
          <div class="summary-card-title">صافي الرصيد</div>
          <div class="summary-card-value ${netClass}">${netSign}${this.formatCurrency(Math.abs(summary.netBalance))} ج.م</div>
        </div>
        <div class="summary-card card-count">
          <div class="summary-card-title">عدد العمليات</div>
          <div class="summary-card-value">${summary.totalCount}</div>
        </div>
      `;
    }
  },

  /**
   * معالجة زر "إعادة تعيين"
   */
  async handleReset() {
    const fromDateInput = document.getElementById('report-from-date');
    const toDateInput = document.getElementById('report-to-date');
    const reportTypeSelect = document.getElementById('report-type-filter');
    const categorySelect = document.getElementById('report-category-filter');
    const alertBox = document.getElementById('report-alert-box');

    if (fromDateInput) fromDateInput.value = '';
    if (toDateInput) toDateInput.value = '';
    if (reportTypeSelect) reportTypeSelect.value = 'income';
    if (categorySelect) categorySelect.value = 'all';

    if (alertBox) {
      alertBox.style.display = 'none';
      alertBox.textContent = '';
    }

    this.toggleCategoryFilterVisibility('income');
    await this.handleGenerateReport();
  },

  /**
   * تنسيق المبالغ المالية
   * @param {number} amount 
   * @returns {string}
   */
  formatCurrency(amount) {
    const num = Number(amount) || 0;
    return num.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  },

  /**
   * تنسيق التاريخ (YYYY-MM-DD)
   * @param {string} isoString 
   * @returns {string}
   */
  formatDate(isoString) {
    if (!isoString) return '-';
    try {
      const date = new Date(isoString);
      return date.toISOString().split('T')[0];
    } catch (e) {
      return isoString;
    }
  },

  /**
   * حماية النص من ثغرات XSS
   * @param {string} str 
   * @returns {string}
   */
  escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  },

  /**
   * عرض الإشعارات
   * @param {string} message 
   * @param {string} type 
   */
  showToast(message, type = 'info') {
    if (UIManager && typeof UIManager.showToast === 'function') {
      UIManager.showToast(message, type);
    } else {
      alert(message);
    }
  }
};

console.log('[ReportUI] تم تحميل ملف واجهة المستخدم المستقلة للتقارير بنجاح.');
