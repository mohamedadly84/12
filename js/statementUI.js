/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/statementUI.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة واجهة المستخدم الخاصة بكشف الحساب (Statement UI - Phase 7).
 * تقتصر مسؤولية هذا الملف حصرياً على:
 * - ربط عناصر واجهة الفلاتر والجدول في شاشة كشف الحساب.
 * - التحديث الديناميكي لقائمة التصنيفات المنسدلة عند تغيير نوع العملية (إيرادات / مصروفات / الكل).
 * - معالجة أزرار "عرض كشف الحساب" و "إعادة تعيين".
 * - عرض جدول الحسابات بالبيانات المدمجة وتنسيق المبالغ والرصيد التراكمي.
 * - عرض بطاقات الإجماليات أسفل الجدول.
 * - إظهار الرسائل والتنبيهات العربية المناسبة.
 * 
 * القواعد المعمارية:
 * ------------------
 * يمنع منعاً باتاً كتابة أية استعلامات مباشرة لقاعدة البيانات داخل هذا الملف.
 * ============================================================================
 */

import { StatementService } from './statementService.js';
import { MESSAGES } from './messages.js';
import { UIManager } from './ui.js';

export const StatementUI = {
  /**
   * تهيئة المستمعات والأحداث الخاصة بشاشة كشف الحساب
   */
  init() {
    this.bindEvents();
    console.log('[StatementUI] تم تهيئة واجهة كشف الحساب بنجاح.');
  },

  /**
   * ربط أحداث أزرار البحث وإعادة التعيين والتغيير في نوع العملية
   */
  bindEvents() {
    // تغيير نوع العملية ينعكس ديناميكياً على خيارات الفئات
    const typeFilter = document.getElementById('statement-type-filter');
    if (typeFilter) {
      typeFilter.addEventListener('change', async (e) => {
        const selectedType = e.target.value;
        await this.populateCategoryDropdown(selectedType);
      });
    }

    // زر عرض كشف الحساب (البحث)
    const searchBtn = document.getElementById('statement-search-btn');
    if (searchBtn) {
      searchBtn.addEventListener('click', () => {
        this.handleSearch();
      });
    }

    // زر إعادة التعيين
    const resetBtn = document.getElementById('statement-reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        this.handleReset();
      });
    }
  },

  /**
   * تعبئة القائمة المنسدلة للتصنيفات بناءً على نوع العملية المحدد
   * @param {string} type - 'all' | 'income' | 'expense'
   */
  async populateCategoryDropdown(type = 'all') {
    const categorySelect = document.getElementById('statement-category-filter');
    if (!categorySelect) return;

    const previousValue = categorySelect.value;

    try {
      const categories = await StatementService.getCategoriesForFilter(type);
      
      let html = '<option value="all">جميع التصنيفات</option>';
      categories.forEach(cat => {
        const typeBadge = type === 'all' ? (cat.type === 'income' ? ' [إيراد]' : ' [مصروف]') : '';
        html += `<option value="${cat.id}">${this.escapeHtml(cat.name)}${typeBadge}</option>`;
      });

      categorySelect.innerHTML = html;

      // محاولة الاحتفاظ بالخيار السابق إذا كان متوافقاً
      const exists = Array.from(categorySelect.options).some(opt => opt.value === previousValue);
      if (exists) {
        categorySelect.value = previousValue;
      } else {
        categorySelect.value = 'all';
      }
    } catch (error) {
      console.error('[StatementUIError] خطأ جلب التصنيفات للفلاتر:', error);
      categorySelect.innerHTML = '<option value="all">جميع التصنيفات</option>';
    }
  },

  /**
   * عرض واجهة كشف الحساب (تنفيذ البحث وعرض البيانات)
   */
  async renderView() {
    const typeFilter = document.getElementById('statement-type-filter');
    const selectedType = typeFilter ? typeFilter.value : 'all';
    await this.populateCategoryDropdown(selectedType);
    await this.handleSearch();
  },

  /**
   * معالجة زر البحث "عرض كشف الحساب"
   */
  async handleSearch() {
    const fromDate = document.getElementById('statement-from-date')?.value || '';
    const toDate = document.getElementById('statement-to-date')?.value || '';
    const type = document.getElementById('statement-type-filter')?.value || 'all';
    const categoryId = document.getElementById('statement-category-filter')?.value || 'all';
    const alertBox = document.getElementById('statement-alert-box');

    if (alertBox) {
      alertBox.style.display = 'none';
      alertBox.textContent = '';
    }

    const tableBody = document.getElementById('statement-table-body');
    const emptyState = document.getElementById('statement-empty-state');

    if (!tableBody) return;

    try {
      tableBody.innerHTML = `
        <tr>
          <td colspan="9" class="text-center p-4">
            <i class="fas fa-spinner fa-spin text-primary"></i> جاري استخراج كشف الحساب...
          </td>
        </tr>
      `;

      // طلب كشف الحساب المفلتر والمنظم من الخدمة
      const { items, summary } = await StatementService.getStatement({
        fromDate,
        toDate,
        type,
        categoryId
      });

      if (!items || items.length === 0) {
        tableBody.innerHTML = '';
        if (emptyState) emptyState.style.display = 'block';
        this.renderSummaryCards({ totalIncome: 0, totalExpense: 0, netBalance: 0, totalCount: 0 });
        return;
      }

      if (emptyState) emptyState.style.display = 'none';

      // رسم جدول كشف الحساب
      tableBody.innerHTML = items.map(item => {
        const formattedDate = this.formatDate(item.date);
        const isIncome = item.type === 'income';
        const typeBadgeClass = isIncome ? 'badge-op-income' : 'badge-op-expense';
        const incomeFormatted = isIncome ? this.formatCurrency(item.incomeAmount) : '-';
        const expenseFormatted = !isIncome ? this.formatCurrency(item.expenseAmount) : '-';
        
        // تنسيق الرصيد التراكمي
        const runningBalanceFormatted = this.formatCurrency(Math.abs(item.runningBalance));
        const balanceClass = item.runningBalance > 0 ? 'text-success' : (item.runningBalance < 0 ? 'text-danger' : '');
        const balanceSign = item.runningBalance < 0 ? ' -' : '';

        const notesText = item.notes ? this.escapeHtml(item.notes) : '<span class="text-muted">-</span>';

        return `
          <tr>
            <td><strong>${formattedDate}</strong></td>
            <td><code class="code-op-number">${this.escapeHtml(item.operationNumber)}</code></td>
            <td><span class="badge-op-type ${typeBadgeClass}">${item.typeLabel}</span></td>
            <td>${this.escapeHtml(item.categoryName)}</td>
            <td>${this.escapeHtml(item.description)}</td>
            <td class="amount-income">${incomeFormatted}</td>
            <td class="amount-expense">${expenseFormatted}</td>
            <td class="${balanceClass}"><strong>${balanceSign}${runningBalanceFormatted} ج.م</strong></td>
            <td>${notesText}</td>
          </tr>
        `;
      }).join('');

      // تحديث بطاقات الإجماليات
      this.renderSummaryCards(summary);

    } catch (error) {
      console.error('[StatementUIError] خطأ أثناء عرض كشف الحساب:', error);
      
      if (alertBox) {
        alertBox.textContent = error.message || MESSAGES.SYSTEM_ERROR;
        alertBox.style.display = 'block';
      } else {
        this.showToast(error.message || MESSAGES.SYSTEM_ERROR, 'danger');
      }

      tableBody.innerHTML = `
        <tr>
          <td colspan="9" class="text-center text-danger p-4">
            ${this.escapeHtml(error.message || MESSAGES.SYSTEM_ERROR)}
          </td>
        </tr>
      `;
      if (emptyState) emptyState.style.display = 'none';
      this.renderSummaryCards({ totalIncome: 0, totalExpense: 0, netBalance: 0, totalCount: 0 });
    }
  },

  /**
   * معالجة زر "إعادة تعيين"
   */
  async handleReset() {
    const fromDateInput = document.getElementById('statement-from-date');
    const toDateInput = document.getElementById('statement-to-date');
    const typeSelect = document.getElementById('statement-type-filter');
    const categorySelect = document.getElementById('statement-category-filter');
    const alertBox = document.getElementById('statement-alert-box');

    if (fromDateInput) fromDateInput.value = '';
    if (toDateInput) toDateInput.value = '';
    if (typeSelect) typeSelect.value = 'all';
    if (alertBox) {
      alertBox.style.display = 'none';
      alertBox.textContent = '';
    }

    await this.populateCategoryDropdown('all');
    if (categorySelect) categorySelect.value = 'all';

    await this.handleSearch();
  },

  /**
   * عرض ملخص الإجماليات أسفل الجدول
   * @param {Object} summary { totalIncome, totalExpense, netBalance, totalCount }
   */
  renderSummaryCards(summary) {
    const incomeEl = document.getElementById('statement-summary-income');
    const expenseEl = document.getElementById('statement-summary-expense');
    const netEl = document.getElementById('statement-summary-net');
    const countEl = document.getElementById('statement-summary-count');

    if (incomeEl) {
      incomeEl.textContent = `${this.formatCurrency(summary.totalIncome)} ج.م`;
    }
    if (expenseEl) {
      expenseEl.textContent = `${this.formatCurrency(summary.totalExpense)} ج.م`;
    }
    if (netEl) {
      const netSign = summary.netBalance < 0 ? '-' : '';
      netEl.textContent = `${netSign}${this.formatCurrency(Math.abs(summary.netBalance))} ج.م`;
      if (summary.netBalance > 0) {
        netEl.className = 'summary-card-value text-success';
      } else if (summary.netBalance < 0) {
        netEl.className = 'summary-card-value text-danger';
      } else {
        netEl.className = 'summary-card-value';
      }
    }
    if (countEl) {
      countEl.textContent = summary.totalCount;
    }
  },

  /**
   * تنسيق العملة بالأرقام المحلية والفاصلة العشرية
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
   * تنسيق التاريخ للعرض (YYYY-MM-DD)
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
   * عرض الرسائل والتنبيهات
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

console.log('[StatementUI] تم تحميل ملف واجهة المستخدم المستقلة لكشف الحساب بنجاح.');
