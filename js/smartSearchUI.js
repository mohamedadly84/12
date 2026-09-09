/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/smartSearchUI.js
 * 
 * مسؤولية الملف:
 * --------------
 * واجهة تفاعل البحث الذكي السريع الموحد (Smart Search UI - Phase 7).
 * تتيح للمستخدم البحث في الشاشة العلوية والانتقال المباشر للسجلات المطلوبة.
 * ============================================================================
 */

import { SmartSearchService } from './smartSearchService.js';
import { IncomeUI } from './incomeUI.js';
import { ExpenseUI } from './expenseUI.js';
import { ProjectManagementUI } from './projectManagementUI.js';

export const SmartSearchUI = {
  debounceTimer: null,

  init() {
    this.bindEvents();
    console.log('[SmartSearchUI] تم تهيئة واجهة البحث الذكي الشامل بنجاح.');
  },

  bindEvents() {
    const input = document.getElementById('global-smart-search-input');
    const clearBtn = document.getElementById('clear-smart-search-btn');
    const dropdown = document.getElementById('smart-search-results-dropdown');

    if (!input || !dropdown) return;

    // حدث الكتابة في البحث مع Debounce خفيف 150ms
    input.addEventListener('input', (e) => {
      const query = e.target.value;
      if (clearBtn) {
        clearBtn.style.display = query.trim() ? 'block' : 'none';
      }

      clearTimeout(this.debounceTimer);
      this.debounceTimer = setTimeout(() => {
        this.performSearch(query);
      }, 150);
    });

    // عند التركيز على حقل البحث
    input.addEventListener('focus', () => {
      if (input.value.trim()) {
        this.performSearch(input.value);
      }
    });

    // مسح البحث
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        input.value = '';
        clearBtn.style.display = 'none';
        dropdown.style.display = 'none';
        dropdown.innerHTML = '';
      });
    }

    // إغلاق النتائج عند النقر خارج مربع البحث
    document.addEventListener('click', (e) => {
      if (!input.contains(e.target) && !dropdown.contains(e.target)) {
        dropdown.style.display = 'none';
      }
    });

    // اختيار نتيجة من القائمة
    dropdown.addEventListener('click', async (e) => {
      const itemEl = e.target.closest('.search-result-item');
      if (!itemEl) return;

      const navView = itemEl.getAttribute('data-nav');
      const entityId = itemEl.getAttribute('data-entity-id');
      const type = itemEl.getAttribute('data-type');

      // 1. الانتقال إلى الشاشة المعنية
      if (window.UIManager && typeof window.UIManager.switchView === 'function') {
        window.UIManager.switchView(navView);
      } else {
        const navBtn = document.querySelector(`.nav-item-btn[data-nav="${navView}"]`);
        if (navBtn) navBtn.click();
      }

      // 2. إغلاق القائمة المنسدلة
      dropdown.style.display = 'none';

      // 3. فتح تفاصيل السجل المحدد بحسب النوع
      try {
        if (type === 'job_file' && ProjectManagementUI) {
          await ProjectManagementUI.openJobSummaryModal(entityId);
        } else if (type === 'receipt_voucher' && IncomeUI) {
          await IncomeUI.openVoucherModal(entityId);
        } else if (type === 'payment_voucher' && ExpenseUI) {
          await ExpenseUI.openVoucherModal(entityId);
        }
      } catch (err) {
        console.error('[SmartSearchUI] خطأ أثناء فتح السجل المختار من البحث:', err);
      }
    });
  },

  /**
   * تنفيذ الاستعلام ورسم النتائج مباشرة
   * @param {string} query 
   */
  async performSearch(query) {
    const dropdown = document.getElementById('smart-search-results-dropdown');
    if (!dropdown) return;

    const trimmed = (query || '').trim();
    if (!trimmed) {
      dropdown.style.display = 'none';
      dropdown.innerHTML = '';
      return;
    }

    const results = await SmartSearchService.search(trimmed, 15);

    if (results.length === 0) {
      dropdown.style.background = '#ffffff';
      dropdown.style.backgroundColor = '#ffffff';
      dropdown.innerHTML = `
        <div style="padding: 1rem; text-align: center; color: var(--text-muted); font-size: 0.85rem; background: #ffffff; background-color: #ffffff;">
          🔍 لا توجد نتائج مطابقة لـ "${this.escapeHTML(trimmed)}"
        </div>
      `;
      dropdown.style.display = 'block';
      return;
    }

    const html = results.map(item => `
      <div class="search-result-item" 
           data-nav="${item.navView}" 
           data-entity-id="${item.entityId}" 
           data-type="${item.type}"
           style="padding: 0.75rem 1rem; border-bottom: 1px solid var(--color-border); cursor: pointer; transition: background 0.2s; background: #ffffff; background-color: #ffffff;"
           onmouseover="this.style.background='#f1f5f9'"
           onmouseout="this.style.background='#ffffff'">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.25rem;">
          <span style="font-weight: 700; font-size: 0.85rem; color: var(--color-primary);">${this.escapeHTML(item.title)}</span>
          <span class="badge" style="background-color: ${item.badgeColor}; color: white; font-size: 0.7rem; padding: 0.15rem 0.5rem; border-radius: 9999px;">
            ${this.escapeHTML(item.typeLabel)}
          </span>
        </div>
        <div style="font-size: 0.75rem; color: var(--text-muted); line-height: 1.4;">
          ${this.escapeHTML(item.subtitle)}
        </div>
      </div>
    `).join('');

    dropdown.style.background = '#ffffff';
    dropdown.style.backgroundColor = '#ffffff';
    dropdown.innerHTML = html;
    dropdown.style.display = 'block';
  },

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
