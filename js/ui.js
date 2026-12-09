/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/ui.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة إدارة العناصر البصرية والتفاعل مع المستخدم (UI Manager).
 * 
 * القواعد والقيود الهيكلية المعمارية (Architecture Constraints):
 * -------------------------------------------------------------
 * 1. يتولى هذا الملف حصرياً جميع التفاعلات مع الـ DOM (عرض، إخفاء، تعديل التنسيقات والألوان).
 * 2. قراءة جميع الرسائل العربية والنصوص من ملف messages.js حصرًا دون كتابة أي نص عربي صريح داخل هذا الملف.
 * 3. إدارة تبديل كلمة المرور، تبديل الوضع الداكن/الفاتح، معالجة نموذج الدخول، والانتقال للوحة التحكم.
 * 4. إدارة أحداث القائمة الجانبية (Sidebar Navigation) ورسائل الشاشات المتبقية ("هذه الشاشة سيتم تنفيذها في مرحلة لاحقة.").
 * 5. إدارة عملية تسجيل الخروج والعودة لشاشة الدخول.
 * ============================================================================
 */

import { MESSAGES } from './messages.js';
import { AuthService } from './auth.js';
import { StorageManager } from './storage.js';
import { DashboardManager } from './dashboard.js';
import { IncomeUI } from './incomeUI.js';
import { ExpenseUI } from './expenseUI.js';
import { CategoryUI } from './categoryUI.js';
import { StatementUI } from './statementUI.js';
import { ReportUI } from './reportUI.js';
import { BackupUI } from './backupUI.js';
import { UserUI } from './userUI.js';
import { SessionManager } from './sessionManager.js';
import { ActivityService } from './activityService.js';
import { OnlineUsersUI } from './onlineUsersUI.js';
import { ActivityUI } from './activityUI.js';
import { ProjectManagementUI } from './projectManagementUI.js';
import { FinancialClosingUI } from './financialClosingUI.js';
import { EmployeeUI } from './employeeUI.js';
import { ExecutiveDashboardUI } from './executiveDashboardUI.js';
import { CompanyService } from './companyService.js';

