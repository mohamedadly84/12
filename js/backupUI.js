/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/backupUI.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة واجهة المستخدم الخاصة بالنسخ الاحتياطي والاستعادة (Backup UI - Phase 9).
 * تقتصر مسؤولية هذا الملف حصرياً على:
 * - التحكم بالأزرار (إنشاء نسخة احتياطية، استعادة نسخة احتياطية).
 * - التعامل مع حقل اختيار الملف ورؤية نافذة الملفات.
 * - إظهار نافذة التأكيد العربية "سيتم استبدال جميع البيانات الحالية، هل تريد المتابعة؟".
 * - عرض بطاقة معلومات البرنامج وتاريخ آخر نسخة احتياطية.
 * - إظهار الرسائل والتنبيهات العربية عند النجاح أو حدوث خطأ أو اختيار ملف غير صالح.
 * - تحديث شاشات الواجهة بعد إتمام عملية الاستعادة.
 * 
 * القواعد المعمارية:
 * ------------------
 * يمنع منعاً باتاً كتابة أية استعلامات مباشرة لقاعدة البيانات داخل هذا الملف.
 * ============================================================================
 */

import { BackupService } from './backupService.js';
import { MESSAGES } from './messages.js';
import { UIManager } from './ui.js';

export const BackupUI = {
  // تخزين مؤقت للبيانات الجاري استعادتها لانتظار موافقة المستخدم
  pendingRestoreData: null,

  /**
   * تهيئة الأحداث والمستمعات الخاصة بشاشة النسخ الاحتياطي
   */
  init() {
    this.bindEvents();
    console.log('[BackupUI] تم تهيئة واجهة النسخ الاحتياطي والاستعادة بنجاح.');
  },

  /**
   * ربط أحداث الأزرار واختيار الملف ونافذة التأكيد
   */
  bindEvents() {
    // زر إنشاء نسخة احتياطية
    const createBtn = document.getElementById('create-backup-btn');
    if (createBtn) {
      createBtn.addEventListener('click', () => {
        this.handleCreateBackup();
      });
    }

    // زر استعادة نسخة احتياطية (يفتح نافذة اختيار الملف)
    const restoreBtn = document.getElementById('restore-backup-btn');
    const fileInput = document.getElementById('restore-file-input');

    if (restoreBtn && fileInput) {
      restoreBtn.addEventListener('click', () => {
        fileInput.value = '';
        fileInput.click();
      });

      fileInput.addEventListener('change', (e) => {
        this.handleFileSelected(e);
      });
    }

    // أزرار نافذة التأكيد الاستعادة
    const confirmRestoreBtn = document.getElementById('confirm-restore-btn');
    if (confirmRestoreBtn) {
      confirmRestoreBtn.addEventListener('click', () => {
        this.handleConfirmRestore();
      });
    }

    const cancelRestoreBtn = document.getElementById('cancel-restore-btn');
    const closeRestoreModalBtn = document.getElementById('close-restore-modal-btn');

    if (cancelRestoreBtn) {
      cancelRestoreBtn.addEventListener('click', () => {
        this.hideRestoreModal();
      });
    }

    if (closeRestoreModalBtn) {
      closeRestoreModalBtn.addEventListener('click', () => {
        this.hideRestoreModal();
      });
    }
  },

  /**
   * عرض وتنسيق شاشة النسخ الاحتياطي
   */
  renderView() {
    this.updateBackupCardInfo();
    
    const alertBox = document.getElementById('backup-alert-box');
    if (alertBox) {
      alertBox.style.display = 'none';
      alertBox.textContent = '';
    }
  },

  /**
   * تحديث بطاقة معلومات البرنامج وآخر نسخة احتياطية
   */
  updateBackupCardInfo() {
    const lastDateEl = document.getElementById('backup-last-date');
    if (!lastDateEl) return;

    const timestamp = BackupService.getLastBackupTimestamp();
    if (timestamp) {
      lastDateEl.textContent = this.formatDateTime(timestamp);
      lastDateEl.style.color = 'var(--color-primary)';
    } else {
      lastDateEl.textContent = 'لا توجد نسخة احتياطية سابقة';
      lastDateEl.style.color = 'var(--text-muted)';
    }
  },

  /**
   * معالجة الضغط على "إنشاء نسخة احتياطية"
   */
  async handleCreateBackup() {
    const alertBox = document.getElementById('backup-alert-box');
    if (alertBox) {
      alertBox.style.display = 'none';
      alertBox.textContent = '';
    }

    try {
      // 1. توليد بيانات واسم الملف بواسطة الخدمة
      const { jsonString, filename } = await BackupService.generateBackupData();

      // 2. تنزيل الملف تلقائياً عبر المتصفح
      this.downloadJsonFile(jsonString, filename);

      // 3. تحديث واجهة البطاقة وإظهار رسالة النجاح
      this.updateBackupCardInfo();
      this.showToast(MESSAGES.BACKUP_CREATE_SUCCESS, 'success');

    } catch (error) {
      console.error('[BackupUIError] فشل إنشاء النسخة الاحتياطية:', error);
      if (alertBox) {
        alertBox.textContent = error.message || MESSAGES.SYSTEM_ERROR;
        alertBox.style.display = 'block';
      } else {
        this.showToast(error.message || MESSAGES.SYSTEM_ERROR, 'danger');
      }
    }
  },

  /**
   * معالجة اختيار ملف النسخة الاحتياطية
   * @param {Event} event 
   */
  handleFileSelected(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    const alertBox = document.getElementById('backup-alert-box');
    if (alertBox) {
      alertBox.style.display = 'none';
      alertBox.textContent = '';
    }

    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const textContent = e.target.result;
        let parsedJson;

        try {
          parsedJson = JSON.parse(textContent);
        } catch (jsonErr) {
          throw new Error(MESSAGES.INVALID_BACKUP_FILE);
        }

        // التحقق من صحة وسلامة وتوافق النسخة عبر BackupService
        BackupService.validateBackupData(parsedJson);

        // احتفاظ بالبيانات وإظهار نافذة التأكيد
        this.pendingRestoreData = parsedJson;
        this.showRestoreModal();

      } catch (error) {
        console.error('[BackupUIError] خطأ اختيار/فحص الملف:', error);
        
        const errorMsg = error.message || MESSAGES.INVALID_BACKUP_FILE;

        if (alertBox) {
          alertBox.textContent = errorMsg;
          alertBox.style.display = 'block';
        }
        
        this.showToast(errorMsg, 'danger');
        
        // إعادة تعيين مدخل الملف
        event.target.value = '';
        this.pendingRestoreData = null;
      }
    };

    reader.onerror = () => {
      this.showToast(MESSAGES.INVALID_BACKUP_FILE, 'danger');
      event.target.value = '';
      this.pendingRestoreData = null;
    };

    reader.readAsText(file);
  },

  /**
   * معالجة التأكيد النهائي للاستعادة
   */
  async handleConfirmRestore() {
    if (!this.pendingRestoreData) {
      this.hideRestoreModal();
      return;
    }

    const alertBox = document.getElementById('backup-alert-box');

    try {
      // 1. استعادة البيانات في قاعدة البيانات
      await BackupService.restoreBackupData(this.pendingRestoreData);

      // 2. إخفاء النافذة ومسح المتغيرات
      this.hideRestoreModal();
      this.pendingRestoreData = null;

      // 3. تحديث بطاقة المعلومات
      this.updateBackupCardInfo();

      // 4. إظهار الإشعار الناجح
      this.showToast(MESSAGES.BACKUP_RESTORE_SUCCESS, 'success');

      // 5. تحديث كافة شاشات البرنامج
      this.refreshAllAppScreens();

    } catch (error) {
      console.error('[BackupUIError] فشل استعادة البيانات:', error);
      this.hideRestoreModal();

      const errorMsg = error.message || MESSAGES.SYSTEM_ERROR;

      if (alertBox) {
        alertBox.textContent = errorMsg;
        alertBox.style.display = 'block';
      }

      this.showToast(errorMsg, 'danger');
    }
  },

  /**
   * تحديث كافة شاشات الواجهة بعد الاستعادة
   */
  refreshAllAppScreens() {
    try {
      if (UIManager && typeof UIManager.switchView === 'function') {
        const currentView = UIManager.currentView || 'dashboard';
        UIManager.switchView(currentView);
      }
    } catch (e) {
      console.error('[BackupUIError] فشل تحديث الشاشات:', e);
    }
  },

  /**
   * إظهار نافذة التأكيد
   */
  showRestoreModal() {
    const modal = document.getElementById('restore-confirm-modal');
    if (modal) {
      modal.classList.add('active');
    }
  },

  /**
   * إخفاء نافذة التأكيد
   */
  hideRestoreModal() {
    const modal = document.getElementById('restore-confirm-modal');
    if (modal) {
      modal.classList.remove('active');
    }
  },

  /**
   * تنزيل الملف تلقائياً عبر متصفح المستخدم
   * @param {string} content 
   * @param {string} filename 
   */
  downloadJsonFile(content, filename) {
    const blob = new Blob([content], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  },

  /**
   * تنسيق التاريخ والوقت
   * @param {string} isoString 
   * @returns {string}
   */
  formatDateTime(isoString) {
    if (!isoString) return 'غير محدد';
    try {
      const date = new Date(isoString);
      const formattedDate = date.toISOString().split('T')[0];
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      return `${formattedDate}  ${hours}:${minutes}`;
    } catch (e) {
      return isoString;
    }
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

console.log('[BackupUI] تم تحميل ملف واجهة المستند المستقلة للنسخ الاحتياطي بنجاح.');
