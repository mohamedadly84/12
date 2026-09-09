/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/financialClosingUI.js
 * 
 * مسؤولية الملف:
 * --------------
 * واجهة الإقفال المالي وإدارة الفترات المغلقة (Financial Closing UI - Phase 9).
 * مسؤوليات الواجهة:
 * - تقديم نموذج إقفال اليوم، الشهر، والسنة المالية لمدير النظام فقط.
 * - عرض جدول الفترات المغلقة مع شارة 🔒 مُقفل.
 * - إتاحة زري الإقفال وإعادة الفتح مع التأكيد.
 * ============================================================================
 */

import { FinancialClosingService } from './financialClosingService.js';
import { SessionManager } from './sessionManager.js';
import { UIManager } from './ui.js';
import { SmartSearchUI } from './smartSearchUI.js';

export const FinancialClosingUI = {
  init() {
    this.bindEvents();
    console.log('[FinancialClosingUI] تم تهيئة واجهة الإقفال المالي.');
  },

  bindEvents() {
    const form = document.getElementById('financial-closing-form');
    if (form) {
      form.addEventListener('submit', (e) => this.handleClosingSubmit(e));
    }

    const typeSelect = document.getElementById('closing-type-select');
    if (typeSelect) {
      typeSelect.addEventListener('change', () => this.handleTypeChange());
    }
  },

  handleTypeChange() {
    const typeSelect = document.getElementById('closing-type-select');
    const dayGroup = document.getElementById('closing-day-group');
    const monthGroup = document.getElementById('closing-month-group');
    const yearGroup = document.getElementById('closing-year-group');

    if (!typeSelect) return;

    const type = typeSelect.value;
    if (dayGroup) dayGroup.style.display = (type === 'day') ? 'block' : 'none';
    if (monthGroup) monthGroup.style.display = (type === 'month') ? 'block' : 'none';
    if (yearGroup) yearGroup.style.display = (type === 'year') ? 'block' : 'none';
  },

  async renderView() {
    const tableBody = document.getElementById('closed-periods-table-body');
    if (!tableBody) return;

    const currentUser = SessionManager.getCurrentUser();
    const isAdmin = currentUser && currentUser.role === 'ADMIN';

    // ضبط حقول التاريخ الافتراضية
    const today = new Date().toISOString().split('T')[0];
    const currentMonth = today.substring(0, 7);
    const currentYear = today.substring(0, 4);

    const dayInput = document.getElementById('closing-date-input');
    const monthInput = document.getElementById('closing-month-input');
    const yearInput = document.getElementById('closing-year-input');

    if (dayInput && !dayInput.value) dayInput.value = today;
    if (monthInput && !monthInput.value) monthInput.value = currentMonth;
    if (yearInput && !yearInput.value) yearInput.value = currentYear;

    this.handleTypeChange();

    try {
      const periods = await FinancialClosingService.getClosedPeriods();

      if (periods.length === 0) {
        tableBody.innerHTML = `
          <tr>
            <td colspan="6" style="text-align: center; color: var(--text-muted); padding: 2rem;">
              لا توجد فترات مالية مغلقة حالياً. جميع الفترات مفتوحة للعمليات.
            </td>
          </tr>
        `;
        return;
      }

      tableBody.innerHTML = periods.map(p => {
        const typeBadge = p.type === 'day' 
          ? '<span class="badge" style="background: rgba(59, 130, 246, 0.15); color: #3b82f6;">يوم</span>'
          : p.type === 'month'
          ? '<span class="badge" style="background: rgba(16, 185, 129, 0.15); color: #10b981;">شهر</span>'
          : '<span class="badge" style="background: rgba(245, 158, 11, 0.15); color: #f59e0b;">سنة مالية</span>';

        const closedDateFormatted = p.closedAt ? new Date(p.closedAt).toLocaleString('ar-EG') : '—';

        return `
          <tr>
            <td>
              <span class="badge" style="background: #ef4444; color: white; padding: 0.25rem 0.6rem; border-radius: 4px; font-weight: bold;">
                🔒 مُقفل (Locked)
              </span>
            </td>
            <td>${typeBadge}</td>
            <td><strong style="font-size: 1.05rem;">${p.value}</strong></td>
            <td>
              <div style="font-size: 0.85rem;">
                <div>👤 <strong>${p.closedBy || 'مدير النظام'}</strong></div>
                <div style="color: var(--text-muted); font-size: 0.75rem;">📅 ${closedDateFormatted}</div>
              </div>
            </td>
            <td>${p.notes || '—'}</td>
            <td>
              ${isAdmin ? `
                <button type="button" class="btn-secondary btn-reopen-period" data-period-id="${p.id}" style="padding: 0.4rem 0.8rem; font-size: 0.8rem; color: var(--color-danger); border-color: var(--color-danger);">
                  🔓 إعادة فتح الفترة
                </button>
              ` : `
                <span style="font-size: 0.8rem; color: var(--text-muted);">محمي برمجياً</span>
              `}
            </td>
          </tr>
        `;
      }).join('');

      // ربط أزرار إعادة الفتح
      const reopenBtns = tableBody.querySelectorAll('.btn-reopen-period');
      reopenBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
          const id = e.currentTarget.getAttribute('data-period-id');
          if (id) {
            this.handleReopenPeriod(id);
          }
        });
      });

    } catch (err) {
      console.error('[FinancialClosingUI] تعذر عرض الفترات المغلقة:', err);
      tableBody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align: center; color: var(--color-danger); padding: 1.5rem;">
            حدث خطأ أثناء تحميل الفترات المغلقة.
          </td>
        </tr>
      `;
    }
  },

  async handleClosingSubmit(e) {
    e.preventDefault();

    const currentUser = SessionManager.getCurrentUser();
    if (!currentUser || currentUser.role !== 'ADMIN') {
      UIManager.showToast('عذراً، صلاحيات مدير النظام مطلوبة لإقفال الفترات المالية.', 'danger');
      return;
    }

    const typeSelect = document.getElementById('closing-type-select');
    const notesInput = document.getElementById('closing-notes-input');

    if (!typeSelect) return;

    const type = typeSelect.value;
    let value = '';

    if (type === 'day') {
      value = document.getElementById('closing-date-input').value;
    } else if (type === 'month') {
      value = document.getElementById('closing-month-input').value;
    } else if (type === 'year') {
      value = document.getElementById('closing-year-input').value;
    }

    if (!value) {
      UIManager.showToast('يرجى اختيار قيمة الفترة المراد إقفالها.', 'danger');
      return;
    }

    const notes = notesInput ? notesInput.value : '';

    if (!confirm(`⚠️ هل أنت تأكد من إقفال الفترة المالية [${type}: ${value}]؟\n\nبعد الإقفال، سيتم حظر أي إضافة أو تعديل أو حذف لأي حركة مالية داخل هذه الفترة.`)) {
      return;
    }

    try {
      await FinancialClosingService.closePeriod({ type, value, notes });
      UIManager.showToast(`تم إقفال الفترة المالية [${value}] بنجاح 🔒`, 'success');

      if (notesInput) notesInput.value = '';
      await this.renderView();

      if (SmartSearchUI && typeof SmartSearchUI.clearCache === 'function') {
        SmartSearchUI.clearCache();
      }
    } catch (err) {
      UIManager.showToast(err.message || 'حدث خطأ أثناء إقفال الفترة', 'danger');
    }
  },

  async handleReopenPeriod(periodId) {
    const currentUser = SessionManager.getCurrentUser();
    if (!currentUser || currentUser.role !== 'ADMIN') {
      UIManager.showToast('عذراً، صلاحيات مدير النظام مطلوبة لإعادة فتح الفترات المالية.', 'danger');
      return;
    }

    if (!confirm(`⚠️ هل أنت تأكد من إعادة فتح الفترة المغلقة [${periodId}]؟\n\nسيُسمح مجدداً بالعمليات المالية داخل هذه الفترة.`)) {
      return;
    }

    try {
      await FinancialClosingService.reopenPeriod(periodId);
      UIManager.showToast(`تم إعادة فتح الفترة المالية [${periodId}] بنجاح 🔓`, 'success');
      await this.renderView();

      if (SmartSearchUI && typeof SmartSearchUI.clearCache === 'function') {
        SmartSearchUI.clearCache();
      }
    } catch (err) {
      UIManager.showToast(err.message || 'حدث خطأ أثناء إعادة فتح الفترة', 'danger');
    }
  }
};

console.log('[FinancialClosingUI] تم تحميل وحدة واجهة الإقفال المالي بنجاح.');
