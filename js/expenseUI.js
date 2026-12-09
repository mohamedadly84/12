/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/expenseUI.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة إدارة واجهة المستخدم لشاشة المصروفات (Expense UI Manager - Phase 5).
 * يقتصر هذا الملف حصرياً على:
 * - عرض وإخفاء نموذج إضافة/تعديل المصروفات (Modal).
 * - تحميل وتحديث جدول المصروفات بحسب الترتيب (الأحدث أولاً).
 * - التحقق من صحة المدخلات وإظهار الرسائل العربية المناسبة المأخوذة من messages.js.
 * - إظهار نافذة التأكيد العربية قبل عملية الحذف.
 * - الاستماع للأحداث على أزرار التعديل والحذف والإضافة وإلغاء الأمر.
 * - تحديث بطاقات إحصائيات لوحة التحكم تلقائياً بعد كل عملية (إضافة/تعديل/حذف).
 * 
 * القواعد المعمارية:
 * ------------------
 * لا يحتوي هذا الملف على أي منطق خاص بقاعدة البيانات (كل عمليات البيانات تتم عبر expenseService.js).
 * ============================================================================
 */

import { MESSAGES } from './messages.js';
import { ExpenseService } from './expenseService.js';
import { CompanyService } from './companyService.js';
import { TafqeetService } from './tafqeetService.js';
import { DashboardManager } from './dashboard.js';
import { CategoryUI } from './categoryUI.js';
import { SessionManager } from './sessionManager.js';
import { CityAuthorityService } from './cityAuthorityService.js';
import { AreaService } from './areaService.js';
import { LandParcelService } from './landParcelService.js';
import { JobFileService } from './jobFileService.js';
import { ClientService } from './clientService.js';
import { EmployeeService } from './employeeService.js';
import { FinancialClosingService } from './financialClosingService.js';
import { ExecutiveDashboardUI } from './executiveDashboardUI.js';

