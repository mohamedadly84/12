/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/sessionManager.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة إدارة الجلسات والأمان والصلاحيات (Session & Permission Manager).
 * تقتصر مسؤوليتها على:
 * - حفظ واسترجاع بيانات جلسة المستخدم الحالي.
 * - متابعة نشاط المستخدم وتحديث حالته (Online, Idle, Offline).
 * - التحقق من الصلاحيات الأدوار المعتمدة (ADMIN, ACCOUNTANT, TREASURER, VIEWER).
 * - تحديد الشاشات المسموح بها لكل صلاحية.
 * ============================================================================
 */

import { StorageManager } from './storage.js';

const SESSION_STORAGE_KEY = 'treasury_current_session';
const ACTIVE_SESSIONS_KEY = 'treasury_active_sessions';
const IDLE_TIMEOUT_MINUTES = 15;

export const SessionManager = {
  currentUser: null,
  activityTimer: null,
  checkInterval: null,

  /**
   * تهيئة مدير الجلسات والأحداث الخاصة بتتبع النشاط
   */
  init() {
    this.loadCurrentSession();
    this.bindActivityListeners();
    this.startSessionMonitor();
    console.log('[SessionManager] تم تهيئة وحدة إدارة الجلسات والأمان.');
  },

  /**
   * تحميل جلسة المستخدم الحالية من LocalStorage أو التعيين الافتراضي
   */
  loadCurrentSession() {
    try {
      const data = localStorage.getItem(SESSION_STORAGE_KEY);
      if (data) {
        this.currentUser = JSON.parse(data);
        this.touchActivity();
      } else {
        this.currentUser = null;
      }
    } catch (e) {
      console.error('[SessionManager] فشل تحميل الجلسة الحالية:', e);
      this.currentUser = null;
    }
    this.updateHeaderUserDisplay();
  },

  /**
   * بدء جلسة مستخدم جديد عند تسجيل الدخول
   * @param {Object} user - بيانات المستخدم { id, username, fullName, role }
   */
  startSession(user) {
    const now = new Date().toISOString();
    const sessionUser = {
      id: user.id || null,
      username: user.username,
      fullName: user.fullName || user.username,
      role: (user.role || 'VIEWER').toUpperCase(),
      loginTime: now,
      lastActivity: now,
      status: 'Online'
    };

    this.currentUser = sessionUser;
    this.saveCurrentSession();
    this.registerActiveSession(sessionUser);
    StorageManager.setLastUserPreference(user.username);
    this.updateHeaderUserDisplay();
  },

  /**
   * إنهاء جلسة المستخدم الحالية عند تسجيل الخروج
   */
  endSession() {
    if (this.currentUser) {
      this.updateSessionStatus(this.currentUser.username, 'Offline');
    }
    this.currentUser = null;
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch (e) {
      console.error('[SessionManager] فشل مسح الجلسة الحالية:', e);
    }
    this.updateHeaderUserDisplay();
  },

  /**
   * تحديث شريط الهيدر العلوي ببيانات اسم المستخدم الحالي والدور
   */
  updateHeaderUserDisplay() {
    const headerDisplay = document.getElementById('header-user-display');
    const usernameEl = document.getElementById('header-username') || document.getElementById('header-user-fullname');
    const roleEl = document.getElementById('header-user-role') || document.getElementById('header-user-role-badge');

    if (!headerDisplay) return;

    if (this.currentUser) {
      headerDisplay.style.display = 'inline-flex';
      const displayName = this.currentUser.fullName || this.currentUser.name || this.currentUser.username || 'المستخدم';
      if (usernameEl) {
        usernameEl.textContent = displayName;
      }
      const fullnameEl = document.getElementById('header-user-fullname');
      if (fullnameEl && fullnameEl !== usernameEl) {
        fullnameEl.textContent = displayName;
      }
      
      const applyRole = (el) => {
        if (!el) return;
        const roleUpper = (this.currentUser.role || 'VIEWER').toUpperCase();
        el.className = 'role-badge';
        if (roleUpper === 'ADMIN') {
          el.classList.add('role-admin');
          el.textContent = '👑 مدير النظام';
        } else if (roleUpper === 'ACCOUNTANT') {
          el.classList.add('role-accountant');
          el.textContent = '💼 محاسب';
        } else if (roleUpper === 'TREASURER') {
          el.classList.add('role-treasurer');
          el.textContent = '🏛️ أمين صندوق';
        } else {
          el.classList.add('role-viewer');
          el.textContent = '👁️ مشاهد';
        }
      };

      applyRole(roleEl);
      const roleBadgeEl = document.getElementById('header-user-role-badge');
      if (roleBadgeEl && roleBadgeEl !== roleEl) {
        applyRole(roleBadgeEl);
      }
    } else {
      headerDisplay.style.display = 'none';
    }
  },

  /**
   * حفظ بيانات الجلسة الحالية
   */
  saveCurrentSession() {
    if (!this.currentUser) return;
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(this.currentUser));
    } catch (e) {
      console.error('[SessionManager] فشل حفظ الجلسة الحالية:', e);
    }
  },

  /**
   * تحديث وقت آخر نشاط للمستخدم الحالي
   */
  touchActivity() {
    if (!this.currentUser) return;
    const now = new Date().toISOString();
    this.currentUser.lastActivity = now;
    this.currentUser.status = 'Online';
    this.saveCurrentSession();
    this.registerActiveSession(this.currentUser);
  },

  /**
   * ربط أحداث تفاعل المستخدم للمتصفح لتحديث وقت آخر نشاط
   */
  bindActivityListeners() {
    let throttled = false;
    const onUserInteraction = () => {
      if (!throttled && this.currentUser) {
        this.touchActivity();
        throttled = true;
        setTimeout(() => { throttled = false; }, 10000); // تحديث كل 10 ثوان كحد أقصى
      }
    };

    window.addEventListener('click', onUserInteraction, { passive: true });
    window.addEventListener('keydown', onUserInteraction, { passive: true });
    window.addEventListener('mousemove', onUserInteraction, { passive: true });
    window.addEventListener('scroll', onUserInteraction, { passive: true });

    window.addEventListener('beforeunload', () => {
      if (this.currentUser) {
        this.updateSessionStatus(this.currentUser.username, 'Offline');
      }
    });
  },

  /**
   * البدء بمراقبة خمول الجلسة وتحديث الحالات دورياً كل دقيقة
   */
  startSessionMonitor() {
    if (this.checkInterval) clearInterval(this.checkInterval);

    this.checkInterval = setInterval(() => {
      if (!this.currentUser) return;

      const lastAct = new Date(this.currentUser.lastActivity).getTime();
      const now = Date.now();
      const diffMinutes = (now - lastAct) / (1000 * 60);

      if (diffMinutes >= IDLE_TIMEOUT_MINUTES) {
        if (this.currentUser.status !== 'Idle') {
          this.currentUser.status = 'Idle';
          this.saveCurrentSession();
          this.registerActiveSession(this.currentUser);
        }
      } else {
        if (this.currentUser.status !== 'Online') {
          this.currentUser.status = 'Online';
          this.saveCurrentSession();
          this.registerActiveSession(this.currentUser);
        }
      }
    }, 60000);
  },

  /**
   * تسجيل أو تحديث جلسة مستخدم في القائمة الكلية للجلسات
   * @param {Object} sessionObj 
   */
  registerActiveSession(sessionObj) {
    try {
      const activeSessions = this.getAllSessions();
      const index = activeSessions.findIndex(s => s.username === sessionObj.username);

      if (index !== -1) {
        activeSessions[index] = { ...activeSessions[index], ...sessionObj };
      } else {
        activeSessions.push(sessionObj);
      }

      localStorage.setItem(ACTIVE_SESSIONS_KEY, JSON.stringify(activeSessions));
    } catch (e) {
      console.error('[SessionManager] فشل تحديث سجل الجلسات النشطة:', e);
    }
  },

  /**
   * تحديث حالة جلسة مستخدم محدد (Online, Idle, Offline)
   * @param {string} username 
   * @param {string} status 
   */
  updateSessionStatus(username, status) {
    try {
      const activeSessions = this.getAllSessions();
      const index = activeSessions.findIndex(s => s.username === username);
      if (index !== -1) {
        activeSessions[index].status = status;
        activeSessions[index].lastActivity = new Date().toISOString();
        localStorage.setItem(ACTIVE_SESSIONS_KEY, JSON.stringify(activeSessions));
      }
    } catch (e) {
      console.error('[SessionManager] فشل تغيير حالة الجلسة:', e);
    }
  },

  /**
   * جلب جميع الجلسات المسجلة وحساب حالتها ومدتها
   * @returns {Array}
   */
  getAllSessions() {
    try {
      const raw = localStorage.getItem(ACTIVE_SESSIONS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  },

  /**
   * الحصول على حالة اتصال مستخدم معين (Online, Idle, Offline)
   * @param {string} username 
   * @returns {string} 'Online' | 'Idle' | 'Offline'
   */
  getUserConnectionStatus(username) {
    if (!username) return 'Offline';
    const now = Date.now();
    const cleanUsername = String(username).trim().toLowerCase();

    // إذا كان هو المستخدم الحالي في الجلسة الحالية
    if (this.currentUser && String(this.currentUser.username).trim().toLowerCase() === cleanUsername) {
      const lastAct = new Date(this.currentUser.lastActivity || now).getTime();
      const diffMinutes = (now - lastAct) / (1000 * 60);
      if (diffMinutes <= 15) return 'Online';
      return 'Idle';
    }

    const sessions = this.getAllSessions();
    const userSession = sessions.find(s => String(s.username).trim().toLowerCase() === cleanUsername);
    if (!userSession) return 'Offline';

    if (userSession.status === 'Offline') return 'Offline';

    const lastAct = new Date(userSession.lastActivity || userSession.loginTime || now).getTime();
    const diffMinutes = (now - lastAct) / (1000 * 60);

    if (diffMinutes <= 10) {
      return 'Online';
    } else if (diffMinutes <= 25) {
      return 'Idle';
    } else {
      return 'Offline';
    }
  },

  /**
   * إنهاء وحذف جلسة نشطة
   * @param {string} username 
   */
  terminateSession(username) {
    if (!username) return;
    try {
      let sessions = this.getAllSessions();
      sessions = sessions.filter(s => String(s.username).trim().toLowerCase() !== String(username).trim().toLowerCase());
      localStorage.setItem(ACTIVE_SESSIONS_KEY, JSON.stringify(sessions));
    } catch (e) {
      console.error('[SessionManager] فشل إنهاء الجلسة:', e);
    }
  },

  /**
   * الحصول على قائمة المستخدمين المتصلين والجلسات النشطة
   * @returns {Array}
   */
  getOnlineUsers() {
    if (this.currentUser) {
      this.touchActivity();
    }

    let sessions = this.getAllSessions();
    const now = Date.now();

    // التأكد من تسجيل المستخدم الحالي في قائمة الجلسات النشطة
    if (this.currentUser) {
      const curUserClean = String(this.currentUser.username).trim().toLowerCase();
      const curIdx = sessions.findIndex(s => String(s.username).trim().toLowerCase() === curUserClean);
      if (curIdx === -1) {
        sessions.push({ ...this.currentUser, status: 'Online' });
      } else {
        sessions[curIdx] = { ...sessions[curIdx], ...this.currentUser, status: 'Online' };
      }
    }

    return sessions.map(session => {
      const loginTime = new Date(session.loginTime || now);
      const lastAct = new Date(session.lastActivity || now);
      const diffMinutes = (now - lastAct.getTime()) / (1000 * 60);

      let computedStatus = session.status || 'Offline';
      if (computedStatus !== 'Offline') {
        if (diffMinutes <= 10) {
          computedStatus = 'Online';
        } else if (diffMinutes <= 25) {
          computedStatus = 'Idle';
        } else {
          computedStatus = 'Offline';
        }
      }

      // إذا كان هو المستخدم الحاضر في هذه النافذة، فهو أونلاين حتماً
      if (this.currentUser && String(session.username).trim().toLowerCase() === String(this.currentUser.username).trim().toLowerCase()) {
        computedStatus = 'Online';
      }

      // حساب مدة الجلسة
      const durationMs = Math.max(0, now - loginTime.getTime());
      const durationMinutes = Math.floor(durationMs / (1000 * 60));
      const hours = Math.floor(durationMinutes / 60);
      const mins = durationMinutes % 60;
      let durationText = '';
      if (hours > 0) {
        durationText = `${hours} ساعة و ${mins} دقيقة`;
      } else if (mins > 0) {
        durationText = `${mins} دقيقة`;
      } else {
        durationText = 'أقل من دقيقة';
      }

      return {
        ...session,
        status: computedStatus,
        durationText: durationText
      };
    });
  },

  /**
   * الحصول على المستخدم الحالي للجلسة
   * @returns {Object|null}
   */
  getCurrentUser() {
    if (!this.currentUser) {
      this.loadCurrentSession();
    }
    return this.currentUser;
  },

  /**
   * الحصول على دور المستخدم الحالي
   * @returns {string} ADMIN | ACCOUNTANT | TREASURER | VIEWER
   */
  getCurrentRole() {
    const user = this.getCurrentUser();
    return user && user.role ? user.role.toUpperCase() : 'VIEWER';
  },

  /**
   * التحقق مما إذا كان المستخدم يملك إحدى الصلاحيات الممررة
   * @param {Array<string>|string} allowedRoles 
   * @returns {boolean}
   */
  hasRole(allowedRoles) {
    const currentRole = this.getCurrentRole();
    if (Array.isArray(allowedRoles)) {
      return allowedRoles.includes(currentRole);
    }
    return currentRole === allowedRoles;
  },

  /**
   * فحص هل حساب المستخدم مشاهد فقط (VIEWER)
   * @returns {boolean}
   */
  isReadOnly() {
    return this.getCurrentRole() === 'VIEWER';
  },

  /**
   * التحقق من صلاحية الوصول إلى شاشة معينة بناءً على الدور
   * @param {string} viewId 
   * @returns {boolean}
   */
  canAccessView(viewId) {
    const role = this.getCurrentRole();

    // ADMIN: يصل لجميع الشاشات
    if (role === 'ADMIN') {
      return true;
    }

    // الإعدادات مخصصة فقط لمدير النظام (ADMIN)
    if (viewId === 'settings') {
      return false;
    }

    // ACCOUNTANT: يصل للإيرادات، المصروفات، التصنيفات، كشف الحساب، والتقارير، وإدارة المشاريع والموظفين
    if (role === 'ACCOUNTANT') {
      const allowedViews = ['dashboard', 'income', 'expenses', 'categories', 'statement', 'reports', 'city-authorities', 'areas', 'land-parcels', 'clients', 'job-files', 'employees'];
      return allowedViews.includes(viewId);
    }

    // TREASURER: يصل للإيرادات، المصروفات، التصنيفات، كشف الحساب، وإدارة المشاريع والموظفين
    if (role === 'TREASURER') {
      const allowedViews = ['dashboard', 'income', 'expenses', 'categories', 'statement', 'city-authorities', 'areas', 'land-parcels', 'clients', 'job-files', 'employees'];
      return allowedViews.includes(viewId);
    }

    // VIEWER: يصل للقراءة في جميع الشاشات الأساسية ما عدا إدارة المستخدمين والسجلات والإعدادات
    if (role === 'VIEWER') {
      const allowedViews = ['dashboard', 'income', 'expenses', 'categories', 'statement', 'reports', 'city-authorities', 'areas', 'land-parcels', 'clients', 'job-files', 'employees'];
      return allowedViews.includes(viewId);
    }

    return false;
  }
};
