/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/auth.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة المصادقة وإدارة الأمان والتشفير (Authentication & Security Manager).
 * 
 * القواعد والقيود الهيكلية المعمارية (Architecture Constraints):
 * -------------------------------------------------------------
 * 1. عدم التعامل مع عناصر الواجهة والـ DOM نهائياً (ممنوع استخدام document, querySelector, innerHTML, classList, style).
 * 2. استخدام Web Crypto API لتوليد Salt عشوائي لكل مستخدم وتشفير كلمة المرور بـ SHA-256.
 * 3. حفظ البيانات في IndexedDB فقط بالشكل التالي: username, passwordHash, salt (بدون حفظ كلمة المرور كنص صريح نهائياً).
 * 4. إنشاء المستخدم الافتراضي (admin) مرة واحدة فقط؛ وإذا كان موجوداً مسبقاً لا يتم تعديله أو حذف بياناته أو إعادة إنشائه.
 * 5. إرجاع نتيجة العملية فقط في شكل كائن نتيجة (Result Object) يحتوي على المفتاح المعرف للرسالة (messageKey) لتقوم ui.js بقراءته من messages.js وعرضه.
 * ============================================================================
 */

import { DB_CONSTANTS } from './constants.js';
import { StorageManager } from './storage.js';
import { SessionManager } from './sessionManager.js';
import { ActivityService } from './activityService.js';
import { ApiClient } from './apiClient.js';

