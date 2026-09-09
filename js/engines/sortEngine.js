/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/engines/sortEngine.js
 * 
 * مسؤولية الملف:
 * --------------
 * محرك الفرز والترتيب المالي المستقل (SortEngine - Phase 4).
 * مسؤول حصرياً عن كافة عمليات الترتيب والفرز للمقتطعات والمعاملات المالية.
 * ============================================================================
 */

export const SortEngine = {
  /**
   * فرز المعاملات تصاعدياً حسب التاريخ ووقت الإنشاء والمعرف
   * @param {Array} items 
   */
  sortTransactionsAscending(items = []) {
    items.sort((a, b) => {
      if (a.date !== b.date) {
        return a.date.localeCompare(b.date);
      }
      const timeA = a.createdAt || '';
      const timeB = b.createdAt || '';
      if (timeA !== timeB) {
        return timeA.localeCompare(timeB);
      }
      return String(a.id).localeCompare(String(b.id));
    });
  },

  /**
   * فرز المعاملات تنازلياً حسب التاريخ (الأحدث أولاً)
   * @param {Array} items 
   */
  sortTransactionsDescending(items = []) {
    items.sort((a, b) => {
      const dateA = new Date(a.date || a.createdAt).getTime();
      const dateB = new Date(b.date || b.createdAt).getTime();
      if (dateB !== dateA) {
        return dateB - dateA;
      }
      return (b.id || 0) - (a.id || 0);
    });
  }
};
