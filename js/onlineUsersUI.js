/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/onlineUsersUI.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة واجهة المستخدمين المتصلين (Online Users UI Module - ADMIN Only).
 * تقتصر مسؤوليتها على:
 * - عرض جدول الجلسات النشطة والحالية للمستخدمين (Online, Idle, Offline).
 * - عرض بيانات اسم المستخدم، الاسم الكامل، الصلاحية، وقت الدخول، آخر نشاط، مدة الجلسة والحالة.
 * ============================================================================
 */

import { SessionManager } from './sessionManager.js';
import { Utils } from './utils.js';

export const OnlineUsersUI = {
  refreshInterval: null,

  /**
   * تهيئة التفاعلات والتحديث الدوري لشاشة المستخدمين المتصلين
   */
  init() {
    console.log('[OnlineUsersUI] تم تهيئة واجهة المستخدمين المتصلين.');
  },

  /**
   * عرض وترقيم واجهة المستخدمين المتصلين
   */
  renderView() {
    this.renderTable();

    // تحديث تلقائي كل 30 ثانية
    if (this.refreshInterval) clearInterval(this.refreshInterval);
    this.refreshInterval = setInterval(() => {
      const activeView = document.querySelector('.view-section.active-view');
      if (activeView && activeView.id === 'view-online-users') {
        this.renderTable();
      }
    }, 30000);
  },

  /**
   * رسم صفوف جدول المستخدمين المتصلين
   */
  renderTable() {
    const tbody = document.getElementById('online-users-table-body');
    const emptyState = document.getElementById('online-users-empty-state');
    if (!tbody) return;

    tbody.innerHTML = '';
    const onlineUsers = SessionManager.getOnlineUsers();

    if (!onlineUsers || onlineUsers.length === 0) {
      if (emptyState) emptyState.style.display = 'block';
      return;
    }

    if (emptyState) emptyState.style.display = 'none';

    onlineUsers.forEach((userSession, index) => {
      const tr = document.createElement('tr');

      const formattedLogin = userSession.loginTime ? Utils.getFormattedDate(userSession.loginTime) : '—';
      const formattedLastAct = userSession.lastActivity ? Utils.getFormattedDate(userSession.lastActivity) : '—';
      const roleBadge = this.getRoleBadgeHtml(userSession.role);

      let statusBadge = '';
      if (userSession.status === 'Online') {
        statusBadge = '<span class="status-badge status-active">🟢 متصل (Online)</span>';
      } else if (userSession.status === 'Idle') {
        statusBadge = '<span class="status-badge" style="background-color: #fef3c7; color: #b45309; border: 1px solid #fde68a;">🟡 خامل (Idle)</span>';
      } else {
        statusBadge = '<span class="status-badge status-inactive">🔴 غير متصل (Offline)</span>';
      }

      tr.innerHTML = `
        <td style="font-weight: 700;">${index + 1}</td>
        <td>
          <div style="font-weight: 700; color: var(--color-primary);">${this.escapeHtml(userSession.username)}</div>
        </td>
        <td>${this.escapeHtml(userSession.fullName || '—')}</td>
        <td>${roleBadge}</td>
        <td style="font-size: var(--font-size-xs); color: var(--text-muted);">${formattedLogin}</td>
        <td style="font-size: var(--font-size-xs); color: var(--text-muted);">${formattedLastAct}</td>
        <td style="font-weight: 600;">${userSession.durationText || 'أقل من دقيقة'}</td>
        <td>${statusBadge}</td>
      `;

      tbody.appendChild(tr);
    });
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
        return '<span class="role-badge role-admin">👑 مدير النظام</span>';
      case 'ACCOUNTANT':
        return '<span class="role-badge role-accountant">💼 محاسب</span>';
      case 'TREASURER':
        return '<span class="role-badge role-treasurer">🏛️ أمين صندوق</span>';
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
