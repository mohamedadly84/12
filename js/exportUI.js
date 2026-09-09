/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/exportUI.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة واجهة المستخدم الخاصة بالطباعة والمعاينة والتصدير (Export UI - Phase 10).
 * تقتصر مسؤولية هذا الملف حصرياً على:
 * - ربط أزرار التصدير والطباعة لشاشة كشف الحساب وشاشة التقارير.
 * - فتح وإدارة نافذة "معاينة قبل الطباعة" (Print Preview).
 * - التحقق من وجود بيانات للتصدير وإظهار التنبيه العربي "لا توجد بيانات للتصدير."
 *   عند عدم وجود أية سجلات.
 * - استدعاء خدمات statementService و reportService فقط دون إعادة حساب أو تكرار
 *   أي منطق برمجي، ثم إرسال المخرجات إلى ExportService.
 * 
 * القواعد المعمارية:
 * ------------------
 * يمنع منعاً باتاً كتابة أية استعلامات مباشرة لقاعدة البيانات داخل هذا الملف.
 * ============================================================================
 */

import { StatementService } from './statementService.js';
import { ReportService } from './reportService.js';
import { ExportService } from './exportService.js';
import { CompanyService } from './companyService.js';
import { MESSAGES } from './messages.js';
import { UIManager } from './ui.js';

