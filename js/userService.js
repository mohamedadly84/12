/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/userService.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة إدارة خدمات المستخدمين والمنطق التجاري (User Business Logic Service).
 * تقتصر مسؤوليتها على:
 * - قراءة، إضافة، تعديل، حذف، وتغيير حالة تفعيل المستخدمين في IndexedDB.
 * - التشفير الآمن لكلمات المرور باستخدام Web Crypto API (Salt + SHA-256).
 * - التحقق من عدم تكرار اسم المستخدم.
 * - حماية مدير النظام: منع حذف أو تعطيل آخر ADMIN مسجل في النظام.
 * - تسجيل عمليات (إضافة، تعديل، حذف، تفعيل، تعطيل) داخل جدول audit_logs.
 * 
 * القواعد والقيود المعمارية:
 * --------------------------
 * 1. ممنوع أي تعامل مباشر مع DOM داخل هذا الملف نهائياً.
 * 2. الأدوار المعتمدة حصراً: ADMIN, ACCOUNTANT, TREASURER, VIEWER.
 * 3. العمليات بنسبة 100% Offline.
 * ============================================================================
 */

import { DB_CONSTANTS } from './constants.js';
import { StorageManager } from './storage.js';
import { AuthService } from './auth.js';
import { MESSAGES } from './messages.js';
import { SessionManager } from './sessionManager.js';
import { ActivityService } from './activityService.js';
import { ApiClient } from './apiClient.js';

export const APPROVED_ROLES = ['ADMIN', 'ACCOUNTANT', 'TREASURER', 'VIEWER'];

