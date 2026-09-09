/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/userUI.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة إدارة الواجهة الرسومية والتفاعل المدمجة لإدارة المستخدمين والمستخدمين المتصلين
 * (Unified User Management & Live Sessions UI Module).
 * تقتصر مسؤوليتها على:
 * - عرض وإدارة حسابات المستخدمين، الصلاحيات، وحالة التفعيل.
 * - دمج وعرض المستخدمين المتصلين لحظياً والجلسات النشطة وحالات الاتصال.
 * - إحصائيات سريعة للاتصال والمستخدمين.
 * ============================================================================
 */

import { MESSAGES } from './messages.js';
import { UserService } from './userService.js';
import { UIManager } from './ui.js';
import { Utils } from './utils.js';
import { SessionManager } from './sessionManager.js';

export const UserUI = {
  selectedUserIdForDelete: null,
  activeSubTab: 'list', // 'list' | 'sessions'
  refreshTimer: null,

  /**
   * تهيئة التفاعلات والأحداث لشاشة إدارة المستخدمين والجلسات
   */
  init() {
    this.initSubTabs();
    this.initSearch();
    this.initAddBtn();
    this.initForm();
    this.initDeleteModal();
    this.initResetPasswordModal();
    this.initSessionsRefresh();
    console.log('[UserUI] تم تهيئة شاشة إدارة المستخدمين والمستخدمين المتصلين بنجاح.');
  },

  /**
   * تهيئة التبديل بين التبويبات المدمجة
   */
  initSubTabs() {
    const btnList = document.getElementById('tab-btn-users-list');
    const btnSessions = document.getElementById('tab-btn-users-sessions');
    const paneList = document.getElementById('pane-users-list');
    const paneSessions = document.getElementById('pane-users-sessions');

    if (btnList && btnSessions && paneList && paneSessions) {
      btnList.onclick = () => {
        this.activeSubTab = 'list';
        btnList.style.background = 'var(--color-primary)';
        btnList.style.color = '#fff';
        btnSessions.style.background = 'var(--color-bg-main)';
        btnSessions.style.color = 'var(--text-primary)';
        paneList.style.display = 'block';
        paneSessions.style.display = 'none';
        this.renderView();
      };

      btnSessions.onclick = () => {
        this.activeSubTab = 'sessions';
        btnSessions.style.background = 'var(--color-primary)';
        btnSessions.style.color = '#fff';
        btnList.style.background = 'var(--color-bg-main)';
        btnList.style.color = 'var(--text-primary)';
        paneList.style.display = 'none';
        paneSessions.style.display = 'block';
        this.renderSessionsTable();
      };
    }
  },

  /**
   * زر التحديث اليدوي للجلسات
   */
  initSessionsRefresh() {
    const refreshBtn = document.getElementById('refresh-users-sessions-btn');
    if (refreshBtn) {
      refreshBtn.onclick = () => {
        this.renderSessionsTable();
        this.updateKpiStats();
        UIManager.showToast('تم تحديث قائمة الجلسات النشطة', 'info');
      };
    }
  },

  /**
   * عرض وترقيم واجهة المستخدمين وجلب البيانات
   */
  async renderView() {
    try {
      const searchInput = document.getElementById('user-search-input');
      const query = searchInput ? searchInput.value : '';
      const users = await UserService.searchUsers(query);
      this.renderTable(users);
      this.renderSessionsTable();
      await this.updateKpiStats(users);
    } catch (error) {
      console.error('[UserUIError] خطأ أثناء عرض جدول المستخدمين:', error);
      UIManager.showToast(error.message || MESSAGES.SYSTEM_ERROR, 'danger');
    }
  },

  /**
   * تحديث بطاقات الإحصائيات (KPIs)
   * @param {Array} users 
   */
  async updateKpiStats(users) {
    try {
      if (!users) {
        users = await UserService.getUsers();
      }

      let totalUsers = users.length;
      let onlineCount = 0;
      let idleCount = 0;
      let adminCount = 0;

      users.forEach(u => {
        const status = SessionManager.getUserConnectionStatus(u.username);
        if (status === 'Online') onlineCount++;
        else if (status === 'Idle') idleCount++;

        if (String(u.role).toUpperCase() === 'ADMIN') {
          adminCount++;
        }
      });

      const totalEl = document.getElementById('users-kpi-total');
      const onlineEl = document.getElementById('users-kpi-online');
      const idleEl = document.getElementById('users-kpi-idle');
      const adminsEl = document.getElementById('users-kpi-admins');

      if (totalEl) totalEl.textContent = totalUsers;
      if (onlineEl) onlineEl.textContent = onlineCount;
      if (idleEl) idleEl.textContent = idleCount;
      if (adminsEl) adminsEl.textContent = adminCount;
    } catch (e) {
      console.error('[UserUI] فشل تحديث بطاقات الإحصائيات:', e);
    }
  },

  /**
   * رسم صفوف جدول المستخدمين في الـ DOM
   * @param {Array} users 
   */
  renderTable(users) {
    const tbody = document.getElementById('users-table-body');
    const emptyState = document.getElementById('users-empty-state');
    if (!tbody) return;

    tbody.innerHTML = '';

    if (!users || users.length === 0) {
      if (emptyState) emptyState.style.display = 'block';
      return;
    }

    if (emptyState) emptyState.style.display = 'none';

    users.forEach((user, index) => {
      const tr = document.createElement('tr');

      const formattedDate = user.createdAt ? Utils.getFormattedDate(user.createdAt) : 'غير محدد';
      const roleBadge = this.getRoleBadgeHtml(user.role);
      
      // حالة الاتصال اللحظية
      const connectionStatus = SessionManager.getUserConnectionStatus(user.username);
      const connectionBadge = this.getConnectionStatusBadgeHtml(connectionStatus);

      // حالة الحساب
      const statusBadge = user.active !== false 
        ? '<span class="status-badge status-active">مفعل ✓</span>' 
        : '<span class="status-badge status-inactive">معطل ✕</span>';

      const toggleBtnText = user.active !== false ? 'تعطيل' : 'تفعيل';
      const toggleBtnClass = user.active !== false ? 'btn-toggle-deactivate' : 'btn-toggle-activate';
      const toggleIcon = user.active !== false ? '🚫' : '⚡';

      tr.innerHTML = `
        <td style="font-weight: 700;">${index + 1}</td>
        <td>
          <div style="font-weight: 700; color: var(--color-primary);">${this.escapeHtml(user.username)}</div>
        </td>
        <td>${this.escapeHtml(user.fullName || '—')}</td>
        <td>${roleBadge}</td>
        <td>${connectionBadge}</td>
        <td>${statusBadge}</td>
        <td style="font-size: var(--font-size-xs); color: var(--text-muted);">${formattedDate}</td>
        <td>
          <div class="table-actions">
            <button type="button" class="btn-action btn-edit edit-user-btn" data-id="${user.id}" title="تعديل">
              ✏️ تعديل
            </button>
            <button type="button" class="btn-action reset-password-btn" data-id="${user.id}" data-username="${this.escapeHtml(user.username)}" title="إعادة تعيين كلمة السر">
              🔑 كلمة السر
            </button>
            <button type="button" class="btn-action ${toggleBtnClass} toggle-user-btn" data-id="${user.id}" data-active="${user.active !== false}" title="${toggleBtnText}">
              ${toggleIcon} ${toggleBtnText}
            </button>
            <button type="button" class="btn-action btn-delete delete-user-btn" data-id="${user.id}" title="حذف">
              🗑️ حذف
            </button>
          </div>
        </td>
      `;

      tbody.appendChild(tr);
    });

    // ربط الأحداث لكل زر في جدول العمليات
    this.bindTableActionButtons();
  },

  /**
   * رسم جدول الجلسات النشطة والمتصلين لحظياً
   */
  renderSessionsTable() {
    const tbody = document.getElementById('users-sessions-table-body');
    const emptyState = document.getElementById('users-sessions-empty-state');
    if (!tbody) return;

    tbody.innerHTML = '';
    const sessions = SessionManager.getOnlineUsers();

    if (!sessions || sessions.length === 0) {
      if (emptyState) emptyState.style.display = 'block';
      return;
    }

    if (emptyState) emptyState.style.display = 'none';

    sessions.forEach((session, index) => {
      const tr = document.createElement('tr');
      const formattedLogin = session.loginTime ? Utils.getFormattedDateTime(session.loginTime) : '—';
      const formattedLastAct = session.lastActivity ? Utils.getFormattedDateTime(session.lastActivity) : '—';
      const roleBadge = this.getRoleBadgeHtml(session.role);
      const statusBadge = this.getConnectionStatusBadgeHtml(session.status);

      const isCurrent = SessionManager.currentUser && 
        String(SessionManager.currentUser.username).toLowerCase() === String(session.username).toLowerCase();

      tr.innerHTML = `
        <td style="font-weight: 700;">${index + 1}</td>
        <td>
          <span style="font-weight: 700; color: var(--color-primary);">${this.escapeHtml(session.username)}</span>
          ${isCurrent ? '<span style="font-size: 0.75rem; background: rgba(37, 99, 235, 0.15); color: #2563eb; padding: 0.15rem 0.4rem; border-radius: 4px; margin-right: 0.4rem; font-weight: 600;">أنت (الحالي)</span>' : ''}
        </td>
        <td>${this.escapeHtml(session.fullName || session.name || '—')}</td>
        <td>${roleBadge}</td>
        <td style="font-size: var(--font-size-xs); color: var(--text-muted);">${formattedLogin}</td>
        <td style="font-size: var(--font-size-xs); color: var(--text-muted);">${formattedLastAct}</td>
        <td style="font-weight: 600;">${session.durationText || '—'}</td>
        <td>${statusBadge}</td>
        <td>
          ${!isCurrent ? `
            <button type="button" class="btn-action terminate-session-btn" data-username="${this.escapeHtml(session.username)}" style="color: #ef4444; border-color: rgba(239, 68, 68, 0.3);" title="إنهاء الجلسة">
              🔌 إنهاء الجلسة
            </button>
          ` : '<span style="font-size: var(--font-size-xs); color: var(--text-muted);">جلسة نشطة</span>'}
        </td>
      `;

      tbody.appendChild(tr);
    });

    // ربط أحداث إنهاء الجلسة
    document.querySelectorAll('.terminate-session-btn').forEach(btn => {
      btn.onclick = async (e) => {
        const username = e.currentTarget.getAttribute('data-username');
        if (confirm(`هل أنت متأكد من رغبتك في إنهاء جلسة المستخدم [${username}]؟`)) {
          SessionManager.terminateSession(username);
          UIManager.showToast(`تم إنهاء جلسة ${username} بنجاح`, 'info');
          this.renderSessionsTable();
          await this.renderView();
        }
      };
    });
  },

  /**
   * تحويل رمز الدور إلى شارة ملونة بلغة عربية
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
   * تحويل حالة الاتصال إلى شارة تصميمية مميزة
   * @param {string} status 
   * @returns {string}
   */
  getConnectionStatusBadgeHtml(status) {
    const s = String(status || '').toLowerCase();
    if (s === 'online' || s === 'متصل') {
      return '<span class="status-badge" style="background: rgba(16, 185, 129, 0.15); color: #059669; font-weight: 700; border: 1px solid rgba(16, 185, 129, 0.3); padding: 0.25rem 0.6rem; border-radius: 9999px; font-size: 0.8rem; display: inline-flex; align-items: center; gap: 0.35rem;"><span style="width: 8px; height: 8px; border-radius: 50%; background: #10b981; display: inline-block;"></span> متصل الآن</span>';
    } else if (s === 'idle' || s === 'خامل') {
      return '<span class="status-badge" style="background: rgba(245, 158, 11, 0.15); color: #d97706; font-weight: 700; border: 1px solid rgba(245, 158, 11, 0.3); padding: 0.25rem 0.6rem; border-radius: 9999px; font-size: 0.8rem; display: inline-flex; align-items: center; gap: 0.35rem;"><span style="width: 8px; height: 8px; border-radius: 50%; background: #f59e0b; display: inline-block;"></span> خامل</span>';
    } else {
      return '<span class="status-badge" style="background: rgba(100, 116, 139, 0.12); color: #64748b; font-weight: 600; border: 1px solid rgba(100, 116, 139, 0.2); padding: 0.25rem 0.6rem; border-radius: 9999px; font-size: 0.8rem; display: inline-flex; align-items: center; gap: 0.35rem;"><span style="width: 8px; height: 8px; border-radius: 50%; background: #94a3b8; display: inline-block;"></span> غير متصل</span>';
    }
  },

  /**
   * ربط أزرار التعديل والحذف والتفعيل/التعطيل داخل صفوف الجدول
   */
  bindTableActionButtons() {
    // 1. أزرار التعديل
    document.querySelectorAll('.edit-user-btn').forEach(btn => {
      btn.onclick = (e) => {
        const userId = e.currentTarget.getAttribute('data-id');
        this.openEditModal(userId);
      };
    });

    // 2. أزرار إعادة تعيين كلمة السر
    document.querySelectorAll('.reset-password-btn').forEach(btn => {
      btn.onclick = (e) => {
        const userId = e.currentTarget.getAttribute('data-id');
        const username = e.currentTarget.getAttribute('data-username');
        this.openResetPasswordModal(userId, username);
      };
    });

    // 3. أزرار التبديل بين التفعيل والتعطيل
    document.querySelectorAll('.toggle-user-btn').forEach(btn => {
      btn.onclick = async (e) => {
        const userId = e.currentTarget.getAttribute('data-id');
        const isCurrentlyActive = e.currentTarget.getAttribute('data-active') === 'true';
        await this.handleToggleUserActive(userId, !isCurrentlyActive);
      };
    });

    // 4. أزرار الحذف
    document.querySelectorAll('.delete-user-btn').forEach(btn => {
      btn.onclick = (e) => {
        const userId = e.currentTarget.getAttribute('data-id');
        this.openDeleteModal(userId);
      };
    });
  },

  /**
   * تهيئة حقل البحث والتصفية باسم المستخدم
   */
  initSearch() {
    const searchInput = document.getElementById('user-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        this.renderView();
      });
    }
  },

  /**
   * تهيئة زر فتح نافذة إضافة مستخدم جديد
   */
  initAddBtn() {
    const addBtn = document.getElementById('open-add-user-btn');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        this.openAddModal();
      });
    }
  },

  /**
   * فتح نافذة الإضافة وتصفير الحقول
   */
  openAddModal() {
    const modal = document.getElementById('user-modal');
    const form = document.getElementById('user-form');
    const modalTitle = document.getElementById('user-modal-title');
    const usernameInput = document.getElementById('user-username');
    const passwordHint = document.getElementById('user-password-hint');
    const alertBox = document.getElementById('user-form-alert');

    if (!modal || !form) return;

    form.reset();
    document.getElementById('user-id').value = '';
    
    if (modalTitle) modalTitle.textContent = 'إضافة مستخدم جديد';
    
    if (usernameInput) {
      usernameInput.disabled = false;
      usernameInput.required = true;
    }

    if (passwordHint) {
      passwordHint.textContent = 'كلمة المرور مطلوبة عند الإنشاء *';
    }

    const passwordInput = document.getElementById('user-password');
    if (passwordInput) {
      passwordInput.required = true;
      passwordInput.placeholder = 'أدخل كلمة المرور';
    }

    if (alertBox) {
      alertBox.className = 'alert-box';
      alertBox.textContent = '';
    }

    modal.classList.add('show');
  },

  /**
   * فتح نافذة التعديل لتحديث البيانات
   * @param {number|string} userId 
   */
  async openEditModal(userId) {
    try {
      const user = await UserService.getUserById(userId);
      if (!user) {
        UIManager.showToast(MESSAGES.USER_NOT_FOUND || 'المستخدم غير موجود', 'danger');
        return;
      }

      const modal = document.getElementById('user-modal');
      const modalTitle = document.getElementById('user-modal-title');
      const usernameInput = document.getElementById('user-username');
      const fullnameInput = document.getElementById('user-fullname');
      const passwordInput = document.getElementById('user-password');
      const passwordHint = document.getElementById('user-password-hint');
      const roleSelect = document.getElementById('user-role');
      const activeSelect = document.getElementById('user-active');
      const alertBox = document.getElementById('user-form-alert');

      document.getElementById('user-id').value = user.id;

      if (modalTitle) modalTitle.textContent = `تعديل مستخدم: ${user.username}`;
      if (usernameInput) {
        usernameInput.value = user.username;
        usernameInput.disabled = true; // ممنوع تغيير اسم المستخدم أثناء التعديل
      }
      if (fullnameInput) fullnameInput.value = user.fullName || '';
      
      if (passwordInput) {
        passwordInput.value = '';
        passwordInput.required = false;
        passwordInput.placeholder = 'اتركها فارغة إذا لم ترفع كلمة المرور';
      }

      if (passwordHint) {
        passwordHint.textContent = 'اترك هذا الحقل فارغاً إذا كنت لا ترغب في تغيير كلمة المرور';
      }

      if (roleSelect) roleSelect.value = (user.role || 'VIEWER').toUpperCase();
      if (activeSelect) activeSelect.value = user.active !== false ? 'true' : 'false';

      if (alertBox) {
        alertBox.className = 'alert-box';
        alertBox.textContent = '';
      }

      if (modal) modal.classList.add('show');

    } catch (error) {
      console.error('[UserUIError] خطأ في جلب بيانات المستخدم للتعديل:', error);
      UIManager.showToast(error.message || MESSAGES.SYSTEM_ERROR, 'danger');
    }
  },

  /**
   * إغلاق نافذة إضافة/تعديل المستخدم
   */
  closeModal() {
    const modal = document.getElementById('user-modal');
    if (modal) modal.classList.remove('show');
  },

  /**
   * تهيئة نموذج إضافة/تعديل المستخدم وأزرار الإلغاء
   */
  initForm() {
    const form = document.getElementById('user-form');
    const closeBtn = document.getElementById('close-user-modal-btn');
    const cancelBtn = document.getElementById('cancel-user-btn');

    if (form) {
      form.addEventListener('submit', (e) => this.handleFormSubmit(e));
    }

    if (closeBtn) closeBtn.addEventListener('click', () => this.closeModal());
    if (cancelBtn) cancelBtn.addEventListener('click', () => this.closeModal());
  },

  /**
   * معالجة إرسال النموذج (إضافة أو تعديل)
   * @param {Event} e 
   */
  async handleFormSubmit(e) {
    e.preventDefault();
    const alertBox = document.getElementById('user-form-alert');
    const saveBtn = document.getElementById('user-save-btn');

    const id = document.getElementById('user-id').value;
    const username = document.getElementById('user-username').value;
    const fullName = document.getElementById('user-fullname').value;
    const password = document.getElementById('user-password').value;
    const role = document.getElementById('user-role').value;
    const active = document.getElementById('user-active').value === 'true';

    try {
      if (saveBtn) saveBtn.disabled = true;

      if (id) {
        // عملية تعديل
        await UserService.updateUser(id, { fullName, role, active, password });
        UIManager.showToast(MESSAGES.USER_UPDATE_SUCCESS || 'تم تعديل بيانات المستخدم بنجاح', 'success');
      } else {
        // عملية إضافة
        await UserService.addUser({ username, fullName, password, role, active });
        UIManager.showToast(MESSAGES.USER_ADD_SUCCESS || 'تم إضافة المستخدم بنجاح', 'success');
      }

      this.closeModal();
      await this.renderView();

    } catch (error) {
      console.error('[UserUIError] خطأ أثناء حفظ المستخدم:', error);
      if (alertBox) {
        alertBox.textContent = error.message || MESSAGES.SYSTEM_ERROR;
        alertBox.className = 'alert-box alert-danger show';
      }
    } finally {
      if (saveBtn) saveBtn.disabled = false;
    }
  },

  /**
   * التعامل مع التبديل بين تفعيل وتعطيل حساب مستخدم
   * @param {number|string} userId 
   * @param {boolean} targetState 
   */
  async handleToggleUserActive(userId, targetState) {
    try {
      await UserService.toggleUserActive(userId, targetState);
      const msg = targetState 
        ? (MESSAGES.USER_ACTIVATE_SUCCESS || 'تم تفعيل حساب المستخدم بنجاح')
        : (MESSAGES.USER_DEACTIVATE_SUCCESS || 'تم تعطيل حساب المستخدم بنجاح');
      
      UIManager.showToast(msg, 'success');
      await this.renderView();

    } catch (error) {
      console.error('[UserUIError] فشل تغيير حالة المستخدم:', error);
      UIManager.showToast(error.message || MESSAGES.SYSTEM_ERROR, 'danger');
    }
  },

  /**
   * تهيئة نافذة تأكيد الحذف
   */
  initDeleteModal() {
    const closeBtn = document.getElementById('close-user-delete-modal-btn');
    const cancelBtn = document.getElementById('cancel-user-delete-btn');
    const confirmBtn = document.getElementById('confirm-user-delete-btn');

    if (closeBtn) closeBtn.addEventListener('click', () => this.closeDeleteModal());
    if (cancelBtn) cancelBtn.addEventListener('click', () => this.closeDeleteModal());

    if (confirmBtn) {
      confirmBtn.addEventListener('click', async () => {
        if (!this.selectedUserIdForDelete) return;

        try {
          confirmBtn.disabled = true;
          await UserService.deleteUser(this.selectedUserIdForDelete);
          UIManager.showToast(MESSAGES.USER_DELETE_SUCCESS || 'تم حذف المستخدم بنجاح', 'success');
          this.closeDeleteModal();
          await this.renderView();
        } catch (error) {
          console.error('[UserUIError] خطأ أثناء حذف المستخدم:', error);
          UIManager.showToast(error.message || MESSAGES.SYSTEM_ERROR, 'danger');
        } finally {
          confirmBtn.disabled = false;
        }
      });
    }
  },

  /**
   * فتح نافذة تأكيد الحذف
   * @param {number|string} userId 
   */
  openDeleteModal(userId) {
    this.selectedUserIdForDelete = userId;
    const modal = document.getElementById('user-delete-modal');
    if (modal) modal.classList.add('show');
  },

  /**
   * إغلاق نافذة تأكيد الحذف
   */
  closeDeleteModal() {
    this.selectedUserIdForDelete = null;
    const modal = document.getElementById('user-delete-modal');
    if (modal) modal.classList.remove('show');
  },

  /**
   * تهيئة نافذة إعادة تعيين كلمة السر
   */
  initResetPasswordModal() {
    const modal = document.getElementById('reset-password-modal');
    const form = document.getElementById('reset-password-form');
    const closeBtn = document.getElementById('close-reset-password-modal-btn');
    const cancelBtn = document.getElementById('cancel-reset-password-btn');

    if (closeBtn) closeBtn.addEventListener('click', () => this.closeResetPasswordModal());
    if (cancelBtn) cancelBtn.addEventListener('click', () => this.closeResetPasswordModal());

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const userIdInput = document.getElementById('reset-password-user-id');
        const passInput = document.getElementById('reset-new-password');
        const confirmInput = document.getElementById('reset-confirm-password');
        const alertBox = document.getElementById('reset-password-alert');
        const saveBtn = document.getElementById('save-reset-password-btn');

        const userId = userIdInput ? userIdInput.value : null;
        const newPassword = passInput ? passInput.value.trim() : '';
        const confirmPassword = confirmInput ? confirmInput.value.trim() : '';

        if (alertBox) {
          alertBox.className = 'alert-box';
          alertBox.textContent = '';
        }

        if (!newPassword) {
          if (alertBox) {
            alertBox.textContent = MESSAGES.PASSWORD_REQUIRED || 'يرجى إدخال كلمة السر الجديدة';
            alertBox.className = 'alert-box alert-danger show';
          }
          return;
        }

        if (newPassword !== confirmPassword) {
          if (alertBox) {
            alertBox.textContent = MESSAGES.PASSWORD_MISMATCH || 'كلمتا السر غير متطابقتين';
            alertBox.className = 'alert-box alert-danger show';
          }
          return;
        }

        try {
          if (saveBtn) saveBtn.disabled = true;
          await UserService.resetPassword(userId, newPassword);
          UIManager.showToast(MESSAGES.PASSWORD_RESET_SUCCESS || 'تم إعادة تعيين كلمة السر بنجاح', 'success');
          this.closeResetPasswordModal();
        } catch (error) {
          console.error('[UserUIError] خطأ أثناء إعادة تعيين كلمة السر:', error);
          if (alertBox) {
            alertBox.textContent = error.message || MESSAGES.SYSTEM_ERROR;
            alertBox.className = 'alert-box alert-danger show';
          }
        } finally {
          if (saveBtn) saveBtn.disabled = false;
        }
      });
    }
  },

  /**
   * فتح نافذة إعادة تعيين كلمة السر
   * @param {number|string} userId 
   * @param {string} username 
   */
  openResetPasswordModal(userId, username) {
    const modal = document.getElementById('reset-password-modal');
    const userIdInput = document.getElementById('reset-password-user-id');
    const usernameDisplay = document.getElementById('reset-password-username-display');
    const passInput = document.getElementById('reset-new-password');
    const confirmInput = document.getElementById('reset-confirm-password');
    const alertBox = document.getElementById('reset-password-alert');

    if (!modal) return;

    if (userIdInput) userIdInput.value = userId;
    if (usernameDisplay) usernameDisplay.textContent = username;
    if (passInput) passInput.value = '';
    if (confirmInput) confirmInput.value = '';

    if (alertBox) {
      alertBox.className = 'alert-box';
      alertBox.textContent = '';
    }

    modal.classList.add('show');
  },

  /**
   * إغلاق نافذة إعادة تعيين كلمة السر
   */
  closeResetPasswordModal() {
    const modal = document.getElementById('reset-password-modal');
    if (modal) modal.classList.remove('show');
  },

  /**
   * دالة المساعدة للهروب من رموز HTML لمنع XSS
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

console.log('[UserUI] تم تحميل وحدة الواجهة المدمجة لإدارة المستخدمين بنجاح.');
