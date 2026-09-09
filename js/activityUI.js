/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/activityUI.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة واجهة مراقبة النشاط وسجل التدقيق (Activity Monitor & Audit Logs UI - ADMIN Only).
 * تقتصر مسؤوليتها على:
 * - التفاعل مع البحث والتصفية حسب نوع العملية والتاريخ.
 * - عرض السجلات بالتفصيل (اسم المستخدم، الصلاحية، التاريخ، الوقت، نوع العملية، الشاشة، العنوان، التفاصيل، الجهاز، والحالة).
 * ============================================================================
 */

import { ActivityService } from './activityService.js';
import { Utils } from './utils.js';

export const ActivityUI = {
  /**
   * تهيئة الأحداث والتصفية لشاشة سجل النشاط
   */
  init() {
    this.initFilters();
    console.log('[ActivityUI] تم تهيئة واجهة سجل النشاط والتدقيق.');
  },

  /**
   * تهيئة عناصر الفلترة والبحث
   */
  initFilters() {
    const searchInput = document.getElementById('activity-search-input');
    const typeSelect = document.getElementById('activity-type-filter');
    const startDateInput = document.getElementById('activity-start-date');
    const endDateInput = document.getElementById('activity-end-date');

    const triggerRender = () => this.renderView();

    if (searchInput) searchInput.addEventListener('input', triggerRender);
    if (typeSelect) typeSelect.addEventListener('change', triggerRender);
    if (startDateInput) startDateInput.addEventListener('change', triggerRender);
    if (endDateInput) endDateInput.addEventListener('change', triggerRender);
  },

  /**
   * عرض وترقيم واجهة سجل النشاط
   */
  async renderView() {
    try {
      const searchInput = document.getElementById('activity-search-input');
      const typeSelect = document.getElementById('activity-type-filter');
      const startDateInput = document.getElementById('activity-start-date');
      const endDateInput = document.getElementById('activity-end-date');

      const filters = {
        query: searchInput ? searchInput.value : '',
        actionType: typeSelect ? typeSelect.value : 'ALL',
        startDate: startDateInput ? startDateInput.value : '',
        endDate: endDateInput ? endDateInput.value : ''
      };

      const logs = await ActivityService.getActivities(filters);
      this.renderTable(logs);
    } catch (error) {
      console.error('[ActivityUIError] خطأ أثناء جلب سجل النشاط:', error);
    }
  },

  /**
   * رسم صفوف جدول سجل النشاط
   * @param {Array} logs 
   */
  renderTable(logs) {
    const tbody = document.getElementById('activity-table-body');
    const emptyState = document.getElementById('activity-empty-state');
    if (!tbody) return;

    tbody.innerHTML = '';

    if (!logs || logs.length === 0) {
      if (emptyState) emptyState.style.display = 'block';
      return;
    }

    if (emptyState) emptyState.style.display = 'none';

    logs.forEach((log, index) => {
      const tr = document.createElement('tr');

      const formattedDateTime = log.timestamp ? Utils.getFormattedDate(log.timestamp) : (log.date || '—');
      const roleBadge = this.getRoleBadgeHtml(log.role);
      
      const statusBadge = log.status === 'فشل' || log.status === 'FAILURE'
        ? '<span class="status-badge status-inactive">✕ فشل</span>'
        : '<span class="status-badge status-active">✓ نجاح</span>';

      const typeBadge = this.getActionTypeBadgeHtml(log.actionType);

      tr.innerHTML = `
        <td style="font-weight: 700;">${index + 1}</td>
        <td>
          <div style="font-weight: 700; color: var(--color-primary);">${this.escapeHtml(log.username || '—')}</div>
          <div style="font-size: var(--font-size-xs); color: var(--text-muted);">${this.escapeHtml(log.fullName || '')}</div>
        </td>
        <td>${roleBadge}</td>
        <td style="font-size: var(--font-size-xs); color: var(--text-muted);">${formattedDateTime}</td>
        <td>${typeBadge}</td>
        <td style="font-weight: 600;">${this.escapeHtml(log.screen || '—')}</td>
        <td style="font-weight: 700; color: var(--text-main);">${this.escapeHtml(log.actionTitle || log.actionType)}</td>
        <td style="font-size: var(--font-size-xs); color: var(--text-muted); max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${this.escapeHtml(log.details || '')}">
          ${this.escapeHtml(log.details || '—')}
        </td>
        <td>${statusBadge}</td>
      `;

      tbody.appendChild(tr);
    });
  },

  /**
   * شارة نوع العملية
   * @param {string} type 
   * @returns {string}
   */
  getActionTypeBadgeHtml(type) {
    let colorStyle = 'background-color: var(--color-bg-main); color: var(--text-main);';
    if (type === 'Login' || type === 'تسجيل دخول') colorStyle = 'background-color: #dbeafe; color: #1e40af;';
    else if (type === 'Logout' || type === 'تسجيل خروج') colorStyle = 'background-color: #f3f4f6; color: #374151;';
    else if (type === 'Add' || type === 'إضافة') colorStyle = 'background-color: #dcfce7; color: #15803d;';
    else if (type === 'Edit' || type === 'تعديل') colorStyle = 'background-color: #fef3c7; color: #b45309;';
    else if (type === 'Delete' || type === 'حذف') colorStyle = 'background-color: #fee2e2; color: #b91c1c;';
    else if (type === 'Print' || type === 'Export PDF' || type === 'Export Excel') colorStyle = 'background-color: #e0e7ff; color: #4338ca;';

    return `<span class="status-badge" style="${colorStyle} border: 1px solid rgba(0,0,0,0.1);">${this.escapeHtml(type || 'عام')}</span>`;
  },

  /**
   * تحويل رمز الدور إلى شارة ملونة
   * @param {string} role 
   * @returns {string} HTML Badge
   */
  getRoleBadgeHtml(role) {
    const roleUpper = (role || '').toUpperCase();
    switch (roleUpper) {
      case 'ADMIN':
        return '<span class="role-badge role-admin">👑 مدير</span>';
      case 'ACCOUNTANT':
        return '<span class="role-badge role-accountant">💼 محاسب</span>';
      case 'TREASURER':
        return '<span class="role-badge role-treasurer">🏛️ أمين</span>';
      case 'VIEWER':
        return '<span class="role-badge role-viewer">👁️ مشاهد</span>';
      default:
        return `<span class="role-badge">${this.escapeHtml(role)}</span>`;
    }
  },

  /**
   * الهروب من حماية النصوص من هجمات XSS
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
  }
};
