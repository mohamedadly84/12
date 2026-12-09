/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/apiClient.js
 * 
 * مسؤولية الملف:
 * --------------
 * العميل البرمجي للاتصال بالخادم المركزي (Central Backend API Client).
 * يربط الواجهة الأمامية بالخادم المركزي عبر HTTP REST API (/api/v1).
 * - معالجة مصادقة JWT ورؤوس Authorization: Bearer.
 * - تحويل وترجمة الحقول بين نمط الكلاينت (camelCase) ونمط السيرفر (snake_case).
 * - معالجة الأخطاء وحالات عدم الاتصال بسلاسة.
 * ============================================================================
 */

const TOKEN_STORAGE_KEY = 'treasury_jwt_token';
const API_BASE_URL = '/api/v1';

export const ApiClient = {
  /**
   * حفظ رمز المصادقة JWT
   * @param {string} token 
   */
  setToken(token) {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  },

  /**
   * فحص ما إذا كان رمز المصادقة منتهي الصلاحية
   * @param {string} token 
   * @returns {boolean}
   */
  isTokenExpired(token) {
    if (!token) return true;
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return true;
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const jsonStr = decodeURIComponent(atob(base64).split('').map(c => {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
      const payload = JSON.parse(jsonStr);
      if (payload.exp && (payload.exp * 1000) <= Date.now()) {
        return true;
      }
      return false;
    } catch {
      return true;
    }
  },

  /**
   * قراءة رمز المصادقة JWT المحفوظ مع التحقق من صلاحيته
   * @returns {string|null}
   */
  getToken() {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) return null;
    if (this.isTokenExpired(token)) {
      this.clearToken();
      return null;
    }
    return token;
  },

  /**
   * مسح رمز المصادقة عند تسجيل الخروج
   */
  clearToken() {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  },

  /**
   * بناء رؤوس الطلب المعتمدة
   * @returns {Object}
   */
  getHeaders() {
    const headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    };
    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const sessionData = localStorage.getItem('treasury_current_session');
      if (sessionData) {
        headers['X-User-Data'] = encodeURIComponent(sessionData);
      }
    } catch (_) {}

    return headers;
  },

  /**
   * تنفيذ طلب HTTP عام مع معالجة الأخطاء
   * @param {string} endpoint 
   * @param {Object} options 
   * @returns {Promise<any>}
   */
  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const config = {
      ...options,
      headers: {
        ...this.getHeaders(),
        ...(options.headers || {})
      }
    };

    try {
      const response = await fetch(url, config);
      const json = await response.json().catch(() => ({}));

      if (!response.ok) {
        const errorMsg = json.message || json.error || `خطأ في الاتصال بالخادم (${response.status})`;
        const error = new Error(errorMsg);
        error.status = response.status;
        error.code = json.code;
        throw error;
      }

      return json.data !== undefined ? json.data : json;
    } catch (err) {
      if (err.name === 'TypeError' && err.message.includes('fetch')) {
        console.warn('[ApiClient] الخادم غير متاح حالياً.');
      }
      throw err;
    }
  },

  // --- Auth Operations ---
  async login(username, password) {
    const data = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });
    if (data && data.token) {
      this.setToken(data.token);
    }
    return data;
  },

  async getMe() {
    return await this.request('/auth/me');
  },

  // --- Users Operations ---
  async getUsers() {
    const users = await this.request('/users');
    return users.map(u => ({
      id: u.id,
      username: u.username,
      fullName: u.username === 'admin' ? 'مدير النظام الافتراضي' : u.username,
      role: u.role,
      active: u.active !== false,
      createdAt: u.created_at,
      updatedAt: u.created_at
    }));
  },

  async createUser(userData) {
    const payload = {
      username: userData.username,
      password: userData.password || userData.passwordHash || '123456',
      role: userData.role || 'VIEWER'
    };
    const created = await this.request('/users', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return {
      id: created.id,
      username: created.username,
      fullName: created.username,
      role: created.role,
      active: created.active !== false
    };
  },

  async updateUser(id, userData) {
    const payload = {
      username: userData.username,
      role: userData.role,
      active: userData.active !== false
    };
    if (userData.password) {
      payload.password = userData.password;
    }
    const updated = await this.request(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    return {
      id: updated.id,
      username: updated.username,
      fullName: updated.username,
      role: updated.role,
      active: updated.active !== false
    };
  },

  async deleteUser(id) {
    return await this.request(`/users/${id}`, { method: 'DELETE' });
  },

  // --- Incomes Operations ---
  async getIncomes() {
    const list = await this.request('/incomes');
    return list.map(item => ({
      id: item.id,
      operationNumber: item.operation_number,
      date: item.date,
      amount: Number(item.amount),
      vatRate: Number(item.vat_rate || 0),
      vatAmount: Number(item.vat_amount || 0),
      netAmount: Number(item.net_amount || item.amount),
      categoryId: item.category_id,
      userId: item.user_id,
      jobFileId: item.job_file_id,
      description: item.statement || '',
      notes: item.notes || '',
      createdAt: item.created_at,
      updatedAt: item.created_at
    }));
  },

  async createIncome(data) {
    const payload = {
      operation_number: data.operationNumber,
      date: data.date,
      amount: data.amount,
      vat_rate: data.vatRate || 0,
      category_id: data.categoryId,
      job_file_id: data.jobFileId,
      statement: data.description || data.statement,
      notes: data.notes
    };
    const created = await this.request('/incomes', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return {
      id: created.id,
      operationNumber: created.operation_number,
      date: created.date,
      amount: Number(created.amount),
      vatRate: Number(created.vat_rate || 0),
      vatAmount: Number(created.vat_amount || 0),
      netAmount: Number(created.net_amount || created.amount),
      categoryId: created.category_id,
      userId: created.user_id,
      jobFileId: created.job_file_id,
      description: created.statement || '',
      notes: created.notes || ''
    };
  },

  async updateIncome(id, data) {
    const payload = {
      operation_number: data.operationNumber,
      date: data.date,
      amount: data.amount,
      vat_rate: data.vatRate || 0,
      category_id: data.categoryId,
      job_file_id: data.jobFileId,
      statement: data.description || data.statement,
      notes: data.notes
    };
    const updated = await this.request(`/incomes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    return {
      id: updated.id,
      operationNumber: updated.operation_number,
      date: updated.date,
      amount: Number(updated.amount),
      vatRate: Number(updated.vat_rate || 0),
      vatAmount: Number(updated.vat_amount || 0),
      netAmount: Number(updated.net_amount || updated.amount),
      categoryId: updated.category_id,
      userId: updated.user_id,
      jobFileId: updated.job_file_id,
      description: updated.statement || '',
      notes: updated.notes || ''
    };
  },

  async deleteIncome(id) {
    return await this.request(`/incomes/${id}`, { method: 'DELETE' });
  },

  // --- Expenses Operations ---
  async getExpenses() {
    const list = await this.request('/expenses');
    return list.map(item => ({
      id: item.id,
      operationNumber: item.operation_number,
      date: item.date,
      amount: Number(item.amount),
      vatRate: Number(item.vat_rate || 0),
      vatAmount: Number(item.vat_amount || 0),
      netAmount: Number(item.net_amount || item.amount),
      categoryId: item.category_id,
      userId: item.user_id,
      jobFileId: item.job_file_id,
      employeeId: item.employee_id,
      isAdvance: !!item.is_advance,
      description: item.statement || '',
      notes: item.notes || '',
      createdAt: item.created_at,
      updatedAt: item.created_at
    }));
  },

  async createExpense(data) {
    const payload = {
      operation_number: data.operationNumber,
      date: data.date,
      amount: data.amount,
      vat_rate: data.vatRate || 0,
      category_id: data.categoryId,
      job_file_id: data.jobFileId,
      employee_id: data.employeeId,
      is_advance: data.isAdvance ? true : false,
      statement: data.description || data.statement,
      notes: data.notes
    };
    const created = await this.request('/expenses', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return {
      id: created.id,
      operationNumber: created.operation_number,
      date: created.date,
      amount: Number(created.amount),
      vatRate: Number(created.vat_rate || 0),
      vatAmount: Number(created.vat_amount || 0),
      netAmount: Number(created.net_amount || created.amount),
      categoryId: created.category_id,
      userId: created.user_id,
      jobFileId: created.job_file_id,
      employeeId: created.employee_id,
      isAdvance: !!created.is_advance,
      description: created.statement || '',
      notes: created.notes || ''
    };
  },

  async updateExpense(id, data) {
    const payload = {
      operation_number: data.operationNumber,
      date: data.date,
      amount: data.amount,
      vat_rate: data.vatRate || 0,
      category_id: data.categoryId,
      job_file_id: data.jobFileId,
      employee_id: data.employeeId,
      is_advance: data.isAdvance ? true : false,
      statement: data.description || data.statement,
      notes: data.notes
    };
    const updated = await this.request(`/expenses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    return {
      id: updated.id,
      operationNumber: updated.operation_number,
      date: updated.date,
      amount: Number(updated.amount),
      vatRate: Number(updated.vat_rate || 0),
      vatAmount: Number(updated.vat_amount || 0),
      netAmount: Number(updated.net_amount || updated.amount),
      categoryId: updated.category_id,
      userId: updated.user_id,
      jobFileId: updated.job_file_id,
      employeeId: updated.employee_id,
      isAdvance: !!updated.is_advance,
      description: updated.statement || '',
      notes: updated.notes || ''
    };
  },

  async deleteExpense(id) {
    return await this.request(`/expenses/${id}`, { method: 'DELETE' });
  },

  // --- Categories Operations ---
  async getCategories() {
    const list = await this.request('/categories');
    return list.map(c => ({
      id: c.id,
      name: c.name,
      type: String(c.type || '').toLowerCase(),
      description: c.notes || '',
      notes: c.notes || '',
      createdAt: c.created_at
    }));
  },

  async createCategory(data) {
    const created = await this.request('/categories', {
      method: 'POST',
      body: JSON.stringify({
        name: data.name,
        type: data.type,
        notes: data.description || data.notes
      })
    });
    return {
      id: created.id,
      name: created.name,
      type: created.type,
      description: created.notes || '',
      notes: created.notes || ''
    };
  },

  async updateCategory(id, data) {
    const updated = await this.request(`/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        name: data.name,
        type: data.type,
        notes: data.description || data.notes
      })
    });
    return {
      id: updated.id,
      name: updated.name,
      type: updated.type,
      description: updated.notes || '',
      notes: updated.notes || ''
    };
  },

  async deleteCategory(id) {
    return await this.request(`/categories/${id}`, { method: 'DELETE' });
  },

  // --- City Authorities Operations ---
  async getCityAuthorities() {
    const list = await this.request('/city-authorities');
    return list.map(c => ({
      id: c.id,
      name: c.name,
      status: c.status || 'ACTIVE',
      notes: c.notes || '',
      createdAt: c.created_at
    }));
  },

  async createCityAuthority(data) {
    const created = await this.request('/city-authorities', {
      method: 'POST',
      body: JSON.stringify({
        name: data.name,
        status: data.status || 'ACTIVE',
        notes: data.notes
      })
    });
    return {
      id: created.id,
      name: created.name,
      status: created.status,
      notes: created.notes || ''
    };
  },

  async updateCityAuthority(id, data) {
    const updated = await this.request(`/city-authorities/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        name: data.name,
        status: data.status,
        notes: data.notes
      })
    });
    return {
      id: updated.id,
      name: updated.name,
      status: updated.status,
      notes: updated.notes || ''
    };
  },

  async deleteCityAuthority(id) {
    return await this.request(`/city-authorities/${id}`, { method: 'DELETE' });
  },

  // --- Areas Operations ---
  async getAreas() {
    const list = await this.request('/areas');
    return list.map(a => ({
      id: a.id,
      cityAuthorityId: a.city_authority_id,
      name: a.name,
      status: a.status || 'ACTIVE',
      notes: a.notes || '',
      createdAt: a.created_at
    }));
  },

  async createArea(data) {
    const created = await this.request('/areas', {
      method: 'POST',
      body: JSON.stringify({
        city_authority_id: data.cityAuthorityId,
        name: data.name,
        status: data.status || 'ACTIVE',
        notes: data.notes
      })
    });
    return {
      id: created.id,
      cityAuthorityId: created.city_authority_id,
      name: created.name,
      status: created.status,
      notes: created.notes || ''
    };
  },

  async updateArea(id, data) {
    const updated = await this.request(`/areas/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        city_authority_id: data.cityAuthorityId,
        name: data.name,
        status: data.status,
        notes: data.notes
      })
    });
    return {
      id: updated.id,
      cityAuthorityId: updated.city_authority_id,
      name: updated.name,
      status: updated.status,
      notes: updated.notes || ''
    };
  },

  async deleteArea(id) {
    return await this.request(`/areas/${id}`, { method: 'DELETE' });
  },

  // --- Land Parcels Operations ---
  async getLandParcels() {
    const list = await this.request('/land-parcels');
    return list.map(p => ({
      id: p.id,
      areaId: p.area_id,
      cityAuthorityId: p.city_authority_id,
      parcelNumber: p.parcel_number,
      notes: p.notes || '',
      createdAt: p.created_at
    }));
  },

  async createLandParcel(data) {
    const created = await this.request('/land-parcels', {
      method: 'POST',
      body: JSON.stringify({
        area_id: data.areaId,
        city_authority_id: data.cityAuthorityId,
        parcel_number: data.parcelNumber,
        notes: data.notes
      })
    });
    return {
      id: created.id,
      areaId: created.area_id,
      cityAuthorityId: created.city_authority_id,
      parcelNumber: created.parcel_number,
      notes: created.notes || ''
    };
  },

  async updateLandParcel(id, data) {
    const updated = await this.request(`/land-parcels/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        area_id: data.areaId,
        city_authority_id: data.cityAuthorityId,
        parcel_number: data.parcelNumber,
        notes: data.notes
      })
    });
    return {
      id: updated.id,
      areaId: updated.area_id,
      cityAuthorityId: updated.city_authority_id,
      parcelNumber: updated.parcel_number,
      notes: updated.notes || ''
    };
  },

  async deleteLandParcel(id) {
    return await this.request(`/land-parcels/${id}`, { method: 'DELETE' });
  },

  // --- Clients Operations ---
  async getClients() {
    const list = await this.request('/clients');
    return list.map(c => ({
      id: c.id,
      name: c.name,
      phone: c.phone || '',
      notes: c.notes || '',
      createdAt: c.created_at
    }));
  },

  async createClient(data) {
    const created = await this.request('/clients', {
      method: 'POST',
      body: JSON.stringify({
        name: data.name,
        phone: data.phone,
        notes: data.notes
      })
    });
    return {
      id: created.id,
      name: created.name,
      phone: created.phone || '',
      notes: created.notes || ''
    };
  },

  async updateClient(id, data) {
    const updated = await this.request(`/clients/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        name: data.name,
        phone: data.phone,
        notes: data.notes
      })
    });
    return {
      id: updated.id,
      name: updated.name,
      phone: updated.phone || '',
      notes: updated.notes || ''
    };
  },

  async deleteClient(id) {
    return await this.request(`/clients/${id}`, { method: 'DELETE' });
  },

  // --- Job Files Operations ---
  async getJobFiles() {
    const list = await this.request('/job-files');
    return list.map(j => {
      const stmt = j.job_statement || j.statement || j.jobStatement || '';
      return {
        id: j.id,
        fileNumber: j.file_number || j.fileNumber,
        cityAuthorityId: j.city_authority_id || j.cityAuthorityId,
        areaId: j.area_id || j.areaId,
        landParcelId: j.land_parcel_id || j.landParcelId,
        clientId: j.client_id || j.clientId,
        jobStatement: stmt,
        statement: stmt,
        openDate: j.open_date || j.openDate || (j.created_at ? j.created_at.split('T')[0] : ''),
        status: j.status || 'OPEN',
        notes: j.notes || '',
        createdAt: j.created_at || j.createdAt
      };
    });
  },

  async createJobFile(data) {
    const stmt = (data.jobStatement || data.statement || '').trim();
    const created = await this.request('/job-files', {
      method: 'POST',
      body: JSON.stringify({
        file_number: data.fileNumber,
        city_authority_id: data.cityAuthorityId,
        area_id: data.areaId,
        land_parcel_id: data.landParcelId,
        client_id: data.clientId,
        job_statement: stmt,
        statement: stmt,
        open_date: data.openDate,
        status: data.status || 'OPEN',
        notes: data.notes
      })
    });
    const finalStmt = created.job_statement || created.statement || created.jobStatement || stmt;
    return {
      id: created.id,
      fileNumber: created.file_number || created.fileNumber,
      cityAuthorityId: created.city_authority_id || created.cityAuthorityId,
      areaId: created.area_id || created.areaId,
      landParcelId: created.land_parcel_id || created.landParcelId,
      clientId: created.client_id || created.clientId,
      jobStatement: finalStmt,
      statement: finalStmt,
      openDate: created.open_date || created.openDate || data.openDate,
      status: created.status || 'OPEN',
      notes: created.notes || ''
    };
  },

  async updateJobFile(id, data) {
    const stmt = (data.jobStatement || data.statement || '').trim();
    const updated = await this.request(`/job-files/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        file_number: data.fileNumber,
        city_authority_id: data.cityAuthorityId,
        area_id: data.areaId,
        land_parcel_id: data.landParcelId,
        client_id: data.clientId,
        job_statement: stmt,
        statement: stmt,
        open_date: data.openDate,
        status: data.status,
        notes: data.notes
      })
    });
    const finalStmt = updated.job_statement || updated.statement || updated.jobStatement || stmt;
    return {
      id: updated.id,
      fileNumber: updated.file_number || updated.fileNumber,
      cityAuthorityId: updated.city_authority_id || updated.cityAuthorityId,
      areaId: updated.area_id || updated.areaId,
      landParcelId: updated.land_parcel_id || updated.landParcelId,
      clientId: updated.client_id || updated.clientId,
      jobStatement: finalStmt,
      statement: finalStmt,
      openDate: updated.open_date || updated.openDate || data.openDate,
      status: updated.status || 'OPEN',
      notes: updated.notes || ''
    };
  },

  async deleteJobFile(id) {
    return await this.request(`/job-files/${id}`, { method: 'DELETE' });
  },

  // --- Employees Operations ---
  async getEmployees() {
    const list = await this.request('/employees');
    return list.map(e => ({
      id: e.id,
      name: e.name,
      phone: e.phone || '',
      jobTitle: e.job_title || '',
      notes: e.notes || '',
      createdAt: e.created_at
    }));
  },

  async createEmployee(data) {
    const created = await this.request('/employees', {
      method: 'POST',
      body: JSON.stringify({
        name: data.name,
        phone: data.phone,
        job_title: data.jobTitle,
        notes: data.notes
      })
    });
    return {
      id: created.id,
      name: created.name,
      phone: created.phone || '',
      jobTitle: created.job_title || '',
      notes: created.notes || ''
    };
  },

  async updateEmployee(id, data) {
    const updated = await this.request(`/employees/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        name: data.name,
        phone: data.phone,
        job_title: data.jobTitle,
        notes: data.notes
      })
    });
    return {
      id: updated.id,
      name: updated.name,
      phone: updated.phone || '',
      jobTitle: updated.job_title || '',
      notes: updated.notes || ''
    };
  },

  async deleteEmployee(id) {
    return await this.request(`/employees/${id}`, { method: 'DELETE' });
  },

  // --- Settings Operations ---
  async getSettings() {
    return await this.request('/settings');
  },

  async updateSetting(key, value) {
    return await this.request('/settings', {
      method: 'PUT',
      body: JSON.stringify({ key, value })
    });
  },

  // --- Audit Logs Operations ---
  async getAuditLogs() {
    return await this.request('/audit-logs');
  },

  // --- Backup & Restore Operations (النسخ الاحتياطي الشامل المركزي) ---
  async getBackup() {
    return await this.request('/backup');
  },

  async restoreBackup(backupData) {
    return await this.request('/backup/restore', {
      method: 'POST',
      body: JSON.stringify(backupData)
    });
  }
};

console.log('[ApiClient] تم تحميل عميل الخادم المركزي (Central Backend API Client) بنجاح.');