export const UserService = {
  /**
   * جلب جميع المستخدمين المسجلين في IndexedDB
   * @returns {Promise<Array>}
   */
  async getAllUsers() {
    try {
      const users = await ApiClient.getUsers();
      if (Array.isArray(users)) {
        return users.sort((a, b) => (b.id || 0) - (a.id || 0));
      }
    } catch (e) {
      console.warn('[UserService] تعذر جلب المستخدمين من الخادم، جاري استخدام التخزين المحلي:', e.message);
    }
    const users = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.USERS);
    return users.sort((a, b) => (b.id || 0) - (a.id || 0));
  },

  /**
   * جلب مستخدم محدد بالمعرف ID
   * @param {number|string} id 
   * @returns {Promise<Object|null>}
   */
  async getUserById(id) {
    const numId = Number(id);
    try {
      const allUsers = await this.getAllUsers();
      const found = allUsers.find(u => Number(u.id) === numId);
      if (found) return found;
    } catch (e) {}
    return await StorageManager.getRecordById(DB_CONSTANTS.STORES.USERS, numId);
  },

  /**
   * جلب مستخدم حسب اسم المستخدم
   * @param {string} username 
   * @returns {Promise<Object|null>}
   */
  async getUserByUsername(username) {
    if (!username) return null;
    const cleanUsername = username.trim().toLowerCase();
    try {
      const allUsers = await this.getAllUsers();
      const found = allUsers.find(u => (u.username || '').trim().toLowerCase() === cleanUsername);
      if (found) return found;
    } catch (e) {}
    return await StorageManager.getRecordByIndex(
      DB_CONSTANTS.STORES.USERS,
      'username',
      username.trim()
    );
  },

  /**
   * البحث عن المستخدمين باسم المستخدم أو الاسم الكامل
   * @param {string} query 
   * @returns {Promise<Array>}
   */
  async searchUsers(query) {
    const allUsers = await this.getAllUsers();
    if (!query || !query.trim()) return allUsers;

    const q = query.trim().toLowerCase();
    return allUsers.filter(u => 
      (u.username && u.username.toLowerCase().includes(q)) ||
      (u.fullName && u.fullName.toLowerCase().includes(q))
    );
  },

  /**
   * التحقق مما إذا كان اسم المستخدم مكرراً في قاعدة البيانات
   * @param {string} username 
   * @param {number|string|null} excludeId - المعرف المراد استثناؤه عند التعديل
   * @returns {Promise<boolean>}
   */
  async isDuplicateUsername(username, excludeId = null) {
    if (!username || !username.trim()) return false;
    const cleanUsername = username.trim().toLowerCase();
    let allUsers = [];
    try {
      allUsers = await this.getAllUsers();
    } catch (e) {
      allUsers = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.USERS);
    }

    return allUsers.some(u => {
      if (excludeId !== null && excludeId !== undefined && Number(u.id) === Number(excludeId)) {
        return false;
      }
      return (u.username || '').trim().toLowerCase() === cleanUsername;
    });
  },

  /**
   * إحصاء عدد مديري النظام (ADMIN) المتاحين والنشطين
   * @returns {Promise<{totalAdmins: number, activeAdmins: number}>}
   */
  async countAdminUsers() {
    let allUsers = [];
    try {
      allUsers = await this.getAllUsers();
    } catch (e) {
      allUsers = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.USERS);
    }
    
    let totalAdmins = 0;
    let activeAdmins = 0;

    allUsers.forEach(u => {
      const role = (u.role || '').toUpperCase();
      if (role === 'ADMIN') {
        totalAdmins++;
        if (u.active !== false) {
          activeAdmins++;
        }
      }
    });

    return { totalAdmins, activeAdmins };
  },

  /**
   * تسجيل عملية جديدة في جدول التدقيق audit_logs
   * @param {string} action - نوع العملية
   * @param {string} details - التفاصيل
   */
  async logAudit(action, details) {
    await ActivityService.logActivity({
      actionType: 'User',
      screen: 'إدارة المستخدمين',
      actionTitle: action,
      details: details,
      status: 'نجاح'
    });
  },

  /**
   * إعادة تعيين كلمة السر لمستخدم (ADMIN فقط)
   * @param {number|string} id 
   * @param {string} newPassword 
   * @returns {Promise<Object>}
   */
  async resetPassword(id, newPassword) {
    if (SessionManager.isReadOnly()) {
      throw new Error(MESSAGES.READONLY_PERMISSION_DENIED);
    }
    if (!SessionManager.hasRole('ADMIN')) {
      throw new Error(MESSAGES.UNAUTHORIZED_ACCESS);
    }

    const numId = Number(id);
    const existingUser = await this.getUserById(numId);
    if (!existingUser) {
      throw new Error(MESSAGES.USER_NOT_FOUND || 'المستخدم غير موجود');
    }

    const cleanPassword = (newPassword || '').trim();
    if (!cleanPassword) {
      throw new Error(MESSAGES.PASSWORD_REQUIRED);
    }

    const newSalt = AuthService.generateSalt(16);
    const newPasswordHash = await AuthService.hashPasswordWithSalt(cleanPassword, newSalt);

    const updatedRecord = {
      ...existingUser,
      salt: newSalt,
      passwordHash: newPasswordHash,
      updatedAt: new Date().toISOString()
    };

    try {
      await ApiClient.updateUser(numId, {
        username: existingUser.username,
        role: existingUser.role,
        password: cleanPassword
      });
    } catch (e) {
      console.warn('[UserService] تعذر تحديث كلمة السر عبر الخادم، التعديل المحلي:', e.message);
    }

    await StorageManager.updateRecord(DB_CONSTANTS.STORES.USERS, updatedRecord);

    await ActivityService.logActivity({
      actionType: 'Reset Password',
      screen: 'إدارة المستخدمين',
      actionTitle: 'إعادة تعيين كلمة السر',
      details: `تم إعادة تعيين كلمة السر للمستخدم: "${existingUser.username}" (${existingUser.fullName || ''})`,
      status: 'نجاح'
    });

    return updatedRecord;
  },

  /**
   * إضافة مستخدم جديد
   * @param {Object} data { username, fullName, password, role, active }
   * @returns {Promise<Object>}
   */
  async addUser(data) {
    if (SessionManager.isReadOnly()) {
      throw new Error(MESSAGES.READONLY_PERMISSION_DENIED);
    }
    if (!SessionManager.hasRole('ADMIN')) {
      throw new Error(MESSAGES.UNAUTHORIZED_ACCESS);
    }

    const cleanUsername = (data.username || '').trim();
    const cleanFullName = (data.fullName || '').trim();
    const cleanPassword = (data.password || '').trim();
    const roleUpper = (data.role || '').toUpperCase();
    const isActive = data.active !== undefined ? Boolean(data.active) : true;

    // 1. التحقق من المدخلات الأساسية
    if (!cleanUsername) {
      throw new Error(MESSAGES.USERNAME_REQUIRED);
    }
    if (!cleanFullName) {
      throw new Error(MESSAGES.USER_FULLNAME_REQUIRED || 'يرجى إدخال الاسم الكامل');
    }
    if (!cleanPassword) {
      throw new Error(MESSAGES.PASSWORD_REQUIRED);
    }
    if (!APPROVED_ROLES.includes(roleUpper)) {
      throw new Error(MESSAGES.USER_ROLE_REQUIRED || 'يرجى اختيار دور صالح للمستخدم');
    }

    // 2. فحص تكرار اسم المستخدم
    const isDuplicate = await this.isDuplicateUsername(cleanUsername);
    if (isDuplicate) {
      throw new Error(MESSAGES.USER_DUPLICATE_USERNAME || 'اسم المستخدم موجود بالفعل، يرجى اختيار اسم آخر');
    }

    // 3. التشفير الآمن لكلمة المرور باستعمال Web Crypto API
    const salt = AuthService.generateSalt(16);
    const passwordHash = await AuthService.hashPasswordWithSalt(cleanPassword, salt);

    const now = new Date().toISOString();
    const userRecord = {
      username: cleanUsername,
      fullName: cleanFullName,
      role: roleUpper,
      passwordHash: passwordHash,
      salt: salt,
      isActive: isActive,
      active: isActive,
      createdAt: now,
      updatedAt: now
    };

    // 4. إرسال المستخدم إلى الخادم المركزي (Central Backend API) والتسجيل في PostgreSQL
    try {
      const serverCreated = await ApiClient.createUser({
        username: cleanUsername,
        password: cleanPassword,
        role: roleUpper,
        fullName: cleanFullName,
        active: isActive
      });

      if (serverCreated && serverCreated.id) {
        userRecord.id = serverCreated.id;
        userRecord.username = serverCreated.username;
        userRecord.role = serverCreated.role;
        userRecord.active = serverCreated.active;
        await StorageManager.addRecord(DB_CONSTANTS.STORES.USERS, userRecord).catch(() => {});
        
        await this.logAudit(
          'إضافة مستخدم',
          `تم إضافة المستخدم جديد: "${cleanUsername}" (${cleanFullName}) - الدور: ${roleUpper} - الحالة: ${isActive ? 'مفعل' : 'معطل'}`
        );

        return userRecord;
      }
    } catch (e) {
      console.warn('[UserService] تعذر الإضافة عبر الخادم، الحفظ المحلي:', e.message);
      if (e.status === 400 || (e.message && (e.message.includes('already exists') || e.message.includes('موجود')))) {
        throw new Error(MESSAGES.USER_DUPLICATE_USERNAME || 'اسم المستخدم موجود بالفعل، يرجى اختيار اسم آخر');
      }
    }

    // 5. حفظ محلي احتياطي عند تعذر الاتصال بالخادم
    const newId = await StorageManager.addRecord(DB_CONSTANTS.STORES.USERS, userRecord);
    userRecord.id = newId;

    await this.logAudit(
      'إضافة مستخدم',
      `تم إضافة المستخدم جديد (محلياً): "${cleanUsername}" (${cleanFullName}) - الدور: ${roleUpper} - الحالة: ${isActive ? 'مفعل' : 'معطل'}`
    );

    return userRecord;
  },

  /**
   * تعديل بيانات مستخدم موجود
   * @param {number|string} id 
   * @param {Object} data { fullName, role, active, password }
   * @returns {Promise<Object>}
   */
  async updateUser(id, data) {
    if (SessionManager.isReadOnly()) {
      throw new Error(MESSAGES.READONLY_PERMISSION_DENIED);
    }
    if (!SessionManager.hasRole('ADMIN')) {
      throw new Error(MESSAGES.UNAUTHORIZED_ACCESS);
    }

    const numId = Number(id);
    const existingUser = await this.getUserById(numId);
    if (!existingUser) {
      throw new Error(MESSAGES.USER_NOT_FOUND || 'المستخدم غير موجود');
    }

    const cleanFullName = (data.fullName || '').trim();
    const newRole = (data.role || existingUser.role || '').toUpperCase();
    const newActiveState = data.active !== undefined ? Boolean(data.active) : (existingUser.active !== false);
    const currentRole = (existingUser.role || '').toUpperCase();
    const currentActive = existingUser.active !== false;

    if (!cleanFullName) {
      throw new Error(MESSAGES.USER_FULLNAME_REQUIRED || 'يرجى إدخال الاسم الكامل');
    }
    if (!APPROVED_ROLES.includes(newRole)) {
      throw new Error(MESSAGES.USER_ROLE_REQUIRED || 'يرجى اختيار دور صالح للمستخدم');
    }

    // فحص حماية آخر ADMIN
    const { totalAdmins, activeAdmins } = await this.countAdminUsers();

    // إذا كان المستخدم حالياً مدير نظام وتغير دوره لغير مدير
    if (currentRole === 'ADMIN' && newRole !== 'ADMIN') {
      if (totalAdmins <= 1) {
        throw new Error(MESSAGES.USER_CANNOT_DELETE_LAST_ADMIN || 'لا يمكن حذف أو تغيير دور آخر مدير نظام (ADMIN) في البرنامج');
      }
    }

    // إذا كان المستخدم حالياً مدير نظام نشط وسيتم تعطيله
    if (currentRole === 'ADMIN' && currentActive && !newActiveState) {
      if (activeAdmins <= 1) {
        throw new Error(MESSAGES.USER_CANNOT_DEACTIVATE_LAST_ADMIN || 'لا يمكن تعطيل آخر مدير نظام (ADMIN) نشط في البرنامج');
      }
    }

    const now = new Date().toISOString();
    const updatedRecord = {
      id: numId,
      username: existingUser.username,
      fullName: cleanFullName,
      role: newRole,
      passwordHash: existingUser.passwordHash || '',
      salt: existingUser.salt || '',
      isActive: newActiveState,
      active: newActiveState,
      createdAt: existingUser.createdAt || now,
      updatedAt: now
    };

    // إذا تم تقديم كلمة مرور جديدة
    if (data.password && data.password.trim()) {
      const newSalt = AuthService.generateSalt(16);
      const newHash = await AuthService.hashPasswordWithSalt(data.password.trim(), newSalt);
      updatedRecord.salt = newSalt;
      updatedRecord.passwordHash = newHash;
    }

    try {
      const serverUpdated = await ApiClient.updateUser(numId, {
        username: existingUser.username,
        role: newRole,
        active: newActiveState,
        password: data.password && data.password.trim() ? data.password.trim() : undefined
      });

      if (serverUpdated) {
        await StorageManager.updateRecord(DB_CONSTANTS.STORES.USERS, updatedRecord).catch(() => {});
        await this.logAudit(
          'تعديل مستخدم',
          `تم تعديل بيانات المستخدم: "${existingUser.username}" (${cleanFullName}) - الدور: ${newRole} - الحالة: ${newActiveState ? 'مفعل' : 'معطل'}`
        );
        return updatedRecord;
      }
    } catch (e) {
      console.warn('[UserService] تعذر التعديل عبر الخادم، التعديل المحلي:', e.message);
    }

    // حفظ التحديثات المحلية احتياطياً
    await StorageManager.updateRecord(DB_CONSTANTS.STORES.USERS, updatedRecord);

    // تسجيل الحركة في audit_logs
    await this.logAudit(
      'تعديل مستخدم',
      `تم تعديل بيانات المستخدم: "${existingUser.username}" (${cleanFullName}) - الدور: ${newRole} - الحالة: ${newActiveState ? 'مفعل' : 'معطل'}`
    );

    return updatedRecord;
  },

  /**
   * حذف مستخدم مع حماية آخر ADMIN
   * @param {number|string} id 
   * @returns {Promise<boolean>}
   */
  async deleteUser(id) {
    if (SessionManager.isReadOnly()) {
      throw new Error(MESSAGES.READONLY_PERMISSION_DENIED);
    }
    if (!SessionManager.hasRole('ADMIN')) {
      throw new Error(MESSAGES.UNAUTHORIZED_ACCESS);
    }

    const numId = Number(id);
    const existingUser = await this.getUserById(numId);
    if (!existingUser) {
      throw new Error(MESSAGES.USER_NOT_FOUND || 'المستخدم غير موجود');
    }

    const userRole = (existingUser.role || '').toUpperCase();
    if (userRole === 'ADMIN') {
      const { totalAdmins } = await this.countAdminUsers();
      if (totalAdmins <= 1) {
        throw new Error(MESSAGES.USER_CANNOT_DELETE_LAST_ADMIN || 'لا يمكن حذف آخر مدير نظام (ADMIN) في البرنامج');
      }
    }

    try {
      await ApiClient.deleteUser(numId);
    } catch (e) {
      console.warn('[UserService] تعذر الحذف عبر الخادم، الحذف المحلي:', e.message);
    }

    await StorageManager.deleteRecord(DB_CONSTANTS.STORES.USERS, numId);

    // تسجيل الحركة في audit_logs
    await this.logAudit(
      'حذف مستخدم',
      `تم حذف المستخدم: "${existingUser.username}" (${existingUser.fullName || ''})`
    );

    return true;
  },

  /**
   * تفعيل أو تعطيل حساب مستخدم
   * @param {number|string} id 
   * @param {boolean} targetState - القيمة المراد تطبيقها
   * @returns {Promise<Object>}
   */
  async toggleUserActive(id, targetState) {
    if (SessionManager.isReadOnly()) {
      throw new Error(MESSAGES.READONLY_PERMISSION_DENIED);
    }
    if (!SessionManager.hasRole('ADMIN')) {
      throw new Error(MESSAGES.UNAUTHORIZED_ACCESS);
    }

    const numId = Number(id);
    const existingUser = await this.getUserById(numId);
    if (!existingUser) {
      throw new Error(MESSAGES.USER_NOT_FOUND || 'المستخدم غير موجود');
    }

    const userRole = (existingUser.role || '').toUpperCase();
    const currentActive = existingUser.active !== false;

    // في حال تعطيل مدير نظام
    if (userRole === 'ADMIN' && currentActive && !targetState) {
      const { activeAdmins } = await this.countAdminUsers();
      if (activeAdmins <= 1) {
        throw new Error(MESSAGES.USER_CANNOT_DEACTIVATE_LAST_ADMIN || 'لا يمكن تعطيل آخر مدير نظام (ADMIN) نشط في البرنامج');
      }
    }

    const updatedRecord = {
      ...existingUser,
      active: targetState,
      updatedAt: new Date().toISOString()
    };

    try {
      await ApiClient.updateUser(numId, {
        username: existingUser.username,
        role: existingUser.role,
        active: targetState
      });
    } catch (e) {
      console.warn('[UserService] تعذر التبديل عبر الخادم، التعديل المحلي:', e.message);
    }

    await StorageManager.updateRecord(DB_CONSTANTS.STORES.USERS, updatedRecord);

    const actionText = targetState ? 'تفعيل مستخدم' : 'تعطيل مستخدم';
    await this.logAudit(
      actionText,
      `تم ${actionText}: "${existingUser.username}"`
    );

    return updatedRecord;
  }
};

console.log('[UserService] تم تحميل وحدة خدمات إدارة المستخدمين V1.1.0 بنجاح.');