export const AuthService = {
  /**
   * توليد Salt عشوائي آمن بطول مناسب (16 أكتيت / Bytes) بتحويله إلى سلسلة ست عشرية (Hex String)
   * باستعمال Web Crypto API
   * @returns {string} Salt عشوائي في صورة Hex
   */
  generateSalt(byteLength = 16) {
    const array = new Uint8Array(byteLength);
    crypto.getRandomValues(array);
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
  },

  /**
   * تشفير كلمة المرور مع الـ Salt المدمج باستخدام Web Crypto API و SHA-256
   * @param {string} password - كلمة المرور المدخلة
   * @param {string} salt - الـ Salt المخصص للمستخدم
   * @returns {Promise<string>} الناتج المشفر SHA-256 Hex
   */
  async hashPasswordWithSalt(password, salt) {
    const encoder = new TextEncoder();
    // دمج كلمة المرور مع الـ Salt عالي الأمان
    const saltedPassword = password + salt;
    const data = encoder.encode(saltedPassword);
    
    // تنفيذ تشفير SHA-256
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  },

  /**
   * الدالة المسؤولة عن إنشاء المستخدم الافتراضي (Seed User)
   * تضمن عدم التكرار وعدم تعديل المستخدم في حال وجوده مسبقاً داخل IndexedDB.
   * @returns {Promise<Object>} كائن النتيجة { success: boolean, messageKey: string, userExisted: boolean }
   */
  async initSeedUser() {
    try {
      // 1. فحص وجود المستخدم 'admin' مسبقاً في IndexedDB
      const existingUser = await StorageManager.getRecordByIndex(
        DB_CONSTANTS.STORES.USERS,
        'username',
        'admin'
      );

      // إذا كان المستخدم admin موجوداً بالفعل داخل IndexedDB
      // لا يتم إنشاء مستخدم جديد، لا يتم تحديث كلمة المرور، لا يتم حذف المستخدم، لا يتم تعديل أي بيانات.
      if (existingUser) {
        console.log('[AuthService] المستخدم الافتراضي (admin) موجود بالفعل في IndexedDB. لم يتم تعديل أي بيانات.');
        return {
          success: true,
          messageKey: 'SEED_USER_EXISTS',
          userExisted: true
        };
      }

      // 2. إنشاء المستخدم الافتراضي لأول مرة فقط عند عدم وجوده
      const defaultUsername = 'admin';
      const defaultPassword = 'admin123';

      const salt = this.generateSalt();
      const passwordHash = await this.hashPasswordWithSalt(defaultPassword, salt);

      const now = new Date().toISOString();
      const newAdminUser = {
        username: defaultUsername,
        fullName: 'مدير النظام الافتراضي',
        role: 'ADMIN',
        passwordHash: passwordHash,
        salt: salt,
        isActive: true,
        active: true,
        createdAt: now,
        updatedAt: now
      };

      await StorageManager.addRecord(DB_CONSTANTS.STORES.USERS, newAdminUser);
      console.log('[AuthService] تم إنشاء المستخدم الافتراضي (admin) لأول مرة بكلمة مرور مشفرة بـ Salt و SHA-256.');

      return {
        success: true,
        messageKey: 'SEED_USER_CREATED',
        userExisted: false
      };

    } catch (error) {
      console.error('[AuthServiceError] حدث خطأ أثناء فحص/إنشاء المستخدم الافتراضي:', error);
      return {
        success: false,
        messageKey: 'SYSTEM_ERROR',
        error: error.message
      };
    }
  },

  /**
   * عملية تسجيل الدخول والتحقق الأمن من البيانات
   * @param {string} username - اسم المستخدم المدخل
   * @param {string} password - كلمة المرور المدخلة
   * @returns {Promise<Object>} كائن النتيجة { success: boolean, messageKey: string, username?: string }
   */
  async login(username, password) {
    // 1. التحقق التجاري البسيط من المدخلات (Business Logic Validation)
    const cleanUsername = (username || '').trim();
    const cleanPassword = (password || '').trim();

    if (!cleanUsername && !cleanPassword) {
      return { success: false, messageKey: 'FIELDS_REQUIRED' };
    }
    if (!cleanUsername) {
      return { success: false, messageKey: 'USERNAME_REQUIRED' };
    }
    if (!cleanPassword) {
      return { success: false, messageKey: 'PASSWORD_REQUIRED' };
    }

    // 2. المحاولة الأولى: المصادقة عبر الخادم المركزي Central Backend API
    try {
      const authData = await ApiClient.login(cleanUsername, cleanPassword);
      if (authData && authData.user) {
        const userObj = {
          id: authData.user.id,
          username: authData.user.username,
          fullName: authData.user.username === 'admin' ? 'مدير النظام الافتراضي' : authData.user.username,
          role: authData.user.role,
          token: authData.token
        };

        SessionManager.startSession(userObj);

        await ActivityService.logActivity({
          actionType: 'Login',
          screen: 'تسجيل الدخول',
          actionTitle: 'تسجيل دخول بنجاح عبر الخادم المركزي',
          details: `تم دخول المستخدم: "${userObj.username}" - الصلاحية: ${userObj.role}`,
          status: 'نجاح'
        });

        return {
          success: true,
          messageKey: 'LOGIN_SUCCESS',
          username: userObj.username,
          user: userObj
        };
      }
    } catch (apiError) {
      if (apiError.status === 401 || apiError.status === 403) {
        await ActivityService.logActivity({
          actionType: 'Login',
          screen: 'تسجيل الدخول',
          actionTitle: 'محاولة تسجيل دخول فاشلة',
          details: `اسم المستخدم أو كلمة المرور غير صحيحة: "${cleanUsername}"`,
          status: 'فشل',
          errorMessage: apiError.message
        });
        return { success: false, messageKey: 'INVALID_CREDENTIALS' };
      }
      console.warn('[AuthService] تعذر الاتصال بالخادم المركزي للمصادقة، جاري تجربة المحفظة المحلية:', apiError.message);
    }

    try {
      // 3. المحاولة الثانية (Fallback): البحث في IndexedDB المحلي
      const user = await StorageManager.getRecordByIndex(
        DB_CONSTANTS.STORES.USERS,
        'username',
        cleanUsername
      );

      // إذا لم يكن اسم المستخدم موجوداً
      if (!user || !user.salt || !user.passwordHash) {
        await ActivityService.logActivity({
          actionType: 'Login',
          screen: 'تسجيل الدخول',
          actionTitle: 'محاولة تسجيل دخول فاشلة',
          details: `اسم المستخدم غير موجود: "${cleanUsername}"`,
          status: 'فشل',
          errorMessage: 'اسم المستخدم غير صحيح'
        });
        return { success: false, messageKey: 'INVALID_CREDENTIALS' };
      }

      // التحقق من تفعيل الحساب
      if (user.active === false) {
        await ActivityService.logActivity({
          actionType: 'Login',
          screen: 'تسجيل الدخول',
          actionTitle: 'محاولة دخول لحساب معطل',
          details: `محاولة تسجيل دخول لحساب معطل: "${cleanUsername}"`,
          status: 'فشل',
          errorMessage: 'الحساب معطل'
        });
        return { success: false, messageKey: 'INVALID_CREDENTIALS' };
      }

      // إعادة إنشاء الـ Hash بدمج كلمة المرور المدخلة مع salt المستخدم المخزن
      const computedHash = await this.hashPasswordWithSalt(cleanPassword, user.salt);

      if (computedHash === user.passwordHash) {
        SessionManager.startSession(user);

        await ActivityService.logActivity({
          actionType: 'Login',
          screen: 'تسجيل الدخول',
          actionTitle: 'تسجيل دخول بنجاح محلياً',
          details: `تم دخول المستخدم: "${user.username}" (${user.fullName || ''}) - الصلاحية: ${user.role || 'VIEWER'}`,
          status: 'نجاح'
        });

        return {
          success: true,
          messageKey: 'LOGIN_SUCCESS',
          username: user.username,
          user: user
        };
      } else {
        await ActivityService.logActivity({
          actionType: 'Login',
          screen: 'تسجيل الدخول',
          actionTitle: 'كلمة مرور خاطئة',
          details: `كلمة المرور غير صحيحة للمستخدم: "${cleanUsername}"`,
          status: 'فشل',
          errorMessage: 'كلمة المرور خطأ'
        });
        return { success: false, messageKey: 'INVALID_CREDENTIALS' };
      }

    } catch (error) {
      console.error('[AuthServiceError] حدث خطأ أثناء عملية تسجيل الدخول:', error);
      return { success: false, messageKey: 'SYSTEM_ERROR' };
    }
  }
};

console.log('[AuthService] تم تحميل وحدة المصادقة المستقلة والآمنة (Salt + SHA-256 Web Crypto API) بنجاح.');
