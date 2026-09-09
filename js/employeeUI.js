/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/employeeUI.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة إدارة واجهة شاشة الموظفين (Employee UI Manager).
 * - عرض وحذف وتعديل وإضافة الموظفين بدون أي صلاحيات أو حسابات دخول.
 * - إظهار كروت الإحصائيات للعهد والسلف الخاصة بالموظفين بالاعتماد على AdvanceEngine.
 * - التفاعل الكامل مع النماذج، الجداول، المودالات، والبحث.
 * ============================================================================
 */

import { EmployeeService } from './employeeService.js';
import { AdvanceEngine } from './engines/advanceEngine.js';
import { StorageManager } from './storage.js';
import { DB_CONSTANTS } from './constants.js';
import { MESSAGES } from './messages.js';
import { SessionManager } from './sessionManager.js';
import { UIManager } from './ui.js';
import { Utils } from './utils.js';

export const EmployeeUI = {
  currentEditId: null,
  pendingDeleteId: null,

  init() {
    this.bindEvents();
    console.log('[EmployeeUI] تم تهيئة الأحداث والواجهة لشاشة إدارة الموظفين.');
  },

  bindEvents() {
    // زر فتح نافذة إضافة موظف جديد
    const addBtn = document.getElementById('btn-add-employee');
    if (addBtn) {
      addBtn.addEventListener('click', () => this.openAddModal());
    }

    // إغلاق نموذج الموظف
    const closeBtn = document.getElementById('close-employee-modal-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.closeModal());
    }

    const cancelBtn = document.getElementById('cancel-employee-btn');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => this.closeModal());
    }

    // نموذج حفظ الموظف
    const form = document.getElementById('employee-form');
    if (form) {
      form.addEventListener('submit', (e) => this.handleFormSubmit(e));
    }

    // إغلاق مودال الحذف
    const closeDeleteBtn = document.getElementById('close-employee-delete-modal-btn');
    if (closeDeleteBtn) {
      closeDeleteBtn.addEventListener('click', () => this.closeDeleteModal());
    }

    const cancelDeleteBtn = document.getElementById('cancel-employee-delete-btn');
    if (cancelDeleteBtn) {
      cancelDeleteBtn.addEventListener('click', () => this.closeDeleteModal());
    }

    // تأكيد الحذف
    const confirmDeleteBtn = document.getElementById('confirm-employee-delete-btn');
    if (confirmDeleteBtn) {
      confirmDeleteBtn.addEventListener('click', () => this.executeDelete());
    }

    // حقل البحث
    const searchInput = document.getElementById('employee-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', () => this.renderView());
    }

    // أحداث أزرار التعديل والحذف في الجدول
    const tableBody = document.getElementById('employees-table-body');
    if (tableBody) {
      tableBody.addEventListener('click', (e) => {
        const editBtn = e.target.closest('.btn-edit-employee');
        if (editBtn) {
          const id = editBtn.getAttribute('data-id');
          this.openEditModal(id);
          return;
        }

        const deleteBtn = e.target.closest('.btn-delete-employee');
        if (deleteBtn) {
          const id = deleteBtn.getAttribute('data-id');
          this.openDeleteModal(id);
        }
      });
    }
  },

  async renderView() {
    const tableBody = document.getElementById('employees-table-body');
    if (!tableBody) return;

    try {
      const isReadOnly = SessionManager.isReadOnly();

      // جلب الموظفين والمصروفات والإيرادات لحساب العهد
      const employees = await EmployeeService.getAll();
      const expenses = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.EXPENSES);
      const incomes = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.INCOMES);

      // حقل البحث
      const searchInput = document.getElementById('employee-search-input');
      const query = (searchInput ? searchInput.value : '').trim().toLowerCase();

      const filtered = employees.filter(emp => {
        if (!query) return true;
        return (emp.name || '').toLowerCase().includes(query) ||
               (emp.phone || '').toLowerCase().includes(query) ||
               (emp.jobTitle || '').toLowerCase().includes(query) ||
               (emp.notes || '').toLowerCase().includes(query);
      });

      // الإحصائيات الكلية
      let grandTotalAdvances = 0;
      let grandTotalSettlements = 0;

      if (filtered.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="8" class="text-center text-muted" style="padding: 2rem;">لا يوجد موظفون مسجلون حالياً.</td></tr>`;
      } else {
        tableBody.innerHTML = filtered.map((emp, index) => {
          // جلب مصروفات الموظف (صرف عهدة) وإيرادات الموظف (تصفية عهدة)
          const empAdvances = expenses.filter(e => Number(e.employeeId) === Number(emp.id));
          const empSettlements = incomes.filter(i => Number(i.employeeId) === Number(emp.id));

          const { totalAdvances, totalSettlements, remainingBalance } = AdvanceEngine.calculateEmployeeAdvanceBalance(empAdvances, empSettlements);

          grandTotalAdvances += totalAdvances;
          grandTotalSettlements += totalSettlements;

          const balanceColor = remainingBalance > 0 ? '#dc2626' : (remainingBalance < 0 ? '#16a34a' : 'var(--text-muted)');

          return `
            <tr>
              <td style="text-align: center; font-weight: bold;">${index + 1}</td>
              <td style="font-weight: 700;">${Utils.escapeHtml(emp.name)}</td>
              <td style="text-align: center; font-weight: 600;">${Utils.escapeHtml(emp.phone || '—')}</td>
              <td style="text-align: center;">${Utils.escapeHtml(emp.jobTitle || '—')}</td>
              <td style="text-align: center; color: #dc2626; font-weight: bold;">${totalAdvances > 0 ? totalAdvances.toLocaleString('ar-EG', { minimumFractionDigits: 2 }) : '0.00'}</td>
              <td style="text-align: center; color: #16a34a; font-weight: bold;">${totalSettlements > 0 ? totalSettlements.toLocaleString('ar-EG', { minimumFractionDigits: 2 }) : '0.00'}</td>
              <td style="text-align: center; font-weight: bold; color: ${balanceColor};">${remainingBalance.toLocaleString('ar-EG', { minimumFractionDigits: 2 })}</td>
              <td style="text-align: center;">
                ${!isReadOnly ? `
                  <button type="button" class="btn-sm btn-edit-employee" data-id="${emp.id}" title="تعديل">✏️ تعديل</button>
                  <button type="button" class="btn-sm btn-danger btn-delete-employee" data-id="${emp.id}" title="حذف">🗑️ حذف</button>
                ` : '<span class="text-muted">عرض فقط</span>'}
              </td>
            </tr>
          `;
        }).join('');
      }

      // تحديث ملخص كروت الإحصائيات في شاشة الموظفين
      const totalCountElem = document.getElementById('emp-stat-total-count');
      const totalAdvancesElem = document.getElementById('emp-stat-total-advances');
      const totalSettlementsElem = document.getElementById('emp-stat-total-settlements');
      const totalBalanceElem = document.getElementById('emp-stat-total-balance');

      if (totalCountElem) totalCountElem.textContent = employees.length;
      if (totalAdvancesElem) totalAdvancesElem.textContent = grandTotalAdvances.toLocaleString('ar-EG', { minimumFractionDigits: 2 }) + ' ج.م';
      if (totalSettlementsElem) totalSettlementsElem.textContent = grandTotalSettlements.toLocaleString('ar-EG', { minimumFractionDigits: 2 }) + ' ج.م';
      if (totalBalanceElem) {
        const net = grandTotalAdvances - grandTotalSettlements;
        totalBalanceElem.textContent = net.toLocaleString('ar-EG', { minimumFractionDigits: 2 }) + ' ج.م';
      }

    } catch (e) {
      console.error('[EmployeeUI] خطأ أثناء عرض جدول الموظفين:', e);
    }
  },

  openAddModal() {
    this.currentEditId = null;
    const title = document.getElementById('employee-modal-title');
    if (title) title.textContent = 'إضافة موظف جديد';

    const form = document.getElementById('employee-form');
    if (form) form.reset();

    const idInput = document.getElementById('employee-id');
    if (idInput) idInput.value = '';

    this.clearAlert();
    const modal = document.getElementById('employee-modal');
    if (modal) {
      modal.classList.add('show');
      modal.style.display = 'flex';
    }
  },

  async openEditModal(id) {
    try {
      const emp = await EmployeeService.getById(id);
      if (!emp) return;

      this.currentEditId = Number(id);

      const title = document.getElementById('employee-modal-title');
      if (title) title.textContent = 'تعديل بيانات الموظف';

      const idInput = document.getElementById('employee-id');
      const nameInput = document.getElementById('employee-name');
      const phoneInput = document.getElementById('employee-phone');
      const jobInput = document.getElementById('employee-job-title');
      const notesInput = document.getElementById('employee-notes');

      if (idInput) idInput.value = emp.id;
      if (nameInput) nameInput.value = emp.name || '';
      if (phoneInput) phoneInput.value = emp.phone || '';
      if (jobInput) jobInput.value = emp.jobTitle || '';
      if (notesInput) notesInput.value = emp.notes || '';

      this.clearAlert();
      const modal = document.getElementById('employee-modal');
      if (modal) {
        modal.classList.add('show');
        modal.style.display = 'flex';
      }
    } catch (e) {
      console.error('[EmployeeUI] خطأ أثناء فتح مودال التعديل:', e);
    }
  },

  closeModal() {
    const modal = document.getElementById('employee-modal');
    if (modal) {
      modal.classList.remove('show');
      modal.style.display = '';
    }
    this.currentEditId = null;
  },

  async handleFormSubmit(e) {
    e.preventDefault();
    this.clearAlert();

    const nameInput = document.getElementById('employee-name');
    const phoneInput = document.getElementById('employee-phone');
    const jobInput = document.getElementById('employee-job-title');
    const notesInput = document.getElementById('employee-notes');

    const name = (nameInput ? nameInput.value : '').trim();
    const phone = (phoneInput ? phoneInput.value : '').trim();
    const jobTitle = (jobInput ? jobInput.value : '').trim();
    const notes = (notesInput ? notesInput.value : '').trim();

    if (!name) {
      this.showAlert(MESSAGES.EMPLOYEE_NAME_REQUIRED, 'danger');
      return;
    }

    try {
      if (this.currentEditId) {
        await EmployeeService.update(this.currentEditId, { name, phone, jobTitle, notes });
        UIManager.showToast(MESSAGES.EMPLOYEE_UPDATE_SUCCESS, 'success');
      } else {
        await EmployeeService.add({ name, phone, jobTitle, notes });
        UIManager.showToast(MESSAGES.EMPLOYEE_ADD_SUCCESS, 'success');
      }

      this.closeModal();
      await this.renderView();
    } catch (err) {
      this.showAlert(err.message || MESSAGES.SYSTEM_ERROR, 'danger');
    }
  },

  openDeleteModal(id) {
    this.pendingDeleteId = Number(id);
    const modal = document.getElementById('employee-delete-modal');
    if (modal) {
      modal.classList.add('show');
      modal.style.display = 'flex';
    }
  },

  closeDeleteModal() {
    const modal = document.getElementById('employee-delete-modal');
    if (modal) {
      modal.classList.remove('show');
      modal.style.display = '';
    }
    this.pendingDeleteId = null;
  },

  async executeDelete() {
    if (!this.pendingDeleteId) return;

    try {
      await EmployeeService.delete(this.pendingDeleteId);
      UIManager.showToast(MESSAGES.EMPLOYEE_DELETE_SUCCESS, 'success');
      this.closeDeleteModal();
      await this.renderView();
    } catch (err) {
      UIManager.showToast(err.message || MESSAGES.SYSTEM_ERROR, 'danger');
      this.closeDeleteModal();
    }
  },

  showAlert(msg, type = 'danger') {
    const alertBox = document.getElementById('employee-form-alert');
    if (alertBox) {
      alertBox.textContent = msg;
      alertBox.className = `alert-box alert-${type}`;
      alertBox.style.display = 'block';
    }
  },

  clearAlert() {
    const alertBox = document.getElementById('employee-form-alert');
    if (alertBox) {
      alertBox.textContent = '';
      alertBox.style.display = 'none';
    }
  }
};

console.log('[EmployeeUI] تم تحميل وحدة واجهة الموظفين بنجاح.');