export const ExpenseUI = {
  // متغير لحفظ معرف المصروف الجاري حذفه
  pendingDeleteId: null,

  /**
   * تهيئة أحداث واجهة شاشة المصروفات
   */
  init() {
    this.bindEvents();
    console.log('[ExpenseUI] تم تهيئة الأحداث والواجهة لشاشة إدارة المصروفات.');
  },

  /**
   * ربط المستمعين لأحداث الأزرار والنماذج
   */
  bindEvents() {
    // زر فتح نافذة إضافة مصروف جديد
    const addBtn = document.getElementById('open-add-expense-btn');
    if (addBtn) {
      addBtn.addEventListener('click', () => this.openAddModal());
    }

    // زر إغلاق نافذة النموذج
    const closeFormBtn = document.getElementById('close-expense-modal-btn');
    if (closeFormBtn) {
      closeFormBtn.addEventListener('click', () => this.closeModal());
    }

    // زر إلغاء النموذج
    const cancelFormBtn = document.getElementById('cancel-expense-btn');
    if (cancelFormBtn) {
      cancelFormBtn.addEventListener('click', () => this.closeModal());
    }

    // نموذج حفظ المصروف (إضافة أو تعديل)
    const expenseForm = document.getElementById('expense-form');
    if (expenseForm) {
      expenseForm.addEventListener('submit', (e) => this.handleFormSubmit(e));
    }

    // أحداث القوائم المنسدلة المتسلسلة لاختيار بيان الأعمال للمصروفات
    const citySelect = document.getElementById('expense-city-id');
    const areaSelect = document.getElementById('expense-area-id');
    const parcelSelect = document.getElementById('expense-parcel-id');
    const jobFileSelect = document.getElementById('expense-job-file-id');

    if (citySelect) {
      citySelect.addEventListener('change', async () => {
        await this.handleCityChange(citySelect.value);
      });
    }

    if (areaSelect) {
      areaSelect.addEventListener('change', async () => {
        await this.handleAreaChange(areaSelect.value);
      });
    }

    if (parcelSelect) {
      parcelSelect.addEventListener('change', async () => {
        await this.handleParcelChange(parcelSelect.value);
      });
    }

    if (jobFileSelect) {
      jobFileSelect.addEventListener('change', async () => {
        await this.handleJobFileChange(jobFileSelect.value);
      });
    }

    // أحداث نافذة تأكيد الحذف
    const confirmDeleteBtn = document.getElementById('confirm-expense-delete-btn');
    if (confirmDeleteBtn) {
      confirmDeleteBtn.addEventListener('click', () => this.executeDelete());
    }

    const cancelDeleteBtn = document.getElementById('cancel-expense-delete-btn');
    if (cancelDeleteBtn) {
      cancelDeleteBtn.addEventListener('click', () => this.closeDeleteModal());
    }

    const closeDeleteModalBtn = document.getElementById('close-expense-delete-modal-btn');
    if (closeDeleteModalBtn) {
      closeDeleteModalBtn.addEventListener('click', () => this.closeDeleteModal());
    }

    // زر إضافة تصنيف جديد سريعاً من داخل نموذج المصروف
    const quickAddCatBtn = document.getElementById('quick-add-expense-category-btn');
    if (quickAddCatBtn) {
      quickAddCatBtn.addEventListener('click', () => {
        if (CategoryUI) {
          CategoryUI.currentTab = 'expense';
          CategoryUI.openAddModal();
        }
      });
    }
  },

  /**
   * تحميل وتنظيف شاشة المصروفات ورسم الجدول
   */
  async renderView() {
    const addBtn = document.getElementById('open-add-expense-btn');
    if (addBtn) {
      addBtn.style.display = SessionManager.isReadOnly() ? 'none' : 'inline-flex';
    }
    await this.loadCategoriesDropdown();
    await this.renderExpensesTable();
  },

  /**
   * تحميل قائمة تصنيفات المصروفات داخل حقل الاختيار Select
   */
  async loadCategoriesDropdown() {
    const categorySelect = document.getElementById('expense-category');
    if (!categorySelect) return;

    categorySelect.innerHTML = '<option value="">-- اختر الفئة --</option>';

    try {
      const categories = await ExpenseService.getExpenseCategories();
      if (categories.length === 0) {
        this.showFormAlert(MESSAGES.NO_EXPENSE_CATEGORIES_AVAILABLE, 'warning');
        return;
      }

      categories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat.id;
        option.textContent = cat.name;
        categorySelect.appendChild(option);
      });
    } catch (err) {
      console.error('[ExpenseUI] خطأ أثناء تحميل تصنيفات المصروفات:', err);
    }
  },

  /**
   * معالجة تغيير جهاز المدينة لفلترة المناطق
   */
  async handleCityChange(cityId) {
    const areaSelect = document.getElementById('expense-area-id');
    const parcelSelect = document.getElementById('expense-parcel-id');
    const jobFileSelect = document.getElementById('expense-job-file-id');

    if (!areaSelect) return;

    if (!cityId) {
      areaSelect.innerHTML = '<option value="">-- اختر المنطقة --</option>';
      if (parcelSelect) parcelSelect.innerHTML = '<option value="">-- اختر القطعة --</option>';
      if (jobFileSelect) {
        const allJobs = await JobFileService.getAll();
        jobFileSelect.innerHTML = '<option value="">-- عام (بدون بيان أعمال) --</option>' +
          allJobs.map(j => `<option value="${j.id}">${j.fileNumber} - ${j.jobStatement}</option>`).join('');
      }
      this.hideJobPreview();
      return;
    }

    const areas = await AreaService.getByCityAuthority(cityId);
    areaSelect.innerHTML = '<option value="">-- اختر المنطقة --</option>' +
      areas.map(a => `<option value="${a.id}">${a.name}</option>`).join('');

    if (parcelSelect) parcelSelect.innerHTML = '<option value="">-- اختر القطعة --</option>';
    if (jobFileSelect) {
      const allJobs = await JobFileService.getAll();
      const cityJobs = allJobs.filter(j => Number(j.cityAuthorityId) === Number(cityId));
      jobFileSelect.innerHTML = '<option value="">-- عام (بدون بيان أعمال) --</option>' +
        cityJobs.map(j => `<option value="${j.id}">${j.fileNumber} - ${j.jobStatement}</option>`).join('');
    }
    this.hideJobPreview();
  },

  /**
   * معالجة تغيير المنطقة لفلترة قطع الأراضي
   */
  async handleAreaChange(areaId) {
    const parcelSelect = document.getElementById('expense-parcel-id');
    const jobFileSelect = document.getElementById('expense-job-file-id');

    if (!parcelSelect) return;

    if (!areaId) {
      parcelSelect.innerHTML = '<option value="">-- اختر القطعة --</option>';
      if (jobFileSelect) {
        const cityId = document.getElementById('expense-city-id')?.value;
        const allJobs = await JobFileService.getAll();
        const cityJobs = cityId ? allJobs.filter(j => Number(j.cityAuthorityId) === Number(cityId)) : allJobs;
        jobFileSelect.innerHTML = '<option value="">-- عام (بدون بيان أعمال) --</option>' +
          cityJobs.map(j => `<option value="${j.id}">${j.fileNumber} - ${j.jobStatement}</option>`).join('');
      }
      this.hideJobPreview();
      return;
    }

    const parcels = await LandParcelService.getByArea(areaId);
    parcelSelect.innerHTML = '<option value="">-- اختر القطعة --</option>' +
      parcels.map(p => `<option value="${p.id}">${p.parcelNumber}</option>`).join('');

    if (jobFileSelect) {
      const allJobs = await JobFileService.getAll();
      const areaJobs = allJobs.filter(j => Number(j.areaId) === Number(areaId));
      jobFileSelect.innerHTML = '<option value="">-- عام (بدون بيان أعمال) --</option>' +
        areaJobs.map(j => `<option value="${j.id}">${j.fileNumber} - ${j.jobStatement}</option>`).join('');
    }
    this.hideJobPreview();
  },

  /**
   * معالجة تغيير قطعة الأرض لفلترة بيانات الأعمال
   */
  async handleParcelChange(parcelId) {
    const jobFileSelect = document.getElementById('expense-job-file-id');
    if (!jobFileSelect) return;

    const allJobs = await JobFileService.getAll();
    if (!parcelId) {
      const areaId = document.getElementById('expense-area-id')?.value;
      const filteredJobs = areaId ? allJobs.filter(j => Number(j.areaId) === Number(areaId)) : allJobs;
      jobFileSelect.innerHTML = '<option value="">-- عام (بدون بيان أعمال) --</option>' +
        filteredJobs.map(j => `<option value="${j.id}">${j.fileNumber} - ${j.jobStatement}</option>`).join('');
      this.hideJobPreview();
      return;
    }

    const filteredJobs = allJobs.filter(j => Number(j.landParcelId) === Number(parcelId));

    jobFileSelect.innerHTML = '<option value="">-- عام (بدون بيان أعمال) --</option>' +
      filteredJobs.map(j => `<option value="${j.id}">${j.fileNumber} - ${j.jobStatement}</option>`).join('');

    this.hideJobPreview();
  },

  /**
   * معالجة اختيار بيان الأعمال وعرض بطاقة التفاصيل
   */
  async handleJobFileChange(jobFileId) {
    if (!jobFileId) {
      this.hideJobPreview();
      return;
    }

    const job = await JobFileService.getById(jobFileId);
    if (!job) {
      this.hideJobPreview();
      return;
    }

    const client = job.clientId ? await ClientService.getById(job.clientId) : null;

    const previewCard = document.getElementById('expense-job-preview-card');
    const clientSpan = document.getElementById('expense-job-preview-client');
    const phoneSpan = document.getElementById('expense-job-preview-phone');
    const statementSpan = document.getElementById('expense-job-preview-statement');

    if (clientSpan) clientSpan.textContent = client ? client.name : 'غير محدد';
    if (phoneSpan) phoneSpan.textContent = client ? (client.phone || 'غير مسجل') : 'غير مسجل';
    if (statementSpan) statementSpan.textContent = job.jobStatement || 'بدون بيان';

    if (previewCard) previewCard.style.display = 'block';
  },

  hideJobPreview() {
    const previewCard = document.getElementById('expense-job-preview-card');
    if (previewCard) previewCard.style.display = 'none';
  },

  /**
   * فتح نافذة إضافة مصروف جديد
   */
  async openAddModal() {
    if (SessionManager.isReadOnly()) {
      this.showToast('عفواً، لا تملك صلاحية الإضافة (حساب مشاهد فقط)', 'danger');
      return;
    }
    this.resetForm();
    
    // عنوان النافذة
    const modalTitle = document.getElementById('expense-modal-title');
    if (modalTitle) modalTitle.textContent = 'إضافة مصروف جديد';

    // توليد رقم العملية التلقائي
    const opNumInput = document.getElementById('expense-op-number');
    if (opNumInput) {
      const opNum = await ExpenseService.generateOperationNumber();
      opNumInput.value = opNum;
    }

    // ضبط تاريخ اليوم تلقائياً
    const dateInput = document.getElementById('expense-date');
    if (dateInput) {
      dateInput.value = new Date().toISOString().split('T')[0];
    }

    // تعبئة قائمة أجهزة المدن والموظفين
    await this.populateCityDropdown();
    await this.populateEmployeeDropdown();

    // إظهار النافذة المنبثقة
    const modal = document.getElementById('expense-modal');
    if (modal) modal.classList.add('show');
  },

  /**
   * تعبئة قائمة أجهزة المدن
   */
  async populateCityDropdown() {
    const citySelect = document.getElementById('expense-city-id');
    const areaSelect = document.getElementById('expense-area-id');
    const parcelSelect = document.getElementById('expense-parcel-id');
    const jobFileSelect = document.getElementById('expense-job-file-id');

    if (!citySelect) return;

    const cities = await CityAuthorityService.getAll();
    citySelect.innerHTML = '<option value="">-- اختر الجهاز --</option>' +
      cities.map(c => `<option value="${c.id}">${c.name}</option>`).join('');

    if (areaSelect) areaSelect.innerHTML = '<option value="">-- اختر المنطقة --</option>';
    if (parcelSelect) parcelSelect.innerHTML = '<option value="">-- اختر القطعة --</option>';

    if (jobFileSelect) {
      const allJobs = await JobFileService.getAll();
      jobFileSelect.innerHTML = '<option value="">-- عام (بدون بيان أعمال) --</option>' +
        allJobs.map(j => `<option value="${j.id}">${j.fileNumber} - ${j.jobStatement}</option>`).join('');
    }
    this.hideJobPreview();
  },

  /**
   * فتح نافذة تعديل مصروف موجود
   * @param {number|string} id 
   */
  async openEditModal(id) {
    if (SessionManager.isReadOnly()) {
      this.showToast('عفواً، لا تملك صلاحية التعديل (حساب مشاهد فقط)', 'danger');
      return;
    }
    try {
      const expense = await ExpenseService.getExpenseById(id);
      if (!expense) {
        this.showToast('لم يتم العثور على سجل المصروف المطلوب', 'danger');
        return;
      }

      this.resetForm();

      const modalTitle = document.getElementById('expense-modal-title');
      if (modalTitle) modalTitle.textContent = 'تعديل المصروف';

      document.getElementById('expense-id').value = expense.id;
      document.getElementById('expense-op-number').value = expense.operationNumber || '';
      document.getElementById('expense-date').value = expense.date || '';
      document.getElementById('expense-category').value = expense.categoryId || '';
      document.getElementById('expense-description').value = expense.description || '';
      document.getElementById('expense-amount').value = expense.amount || '';
      document.getElementById('expense-notes').value = expense.notes || '';

      // تحميل الهيكل الهرمي لبيان الأعمال وقائمة الموظفين
      await this.populateJobDropdownHierarchy(expense.jobFileId);
      await this.populateEmployeeDropdown(expense.employeeId);

      const modal = document.getElementById('expense-modal');
      if (modal) modal.classList.add('show');

    } catch (err) {
      console.error('[ExpenseUI] خطأ أثناء جلب بيانات التعديل:', err);
    }
  },

  /**
   * تعبئة الهيكل الهرمي لبيان الأعمال عند التعديل
   */
  async populateJobDropdownHierarchy(selectedJobFileId) {
    const citySelect = document.getElementById('expense-city-id');
    const areaSelect = document.getElementById('expense-area-id');
    const parcelSelect = document.getElementById('expense-parcel-id');
    const jobFileSelect = document.getElementById('expense-job-file-id');

    const cities = await CityAuthorityService.getAll();
    if (citySelect) {
      citySelect.innerHTML = '<option value="">-- اختر الجهاز --</option>' +
        cities.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    }

    if (!selectedJobFileId) {
      if (jobFileSelect) {
        const allJobs = await JobFileService.getAll();
        jobFileSelect.innerHTML = '<option value="">-- عام (بدون بيان أعمال) --</option>' +
          allJobs.map(j => `<option value="${j.id}">${j.fileNumber} - ${j.jobStatement}</option>`).join('');
        jobFileSelect.value = '';
      }
      return;
    }

    const job = await JobFileService.getById(selectedJobFileId);
    if (!job) return;

    if (citySelect) citySelect.value = job.cityAuthorityId || '';

    if (job.cityAuthorityId && areaSelect) {
      const areas = await AreaService.getByCityAuthority(job.cityAuthorityId);
      areaSelect.innerHTML = '<option value="">-- اختر المنطقة --</option>' +
        areas.map(a => `<option value="${a.id}">${a.name}</option>`).join('');
      areaSelect.value = job.areaId || '';
    }

    if (job.areaId && parcelSelect) {
      const parcels = await LandParcelService.getByArea(job.areaId);
      parcelSelect.innerHTML = '<option value="">-- اختر القطعة --</option>' +
        parcels.map(p => `<option value="${p.id}">${p.parcelNumber}</option>`).join('');
      parcelSelect.value = job.landParcelId || '';
    }

    if (job.landParcelId && jobFileSelect) {
      const allJobs = await JobFileService.getAll();
      const filteredJobs = allJobs.filter(j => Number(j.landParcelId) === Number(job.landParcelId));
      jobFileSelect.innerHTML = '<option value="">-- اختر بيان الأعمال --</option>' +
        filteredJobs.map(j => `<option value="${j.id}">${j.fileNumber} - ${j.jobStatement}</option>`).join('');
      jobFileSelect.value = job.id;
    }

    await this.handleJobFileChange(job.id);
  },

  /**
   * إغلاق نافذة إضافة/تعديل المصروف
   */
  closeModal() {
    const modal = document.getElementById('expense-modal');
    if (modal) modal.classList.remove('show');
    this.resetForm();
  },

  /**
   * تعبئة قائمة الموظفين (لصرف/تصفية العهد)
   */
  async populateEmployeeDropdown(selectedEmployeeId = null) {
    const empSelect = document.getElementById('expense-employee-id');
    if (!empSelect) return;

    try {
      const employees = await EmployeeService.getAll();
      empSelect.innerHTML = '<option value="">-- اختر الموظف (اختياري) --</option>' +
        employees.map(e => `<option value="${e.id}">${e.name}${e.jobTitle ? ` (${e.jobTitle})` : ''}</option>`).join('');

      if (selectedEmployeeId) {
        empSelect.value = selectedEmployeeId;
      }
    } catch (e) {
      console.error('[ExpenseUI] خطأ أثناء تعبئة قائمة الموظفين:', e);
    }
  },

  /**
   * إعادة تعيين نموذج المدخلات والرسائل
   */
  resetForm() {
    const form = document.getElementById('expense-form');
    if (form) form.reset();

    const idInput = document.getElementById('expense-id');
    if (idInput) idInput.value = '';

    this.hideJobPreview();
    this.hideFormAlert();
  },

  /**
   * معالجة حفظ النموذج (إضافة أو تعديل)
   * @param {Event} e 
   */
  async handleFormSubmit(e) {
    e.preventDefault();

    if (SessionManager.isReadOnly()) {
      this.showFormAlert('عفواً، لا تملك صلاحية حفظ أو تعديل البيانات (حساب مشاهد فقط)', 'danger');
      return;
    }

    const id = document.getElementById('expense-id').value;
    const jobFileId = document.getElementById('expense-job-file-id')?.value;
    const categoryId = document.getElementById('expense-category').value;
    const description = document.getElementById('expense-description').value;
    const amount = document.getElementById('expense-amount').value;
    const date = document.getElementById('expense-date').value;
    const employeeId = document.getElementById('expense-employee-id')?.value;
    const notes = document.getElementById('expense-notes').value;

    // --- التحقق من الحقول الإلزامية بحسب الشروط ---
    if (!categoryId) {
      this.showFormAlert(MESSAGES.CATEGORY_REQUIRED, 'danger');
      return;
    }

    if (!description || description.trim() === '') {
      this.showFormAlert(MESSAGES.DESCRIPTION_REQUIRED, 'danger');
      return;
    }

    if (!amount || amount.trim() === '') {
      this.showFormAlert(MESSAGES.AMOUNT_REQUIRED, 'danger');
      return;
    }

    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      this.showFormAlert(MESSAGES.AMOUNT_INVALID, 'danger');
      return;
    }

    const payload = {
      jobFileId,
      employeeId,
      categoryId,
      description,
      amount: numericAmount,
      date,
      notes
    };

    try {
      if (id) {
        // عملية تعديل
        await ExpenseService.updateExpense(id, payload);
        this.showToast(MESSAGES.EXPENSE_UPDATE_SUCCESS, 'success');
      } else {
        // عملية إضافة جديدة
        await ExpenseService.addExpense(payload);
        this.showToast(MESSAGES.EXPENSE_ADD_SUCCESS, 'success');
      }

      this.closeModal();
      await this.renderExpensesTable();
      await this.updateDashboardMetrics();

    } catch (err) {
      console.error('[ExpenseUI] خطأ أثناء حفظ المصروف:', err);
      this.showFormAlert(err.message || MESSAGES.SYSTEM_ERROR, 'danger');
    }
  },

  /**
   * عرض أسطر جدول المصروفات
   */
  async renderExpensesTable() {
    const tableBody = document.getElementById('expenses-table-body');
    const emptyBox = document.getElementById('expenses-empty-state');
    if (!tableBody) return;

    try {
      const expenses = await ExpenseService.getAllExpenses();

      if (expenses.length === 0) {
        tableBody.innerHTML = '';
        if (emptyBox) emptyBox.style.display = 'block';
        return;
      }

      if (emptyBox) emptyBox.style.display = 'none';

      let rowsHTML = '';
      const isReadOnly = SessionManager.isReadOnly();

      for (const exp of expenses) {
        const formattedAmount = DashboardManager.formatCurrency(exp.amount);
        const closingCheck = await FinancialClosingService.isDateClosed(exp.date);
        const isLocked = closingCheck.isClosed;

        const lockedBadge = isLocked 
          ? `<span class="badge" style="background:#ef4444; color:white; font-size:0.75rem; padding:2px 6px; border-radius:4px; margin-right:4px;">🔒 مُقفل</span>`
          : '';

        const actionsHtml = `
          <button type="button" class="btn-action btn-voucher" data-id="${exp.id}" style="background-color: #dc2626; color: white;">
            📄 إذن صرف
          </button>
          ${isReadOnly ? '<span class="status-badge role-viewer">👁️ مشاهدة</span>' : (isLocked ? `
            <button type="button" class="btn-action" disabled style="opacity: 0.5; cursor: not-allowed;" title="الفترة مغلقة">
              🔒 مُقفل
            </button>
          ` : `
            <button type="button" class="btn-action btn-edit" data-id="${exp.id}">
              ✏️ تعديل
            </button>
            <button type="button" class="btn-action btn-delete" data-id="${exp.id}">
              🗑️ حذف
            </button>
          `)}
        `;

        rowsHTML += `
          <tr ${isLocked ? 'style="background-color: rgba(239, 68, 68, 0.04);"' : ''}>
            <td><span class="badge-op-number badge-op-expense">${this.escapeHTML(exp.operationNumber)}</span> ${lockedBadge}</td>
            <td><span class="badge-category" style="background-color: #fef2f2; color: #991b1b; font-weight: bold;">${this.escapeHTML(exp.jobFileNumber)}</span></td>
            <td>${this.escapeHTML(exp.date || '')}</td>
            <td><span class="badge-category">${this.escapeHTML(exp.categoryName || '')}</span></td>
            <td>
              <strong>${this.escapeHTML(exp.description || '')}</strong>
              ${exp.clientName ? `<br><small style="color: var(--text-muted);">👤 ${this.escapeHTML(exp.clientName)} (${this.escapeHTML(exp.cityAuthorityName)})</small>` : ''}
            </td>
            <td><span class="amount-expense">${formattedAmount}</span></td>
            <td>${this.escapeHTML(exp.notes || '-')}</td>
            <td class="actions-cell">${actionsHtml}</td>
          </tr>
        `;
      }

      tableBody.innerHTML = rowsHTML;

      // ربط أزرار الإجراءات
      tableBody.querySelectorAll('.btn-voucher').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const id = e.currentTarget.getAttribute('data-id');
          this.openVoucherModal(id);
        });
      });

      tableBody.querySelectorAll('.btn-edit').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const id = e.currentTarget.getAttribute('data-id');
          this.openEditModal(id);
        });
      });

      tableBody.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const id = e.currentTarget.getAttribute('data-id');
          this.askDeleteConfirmation(id);
        });
      });

    } catch (err) {
      console.error('[ExpenseUI] خطأ أثناء رسم جدول المصروفات:', err);
    }
  },

  /**
   * فتح نافذة معاينة وطباعة إذن الصرف
   */
  async openVoucherModal(id) {
    try {
      const expenses = await ExpenseService.getAllExpenses();
      const exp = expenses.find(e => Number(e.id) === Number(id));
      if (!exp) {
        this.showToast('سجل المصروف غير موجود', 'danger');
        return;
      }

      // تحديث بيانات شركة المعاينة
      const companyInfo = await CompanyService.getCompanyInfo();
      const compNameEl = document.getElementById('voucher-company-name');
      const compLogoEl = document.getElementById('voucher-company-logo');

      if (compNameEl) compNameEl.textContent = companyInfo.name || 'برنامج إدارة الخزينة';
      if (compLogoEl) {
        if (companyInfo.logo) {
          compLogoEl.src = companyInfo.logo;
          compLogoEl.style.display = 'block';
        } else {
          compLogoEl.src = '';
          compLogoEl.style.display = 'none';
        }
      }

      document.getElementById('voucher-type-label').textContent = 'إذن صرف مصروف (Payment Voucher)';
      document.getElementById('voucher-header-title').textContent = 'إذن صرف مالي جديد';
      document.getElementById('voucher-op-number').textContent = exp.operationNumber;
      document.getElementById('voucher-date').textContent = exp.date || '-';
      let jobStatement = exp.jobStatement;
      let jobFileNumber = exp.jobFileNumber;
      let clientName = exp.clientName;
      let clientPhone = exp.clientPhone;
      let cityAuthorityName = exp.cityAuthorityName;
      let areaName = exp.areaName;
      let parcelNumber = exp.parcelNumber;

      if (exp.jobFileId && (!jobStatement || jobStatement === 'بدون بيان' || jobStatement === 'مصروف عام')) {
        try {
          const directJob = await JobFileService.getById(exp.jobFileId);
          if (directJob) {
            jobFileNumber = directJob.fileNumber || jobFileNumber;
            jobStatement = directJob.jobStatement || directJob.statement || jobStatement;
            if (directJob.clientId && (!clientName || clientName === '-' || clientName === 'غير مسجل')) {
              const directClient = await ClientService.getById(directJob.clientId);
              if (directClient) {
                clientName = directClient.name || clientName;
                clientPhone = directClient.phone || clientPhone;
              }
            }
          }
        } catch (err) {}
      }

      document.getElementById('voucher-job-file').textContent = jobFileNumber || '-';
      document.getElementById('voucher-category').textContent = exp.categoryName || '-';

      document.getElementById('voucher-city').textContent = cityAuthorityName || '-';
      document.getElementById('voucher-area').textContent = areaName || '-';
      document.getElementById('voucher-parcel').textContent = parcelNumber || '-';
      document.getElementById('voucher-client-name').textContent = clientName || 'غير مسجل';
      document.getElementById('voucher-client-phone').textContent = clientPhone || 'غير مسجل';
      document.getElementById('voucher-job-statement').textContent = jobStatement || 'بدون بيان';

      document.getElementById('voucher-description').textContent = exp.description;
      document.getElementById('voucher-amount').textContent = DashboardManager.formatCurrency(exp.amount);
      const amountWordsEl = document.getElementById('voucher-amount-words');
      if (amountWordsEl) {
        amountWordsEl.textContent = TafqeetService.tafqeet(exp.amount);
      }
      document.getElementById('voucher-notes').textContent = exp.notes || 'لا توجد ملاحظات';

      const modal = document.getElementById('voucher-modal');
      if (modal) modal.classList.add('show');
    } catch (e) {
      console.error('[ExpenseUI] خطأ أثناء فتح إذن الصرف:', e);
    }
  },

  /**
   * طلب تأكيد الحذف وتجهيز المعرف
   * @param {number|string} id 
   */
  askDeleteConfirmation(id) {
    if (SessionManager.isReadOnly()) {
      this.showToast('عفواً، لا تملك صلاحية الحذف (حساب مشاهد فقط)', 'danger');
      return;
    }
    this.pendingDeleteId = id;
    const deleteModal = document.getElementById('expense-delete-modal');
    const confirmMessage = document.getElementById('expense-delete-confirm-message');

    if (confirmMessage) {
      confirmMessage.textContent = MESSAGES.EXPENSE_DELETE_CONFIRM;
    }

    if (deleteModal) {
      deleteModal.classList.add('show');
    }
  },

  /**
   * تنفيذ عملية الحذف بعد تأكيد المستخدم
   */
  async executeDelete() {
    if (!this.pendingDeleteId) return;

    try {
      await ExpenseService.deleteExpense(this.pendingDeleteId);
      this.showToast(MESSAGES.EXPENSE_DELETE_SUCCESS, 'success');
      this.closeDeleteModal();
      await this.renderExpensesTable();
      await this.updateDashboardMetrics();
    } catch (err) {
      console.error('[ExpenseUI] خطأ أثناء الحذف:', err);
      this.showToast(MESSAGES.SYSTEM_ERROR, 'danger');
    } finally {
      this.pendingDeleteId = null;
    }
  },

  /**
   * إغلاق نافذة تأكيد الحذف
   */
  closeDeleteModal() {
    const deleteModal = document.getElementById('expense-delete-modal');
    if (deleteModal) {
      deleteModal.classList.remove('show');
    }
    this.pendingDeleteId = null;
  },

  /**
   * تحديث بطاقات إحصائيات لوحة التحكم بالقيم الجديدة (إجمالي المصروفات، الرصيد، عدد العمليات)
   */
  async updateDashboardMetrics() {
    try {
      await DashboardManager.loadSummaryData();
      const incomeEl = document.getElementById('dash-income');
      const expenseEl = document.getElementById('dash-expenses');
      const balanceEl = document.getElementById('dash-balance');
      const transEl = document.getElementById('dash-transactions');

      const data = DashboardManager.getSummaryData();
      if (incomeEl) incomeEl.textContent = DashboardManager.formatCurrency(data.totalIncome);
      if (expenseEl) expenseEl.textContent = DashboardManager.formatCurrency(data.totalExpenses);
      if (balanceEl) balanceEl.textContent = DashboardManager.formatCurrency(data.currentBalance);
      if (transEl) transEl.textContent = data.totalTransactions.toString();

      if (ExecutiveDashboardUI && typeof ExecutiveDashboardUI.refreshDashboard === 'function') {
        await ExecutiveDashboardUI.refreshDashboard();
      }
    } catch (e) {
      console.error('[ExpenseUI] خطأ أثناء تحديث إحصائيات لوحة التحكم:', e);
    }
  },

  /**
   * عرض رسالة تنبيه داخل النموذج
   * @param {string} msg 
   * @param {string} type 
   */
  showFormAlert(msg, type = 'danger') {
    const box = document.getElementById('expense-form-alert');
    if (box) {
      box.textContent = msg;
      box.className = `alert-box alert-${type} show`;
    }
  },

  /**
   * إخفاء صندوق التنبيهات بالنموذج
   */
  hideFormAlert() {
    const box = document.getElementById('expense-form-alert');
    if (box) {
      box.className = 'alert-box';
      box.textContent = '';
    }
  },

  /**
   * عرض إشعار عائم تنبيهي
   * @param {string} message 
   * @param {string} type 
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
   * حماية وتحصين النصوص لتفادي ثغرات XSS
   * @param {string} str 
   * @returns {string}
   */
  escapeHTML(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
};

console.log('[ExpenseUI] تم تحميل وحدة الواجهة الخاصة بإدارة المصروفات (Phase 5) بنجاح.');
