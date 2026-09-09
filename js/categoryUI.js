/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/categoryUI.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة واجهة المستخدم الخاصة بإدارة التصنيفات (Category UI - Phase 6).
 * تقتصر مسؤولية هذا الملف حصرياً على:
 * - عرض وإدارة التبويبات (تصنيفات الإيرادات / تصنيفات المصروفات).
 * - رسم جدول التصنيفات المعتمد للتبويب النشط.
 * - إظهار وإخفاء النوافذ المنبثقة (Modal) لإضافة وتعديل وحذف التصنيف.
 * - معالجة الأحداث والزرور بالواجهة وتمريرها إلى CategoryService.
 * - عرض التنبيهات والرسائل العربية.
 * 
 * القواعد المعمارية:
 * ------------------
 * يمنع منعاً باتاً كتابة أية استعلامات مباشرة لقاعدة البيانات داخل هذا الملف.
 * ============================================================================
 */

import { CategoryService } from './categoryService.js';
import { MESSAGES } from './messages.js';
import { UIManager } from './ui.js';
import { SessionManager } from './sessionManager.js';

export const CategoryUI = {
  // التبويب الحالي النشط ('income' أو 'expense')
  currentTab: 'income',
  // المعرف المعلق للحذف
  pendingDeleteId: null,

  /**
   * تهيئة عناصر الواجهة وربط المستمعات بالأحداث
   */
  init() {
    this.bindTabEvents();
    this.bindModalEvents();
    console.log('[CategoryUI] تم تهيئة وحدة واجهة المستخدم للتصنيفات بنجاح.');
  },

  /**
   * ربط الأحداث الخاصة بتبويبات التصنيفات (إيرادات / مصروفات)
   */
  bindTabEvents() {
    const tabButtons = document.querySelectorAll('.category-tab-btn');
    tabButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const selectedTab = e.currentTarget.getAttribute('data-tab');
        if (selectedTab && selectedTab !== this.currentTab) {
          this.currentTab = selectedTab;
          this.updateTabUI();
          this.renderView();
        }
      });
    });

    // زر إضافة تصنيف جديد
    const addBtn = document.getElementById('open-add-category-btn');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        this.openAddModal();
      });
    }
  },

  /**
   * ربط أحداث النوافذ المنبثقة (إضافة/تعديل وحذف)
   */
  bindModalEvents() {
    // نموذج الإضافة / التعديل
    const form = document.getElementById('category-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleFormSubmit();
      });
    }

    // زر إلغاء نموذج الإضافة/التعديل
    const cancelFormBtn = document.getElementById('cancel-category-btn');
    const closeFormBtn = document.getElementById('close-category-modal-btn');
    if (cancelFormBtn) cancelFormBtn.addEventListener('click', () => this.closeCategoryModal());
    if (closeFormBtn) closeFormBtn.addEventListener('click', () => this.closeCategoryModal());

    // زر تأكيد الحذف
    const confirmDeleteBtn = document.getElementById('confirm-category-delete-btn');
    if (confirmDeleteBtn) {
      confirmDeleteBtn.addEventListener('click', () => {
        this.executeDelete();
      });
    }

    // زر إلغاء الحذف
    const cancelDeleteBtn = document.getElementById('cancel-category-delete-btn');
    const closeDeleteBtn = document.getElementById('close-category-delete-modal-btn');
    if (cancelDeleteBtn) cancelDeleteBtn.addEventListener('click', () => this.closeDeleteModal());
    if (closeDeleteBtn) closeDeleteBtn.addEventListener('click', () => this.closeDeleteModal());
  },

  /**
   * تحديث شكل التبويبات بالواجهة (Active State)
   */
  updateTabUI() {
    const tabButtons = document.querySelectorAll('.category-tab-btn');
    tabButtons.forEach(btn => {
      const tab = btn.getAttribute('data-tab');
      if (tab === this.currentTab) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    // تحديث نص زر الإضافة ليكون معبراً
    const addBtnText = document.getElementById('add-category-btn-label');
    if (addBtnText) {
      addBtnText.textContent = this.currentTab === 'income' 
        ? 'إضافة تصنيف إيراد' 
        : 'إضافة تصنيف مصروف';
    }
  },

  /**
   * عرض واجهة جدول التصنيفات بحسب التبويب النشط
   */
  async renderView() {
    this.updateTabUI();
    const addBtn = document.getElementById('open-add-category-btn');
    if (addBtn) {
      addBtn.style.display = SessionManager.isReadOnly() ? 'none' : 'inline-flex';
    }

    const tableBody = document.getElementById('categories-table-body');
    const emptyState = document.getElementById('categories-empty-state');
    if (!tableBody) return;

    try {
      tableBody.innerHTML = `
        <tr>
          <td colspan="4" class="text-center p-4">
            <i class="fas fa-spinner fa-spin text-primary"></i> جاري تحميل التصنيفات...
          </td>
        </tr>
      `;

      const categories = await CategoryService.getCategoriesByType(this.currentTab);

      if (!categories || categories.length === 0) {
        tableBody.innerHTML = '';
        if (emptyState) emptyState.style.display = 'block';
        return;
      }

      if (emptyState) emptyState.style.display = 'none';

      const isReadOnly = SessionManager.isReadOnly();

      tableBody.innerHTML = categories.map(cat => {
        const formattedDate = this.formatDate(cat.createdAt);
        const descriptionText = cat.description ? this.escapeHtml(cat.description) : '<span class="text-muted">لا يوجد وصف</span>';

        const actionsHtml = isReadOnly
          ? '<span class="status-badge role-viewer">👁️ مشاهدة فقط</span>'
          : `
              <div class="actions-cell">
                <button type="button" class="btn-action btn-edit-category" data-id="${cat.id}" title="تعديل">
                  <i class="fas fa-edit"></i> تعديل
                </button>
                <button type="button" class="btn-action btn-delete btn-delete-category" data-id="${cat.id}" title="حذف">
                  <i class="fas fa-trash-alt"></i> حذف
                </button>
              </div>
            `;

        return `
          <tr>
            <td><strong>${this.escapeHtml(cat.name)}</strong></td>
            <td>${descriptionText}</td>
            <td>${formattedDate}</td>
            <td>${actionsHtml}</td>
          </tr>
        `;
      }).join('');

      // ربط أزرار التعديل والحذف في الصفوف
      if (!isReadOnly) {
        this.bindRowActionEvents();
      }

    } catch (error) {
      console.error('[CategoryUIError] خطأ أثناء عرض التصنيفات:', error);
      tableBody.innerHTML = `
        <tr>
          <td colspan="4" class="text-center text-danger p-4">
            حدث خطأ أثناء تحميل التصنيفات. يرجى المحاولة لاحقاً.
          </td>
        </tr>
      `;
    }
  },

  /**
   * ربط أحداث التعديل والحذف لصفوف الجدول
   */
  bindRowActionEvents() {
    const editButtons = document.querySelectorAll('.btn-edit-category');
    editButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        this.openEditModal(id);
      });
    });

    const deleteButtons = document.querySelectorAll('.btn-delete-category');
    deleteButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        this.askDeleteConfirmation(id);
      });
    });
  },

  /**
   * فتح نافذة إضافة تصنيف جديد
   */
  openAddModal() {
    if (SessionManager.isReadOnly()) {
      this.showToast('عفواً، لا تملك صلاحية الإضافة (حساب مشاهد فقط)', 'danger');
      return;
    }
    const modal = document.getElementById('category-modal');
    const modalTitle = document.getElementById('category-modal-title');
    const form = document.getElementById('category-form');
    const formAlert = document.getElementById('category-form-alert');

    if (!modal || !form) return;

    form.reset();
    document.getElementById('category-id').value = '';
    document.getElementById('category-type').value = this.currentTab;

    if (formAlert) {
      formAlert.style.display = 'none';
      formAlert.textContent = '';
    }

    if (modalTitle) {
      modalTitle.textContent = this.currentTab === 'income' 
        ? 'إضافة تصنيف إيراد جديد' 
        : 'إضافة تصنيف مصروف جديد';
    }

    modal.classList.add('show');
  },

  /**
   * فتح نافذة تعديل تصنيف موجود
   * @param {number|string} id 
   */
  async openEditModal(id) {
    if (SessionManager.isReadOnly()) {
      this.showToast('عفواً، لا تملك صلاحية التعديل (حساب مشاهد فقط)', 'danger');
      return;
    }
    const modal = document.getElementById('category-modal');
    const modalTitle = document.getElementById('category-modal-title');
    const formAlert = document.getElementById('category-form-alert');

    if (!modal) return;

    try {
      const cat = await CategoryService.getCategoryById(id);
      if (!cat) {
        this.showToast('التصنيف المراد تعديله غير موجود', 'danger');
        return;
      }

      document.getElementById('category-id').value = cat.id;
      document.getElementById('category-type').value = cat.type;
      document.getElementById('category-name').value = cat.name;
      document.getElementById('category-description').value = cat.description || '';

      if (formAlert) {
        formAlert.style.display = 'none';
        formAlert.textContent = '';
      }

      if (modalTitle) {
        modalTitle.textContent = `تعديل تصنيف: ${cat.name}`;
      }

      modal.classList.add('show');
    } catch (error) {
      console.error('[CategoryUIError] خطأ فتح نافذة التعديل:', error);
      this.showToast('فشل تحميل بيانات التصنيف', 'danger');
    }
  },

  /**
   * إغلاق نافذة نموذج التصنيف
   */
  closeCategoryModal() {
    const modal = document.getElementById('category-modal');
    if (modal) modal.classList.remove('show');
  },

  /**
   * معالجة حفظ/تعديل التصنيف
   */
  async handleFormSubmit() {
    if (SessionManager.isReadOnly()) {
      this.showToast('عفواً، لا تملك صلاحية حفظ أو تعديل التصنيفات (حساب مشاهد فقط)', 'danger');
      return;
    }
    const id = document.getElementById('category-id').value;
    const type = document.getElementById('category-type').value || this.currentTab;
    const name = document.getElementById('category-name').value;
    const description = document.getElementById('category-description').value;
    const formAlert = document.getElementById('category-form-alert');

    if (formAlert) formAlert.style.display = 'none';

    try {
      if (id) {
        // تعديل
        await CategoryService.updateCategory(id, { name, description });
        this.showToast(MESSAGES.CATEGORY_UPDATE_SUCCESS, 'success');
      } else {
        // إضافة
        await CategoryService.addCategory({ type, name, description });
        this.showToast(MESSAGES.CATEGORY_ADD_SUCCESS, 'success');
      }

      this.closeCategoryModal();
      this.renderView();

      // إعادة تحميل القوائم المنسدلة في شاشات الإيرادات والمصروفات
      if (document.getElementById('income-category')) {
        import('./incomeUI.js').then(m => m.IncomeUI.loadCategoriesDropdown()).catch(() => {});
      }
      if (document.getElementById('expense-category')) {
        import('./expenseUI.js').then(m => m.ExpenseUI.loadCategoriesDropdown()).catch(() => {});
      }

    } catch (error) {
      if (formAlert) {
        formAlert.textContent = error.message || MESSAGES.SYSTEM_ERROR;
        formAlert.style.display = 'block';
      } else {
        this.showToast(error.message || MESSAGES.SYSTEM_ERROR, 'danger');
      }
    }
  },

  /**
   * فتح نافذة تأكيد الحذف
   * @param {number|string} id 
   */
  async askDeleteConfirmation(id) {
    if (SessionManager.isReadOnly()) {
      this.showToast('عفواً، لا تملك صلاحية الحذف (حساب مشاهد فقط)', 'danger');
      return;
    }
    this.pendingDeleteId = id;
    const modal = document.getElementById('category-delete-modal');
    const confirmMessage = document.getElementById('category-delete-confirm-message');

    if (!modal) return;

    try {
      const cat = await CategoryService.getCategoryById(id);
      if (cat && confirmMessage) {
        confirmMessage.textContent = `هل أنت تأكد من رغبتك في حذف التصنيف ("${cat.name}")؟`;
      } else if (confirmMessage) {
        confirmMessage.textContent = MESSAGES.CATEGORY_DELETE_CONFIRM;
      }
      modal.classList.add('show');
    } catch (error) {
      console.error('[CategoryUIError] خطأ فتح نافذة حذف التصنيف:', error);
      this.showToast('فشل فتح نافذة التأكيد', 'danger');
    }
  },

  /**
   * إغلاق نافذة تأكيد الحذف
   */
  closeDeleteModal() {
    const modal = document.getElementById('category-delete-modal');
    if (modal) modal.classList.remove('show');
    this.pendingDeleteId = null;
  },

  /**
   * تنفيذ عملية الحذف بعد التأكيد
   */
  async executeDelete() {
    if (!this.pendingDeleteId) return;

    try {
      await CategoryService.deleteCategory(this.pendingDeleteId);
      this.closeDeleteModal();
      this.showToast(MESSAGES.CATEGORY_DELETE_SUCCESS, 'success');
      this.renderView();
    } catch (error) {
      // إغلاق نافذة الحذف وعرض رسالة الخطأ (مثل رسالة التصنيف مستخدم في عمليات مالية)
      this.closeDeleteModal();
      this.showToast(error.message || MESSAGES.SYSTEM_ERROR, 'danger');
    }
  },

  /**
   * تنسيق التاريخ للعرض العربي المميز (YYYY-MM-DD)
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
   * حماية المدخلات لمنع الثغرات XSS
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

console.log('[CategoryUI] تم تحميل ملف واجهة المستخدم المستقلة للتصنيفات بنجاح.');
