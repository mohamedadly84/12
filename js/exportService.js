/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/exportService.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة إدارة الأعمال الخاصة بالتصدير والطباعة (Export Service - Phase 10).
 * تقتصر مسؤولية هذا الملف حصرياً على:
 * - تجهيز واستخراج بيانات الطباعة وتوليد قالب HTML المنسق بنظام A4.
 * - تجهيز بيانات ملف Excel باستخدام مكتبة XLSX وإعطاء Sheet اسم "التقرير".
 * - تجهيز بيانات وملفات PDF باللغة العربية مع كافة الميتابايانات والجدول والإجماليات.
 * - عدم إعادة حساب أو تكرار أي منطق حسابي، والاعتماد كلياً على المخرجات
 *   المستلمة من statementService.js و reportService.js.
 * 
 * القواعد المعمارية:
 * ------------------
 * يمنع منعاً باتاً التعامل مع عناصر الواجهة (DOM) مباشرة داخل هذا الملف.
 * ============================================================================
 */

import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export const ExportService = {
  /**
   * بناء وتجهيز مستند HTML للطباعة والمعاينة
   * @param {Object} payload 
   * @param {string} payload.title - عنوان التقرير (مثال: كشف الحساب / تقرير الإيرادات)
   * @param {string} payload.periodText - الفترة الزمنية (مثال: من 2026-01-01 إلى 2026-12-31)
   * @param {Array} payload.columns - تعريف الأعمدة [{ key, label, align }]
   * @param {Array} payload.items - البيانات المصنفة المفلترة
   * @param {Object} payload.summary - ملخص الإجماليات
   * @returns {string} كود HTML كامل ومنسق للطباعة والمعاينة
   */
  generatePrintHTML({ title, periodText, columns, items, summary, companyInfo }) {
    const now = new Date();
    const formattedCreatedDate = `${now.toISOString().split('T')[0]} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const companyName = companyInfo && companyInfo.name ? companyInfo.name : 'برنامج إدارة الخزينة';
    const companyLogo = companyInfo && companyInfo.logo ? companyInfo.logo : '';

    // بناء صفوف الجدول
    const tableRowsHTML = items.map((item, index) => {
      const cellsHTML = columns.map(col => {
        let val = item[col.key];

        // تنسيق القيم المالية أو التاريخية
        if (col.type === 'currency') {
          if (val === 0 || val === '0' || val === null || val === undefined || val === '-') {
            val = '-';
          } else {
            val = `${this.formatCurrency(val)} ج.م`;
          }
        } else if (col.type === 'date') {
          val = this.formatDate(val);
        } else if (!val && val !== 0) {
          val = '-';
        }

        const alignStyle = col.align ? `text-align: ${col.align};` : 'text-align: center;';
        const colorClass = col.colorClass ? `class="${col.colorClass}"` : '';

        return `<td style="${alignStyle}" ${colorClass}>${this.escapeHtml(String(val))}</td>`;
      }).join('');

      const bgClass = index % 2 === 0 ? 'even-row' : 'odd-row';
      return `<tr class="${bgClass}">${cellsHTML}</tr>`;
    }).join('');

    // بناء عناصر ملخص الإجماليات
    let summaryCardsHTML = '';
    if (summary) {
      if (summary.totalIncome !== undefined && summary.totalExpense !== undefined && summary.netBalance !== undefined) {
        summaryCardsHTML = `
          <div class="print-summary-grid">
            <div class="print-summary-box box-income">
              <span class="box-label">إجمالي الإيرادات</span>
              <span class="box-value">${this.formatCurrency(summary.totalIncome)} ج.م</span>
            </div>
            <div class="print-summary-box box-expense">
              <span class="box-label">إجمالي المصروفات</span>
              <span class="box-value">${this.formatCurrency(summary.totalExpense)} ج.م</span>
            </div>
            <div class="print-summary-box box-net">
              <span class="box-label">صافي الرصيد</span>
              <span class="box-value">${summary.netBalance < 0 ? '-' : ''}${this.formatCurrency(Math.abs(summary.netBalance))} ج.م</span>
            </div>
            <div class="print-summary-box box-count">
              <span class="box-label">عدد العمليات</span>
              <span class="box-value">${summary.totalCount || items.length}</span>
            </div>
          </div>
        `;
      } else if (summary.totalIncome !== undefined && summary.totalIncome > 0) {
        summaryCardsHTML = `
          <div class="print-summary-grid">
            <div class="print-summary-box box-income">
              <span class="box-label">إجمالي الإيرادات</span>
              <span class="box-value">${this.formatCurrency(summary.totalIncome)} ج.م</span>
            </div>
            <div class="print-summary-box box-count">
              <span class="box-label">عدد العمليات</span>
              <span class="box-value">${summary.totalCount || items.length}</span>
            </div>
          </div>
        `;
      } else if (summary.totalExpense !== undefined && summary.totalExpense > 0) {
        summaryCardsHTML = `
          <div class="print-summary-grid">
            <div class="print-summary-box box-expense">
              <span class="box-label">إجمالي المصروفات</span>
              <span class="box-value">${this.formatCurrency(summary.totalExpense)} ج.م</span>
            </div>
            <div class="print-summary-box box-count">
              <span class="box-label">عدد العمليات</span>
              <span class="box-value">${summary.totalCount || items.length}</span>
            </div>
          </div>
        `;
      }
    }

    // بناء ترويسة الأعمدة
    const headersHTML = columns.map(col => `<th style="text-align: ${col.align || 'center'};">${col.label}</th>`).join('');

    return `
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="UTF-8">
        <title>${this.escapeHtml(title)} - برنامج إدارة الخزينة</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap');
          
          * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
            font-family: 'Tajawal', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          }

          body {
            background-color: #ffffff;
            color: #1e293b;
            direction: rtl;
            font-size: 13px;
            line-height: 1.5;
            padding: 20px;
          }

          .print-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 3px solid #2563eb;
            padding-bottom: 12px;
            margin-bottom: 16px;
          }

          .print-header-brand {
            display: flex;
            align-items: center;
            gap: 10px;
          }

          .print-header-title h1 {
            font-size: 20px;
            font-weight: 800;
            color: #1e293b;
            margin-bottom: 4px;
          }

          .print-header-title p {
            font-size: 12px;
            color: #64748b;
          }

          .print-meta-card {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 10px 14px;
            margin-bottom: 16px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 10px;
          }

          .meta-item {
            font-size: 12px;
          }

          .meta-label {
            font-weight: 700;
            color: #475569;
          }

          .meta-value {
            color: #0f172a;
            font-weight: 500;
          }

          table.print-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 16px;
            font-size: 12px;
          }

          table.print-table th {
            background-color: #1e293b;
            color: #ffffff;
            padding: 8px 10px;
            font-weight: 700;
            border: 1px solid #1e293b;
          }

          table.print-table td {
            padding: 7px 9px;
            border: 1px solid #cbd5e1;
            color: #334155;
          }

          table.print-table tr.even-row {
            background-color: #ffffff;
          }

          table.print-table tr.odd-row {
            background-color: #f8fafc;
          }

          .text-income { color: #16a34a; font-weight: 700; }
          .text-expense { color: #dc2626; font-weight: 700; }

          .print-summary-grid {
            display: flex;
            justify-content: flex-start;
            gap: 12px;
            margin-top: 16px;
            margin-bottom: 20px;
            flex-wrap: wrap;
          }

          .print-summary-box {
            border: 1px solid #cbd5e1;
            border-radius: 6px;
            padding: 8px 16px;
            background-color: #f8fafc;
            min-width: 140px;
            text-align: center;
          }

          .box-label {
            display: block;
            font-size: 11px;
            color: #64748b;
            font-weight: 700;
            margin-bottom: 2px;
          }

          .box-value {
            font-size: 14px;
            font-weight: 800;
            color: #0f172a;
          }

          .box-income .box-value { color: #16a34a; }
          .box-expense .box-value { color: #dc2626; }
          .box-net .box-value { color: #2563eb; }

          .print-footer {
            margin-top: 30px;
            border-top: 1px dashed #cbd5e1;
            padding-top: 10px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 11px;
            color: #64748b;
          }

          @media print {
            body { padding: 0; }
            .no-print { display: none !important; }
            @page {
              size: A4 portrait;
              margin: 12mm;
            }
          }
        </style>
      </head>
      <body>
        <!-- ترويسة التقرير الرسمية -->
        <div class="print-header">
          <div class="print-header-brand">
            ${companyLogo ? `<img src="${companyLogo}" alt="Company Logo" style="max-height: 55px; max-width: 130px; object-fit: contain;">` : `<div style="font-size: 28px;">🏛️</div>`}
            <div class="print-header-title">
              <h1>${this.escapeHtml(companyName)}</h1>
              <p>برنامج إدارة الخزينة والمشروعات</p>
            </div>
          </div>
          <div style="text-align: left;">
            <h2 style="font-size: 18px; color: #2563eb; font-weight: 800;">${this.escapeHtml(title)}</h2>
          </div>
        </div>

        <!-- الميتابايانات والمعلومات المرجعية -->
        <div class="print-meta-card">
          <div class="meta-item">
            <span class="meta-label">الفترة الزمنية: </span>
            <span class="meta-value">${this.escapeHtml(periodText)}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">تاريخ الإنشاء: </span>
            <span class="meta-value">${formattedCreatedDate}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">عدد السجلات: </span>
            <span class="meta-value">${items.length}</span>
          </div>
        </div>

        <!-- جدول البيانات -->
        <table class="print-table">
          <thead>
            <tr>${headersHTML}</tr>
          </thead>
          <tbody>
            ${tableRowsHTML}
          </tbody>
        </table>

        <!-- بطاقات الملخص والإجماليات -->
        ${summaryCardsHTML}

        <!-- التذييل الرسمي -->
        <div class="print-footer">
          <div>برنامج إدارة الخزينة - V1.1.0 Stable (أ/ محمد عدلي)</div>
          <div>صفحة 1 من 1</div>
        </div>
      </body>
      </html>
    `;
  },

  /**
   * بناء وتجهيز مستند HTML لمطبوعات الملخص المالي لبيان الأعمال (A4)
   * @param {Object} data 
   * @returns {string}
   */
  generateJobSummaryPrintHTML(data) {
    const { job, client, city, area, parcel, totalRevenue, totalExpense, netProfit, vatAmount, jobIncomes, jobExpenses, combinedTx, companyInfo } = data;
    const now = new Date();
    const formattedCreatedDate = `${now.toISOString().split('T')[0]} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const companyName = companyInfo && companyInfo.name ? companyInfo.name : 'برنامج إدارة الخزينة';
    const companyLogo = companyInfo && companyInfo.logo ? companyInfo.logo : '';

    const fileNumber = this.escapeHtml(job?.fileNumber || '-');
    const cityName = this.escapeHtml(city?.name || '-');
    const areaName = this.escapeHtml(area?.name || '-');
    const parcelNum = this.escapeHtml(parcel?.parcelNumber || '-');
    const clientName = this.escapeHtml(client?.name || '-');
    const clientPhone = this.escapeHtml(client?.phone || '-');
    const statement = this.escapeHtml(job?.jobStatement || '-');

    const revFormatted = `${this.formatCurrency(totalRevenue)} ج.م`;
    const expFormatted = `${this.formatCurrency(totalExpense)} ج.م`;
    const netFormatted = `${netProfit < 0 ? '-' : ''}${this.formatCurrency(Math.abs(netProfit))} ج.م`;
    const vatFormatted = `${this.formatCurrency(vatAmount)} ج.م`;

    const txRows = (combinedTx || []).map((tx, index) => {
      const isIncome = tx.type === 'income';
      const typeLabel = isIncome ? '🟢 إيراد' : '🔴 مصروف';
      const colorStyle = isIncome ? 'color: #16a34a; font-weight: bold;' : 'color: #dc2626; font-weight: bold;';
      const prefix = isIncome ? '+' : '-';
      const amountStr = `${prefix} ${this.formatCurrency(tx.amount)} ج.م`;
      const bgClass = index % 2 === 0 ? 'even-row' : 'odd-row';

      return `
        <tr class="${bgClass}">
          <td style="text-align: center;">${typeLabel}</td>
          <td style="text-align: center; font-weight: bold;">${this.escapeHtml(String(tx.opNum || '-'))}</td>
          <td style="text-align: center;">${this.formatDate(tx.date)}</td>
          <td style="text-align: right;">${this.escapeHtml(tx.category || '-')}</td>
          <td style="text-align: right;">${this.escapeHtml(tx.desc || '-')}</td>
          <td style="text-align: left; ${colorStyle}">${amountStr}</td>
        </tr>
      `;
    }).join('');

    return `
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="UTF-8">
        <title>الملخص المالي لبيان الأعمال - ملف ${fileNumber}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap');
          
          * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
            font-family: 'Tajawal', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          }

          body {
            background-color: #ffffff;
            color: #1e293b;
            direction: rtl;
            font-size: 12px;
            line-height: 1.5;
            padding: 20px;
          }

          .print-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 3px solid #2563eb;
            padding-bottom: 12px;
            margin-bottom: 16px;
          }

          .print-header-brand {
            display: flex;
            align-items: center;
            gap: 10px;
          }

          .print-header-title h1 {
            font-size: 20px;
            font-weight: 800;
            color: #1e293b;
            margin-bottom: 2px;
          }

          .print-header-title p {
            font-size: 11px;
            color: #64748b;
          }

          .job-info-card {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 12px 16px;
            margin-bottom: 16px;
          }

          .job-info-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 8px 16px;
            font-size: 12px;
          }

          .info-item {
            display: flex;
            align-items: center;
            gap: 4px;
          }

          .info-label {
            font-weight: 700;
            color: #475569;
          }

          .info-value {
            color: #0f172a;
            font-weight: 600;
          }

          .statement-box {
            margin-top: 8px;
            padding-top: 8px;
            border-top: 1px dashed #cbd5e1;
            font-size: 12px;
          }

          .summary-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 10px;
            margin-bottom: 16px;
          }

          .summary-box {
            border-radius: 6px;
            padding: 10px;
            text-align: center;
            border: 1px solid #e2e8f0;
          }

          .box-label {
            font-size: 11px;
            font-weight: 700;
            margin-bottom: 4px;
            display: block;
          }

          .box-val {
            font-size: 15px;
            font-weight: 800;
          }

          .box-rev { background-color: #f0fdf4; border-color: #bbf7d0; }
          .box-rev .box-label { color: #166534; }
          .box-rev .box-val { color: #15803d; }

          .box-exp { background-color: #fef2f2; border-color: #fecaca; }
          .box-exp .box-label { color: #991b1b; }
          .box-exp .box-val { color: #b91c1c; }

          .box-net { background-color: #eff6ff; border-color: #bfdbfe; }
          .box-net .box-label { color: #1e40af; }
          .box-net .box-val { color: #1d4ed8; }

          .box-vat { background-color: #fefce8; border-color: #fef08a; }
          .box-vat .box-label { color: #854d0e; }
          .box-vat .box-val { color: #a16207; }

          .box-count { background-color: #f8fafc; border-color: #cbd5e1; }
          .box-count .box-label { color: #475569; }
          .box-count .box-val { color: #0f172a; }

          table.print-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 16px;
            font-size: 11px;
          }

          table.print-table th {
            background-color: #1e293b;
            color: #ffffff;
            padding: 8px 10px;
            font-weight: 700;
            border: 1px solid #1e293b;
          }

          table.print-table td {
            padding: 7px 9px;
            border: 1px solid #cbd5e1;
            color: #334155;
          }

          table.print-table tr.even-row { background-color: #ffffff; }
          table.print-table tr.odd-row { background-color: #f8fafc; }

          .print-footer {
            margin-top: 24px;
            border-top: 1px dashed #cbd5e1;
            padding-top: 8px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 11px;
            color: #64748b;
          }

          @media print {
            body { padding: 0; }
            .no-print { display: none !important; }
            @page {
              size: A4 portrait;
              margin: 10mm;
            }
          }
        </style>
      </head>
      <body>
        <div class="print-header">
          <div class="print-header-brand">
            ${companyLogo ? `<img src="${companyLogo}" alt="Company Logo" style="max-height: 55px; max-width: 130px; object-fit: contain;">` : `<div style="font-size: 28px;">📁</div>`}
            <div class="print-header-title">
              <h1>${this.escapeHtml(companyName)}</h1>
              <p>تقرير الملخص المالي لبيان الأعمال | ملف ${fileNumber}</p>
            </div>
          </div>
          <div style="text-align: left;">
            <h2 style="font-size: 16px; color: #2563eb; font-weight: 800;">الملخص المالي لبيان الأعمال</h2>
            <div style="font-size: 11px; color: #64748b; margin-top: 2px;">تاريخ الطباعة: ${formattedCreatedDate}</div>
          </div>
        </div>

        <div class="job-info-card">
          <div class="job-info-grid">
            <div class="info-item"><span class="info-label">📁 رقم الملف:</span> <span class="info-value">${fileNumber}</span></div>
            <div class="info-item"><span class="info-label">🏛️ جهاز المدينة:</span> <span class="info-value">${cityName}</span></div>
            <div class="info-item"><span class="info-label">🗺️ المنطقة:</span> <span class="info-value">${areaName}</span></div>
            <div class="info-item"><span class="info-label">📐 رقم القطعة:</span> <span class="info-value">${parcelNum}</span></div>
            <div class="info-item"><span class="info-label">👤 اسم العميل:</span> <span class="info-value">${clientName}</span></div>
            <div class="info-item"><span class="info-label">📞 رقم الهاتف:</span> <span class="info-value">${clientPhone}</span></div>
          </div>
          <div class="statement-box">
            <span class="info-label">📝 بيان الأعمال:</span> <span class="info-value">${statement}</span>
          </div>
        </div>

        <div class="summary-grid">
          <div class="summary-box box-rev">
            <span class="box-label">💰 إجمالي الإيرادات</span>
            <span class="box-val">${revFormatted}</span>
          </div>
          <div class="summary-box box-exp">
            <span class="box-label">💸 إجمالي المصروفات</span>
            <span class="box-val">${expFormatted}</span>
          </div>
          <div class="summary-box box-net">
            <span class="box-label">⚖️ صافي الربح / الخسارة</span>
            <span class="box-val" style="${netProfit < 0 ? 'color: #dc2626;' : ''}">${netFormatted}</span>
          </div>
          <div class="summary-box box-vat">
            <span class="box-label">🏛️ Value-Added Tax (14%)</span>
            <span class="box-val">${vatFormatted}</span>
          </div>
          <div class="summary-box box-count">
            <span class="box-label">📑 عدد أذون القبض</span>
            <span class="box-val">${(jobIncomes || []).length}</span>
          </div>
          <div class="summary-box box-count">
            <span class="box-label">🧾 عدد أذون الصرف</span>
            <span class="box-val">${(jobExpenses || []).length}</span>
          </div>
        </div>

        <h3 style="font-size: 13px; font-weight: 700; margin-bottom: 8px; color: #1e293b;">📜 حركة المعاملات المالية المربوطة بهذا الملف:</h3>

        <table class="print-table">
          <thead>
            <tr>
              <th style="width: 10%;">النوع</th>
              <th style="width: 15%;">رقم العملية</th>
              <th style="width: 15%;">التاريخ</th>
              <th style="width: 18%;">الفئة</th>
              <th style="width: 27%;">البيان</th>
              <th style="width: 15%;">المبلغ</th>
            </tr>
          </thead>
          <tbody>
            ${txRows || '<tr><td colspan="6" style="text-align:center;">لا توجد معاملات مالية مسجلة.</td></tr>'}
          </tbody>
        </table>

        <div class="print-footer">
          <div>برنامج إدارة الخزينة - V1.1.0 Stable (أ/ محمد عدلي)</div>
          <div>صفحة 1 من 1</div>
        </div>
      </body>
      </html>
    `;
  },

  /**
   * تصدير بيانات الملخص المالي لبيان الأعمال إلى Excel
   * @param {Object} data 
   */
  exportJobSummaryToExcel(data) {
    const { job, client, city, area, parcel, totalRevenue, totalExpense, netProfit, vatAmount, jobIncomes, jobExpenses, combinedTx } = data;
    const now = new Date();
    const createdStr = `${now.toISOString().split('T')[0]} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const worksheetData = [];
    worksheetData.push(['برنامج إدارة الخزينة - V1.1.0 Stable']);
    worksheetData.push(['الملخص المالي لبيان الأعمال - ملف رقم:', job?.fileNumber || '-']);
    worksheetData.push(['تاريخ الإنشاء:', createdStr]);
    worksheetData.push([]);

    worksheetData.push(['--- بيانات الملف والعميل ---']);
    worksheetData.push(['رقم الملف:', job?.fileNumber || '-', 'جهاز المدينة:', city?.name || '-']);
    worksheetData.push(['المنطقة:', area?.name || '-', 'رقم القطعة:', parcel?.parcelNumber || '-']);
    worksheetData.push(['اسم العميل:', client?.name || '-', 'رقم الهاتف:', client?.phone || '-']);
    worksheetData.push(['بيان الأعمال:', job?.jobStatement || '-']);
    worksheetData.push([]);

    worksheetData.push(['--- المؤشرات المالية ---']);
    worksheetData.push(['إجمالي الإيرادات:', totalRevenue || 0]);
    worksheetData.push(['إجمالي المصروفات:', totalExpense || 0]);
    worksheetData.push(['صافي الربح / الخسارة:', netProfit || 0]);
    worksheetData.push(['ضريبة القيمة المضافة (14%):', vatAmount || 0]);
    worksheetData.push(['عدد أذون القبض:', (jobIncomes || []).length, 'عدد أذون الصرف:', (jobExpenses || []).length]);
    worksheetData.push([]);

    worksheetData.push(['--- سجل المعاملات المالية ---']);
    worksheetData.push(['النوع', 'رقم العملية', 'التاريخ', 'الفئة', 'البيان', 'المبلغ (ج.م)']);

    (combinedTx || []).forEach(tx => {
      worksheetData.push([
        tx.type === 'income' ? 'إيراد' : 'مصروف',
        tx.opNum || '',
        this.formatDate(tx.date),
        tx.category || '',
        tx.desc || '',
        Number(tx.amount) || 0
      ]);
    });

    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
    if (!worksheet['!views']) worksheet['!views'] = [];
    worksheet['!views'].push({ RTL: true });

    worksheet['!cols'] = [
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 20 },
      { wch: 30 },
      { wch: 18 }
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'ملخص بيان الأعمال');

    const outFilename = `JobSummary_File_${job?.fileNumber || job?.id || 'export'}_${now.toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(workbook, outFilename);
    return true;
  },

  /**
   * إنشاء وتصدير ملف Excel باسم الورقة "التقرير"
   * @param {Object} payload 
   */
  exportToExcel(payload) {
    if (payload && payload.isJobSummary && payload.jobSummaryData) {
      return this.exportJobSummaryToExcel(payload.jobSummaryData);
    }

    const { title, periodText, columns, items, summary, filename } = payload || {};
    if (!items || items.length === 0) {
      throw new Error('لا توجد بيانات للتصدير.');
    }

    const now = new Date();
    const createdStr = `${now.toISOString().split('T')[0]} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    // 1. إعداد مصفوفة البيانات المنسقة للتصدير
    const worksheetData = [];

    // الترويسات والميتابايانات المرجعية
    worksheetData.push(['برنامج إدارة الخزينة - V1.1.0 Stable']);
    worksheetData.push(['المبرمج:', 'أ/ محمد عدلي']);
    worksheetData.push(['التقرير:', title]);
    worksheetData.push(['الفترة الزمنية:', periodText]);
    worksheetData.push(['تاريخ الإنشاء:', createdStr]);
    worksheetData.push([]); // صف فارغ

    // رؤوس الأعمدة
    const headerRow = columns.map(c => c.label);
    worksheetData.push(headerRow);

    // صفوف السجلات
    items.forEach(item => {
      const row = columns.map(col => {
        let val = item[col.key];
        if (col.type === 'currency') {
          return Number(val) || 0;
        }
        if (col.type === 'date') {
          return this.formatDate(val);
        }
        return val !== undefined && val !== null ? String(val) : '';
      });
      worksheetData.push(row);
    });

    // صفوف الإجماليات
    worksheetData.push([]); // صف فارغ
    worksheetData.push(['--- ملخص الإجماليات ---']);

    if (summary) {
      if (summary.totalIncome !== undefined) {
        worksheetData.push(['إجمالي الإيرادات:', summary.totalIncome]);
      }
      if (summary.totalExpense !== undefined) {
        worksheetData.push(['إجمالي المصروفات:', summary.totalExpense]);
      }
      if (summary.netBalance !== undefined) {
        worksheetData.push(['صافي الرصيد:', summary.netBalance]);
      }
      if (summary.totalCount !== undefined) {
        worksheetData.push(['عدد العمليات:', summary.totalCount]);
      }
    }

    // 2. تحويل البيانات إلى Worksheet وتسمية الورقة "التقرير"
    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

    // ضبط اتجاه الورقة RTL
    if (!worksheet['!views']) worksheet['!views'] = [];
    worksheet['!views'].push({ RTL: true });

    // ضبط عرض الأعمدة تلقائياً
    const colWidths = columns.map(col => ({ wch: Math.max(col.label.length + 8, 16) }));
    worksheet['!cols'] = colWidths;

    // 3. إنشاء كتاب العمل وتنزيل الملف
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'التقرير');

    const outFilename = filename || `Treasury_${title}_${now.toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(workbook, outFilename);

    return true;
  },

  /**
   * توليد وتنزيل ملف PDF باللغة العربية
   * @param {Object} payload 
   * @param {string} payload.title
   * @param {string} payload.periodText
   * @param {Array} payload.columns
   * @param {Array} payload.items
   * @param {Object} payload.summary
   * @param {string} payload.filename
   * @returns {Promise<boolean>}
   */
  async exportToPdf(payload) {
    const { title, periodText, columns, items, summary, filename, customHTML } = payload || {};
    if (!customHTML && (!items || items.length === 0)) {
      throw new Error('لا توجد بيانات للتصدير.');
    }

    // 1. توليد كود الـ HTML المنسق لتقرير الطباعة
    const htmlContent = customHTML || this.generatePrintHTML({ title, periodText, columns, items, summary });

    // 2. إنشاء iframe معزول لالتقاط الصفحة بأبعاد A4 الحقيقية (800px)
    const pdfIframe = document.createElement('iframe');
    pdfIframe.style.position = 'fixed';
    pdfIframe.style.top = '0';
    pdfIframe.style.left = '0';
    pdfIframe.style.width = '800px';
    pdfIframe.style.height = '1130px';
    pdfIframe.style.opacity = '0';
    pdfIframe.style.pointerEvents = 'none';
    pdfIframe.style.zIndex = '-9999';
    document.body.appendChild(pdfIframe);

    try {
      const doc = pdfIframe.contentDocument || pdfIframe.contentWindow.document;
      doc.open();
      doc.write(htmlContent);
      doc.close();

      // انتظار تحميل الخطوط والتنسيقات
      await new Promise(resolve => setTimeout(resolve, 400));

      const targetEl = doc.body;

      // 3. التقاط الصورة عبر html2canvas بعرض A4 كاملاً
      const canvas = await html2canvas(targetEl, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        windowWidth: 800
      });

      // 4. تحويل الصورة إلى مستند PDF بعرض A4 كامل (210mm)
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');

      const pdfWidth = pdf.internal.pageSize.getWidth();  // 210mm
      const pdfHeight = pdf.internal.pageSize.getHeight(); // 297mm

      const imgWidth = pdfWidth;
      const imgHeight = (canvas.height * pdfWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 0;

      // الصفحة الأولى
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pdfHeight;

      // الصفحات التالية إن وجدت
      while (heightLeft >= 2) {
        position -= pdfHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pdfHeight;
      }

      // 5. تنزيل الملف
      const outFilename = filename || `Treasury_${title}_${new Date().toISOString().split('T')[0]}.pdf`;
      pdf.save(outFilename);

      return true;

    } finally {
      if (document.body.contains(pdfIframe)) {
        document.body.removeChild(pdfIframe);
      }
    }
  },

  /**
   * تنسيق العملات
   * @param {number} amount 
   * @returns {string}
   */
  formatCurrency(amount) {
    const num = Number(amount) || 0;
    return num.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  },

  /**
   * تنسيق التواريخ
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
   * حماية من ثغرات XSS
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

console.log('[ExportService] تم تحميل وحدة خدمات التصدير والطباعة المستقلة بنجاح.');