export const ExportUI = {
  // تخزين مؤقت للتقرير الحالي المعروض في نافذة المعاينة
  currentActivePayload: null,

  /**
   * تهيئة الأحداث والمستمعات الخاصة بالتصدير والطباعة
   */
  init() {
    this.bindStatementExportEvents();
    this.bindReportExportEvents();
    this.bindPreviewModalEvents();
    console.log('[ExportUI] تم تهيئة واجهة التصدير والطباعة بنجاح.');
  },

  /**
   * ربط أزرار كشف الحساب
   */
  bindStatementExportEvents() {
    // 1. معاينة الطباعة
    const previewBtn = document.getElementById('statement-preview-btn');
    if (previewBtn) {
      previewBtn.addEventListener('click', () => {
        this.handleStatementExport('preview');
      });
    }

    // 2. طباعة
    const printBtn = document.getElementById('statement-print-btn');
    if (printBtn) {
      printBtn.addEventListener('click', () => {
        this.handleStatementExport('print');
      });
    }

    // 3. تصدير PDF
    const pdfBtn = document.getElementById('statement-pdf-btn');
    if (pdfBtn) {
      pdfBtn.addEventListener('click', () => {
        this.handleStatementExport('pdf');
      });
    }

    // 4. تصدير Excel
    const excelBtn = document.getElementById('statement-excel-btn');
    if (excelBtn) {
      excelBtn.addEventListener('click', () => {
        this.handleStatementExport('excel');
      });
    }
  },

  /**
   * ربط أزرار التقارير
   */
  bindReportExportEvents() {
    // 1. معاينة الطباعة
    const previewBtn = document.getElementById('report-preview-btn');
    if (previewBtn) {
      previewBtn.addEventListener('click', () => {
        this.handleReportExport('preview');
      });
    }

    // 2. طباعة
    const printBtn = document.getElementById('report-print-btn');
    if (printBtn) {
      printBtn.addEventListener('click', () => {
        this.handleReportExport('print');
      });
    }

    // 3. تصدير PDF
    const pdfBtn = document.getElementById('report-pdf-btn');
    if (pdfBtn) {
      pdfBtn.addEventListener('click', () => {
        this.handleReportExport('pdf');
      });
    }

    // 4. تصدير Excel
    const excelBtn = document.getElementById('report-excel-btn');
    if (excelBtn) {
      excelBtn.addEventListener('click', () => {
        this.handleReportExport('excel');
      });
    }
  },

  /**
   * ربط أحداث نافذة المعاينة قبل الطباعة
   */
  bindPreviewModalEvents() {
    const closeModalBtn = document.getElementById('close-print-preview-modal-btn');
    const cancelModalBtn = document.getElementById('cancel-print-preview-btn');

    if (closeModalBtn) {
      closeModalBtn.addEventListener('click', () => this.hidePreviewModal());
    }

    if (cancelModalBtn) {
      cancelModalBtn.addEventListener('click', () => this.hidePreviewModal());
    }

    // زر الطباعة من داخل المعاينة
    const modalPrintBtn = document.getElementById('preview-modal-print-btn');
    if (modalPrintBtn) {
      modalPrintBtn.addEventListener('click', () => {
        this.printIframePreview();
      });
    }

    // زر PDF من داخل المعاينة
    const modalPdfBtn = document.getElementById('preview-modal-pdf-btn');
    if (modalPdfBtn) {
      modalPdfBtn.addEventListener('click', async () => {
        if (this.currentActivePayload) {
          try {
            await ExportService.exportToPdf(this.currentActivePayload);
            this.showToast(MESSAGES.EXPORT_SUCCESS, 'success');
          } catch (e) {
            this.showToast(e.message || MESSAGES.SYSTEM_ERROR, 'danger');
          }
        }
      });
    }

    // زر Excel من داخل المعاينة
    const modalExcelBtn = document.getElementById('preview-modal-excel-btn');
    if (modalExcelBtn) {
      modalExcelBtn.addEventListener('click', () => {
        if (this.currentActivePayload) {
          try {
            ExportService.exportToExcel(this.currentActivePayload);
            this.showToast(MESSAGES.EXPORT_SUCCESS, 'success');
          } catch (e) {
            this.showToast(e.message || MESSAGES.SYSTEM_ERROR, 'danger');
          }
        }
      });
    }
  },

  /**
   * معالجة تصدير / طباعة كشف الحساب
   * @param {string} action - 'preview' | 'print' | 'pdf' | 'excel'
   */
  async handleStatementExport(action) {
    const fromDate = document.getElementById('statement-from-date')?.value || '';
    const toDate = document.getElementById('statement-to-date')?.value || '';
    const type = document.getElementById('statement-type-filter')?.value || 'all';
    const categoryId = document.getElementById('statement-category-filter')?.value || 'all';

    try {
      // جلب البيانات حصرياً من statementService دون تكرار أي منطق
      const statementResult = await StatementService.getStatement({
        fromDate,
        toDate,
        type,
        categoryId
      });

      const { items, summary } = statementResult;

      // الفحص: إذا لم توجد بيانات للتصدير
      if (!items || items.length === 0) {
        this.showToast(MESSAGES.NO_EXPORT_DATA, 'warning');
        return;
      }

      // تجهيز الفترة الزمنية بالنص العربي
      let periodText = 'الكل';
      if (fromDate && toDate) {
        periodText = `من ${fromDate} إلى ${toDate}`;
      } else if (fromDate) {
        periodText = `منذ ${fromDate}`;
      } else if (toDate) {
        periodText = `حتى ${toDate}`;
      }

      // تعريف أعمدة كشف الحساب
      const columns = [
        { key: 'date', label: 'التاريخ', type: 'date', align: 'center' },
        { key: 'operationNumber', label: 'رقم العملية', align: 'center' },
        { key: 'typeLabel', label: 'نوع العملية', align: 'center' },
        { key: 'categoryName', label: 'الفئة', align: 'right' },
        { key: 'description', label: 'البيان', align: 'right' },
        { key: 'incomeAmount', label: 'الوارد', type: 'currency', align: 'left', colorClass: 'text-income' },
        { key: 'expenseAmount', label: 'المنصرف', type: 'currency', align: 'left', colorClass: 'text-expense' },
        { key: 'runningBalance', label: 'الرصيد التراكمي', type: 'currency', align: 'left' },
        { key: 'notes', label: 'الملاحظات', align: 'right' }
      ];

      const payload = {
        title: 'كشف الحساب',
        periodText,
        columns,
        items,
        summary,
        filename: `Treasury_Statement_${new Date().toISOString().split('T')[0]}.xlsx`
      };

      this.executeAction(action, payload);

    } catch (error) {
      console.error('[ExportUIError] خطأ تصدير كشف الحساب:', error);
      this.showToast(error.message || MESSAGES.SYSTEM_ERROR, 'danger');
    }
  },

  /**
   * معالجة تصدير / طباعة التقارير المالية
   * @param {string} action - 'preview' | 'print' | 'pdf' | 'excel'
   */
  async handleReportExport(action) {
    const fromDate = document.getElementById('report-from-date')?.value || '';
    const toDate = document.getElementById('report-to-date')?.value || '';
    const reportType = document.getElementById('report-type-filter')?.value || 'income';
    const categoryId = document.getElementById('report-category-filter')?.value || 'all';

    try {
      // جلب البيانات حصرياً من reportService دون تكرار أي منطق
      const reportResult = await ReportService.generateReport({
        fromDate,
        toDate,
        reportType,
        categoryId
      });

      const { items, summary, selectedCategoryInfo } = reportResult;

      // الفحص: إذا لم توجد بيانات للتصدير
      if (!items || items.length === 0) {
        this.showToast(MESSAGES.NO_EXPORT_DATA, 'warning');
        return;
      }

      // تحديد عنوان التقرير العربي
      let title = 'التقرير المالي';
      if (reportType === 'income') title = 'تقرير الإيرادات';
      else if (reportType === 'expense') title = 'تقرير المصروفات';
      else if (reportType === 'general') title = 'التقرير المالي العام';
      else if (reportType === 'category') {
        const catName = selectedCategoryInfo ? selectedCategoryInfo.name : 'جميع التصنيفات';
        title = `تقرير تصنيف - ${catName}`;
      }

      // تجهيز نص الفترة الزمنية
      let periodText = 'الكل';
      if (fromDate && toDate) {
        periodText = `من ${fromDate} إلى ${toDate}`;
      } else if (fromDate) {
        periodText = `منذ ${fromDate}`;
      } else if (toDate) {
        periodText = `حتى ${toDate}`;
      }

      // تجهيز الأعمدة المناسبة لنوع التقرير
      let columns = [];
      if (reportType === 'income' || reportType === 'expense') {
        const amountColor = reportType === 'income' ? 'text-income' : 'text-expense';
        columns = [
          { key: 'date', label: 'التاريخ', type: 'date', align: 'center' },
          { key: 'operationNumber', label: 'رقم العملية', align: 'center' },
          { key: 'categoryName', label: 'التصنيف', align: 'right' },
          { key: 'description', label: 'البيان', align: 'right' },
          { key: 'amount', label: 'المبلغ (ج.م)', type: 'currency', align: 'left', colorClass: amountColor },
          { key: 'notes', label: 'الملاحظات', align: 'right' }
        ];
      } else {
        columns = [
          { key: 'date', label: 'التاريخ', type: 'date', align: 'center' },
          { key: 'operationNumber', label: 'رقم العملية', align: 'center' },
          { key: 'typeLabel', label: 'النوع', align: 'center' },
          { key: 'categoryName', label: 'التصنيف', align: 'right' },
          { key: 'description', label: 'البيان', align: 'right' },
          { key: 'incomeAmount', label: 'الوارد', type: 'currency', align: 'left', colorClass: 'text-income' },
          { key: 'expenseAmount', label: 'المنصرف', type: 'currency', align: 'left', colorClass: 'text-expense' },
          { key: 'notes', label: 'الملاحظات', align: 'right' }
        ];
      }

      const payload = {
        title,
        periodText,
        columns,
        items,
        summary,
        filename: `Treasury_Report_${new Date().toISOString().split('T')[0]}.xlsx`
      };

      this.executeAction(action, payload);

    } catch (error) {
      console.error('[ExportUIError] خطأ تصدير التقرير:', error);
      this.showToast(error.message || MESSAGES.SYSTEM_ERROR, 'danger');
    }
  },

  /**
   * معالجة تصدير / طباعة الملخص المالي لبيان الأعمال
   * @param {string} action - 'preview' | 'print' | 'pdf' | 'excel'
   * @param {Object} data 
   */
  async handleJobSummaryExport(action, data) {
    if (!data || !data.job) {
      this.showToast('لا توجد بيانات ملخص متاحة للتصدير', 'warning');
      return;
    }

    try {
      const htmlContent = ExportService.generateJobSummaryPrintHTML(data);

      const payload = {
        title: `الملخص المالي لبيان الأعمال - ملف رقم ${data.job.fileNumber || ''}`,
        customHTML: htmlContent,
        isJobSummary: true,
        jobSummaryData: data,
        items: data.combinedTx || [],
        filename: `JobSummary_File_${data.job.fileNumber || data.job.id}_${new Date().toISOString().split('T')[0]}.xlsx`
      };

      this.executeAction(action, payload);
    } catch (error) {
      console.error('[ExportUIError] خطأ تصدير الملخص المالي لبيان الأعمال:', error);
      this.showToast(error.message || MESSAGES.SYSTEM_ERROR, 'danger');
    }
  },

  /**
   * تنفيذ الإجراء المختار
   * @param {string} action 
   * @param {Object} payload 
   */
  async executeAction(action, payload) {
    try {
      const companyInfo = await CompanyService.getCompanyInfo();
      payload.companyInfo = companyInfo;

      if (payload.isJobSummary && payload.jobSummaryData) {
        payload.customHTML = ExportService.generateJobSummaryPrintHTML({
          ...payload.jobSummaryData,
          companyInfo
        });
      }
    } catch (e) {
      console.warn('[ExportUI] تعذر جلب بيانات الشركة للطباعة:', e);
    }

    this.currentActivePayload = payload;

    if (action === 'preview') {
      this.showPreviewModal(payload);
    } else if (action === 'print') {
      this.directPrintHTML(payload);
    } else if (action === 'excel') {
      ExportService.exportToExcel(payload);
      this.showToast(MESSAGES.EXPORT_SUCCESS, 'success');
    } else if (action === 'pdf') {
      await ExportService.exportToPdf(payload);
      this.showToast(MESSAGES.EXPORT_SUCCESS, 'success');
    }
  },

  /**
   * إظهار نافذة المعاينة قبل الطباعة
   * @param {Object} payload 
   */
  showPreviewModal(payload) {
    const modal = document.getElementById('print-preview-modal');
    const iframe = document.getElementById('print-preview-iframe');
    const excelBtn = document.getElementById('preview-modal-excel-btn');

    if (!modal || !iframe) return;

    // إخفاء زر التصدير لـ Excel عند عرض ملخص بيان الأعمال
    if (excelBtn) {
      if (payload && payload.isJobSummary) {
        excelBtn.style.display = 'none';
      } else {
        excelBtn.style.display = 'inline-flex';
      }
    }

    // توليد كود الـ HTML وتضمينه داخل الـ iframe
    const htmlContent = payload.customHTML || ExportService.generatePrintHTML(payload);

    try {
      const doc = iframe.contentDocument || iframe.contentWindow.document;
      doc.open();
      doc.write(htmlContent);
      doc.close();
    } catch (e) {
      iframe.srcdoc = htmlContent;
    }

    modal.classList.add('show', 'active', 'active-modal');
  },

  /**
   * إخفاء نافذة المعاينة
   */
  hidePreviewModal() {
    const modal = document.getElementById('print-preview-modal');
    if (modal) {
      modal.classList.remove('show', 'active', 'active-modal');
    }
  },

  /**
   * الطباعة المباشرة لقالب HTML عبر فتح نافذة مخصصة أو استخدام iframe مرسوم بأبعاد حقيقية
   * @param {Object} payload 
   */
  directPrintHTML(payload) {
    const htmlContent = payload.customHTML || ExportService.generatePrintHTML(payload);

    // 1. محاولة فتح نافذة طباعة مخصصة
    const printWin = window.open('', '_blank', 'width=900,height=800,scrollbars=yes');
    if (printWin) {
      printWin.document.open();
      printWin.document.write(htmlContent);
      printWin.document.close();
      printWin.focus();
      setTimeout(() => {
        try {
          printWin.print();
        } catch (e) {
          console.error('[PrintWinError]', e);
        }
      }, 400);
      return;
    }

    // 2. في حالة حظر النوافذ المنبثقة، استخدام iframe مخفي مرسوم بأبعاد حقيقية (800px)
    let printFrame = document.getElementById('app-direct-print-frame');
    if (!printFrame) {
      printFrame = document.createElement('iframe');
      printFrame.id = 'app-direct-print-frame';
      printFrame.style.position = 'fixed';
      printFrame.style.top = '0';
      printFrame.style.left = '0';
      printFrame.style.width = '800px';
      printFrame.style.height = '1100px';
      printFrame.style.opacity = '0';
      printFrame.style.pointerEvents = 'none';
      printFrame.style.zIndex = '-9999';
      document.body.appendChild(printFrame);
    }

    const frameDoc = printFrame.contentWindow.document;
    frameDoc.open();
    frameDoc.write(htmlContent);
    frameDoc.close();

    setTimeout(() => {
      try {
        printFrame.contentWindow.focus();
        printFrame.contentWindow.print();
      } catch (err) {
        console.error('[PrintUIError] خطأ في الطباعة المباشرة:', err);
      }
    }, 400);
  },

  /**
   * طباعة الـ iframe المفتوح في نافذة المعاينة
   */
  printIframePreview() {
    if (this.currentActivePayload) {
      this.directPrintHTML(this.currentActivePayload);
    } else {
      const iframe = document.getElementById('print-preview-iframe');
      if (iframe && iframe.contentWindow) {
        try {
          iframe.contentWindow.focus();
          iframe.contentWindow.print();
        } catch (err) {
          console.error('[PrintUIError] خطأ طباعة المعاينة:', err);
        }
      }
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

console.log('[ExportUI] تم تحميل ملف واجهة المخرجات والطباعة بنجاح.');
