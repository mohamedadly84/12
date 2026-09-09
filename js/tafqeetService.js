/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/tafqeetService.js
 * 
 * مسؤولية الملف:
 * --------------
 * تحويل الأرقام والمبالغ المالية إلى كلمات باللغة العربية (التفقيط المالي)
 * مخصص لأذون القبض والصرف والتقارير المالية.
 * ============================================================================
 */

export const TafqeetService = {
  units: ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'],
  tens: ['', 'عشرة', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'],
  teens: ['عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'],
  hundreds: ['', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'],

  /**
   * تحويل عدد من 1 إلى 999 إلى كلمات عربية
   * @param {number} n 
   * @returns {string}
   */
  convertGroup(n) {
    if (n === 0) return '';

    const h = Math.floor(n / 100);
    const remainder = n % 100;
    const t = Math.floor(remainder / 10);
    const u = remainder % 10;

    let parts = [];

    if (h > 0) {
      parts.push(this.hundreds[h]);
    }

    if (remainder > 0) {
      if (remainder < 10) {
        parts.push(this.units[remainder]);
      } else if (remainder >= 10 && remainder <= 19) {
        parts.push(this.teens[remainder - 10]);
      } else {
        if (u > 0) {
          parts.push(`${this.units[u]} و${this.tens[t]}`);
        } else {
          parts.push(this.tens[t]);
        }
      }
    }

    return parts.join(' و');
  },

  /**
   * تحويل رقم صحيح إلى كلمات عربية
   * @param {number} num 
   * @returns {string}
   */
  numberToWords(num) {
    if (num === 0) return 'صفر';

    const billions = Math.floor(num / 1000000000);
    const millions = Math.floor((num % 1000000000) / 1000000);
    const thousands = Math.floor((num % 1000000) / 1000);
    const remainder = num % 1000;

    let result = [];

    // المليارات
    if (billions > 0) {
      if (billions === 1) {
        result.push('مليار');
      } else if (billions === 2) {
        result.push('ملياران');
      } else if (billions >= 3 && billions <= 10) {
        result.push(`${this.convertGroup(billions)} مليارات`);
      } else {
        result.push(`${this.convertGroup(billions)} ملياراً`);
      }
    }

    // الملايين
    if (millions > 0) {
      if (millions === 1) {
        result.push('مليون');
      } else if (millions === 2) {
        result.push('مليونان');
      } else if (millions >= 3 && millions <= 10) {
        result.push(`${this.convertGroup(millions)} ملايين`);
      } else {
        result.push(`${this.convertGroup(millions)} مليوناً`);
      }
    }

    // الآلاف
    if (thousands > 0) {
      if (thousands === 1) {
        result.push('ألف');
      } else if (thousands === 2) {
        result.push('ألفان');
      } else if (thousands >= 3 && thousands <= 10) {
        result.push(`${this.convertGroup(thousands)} آلاف`);
      } else {
        result.push(`${this.convertGroup(thousands)} ألفاً`);
      }
    }

    // المئات والآحاد
    if (remainder > 0) {
      result.push(this.convertGroup(remainder));
    }

    return result.join(' و');
  },

  /**
   * تفقيط مبلغ مالي بالجنيه المصري والقروش
   * @param {number} amount - المبلغ المالي
   * @returns {string} نص التفقيط العربي الكامل
   */
  tafqeet(amount) {
    const num = Math.abs(Number(amount) || 0);
    if (num === 0) {
      return 'فقط صفر جنيه مصري لا غير';
    }

    const integerPart = Math.floor(num);
    const fractionPart = Math.round((num - integerPart) * 100);

    let parts = [];

    if (integerPart > 0) {
      const words = this.numberToWords(integerPart);
      const mod100 = integerPart % 100;
      if (integerPart === 1) {
        parts.push('جنيه مصري واحد');
      } else if (integerPart === 2) {
        parts.push('جنيهان مصريان');
      } else if (mod100 >= 3 && mod100 <= 10) {
        parts.push(`${words} جنيهات مصرية`);
      } else if (mod100 === 0) {
        parts.push(`${words} جنيه مصري`);
      } else {
        parts.push(`${words} جنيهاً مصرياً`);
      }
    }

    if (fractionPart > 0) {
      const fracWords = this.numberToWords(fractionPart);
      const mod100Frac = fractionPart % 100;
      if (fractionPart === 1) {
        parts.push('قرش واحد');
      } else if (fractionPart === 2) {
        parts.push('قرشان');
      } else if (mod100Frac >= 3 && mod100Frac <= 10) {
        parts.push(`${fracWords} قروش`);
      } else if (mod100Frac === 0) {
        parts.push(`${fracWords} قرش`);
      } else {
        parts.push(`${fracWords} قرشاً`);
      }
    }

    return `فقط ${parts.join(' و')} لا غير`;
  }
};