export const UIManager = {
  /**
   * تهيئة عناصر الواجهة والتفاعلات للوضع الداكن والدخول ولوحة التحكم والإيرادات والمصروفات والتصنيفات وكشف الحساب والتقارير
   */
  initUI() {
    window.UIManager = this;
    SessionManager.init();
    this.initTheme();
    this.initPasswordToggle();
    this.initLoginForm();
    this.initLogoutBtn();
    this.initSidebarNav();
    this.initModalCloseListeners();
    this.loadLastUsername();
    IncomeUI.init();
    ExpenseUI.init();
    CategoryUI.init();
    StatementUI.init();
    ReportUI.init();
    UserUI.init();
    OnlineUsersUI.init();
    ActivityUI.init();
    ProjectManagementUI.init();
    FinancialClosingUI.init();

    // تطبيق اسم وشعار الشركة على واجهة البرنامج
    this.applyCompanyInfoToUI();

    // تشغيل عرض الوقت والتاريخ الحي المحدث لحظياً في صفحات البرنامج
    this.initDateTimeDisplay();

    // توجيه الشاشة حسب وجود الجلسة وإخفاء/إظهار البحث تلقائياً
    if (SessionManager.currentUser) {
      this.switchView('dashboard');
    } else {
      this.switchView('login');
    }

    console.log('[UI] تم تهيئة واجهة المستخدم الجلسات والصلاحيات والأمان.');
  },

  /**
   * تهيئة وتطبيق المظهر (فاتح / داكن)
   */
  initTheme() {
    const savedTheme = StorageManager.getThemePreference();
    this.applyTheme(savedTheme);

    const themeBtn = document.getElementById('theme-toggle-btn');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        this.applyTheme(newTheme);
        StorageManager.setThemePreference(newTheme);
      });
    }
  },

  /**
   * تطبيق المظهر على عنصر الجذر <html>
   * @param {string} theme - 'dark' أو 'light'
   */
  applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const themeBtnText = document.getElementById('theme-toggle-text');
    const themeBtnIcon = document.getElementById('theme-toggle-icon');

    if (themeBtnText && themeBtnIcon) {
      if (theme === 'dark') {
        themeBtnText.textContent = 'الوضع الفاتح';
        themeBtnIcon.textContent = '☀️';
      } else {
        themeBtnText.textContent = 'الوضع الداكن';
        themeBtnIcon.textContent = '🌙';
      }
    }
  },

  /**
   * تهيئة وتحديث عرض الوقت والتاريخ الحي في صفحات البرنامج
   */
  initDateTimeDisplay() {
    const updateDateTime = () => {
      const now = new Date();
      
      // التنسيق العربي للتاريخ (مثال: الأربعاء، 9 سبتمبر 2026)
      const dateOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
      const dateFormatted = now.toLocaleDateString('ar-EG', dateOptions);

      // التنسيق العربي للوقت بنظام 12 ساعة (مثال: 02:45:10 م)
      const timeFormatted = now.toLocaleTimeString('ar-EG', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      });

      const dateEl = document.getElementById('header-current-date');
      const timeEl = document.getElementById('header-current-time');

      if (dateEl) dateEl.textContent = dateFormatted;
      if (timeEl) timeEl.textContent = timeFormatted;

      // تحديث شارات الوقت والتاريخ في بقية صفحات البرنامج
      document.querySelectorAll('.live-page-datetime').forEach(el => {
        el.textContent = `${dateFormatted} | ${timeFormatted}`;
      });
    };

    updateDateTime();
    if (!this._dateTimeInterval) {
      this._dateTimeInterval = setInterval(updateDateTime, 1000);
    }
  },

  /**
   * التبديل بين شاشات التطبيق (View Switcher)
   * @param {string} viewId - اسم المكون الرئيسي المراد إظهاره ('login' | 'dashboard' | 'income')
   */
  switchView(viewId) {
    if (viewId !== 'login') {
      if (!SessionManager.canAccessView(viewId)) {
        this.showToast(MESSAGES.UNAUTHORIZED_ACCESS, 'danger');
        if (viewId !== 'dashboard') {
          this.switchView('dashboard');
        }
        return;
      }
    }

    // إخفاء شريط البحث العلوي من صفحة تسجيل الدخول فقط والإبقاء عليه في بقية الشاشات
    const searchWrapper = document.getElementById('header-smart-search-wrapper');
    if (searchWrapper) {
      searchWrapper.style.display = (viewId === 'login') ? 'none' : 'block';
    }

    const views = document.querySelectorAll('.view-section');
    views.forEach(view => view.classList.remove('active-view'));

    const targetView = document.getElementById(`view-${viewId}`);
    if (targetView) {
      targetView.classList.add('active-view');
    }

    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.style.display = (viewId !== 'login') ? 'inline-flex' : 'none';
    }

    // تحديث اسم المستخدم والدور في أعلى الشاشة
    SessionManager.updateHeaderUserDisplay();

    // فلترة القائمة الجانبية بحسب صلاحية المستخدم
    this.updateSidebarForRole();

    // تحديث الأزرار النشطة في كل القوائم الجانبية الموجودة
    const allNavBtns = document.querySelectorAll('.nav-item-btn');
    allNavBtns.forEach(btn => {
      if (btn.getAttribute('data-nav') === viewId) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    if (viewId === 'dashboard') {
      this.renderDashboardMetrics();
    } else if (viewId === 'users') {
      UserUI.renderView();
    } else if (viewId === 'online-users') {
      OnlineUsersUI.renderView();
    } else if (viewId === 'activity-monitor') {
      ActivityUI.renderView();
    } else if (viewId === 'income') {
      IncomeUI.renderView();
    } else if (viewId === 'expenses') {
      ExpenseUI.renderView();
    } else if (viewId === 'categories') {
      CategoryUI.renderView();
    } else if (viewId === 'statement') {
      StatementUI.renderView();
    } else if (viewId === 'reports') {
      ReportUI.renderView();
    } else if (viewId === 'backup') {
      BackupUI.renderView();
    } else if (viewId === 'financial-closing') {
      FinancialClosingUI.renderView();
    } else if (viewId === 'settings') {
      this.renderSettingsView();
    } else if (viewId === 'employees') {
      EmployeeUI.renderView();
    } else if (['city-authorities', 'areas', 'land-parcels', 'clients', 'job-files'].includes(viewId)) {
      ProjectManagementUI.renderView(viewId);
    }
  },

  /**
   * إخفاء وإظهار عناصر القائمة الجانبية بناءً على صلاحيات المستخدم
   */
  updateSidebarForRole() {
    const navButtons = document.querySelectorAll('.nav-item-btn');
    navButtons.forEach(btn => {
      const targetNav = btn.getAttribute('data-nav');
      const canAccess = SessionManager.canAccessView(targetNav);
      if (btn.parentElement && btn.parentElement.tagName.toLowerCase() === 'li') {
        btn.parentElement.style.display = canAccess ? 'block' : 'none';
      } else {
        btn.style.display = canAccess ? 'inline-flex' : 'none';
      }
    });
  },

  /**
   * عرض وتحديث واجهة إعدادات النظام والمظهر وبيانات الشركة
   */
  async renderSettingsView() {
    const themeStatus = document.getElementById('settings-theme-status');
    const themeBtn = document.getElementById('settings-theme-toggle-btn');
    const currentTheme = StorageManager.getThemePreference();

    if (themeStatus && themeBtn) {
      if (currentTheme === 'dark') {
        themeStatus.textContent = 'الوضع الداكن 🌙';
        themeBtn.textContent = '☀️ التبديل إلى الوضع الفاتح';
      } else {
        themeStatus.textContent = 'الوضع الفاتح ☀️';
        themeBtn.textContent = '🌙 التبديل إلى الوضع الداكن';
      }

      themeBtn.onclick = () => {
        const activeTheme = document.documentElement.getAttribute('data-theme');
        const nextTheme = activeTheme === 'dark' ? 'light' : 'dark';
        this.applyTheme(nextTheme);
        this.renderSettingsView();
      };
    }

    const allowNegativeCheckbox = document.getElementById('settings-allow-negative-balance');
    if (allowNegativeCheckbox) {
      const prefs = StorageManager.getUIPreferences();
      allowNegativeCheckbox.checked = prefs.allowNegativeBalance !== false;
      allowNegativeCheckbox.onchange = (e) => {
        prefs.allowNegativeBalance = e.target.checked;
        StorageManager.setUIPreferences(prefs);
        this.showToast('تم حفظ إعدادات الخزينة بنجاح', 'success');
      };
    }

    await this.renderCompanySettingsView();
  },

  /**
   * معالجة عرض وتفاعل بطاقة إعدادات الشركة (الاسم واللوجو)
   */
  async renderCompanySettingsView() {
    const nameInput = document.getElementById('settings-company-name-input');
    const logoImg = document.getElementById('settings-company-logo-img');
    const logoPlaceholder = document.getElementById('settings-company-logo-placeholder');
    const logoFile = document.getElementById('settings-company-logo-file');
    const uploadBtn = document.getElementById('settings-company-logo-upload-btn');
    const removeBtn = document.getElementById('settings-company-logo-remove-btn');
    const companyForm = document.getElementById('settings-company-form');

    if (!companyForm) return;

    // 1. جلب البيانات المخزنة للشركة
    const companyInfo = await CompanyService.getCompanyInfo();
    if (nameInput) nameInput.value = companyInfo.name || '';

    let currentLogoBase64 = companyInfo.logo || '';

    const updateLogoDisplay = (logoData) => {
      if (logoData) {
        if (logoImg) {
          logoImg.src = logoData;
          logoImg.style.display = 'block';
        }
        if (logoPlaceholder) logoPlaceholder.style.display = 'none';
        if (removeBtn) removeBtn.style.display = 'inline-flex';
      } else {
        if (logoImg) {
          logoImg.src = '';
          logoImg.style.display = 'none';
        }
        if (logoPlaceholder) logoPlaceholder.style.display = 'block';
        if (removeBtn) removeBtn.style.display = 'none';
      }
    };

    updateLogoDisplay(currentLogoBase64);

    // 2. اختيار الصورة
    if (uploadBtn && logoFile) {
      uploadBtn.onclick = () => logoFile.click();
      logoFile.onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) {
          if (file.size > 3 * 1024 * 1024) {
            this.showToast('حجم صورة اللوجو كبير جداً، يفضل اختيار صورة أقل من 3 ميجابايت', 'warning');
            return;
          }
          const reader = new FileReader();
          reader.onload = (event) => {
            currentLogoBase64 = event.target.result;
            updateLogoDisplay(currentLogoBase64);
          };
          reader.readAsDataURL(file);
        }
      };
    }

    // 3. حذف اللوجو
    if (removeBtn) {
      removeBtn.onclick = () => {
        currentLogoBase64 = '';
        if (logoFile) logoFile.value = '';
        updateLogoDisplay('');
      };
    }

    // 4. حفظ بيانات الشركة
    companyForm.onsubmit = async (e) => {
      e.preventDefault();
      if (SessionManager.isReadOnly()) {
        this.showToast('عفواً، لا تملك صلاحية التعديل (حساب مشاهد فقط)', 'danger');
        return;
      }
      const name = nameInput ? nameInput.value : '';
      await CompanyService.saveCompanyInfo({ name, logo: currentLogoBase64 });
      await this.applyCompanyInfoToUI();
      this.showToast('تم حفظ بيانات ولوجو الشركة بنجاح', 'success');
    };
  },

  /**
   * تطبيق اسم وشعار الشركة على جميع أجزاء واجهة البرنامج (الهيدر، شاشة الدخول، الترويسات)
   */
  async applyCompanyInfoToUI() {
    try {
      const companyInfo = await CompanyService.getCompanyInfo();
      const companyName = companyInfo.name || 'شركة بيت الخبرة للتصميمات الهندسية';
      const companyLogo = companyInfo.logo || '/images/logo.jpg';

      // 1. تحديث شعار الهيدر
      const headerLogos = document.querySelectorAll('.app-logo-img');
      headerLogos.forEach(img => {
        img.src = companyLogo;
      });

      // 2. تحديث عنوان الهيدر
      const headerTitle = document.querySelector('.app-title-group h1');
      if (headerTitle) {
        headerTitle.textContent = companyName;
      }

      // 3. تحديث شعار شاشة تسجيل الدخول
      const loginLogos = document.querySelectorAll('.login-logo-img');
      loginLogos.forEach(img => {
        img.src = companyLogo;
      });

      // 4. تحديث عنوان شاشة تسجيل الدخول
      const loginTitle = document.querySelector('.login-header h2');
      if (loginTitle) {
        loginTitle.textContent = companyName;
      }

      // 5. تحديث عنوان تبويب المتصفح
      document.title = `${companyName} - برنامج إدارة الخزينة`;
    } catch (e) {
      console.warn('[UIManager] خطأ أثناء تطبيق بيانات الشركة على الواجهة:', e);
    }
  },

  /**
   * تحميل اسم آخر مستخدم تلقائياً في حقل الدخول
   */
  loadLastUsername() {
    const lastUser = StorageManager.getLastUserPreference();
    const usernameInput = document.getElementById('username');
    if (lastUser && usernameInput) {
      usernameInput.value = lastUser;
    }
  },

  /**
   * تهيئة زر إظهار / إخفاء كلمة المرور
   */
  initPasswordToggle() {
    const toggleBtn = document.getElementById('toggle-password-btn');
    const passwordInput = document.getElementById('password');

    if (toggleBtn && passwordInput) {
      toggleBtn.addEventListener('click', () => {
        const isPassword = passwordInput.getAttribute('type') === 'password';
        passwordInput.setAttribute('type', isPassword ? 'text' : 'password');
        toggleBtn.textContent = isPassword ? '🙈' : '👁️';
        toggleBtn.setAttribute('title', isPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور');
      });
    }
  },

  /**
   * ربط نموذج تسجيل الدخول ومعالجة الإرسال
   */
  initLoginForm() {
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', (e) => this.handleLoginFormSubmit(e));
    }
  },

  /**
   * معالجة حدث إرسال نموذج الدخول
   * @param {Event} event 
   */
  async handleLoginFormSubmit(event) {
    event.preventDefault();
    
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');

    const username = usernameInput ? usernameInput.value : '';
    const password = passwordInput ? passwordInput.value : '';

    // استدعاء خدمة المصادقة auth.js المستقلة
    const result = await AuthService.login(username, password);

    // الحصول على نص الرسالة العربية الموحدة من messages.js باستعمال messageKey
    const messageText = MESSAGES[result.messageKey] || MESSAGES.SYSTEM_ERROR;

    if (result.success) {
      this.showLoginMessage(messageText, 'success');
      
      // الانتقال إلى لوحة التحكم الرئيسية بعد النجاح
      setTimeout(async () => {
        await DashboardManager.loadSummaryData();
        this.renderDashboardMetrics();
        this.switchView('dashboard');
        this.showToast(messageText, 'success');
      }, 500);

    } else {
      this.showLoginMessage(messageText, 'danger');
    }
  },

  /**
   * عرض قيم بطاقات إحصائيات لوحة التحكم بالاستعانة بـ DashboardManager
   */
  async renderDashboardMetrics() {
    await DashboardManager.loadSummaryData();
    const data = DashboardManager.getSummaryData();

    const incomeEl = document.getElementById('dash-income');
    const expenseEl = document.getElementById('dash-expenses');
    const balanceEl = document.getElementById('dash-balance');
    const transEl = document.getElementById('dash-transactions');

    if (incomeEl) incomeEl.textContent = DashboardManager.formatCurrency(data.totalIncome);
    if (expenseEl) expenseEl.textContent = DashboardManager.formatCurrency(data.totalExpenses);
    if (balanceEl) balanceEl.textContent = DashboardManager.formatCurrency(data.currentBalance);
    if (transEl) transEl.textContent = data.totalTransactions.toString();

    if (ExecutiveDashboardUI && typeof ExecutiveDashboardUI.refreshDashboard === 'function') {
      await ExecutiveDashboardUI.refreshDashboard();
    }
  },

  /**
   * تهيئة عناصر القائمة الجانبية (Sidebar Navigation)
   */
  initSidebarNav() {
    const navButtons = document.querySelectorAll('.nav-item-btn');
    navButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const target = e.currentTarget.getAttribute('data-nav');
        if (target) {
          this.switchView(target);
        }
      });
    });
  },

  /**
   * تهيئة زر تسجيل الخروج
   */
  initLogoutBtn() {
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        await ActivityService.logActivity({
          actionType: 'Logout',
          screen: 'النظام',
          actionTitle: 'تسجيل خروج',
          details: 'تم تسجيل الخروج بنجاح من قبل المستخدم'
        });

        SessionManager.endSession();
        this.switchView('login');

        // تفريغ كلمة المرور للأمان
        const passwordInput = document.getElementById('password');
        if (passwordInput) passwordInput.value = '';

        this.showLoginMessage(MESSAGES.LOGOUT_SUCCESS, 'info');
        this.showToast(MESSAGES.LOGOUT_SUCCESS, 'info');
      });
    }
  },

  /**
   * عرض إشعار عائم تنبيهي (Toast Notification)
   * @param {string} message - النص العربي المستخرج من messages.js
   * @param {string} type - نوع الإشعار
   */
  showToast(message, type = 'info') {
    const toast = document.getElementById('toast-notification');
    const toastMsg = document.getElementById('toast-message');
    const toastIcon = document.getElementById('toast-icon');

    if (toast && toastMsg) {
      toastMsg.textContent = message;
      if (toastIcon) {
        toastIcon.textContent = type === 'success' ? '✓' : 'ℹ️';
      }
      
      toast.classList.add('show');
      
      if (this.toastTimer) clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => {
        toast.classList.remove('show');
      }, 3500);
    }
  },

  /**
   * عرض رسالة التنبيه في صندوق الرسائل الخاص بفرع الدخول
   * @param {string} message - النص العربي المستخرج من messages.js
   * @param {string} type - نوع الرسالة ('success' | 'danger' | 'info')
   */
  showLoginMessage(message, type = 'info') {
    const messageBox = document.getElementById('login-message');
    if (messageBox) {
      messageBox.textContent = message;
      messageBox.className = `alert-box alert-${type} show`;
    }
  },

  /**
   * ربط الأحداث الشاملة لإغلاق أي نافذة منبثقة (Modal) عند الضغط على X أو مفتاح ESC أو الخلفية
   */
  initModalCloseListeners() {
    document.addEventListener('click', (e) => {
      // 1. زر إغلاق رأس النافذة X بجميع فئاته والمعرفات الخاصة
      const closeBtn = e.target.closest('.modal-close-btn, [data-dismiss="modal"], .btn-modal-close');
      if (closeBtn) {
        const modal = closeBtn.closest('.modal-overlay');
        if (modal) {
          this.closeModal(modal);
          return;
        }
      }

      // 2. النقر على الخلفية الشفافة للنوافذ المنبثقة للخارج
      if (e.target.classList && e.target.classList.contains('modal-overlay')) {
        this.closeModal(e.target);
      }
    });

    // 3. مفتاح ESC لإغلاق أي نافذة مفتوحة
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const activeModals = document.querySelectorAll('.modal-overlay.show, .modal-overlay.active, .modal-overlay[style*="display: flex"], .modal-overlay[style*="display:flex"]');
        activeModals.forEach(modal => this.closeModal(modal));
      }
    });
  },

  /**
   * إغلاق النافذة المنبثقة بشكل موحد آمن وتهيئة حالة العناصر
   * @param {HTMLElement} modal 
   */
  closeModal(modal) {
    if (!modal) return;
    const modalId = modal.id;

    // استدعاء دالة الإغلاق المخصصة لكل وحدة لضمان تنظيف النماذج والبيانات المعلقة
    if (modalId === 'income-modal' && typeof IncomeUI !== 'undefined' && IncomeUI.closeModal) IncomeUI.closeModal();
    else if (modalId === 'income-delete-modal' && typeof IncomeUI !== 'undefined' && IncomeUI.closeDeleteModal) IncomeUI.closeDeleteModal();
    else if (modalId === 'expense-modal' && typeof ExpenseUI !== 'undefined' && ExpenseUI.closeModal) ExpenseUI.closeModal();
    else if (modalId === 'expense-delete-modal' && typeof ExpenseUI !== 'undefined' && ExpenseUI.closeDeleteModal) ExpenseUI.closeDeleteModal();
    else if (modalId === 'voucher-modal') {
      if (typeof IncomeUI !== 'undefined' && IncomeUI.closeVoucherModal) IncomeUI.closeVoucherModal();
      if (typeof ExpenseUI !== 'undefined' && ExpenseUI.closeVoucherModal) ExpenseUI.closeVoucherModal();
    }
    else if (modalId === 'user-modal' && typeof UserUI !== 'undefined' && UserUI.closeUserModal) UserUI.closeUserModal();
    else if (modalId === 'user-delete-modal' && typeof UserUI !== 'undefined' && UserUI.closeDeleteModal) UserUI.closeDeleteModal();
    else if (modalId === 'reset-password-modal' && typeof UserUI !== 'undefined' && UserUI.closeResetPasswordModal) UserUI.closeResetPasswordModal();
    else if (modalId === 'category-modal' && typeof CategoryUI !== 'undefined' && CategoryUI.closeModal) CategoryUI.closeModal();
    else if (modalId === 'category-delete-modal' && typeof CategoryUI !== 'undefined' && CategoryUI.closeDeleteModal) CategoryUI.closeDeleteModal();
    else if (modalId === 'city-modal' && typeof ProjectManagementUI !== 'undefined' && ProjectManagementUI.closeCityModal) ProjectManagementUI.closeCityModal();
    else if (modalId === 'area-modal' && typeof ProjectManagementUI !== 'undefined' && ProjectManagementUI.closeAreaModal) ProjectManagementUI.closeAreaModal();
    else if (modalId === 'parcel-modal' && typeof ProjectManagementUI !== 'undefined' && ProjectManagementUI.closeParcelModal) ProjectManagementUI.closeParcelModal();
    else if (modalId === 'client-modal' && typeof ProjectManagementUI !== 'undefined' && ProjectManagementUI.closeClientModal) ProjectManagementUI.closeClientModal();
    else if (modalId === 'job-modal' && typeof ProjectManagementUI !== 'undefined' && ProjectManagementUI.closeJobModal) ProjectManagementUI.closeJobModal();
    else if (modalId === 'job-summary-modal' && typeof ProjectManagementUI !== 'undefined' && ProjectManagementUI.closeJobSummaryModal) ProjectManagementUI.closeJobSummaryModal();
    else if (modalId === 'employee-modal' && typeof EmployeeUI !== 'undefined' && EmployeeUI.closeModal) EmployeeUI.closeModal();
    else if (modalId === 'employee-delete-modal' && typeof EmployeeUI !== 'undefined' && EmployeeUI.closeDeleteModal) EmployeeUI.closeDeleteModal();
    else if (modalId === 'restore-confirm-modal' && typeof BackupUI !== 'undefined' && BackupUI.closeRestoreModal) BackupUI.closeRestoreModal();

    // إزالة الفئات البصرية للإغلاق
    modal.classList.remove('show', 'active', 'active-modal');

    // إزالة خاصية style.display المباشرة حتى يتيح لـ CSS إظهار النافذة عند إضافة فئة show مجدداً
    modal.style.display = '';
  },

  /**
   * عرض حالة الاتصال بقاعدة البيانات والـ Seed User
   * @param {boolean} isConnected 
   * @param {string} dbName 
   * @param {string} seedMessageKey 
   */
  updateDBStatusUI(isConnected, dbName, seedMessageKey) {
    const statusElement = document.getElementById('app-init-status');
    if (!statusElement) return;

    if (isConnected) {
      const dbText = MESSAGES.DB_CONNECTED;
      const seedText = MESSAGES[seedMessageKey] || '';
      
      statusElement.innerHTML = `
        <div style="color: var(--color-success); font-weight: 600; margin-bottom: 6px;">
          ✓ ${dbText} (${dbName})
        </div>
        <div style="color: var(--text-muted); font-size: var(--font-size-xs);">
          ℹ ${seedText}
        </div>
      `;
    } else {
      statusElement.innerHTML = `
        <div style="color: var(--color-danger); font-weight: 600;">
          ✕ ${MESSAGES.DB_ERROR}
        </div>
      `;
    }
  }
};

console.log('[UI] تم تحميل وحدة الواجهة المحدثة للمرحلة الثالثة بنجاح.');
