/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/projectManagementUI.js
 * 
 * مسؤولية الملف:
 * --------------
 * وحدة إدارة الواجهة الموحدة لإدارة المشاريع وبينات الأعمال (Phase 5).
 * - تشمل إدارة أجهزة المدن، المناطق، قطع الأراضي، العملاء، وبيانات الأعمال.
 * - التفاعل الكامل مع الجداول، النماذج، المودالات، وعمليات الإضافة والتعديل والحذف.
 * ============================================================================
 */

import { CityAuthorityService } from './cityAuthorityService.js';
import { AreaService } from './areaService.js';
import { LandParcelService } from './landParcelService.js';
import { ClientService } from './clientService.js';
import { JobFileService } from './jobFileService.js';
import { IncomeService } from './incomeService.js';
import { ExpenseService } from './expenseService.js';
import { DashboardManager } from './dashboard.js';
import { MESSAGES } from './messages.js';
import { SessionManager } from './sessionManager.js';
import { ExportUI } from './exportUI.js';
import { Utils } from './utils.js';

export const ProjectManagementUI = {
  currentEditId: null,
  currentJobSummaryData: null,

  init() {
    this.bindCityAuthorityEvents();
    this.bindAreaEvents();
    this.bindLandParcelEvents();
    this.bindClientEvents();
    this.bindJobFileEvents();
    this.bindJobSummaryEvents();
    console.log('[ProjectManagementUI] تم تهيئة واجهات إدارة أجهزة المدن والمناطق والأراضي والعملاء والأعمال.');
  },

  /* -------------------------------------------------------------------------- */
  /* 1. إظهار الشاشات حسب switchView                                            */
  /* -------------------------------------------------------------------------- */
  async renderView(viewId) {
    if (viewId === 'city-authorities') {
      await this.renderCityAuthorities();
    } else if (viewId === 'areas') {
      await this.renderAreas();
    } else if (viewId === 'land-parcels') {
      await this.renderLandParcels();
    } else if (viewId === 'clients') {
      await this.renderClients();
    } else if (viewId === 'job-files') {
      await this.renderJobFiles();
    }
  },

  /* -------------------------------------------------------------------------- */
  /* 2. أجهزة المدن (City Authorities)                                         */
  /* -------------------------------------------------------------------------- */
  async renderCityAuthorities() {
    const tableBody = document.getElementById('city-authorities-table-body');
    if (!tableBody) return;

    try {
      const list = await CityAuthorityService.getAll();
      if (list.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="5" class="text-center text-muted" style="padding: 2rem;">لا توجد أجهزة مدن مسجلة حالياً.</td></tr>`;
        return;
      }

      tableBody.innerHTML = list.map((item, index) => {
        const isReadOnly = SessionManager.isReadOnly();
        const statusBadge = item.status === 'active' 
          ? `<span class="badge badge-success">نشط</span>` 
          : `<span class="badge badge-danger">غير نشط</span>`;

        return `
          <tr>
            <td style="text-align: center; font-weight: bold;">${index + 1}</td>
            <td style="font-weight: 600;">${Utils.escapeHtml(item.name)}</td>
            <td style="text-align: center;">${statusBadge}</td>
            <td>${Utils.escapeHtml(item.notes || '—')}</td>
            <td style="text-align: center;">
              ${!isReadOnly ? `
                <button type="button" class="btn-sm btn-edit-city" data-id="${item.id}" title="تعديل">✏️ تعديل</button>
                <button type="button" class="btn-sm btn-danger btn-delete-city" data-id="${item.id}" title="حذف">🗑️ حذف</button>
              ` : '<span class="text-muted">عرض فقط</span>'}
            </td>
          </tr>
        `;
      }).join('');
    } catch (e) {
      console.error('[ProjectManagementUI] خطأ أثناء عرض أجهزة المدن:', e);
    }
  },

  bindCityAuthorityEvents() {
    const addBtn = document.getElementById('btn-add-city');
    const form = document.getElementById('city-form');
    const tableBody = document.getElementById('city-authorities-table-body');

    if (addBtn) {
      addBtn.addEventListener('click', () => {
        this.openCityModal();
      });
    }

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (SessionManager.isReadOnly()) return;

        const id = document.getElementById('city-id').value;
        const name = document.getElementById('city-name').value;
        const status = document.getElementById('city-status').value;
        const notes = document.getElementById('city-notes').value;

        try {
          if (id) {
            await CityAuthorityService.update(id, { name, status, notes });
            window.UIManager?.showToast(MESSAGES.CITY_AUTHORITY_UPDATE_SUCCESS, 'success');
          } else {
            await CityAuthorityService.add({ name, status, notes });
            window.UIManager?.showToast(MESSAGES.CITY_AUTHORITY_ADD_SUCCESS, 'success');
          }
          this.closeCityModal();
          await this.renderCityAuthorities();
        } catch (err) {
          window.UIManager?.showToast(err.message, 'danger');
        }
      });
    }

    if (tableBody) {
      tableBody.addEventListener('click', async (e) => {
        const editBtn = e.target.closest('.btn-edit-city');
        const deleteBtn = e.target.closest('.btn-delete-city');

        if (editBtn) {
          const id = editBtn.getAttribute('data-id');
          const city = await CityAuthorityService.getById(id);
          if (city) {
            this.openCityModal(city);
          }
        } else if (deleteBtn) {
          if (SessionManager.isReadOnly()) return;
          const id = deleteBtn.getAttribute('data-id');
          if (confirm(MESSAGES.CITY_AUTHORITY_DELETE_CONFIRM)) {
            try {
              await CityAuthorityService.delete(id);
              window.UIManager?.showToast(MESSAGES.CITY_AUTHORITY_DELETE_SUCCESS, 'success');
              await this.renderCityAuthorities();
            } catch (err) {
              window.UIManager?.showToast(err.message, 'danger');
            }
          }
        }
      });
    }

    const closeBtn = document.getElementById('btn-close-city-modal');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.closeCityModal());
    }

    const cancelBtn = document.getElementById('btn-cancel-city');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => this.closeCityModal());
    }
  },

  openCityModal(data = null) {
    const modal = document.getElementById('city-modal');
    if (!modal) return;
    document.getElementById('city-id').value = data ? data.id : '';
    document.getElementById('city-name').value = data ? data.name : '';
    document.getElementById('city-status').value = data ? data.status : 'active';
    document.getElementById('city-notes').value = data ? data.notes || '' : '';
    document.getElementById('city-modal-title').textContent = data ? 'تعديل جهاز مدينة' : 'إضافة جهاز مدينة جديد';
    modal.classList.add('show');
  },

  closeCityModal() {
    const modal = document.getElementById('city-modal');
    if (modal) modal.classList.remove('show');
  },

  /* -------------------------------------------------------------------------- */
  /* 3. المناطق (Areas)                                                         */
  /* -------------------------------------------------------------------------- */
  async renderAreas() {
    const tableBody = document.getElementById('areas-table-body');
    const filterCitySelect = document.getElementById('filter-area-city');
    if (!tableBody) return;

    try {
      const cities = await CityAuthorityService.getAll();
      if (filterCitySelect) {
        const currentVal = filterCitySelect.value;
        filterCitySelect.innerHTML = `<option value="">-- كل أجهزة المدن --</option>` +
          cities.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
        filterCitySelect.value = currentVal;
      }

      let list = await AreaService.getAll();
      if (filterCitySelect && filterCitySelect.value) {
        list = list.filter(a => Number(a.cityAuthorityId) === Number(filterCitySelect.value));
      }

      if (list.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="6" class="text-center text-muted" style="padding: 2rem;">لا توجد مناطق مسجلة.</td></tr>`;
        return;
      }

      const citiesMap = new Map(cities.map(c => [c.id, c.name]));

      tableBody.innerHTML = list.map((item, index) => {
        const isReadOnly = SessionManager.isReadOnly();
        const statusBadge = item.status === 'active' 
          ? `<span class="badge badge-success">نشط</span>` 
          : `<span class="badge badge-danger">غير نشط</span>`;
        const cityName = citiesMap.get(item.cityAuthorityId) || 'غير معروف';

        return `
          <tr>
            <td style="text-align: center; font-weight: bold;">${index + 1}</td>
            <td style="font-weight: 600;">${Utils.escapeHtml(cityName)}</td>
            <td style="font-weight: 600;">${Utils.escapeHtml(item.name)}</td>
            <td style="text-align: center;">${statusBadge}</td>
            <td>${Utils.escapeHtml(item.notes || '—')}</td>
            <td style="text-align: center;">
              ${!isReadOnly ? `
                <button type="button" class="btn-sm btn-edit-area" data-id="${item.id}">✏️ تعديل</button>
                <button type="button" class="btn-sm btn-danger btn-delete-area" data-id="${item.id}">🗑️ حذف</button>
              ` : '<span class="text-muted">عرض فقط</span>'}
            </td>
          </tr>
        `;
      }).join('');
    } catch (e) {
      console.error('[ProjectManagementUI] خطأ أثناء عرض المناطق:', e);
    }
  },

  bindAreaEvents() {
    const addBtn = document.getElementById('btn-add-area');
    const form = document.getElementById('area-form');
    const tableBody = document.getElementById('areas-table-body');
    const filterCitySelect = document.getElementById('filter-area-city');

    if (filterCitySelect) {
      filterCitySelect.addEventListener('change', () => this.renderAreas());
    }

    if (addBtn) {
      addBtn.addEventListener('click', () => this.openAreaModal());
    }

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (SessionManager.isReadOnly()) return;

        const id = document.getElementById('area-id').value;
        const cityAuthorityId = document.getElementById('area-city-id').value;
        const name = document.getElementById('area-name').value;
        const status = document.getElementById('area-status').value;
        const notes = document.getElementById('area-notes').value;

        try {
          if (id) {
            await AreaService.update(id, { cityAuthorityId, name, status, notes });
            window.UIManager?.showToast(MESSAGES.AREA_UPDATE_SUCCESS, 'success');
          } else {
            await AreaService.add({ cityAuthorityId, name, status, notes });
            window.UIManager?.showToast(MESSAGES.AREA_ADD_SUCCESS, 'success');
          }
          this.closeAreaModal();
          await this.renderAreas();
        } catch (err) {
          window.UIManager?.showToast(err.message, 'danger');
        }
      });
    }

    if (tableBody) {
      tableBody.addEventListener('click', async (e) => {
        const editBtn = e.target.closest('.btn-edit-area');
        const deleteBtn = e.target.closest('.btn-delete-area');

        if (editBtn) {
          const id = editBtn.getAttribute('data-id');
          const area = await AreaService.getById(id);
          if (area) {
            await this.openAreaModal(area);
          }
        } else if (deleteBtn) {
          if (SessionManager.isReadOnly()) return;
          const id = deleteBtn.getAttribute('data-id');
          if (confirm(MESSAGES.AREA_DELETE_CONFIRM)) {
            try {
              await AreaService.delete(id);
              window.UIManager?.showToast(MESSAGES.AREA_DELETE_SUCCESS, 'success');
              await this.renderAreas();
            } catch (err) {
              window.UIManager?.showToast(err.message, 'danger');
            }
          }
        }
      });
    }

    const closeBtn = document.getElementById('btn-close-area-modal');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.closeAreaModal());
    }

    const cancelBtn = document.getElementById('btn-cancel-area');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => this.closeAreaModal());
    }
  },

  async openAreaModal(data = null) {
    const modal = document.getElementById('area-modal');
    if (!modal) return;

    const citySelect = document.getElementById('area-city-id');
    const cities = await CityAuthorityService.getAll();
    citySelect.innerHTML = `<option value="">-- اختر جهاز المدينة --</option>` +
      cities.map(c => `<option value="${c.id}">${c.name}</option>`).join('');

    document.getElementById('area-id').value = data ? data.id : '';
    document.getElementById('area-city-id').value = data ? data.cityAuthorityId : '';
    document.getElementById('area-name').value = data ? data.name : '';
    document.getElementById('area-status').value = data ? data.status : 'active';
    document.getElementById('area-notes').value = data ? data.notes || '' : '';
    document.getElementById('area-modal-title').textContent = data ? 'تعديل منطقة' : 'إضافة منطقة جديدة';

    modal.classList.add('show');
  },

  closeAreaModal() {
    const modal = document.getElementById('area-modal');
    if (modal) modal.classList.remove('show');
  },

  /* -------------------------------------------------------------------------- */
  /* 4. قطع الأراضي (Land Parcels)                                            */
  /* -------------------------------------------------------------------------- */
  async renderLandParcels() {
    const tableBody = document.getElementById('land-parcels-table-body');
    const filterCity = document.getElementById('filter-parcel-city');
    const filterArea = document.getElementById('filter-parcel-area');
    if (!tableBody) return;

    try {
      const cities = await CityAuthorityService.getAll();
      if (filterCity) {
        const currCity = filterCity.value;
        filterCity.innerHTML = `<option value="">-- كل أجهزة المدن --</option>` +
          cities.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
        filterCity.value = currCity;
      }

      let areas = await AreaService.getAll();
      if (filterCity && filterCity.value) {
        areas = areas.filter(a => Number(a.cityAuthorityId) === Number(filterCity.value));
      }

      if (filterArea) {
        const currArea = filterArea.value;
        filterArea.innerHTML = `<option value="">-- كل المناطق --</option>` +
          areas.map(a => `<option value="${a.id}">${a.name}</option>`).join('');
        filterArea.value = currArea;
      }

      let list = await LandParcelService.getAll();
      if (filterCity && filterCity.value) {
        list = list.filter(p => Number(p.cityAuthorityId) === Number(filterCity.value));
      }
      if (filterArea && filterArea.value) {
        list = list.filter(p => Number(p.areaId) === Number(filterArea.value));
      }

      if (list.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="9" class="text-center text-muted" style="padding: 2rem;">لا توجد قطع أراضي مسجلة.</td></tr>`;
        return;
      }

      const citiesMap = new Map(cities.map(c => [c.id, c.name]));
      const allAreas = await AreaService.getAll();
      const areasMap = new Map(allAreas.map(a => [a.id, a.name]));

      const clients = await ClientService.getAll();
      const clientsMap = new Map(clients.map(cl => [cl.id, cl]));

      tableBody.innerHTML = list.map((item, index) => {
        const isReadOnly = SessionManager.isReadOnly();
        const statusBadge = item.status === 'active' 
          ? `<span class="badge badge-success">نشط</span>` 
          : `<span class="badge badge-danger">غير نشط</span>`;

        const client = item.clientId ? clientsMap.get(Number(item.clientId)) : null;
        const clientName = client ? client.name : '—';
        const clientPhone = client ? (client.phone || '—') : '—';

        return `
          <tr>
            <td style="text-align: center; font-weight: bold;">${index + 1}</td>
            <td style="font-weight: 600;">${Utils.escapeHtml(citiesMap.get(item.cityAuthorityId) || '—')}</td>
            <td style="font-weight: 600;">${Utils.escapeHtml(areasMap.get(item.areaId) || '—')}</td>
            <td style="font-weight: 700; color: var(--color-primary); text-align: center;">${Utils.escapeHtml(item.parcelNumber)}</td>
            <td style="font-weight: 600;">${Utils.escapeHtml(clientName)}</td>
            <td dir="ltr" style="text-align: right;">${Utils.escapeHtml(clientPhone)}</td>
            <td style="text-align: center;">${statusBadge}</td>
            <td>${Utils.escapeHtml(item.notes || '—')}</td>
            <td style="text-align: center;">
              ${!isReadOnly ? `
                <button type="button" class="btn-sm btn-edit-parcel" data-id="${item.id}">✏️ تعديل</button>
                <button type="button" class="btn-sm btn-danger btn-delete-parcel" data-id="${item.id}">🗑️ حذف</button>
              ` : '<span class="text-muted">عرض فقط</span>'}
            </td>
          </tr>
        `;
      }).join('');
    } catch (e) {
      console.error('[ProjectManagementUI] خطأ أثناء عرض قطع الأراضي:', e);
    }
  },

  bindLandParcelEvents() {
    const addBtn = document.getElementById('btn-add-parcel');
    const form = document.getElementById('parcel-form');
    const tableBody = document.getElementById('land-parcels-table-body');
    const filterCity = document.getElementById('filter-parcel-city');
    const filterArea = document.getElementById('filter-parcel-area');
    const modalCitySelect = document.getElementById('parcel-city-id');

    if (filterCity) {
      filterCity.addEventListener('change', () => this.renderLandParcels());
    }

    if (filterArea) {
      filterArea.addEventListener('change', () => this.renderLandParcels());
    }

    if (modalCitySelect) {
      modalCitySelect.addEventListener('change', async () => {
        const cityId = modalCitySelect.value;
        const modalAreaSelect = document.getElementById('parcel-area-id');
        if (cityId) {
          const areas = await AreaService.getByCityAuthority(cityId);
          modalAreaSelect.innerHTML = `<option value="">-- اختر المنطقة --</option>` +
            areas.map(a => `<option value="${a.id}">${a.name}</option>`).join('');
        } else {
          modalAreaSelect.innerHTML = `<option value="">-- اختر جهاز المدينة أولاً --</option>`;
        }
      });
    }

    if (addBtn) {
      addBtn.addEventListener('click', () => this.openParcelModal());
    }

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (SessionManager.isReadOnly()) return;

        const id = document.getElementById('parcel-id').value;
        const cityAuthorityId = document.getElementById('parcel-city-id').value;
        const areaId = document.getElementById('parcel-area-id').value;
        const parcelNumber = document.getElementById('parcel-number').value;
        const status = document.getElementById('parcel-status').value;
        const notes = document.getElementById('parcel-notes').value;

        const clientName = (document.getElementById('parcel-client-name')?.value || '').trim();
        const clientPhone = (document.getElementById('parcel-client-phone')?.value || '').trim();
        const clientSecondaryPhone = (document.getElementById('parcel-client-secondary-phone')?.value || '').trim();
        const clientAddress = (document.getElementById('parcel-client-address')?.value || '').trim();

        if (!clientName) {
          window.UIManager?.showToast('اسم العميل إلزامي', 'danger');
          return;
        }

        if (!clientPhone) {
          window.UIManager?.showToast('رقم الهاتف إلزامي', 'danger');
          return;
        }

        try {
          let clientId = null;

          if (id) {
            // حالة تعديل قطعة أرض قائمة
            const existingParcel = await LandParcelService.getById(id);
            let existingClient = null;
            if (existingParcel && existingParcel.clientId) {
              existingClient = await ClientService.getById(existingParcel.clientId);
            }

            if (existingClient) {
              const clientWithPhone = await ClientService.getByPhone(clientPhone);
              if (clientWithPhone && Number(clientWithPhone.id) !== Number(existingClient.id)) {
                await ClientService.update(clientWithPhone.id, {
                  name: clientName,
                  phone: clientPhone,
                  secondaryPhone: clientSecondaryPhone,
                  address: clientAddress
                });
                clientId = clientWithPhone.id;
              } else {
                await ClientService.update(existingClient.id, {
                  name: clientName,
                  phone: clientPhone,
                  secondaryPhone: clientSecondaryPhone,
                  address: clientAddress
                });
                clientId = existingClient.id;
              }
            } else {
              const clientWithPhone = await ClientService.getByPhone(clientPhone);
              if (clientWithPhone) {
                await ClientService.update(clientWithPhone.id, {
                  name: clientName,
                  phone: clientPhone,
                  secondaryPhone: clientSecondaryPhone,
                  address: clientAddress
                });
                clientId = clientWithPhone.id;
              } else {
                const newClient = await ClientService.add({
                  name: clientName,
                  phone: clientPhone,
                  secondaryPhone: clientSecondaryPhone,
                  address: clientAddress
                });
                clientId = newClient.id;
              }
            }

            await LandParcelService.update(id, { cityAuthorityId, areaId, parcelNumber, clientId, status, notes });
            window.UIManager?.showToast(MESSAGES.LAND_PARCEL_UPDATE_SUCCESS, 'success');
          } else {
            // حالة إضافة قطعة أرض جديدة
            const clientWithPhone = await ClientService.getByPhone(clientPhone);
            if (clientWithPhone) {
              await ClientService.update(clientWithPhone.id, {
                name: clientName,
                phone: clientPhone,
                secondaryPhone: clientSecondaryPhone,
                address: clientAddress
              });
              clientId = clientWithPhone.id;
            } else {
              const newClient = await ClientService.add({
                name: clientName,
                phone: clientPhone,
                secondaryPhone: clientSecondaryPhone,
                address: clientAddress
              });
              clientId = newClient.id;
            }

            await LandParcelService.add({ cityAuthorityId, areaId, parcelNumber, clientId, status, notes });
            window.UIManager?.showToast(MESSAGES.LAND_PARCEL_ADD_SUCCESS, 'success');
          }

          this.closeParcelModal();
          await this.renderLandParcels();
        } catch (err) {
          window.UIManager?.showToast(err.message, 'danger');
        }
      });
    }

    if (tableBody) {
      tableBody.addEventListener('click', async (e) => {
        const editBtn = e.target.closest('.btn-edit-parcel');
        const deleteBtn = e.target.closest('.btn-delete-parcel');

        if (editBtn) {
          const id = editBtn.getAttribute('data-id');
          const parcel = await LandParcelService.getById(id);
          if (parcel) {
            await this.openParcelModal(parcel);
          }
        } else if (deleteBtn) {
          if (SessionManager.isReadOnly()) return;
          const id = deleteBtn.getAttribute('data-id');
          if (confirm(MESSAGES.LAND_PARCEL_DELETE_CONFIRM)) {
            try {
              await LandParcelService.delete(id);
              window.UIManager?.showToast(MESSAGES.LAND_PARCEL_DELETE_SUCCESS, 'success');
              await this.renderLandParcels();
            } catch (err) {
              window.UIManager?.showToast(err.message, 'danger');
            }
          }
        }
      });
    }

    const closeBtn = document.getElementById('btn-close-parcel-modal');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.closeParcelModal());
    }

    const cancelBtn = document.getElementById('btn-cancel-parcel');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => this.closeParcelModal());
    }
  },

  async openParcelModal(data = null) {
    const modal = document.getElementById('parcel-modal');
    if (!modal) return;

    const citySelect = document.getElementById('parcel-city-id');
    const areaSelect = document.getElementById('parcel-area-id');
    const cities = await CityAuthorityService.getAll();

    citySelect.innerHTML = `<option value="">-- اختر جهاز المدينة --</option>` +
      cities.map(c => `<option value="${c.id}">${c.name}</option>`).join('');

    if (data && data.cityAuthorityId) {
      citySelect.value = data.cityAuthorityId;
      const areas = await AreaService.getByCityAuthority(data.cityAuthorityId);
      areaSelect.innerHTML = `<option value="">-- اختر المنطقة --</option>` +
        areas.map(a => `<option value="${a.id}">${a.name}</option>`).join('');
      areaSelect.value = data.areaId || '';
    } else {
      citySelect.value = '';
      areaSelect.innerHTML = `<option value="">-- اختر جهاز المدينة أولاً --</option>`;
    }

    document.getElementById('parcel-id').value = data ? data.id : '';
    document.getElementById('parcel-number').value = data ? data.parcelNumber : '';
    document.getElementById('parcel-status').value = data ? data.status : 'active';
    document.getElementById('parcel-notes').value = data ? data.notes || '' : '';

    let client = null;
    if (data && data.clientId) {
      client = await ClientService.getById(data.clientId);
    }

    const nameInput = document.getElementById('parcel-client-name');
    const phoneInput = document.getElementById('parcel-client-phone');
    const secondaryPhoneInput = document.getElementById('parcel-client-secondary-phone');
    const addressInput = document.getElementById('parcel-client-address');

    if (nameInput) nameInput.value = client ? client.name : '';
    if (phoneInput) phoneInput.value = client ? (client.phone || '') : '';
    if (secondaryPhoneInput) secondaryPhoneInput.value = client ? (client.secondaryPhone || '') : '';
    if (addressInput) addressInput.value = client ? (client.address || '') : '';

    document.getElementById('parcel-modal-title').textContent = data ? 'تعديل قطعة أرض' : 'إضافة قطعة أرض جديدة';

    modal.classList.add('show');
  },

  closeParcelModal() {
    const modal = document.getElementById('parcel-modal');
    if (modal) modal.classList.remove('show');
  },

  /* -------------------------------------------------------------------------- */
  /* 5. العملاء (Clients)                                                      */
  /* -------------------------------------------------------------------------- */
  async renderClients() {
    const tableBody = document.getElementById('clients-table-body');
    if (!tableBody) return;

    try {
      const list = await ClientService.getAll();
      if (list.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="5" class="text-center text-muted" style="padding: 2rem;">لا يوجد عملاء مسجلون حالياً.</td></tr>`;
        return;
      }

      tableBody.innerHTML = list.map((item, index) => {
        const isReadOnly = SessionManager.isReadOnly();
        return `
          <tr>
            <td style="text-align: center; font-weight: bold;">${index + 1}</td>
            <td style="font-weight: 600;">${Utils.escapeHtml(item.name)}</td>
            <td style="direction: ltr; text-align: right;">${Utils.escapeHtml(item.phone || '—')}</td>
            <td>${Utils.escapeHtml(item.notes || '—')}</td>
            <td style="text-align: center;">
              ${!isReadOnly ? `
                <button type="button" class="btn-sm btn-edit-client" data-id="${item.id}">✏️ تعديل</button>
                <button type="button" class="btn-sm btn-danger btn-delete-client" data-id="${item.id}">🗑️ حذف</button>
              ` : '<span class="text-muted">عرض فقط</span>'}
            </td>
          </tr>
        `;
      }).join('');
    } catch (e) {
      console.error('[ProjectManagementUI] خطأ أثناء عرض العملاء:', e);
    }
  },

  bindClientEvents() {
    const addBtn = document.getElementById('btn-add-client');
    const form = document.getElementById('client-form');
    const tableBody = document.getElementById('clients-table-body');

    if (addBtn) {
      addBtn.addEventListener('click', () => this.openClientModal());
    }

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (SessionManager.isReadOnly()) return;

        const id = document.getElementById('client-id').value;
        const name = document.getElementById('client-name').value;
        const phone = document.getElementById('client-phone').value;
        const notes = document.getElementById('client-notes').value;

        try {
          if (id) {
            await ClientService.update(id, { name, phone, notes });
            window.UIManager?.showToast(MESSAGES.CLIENT_UPDATE_SUCCESS, 'success');
          } else {
            await ClientService.add({ name, phone, notes });
            window.UIManager?.showToast(MESSAGES.CLIENT_ADD_SUCCESS, 'success');
          }
          this.closeClientModal();
          await this.renderClients();
        } catch (err) {
          window.UIManager?.showToast(err.message, 'danger');
        }
      });
    }

    if (tableBody) {
      tableBody.addEventListener('click', async (e) => {
        const editBtn = e.target.closest('.btn-edit-client');
        const deleteBtn = e.target.closest('.btn-delete-client');

        if (editBtn) {
          const id = editBtn.getAttribute('data-id');
          const client = await ClientService.getById(id);
          if (client) {
            this.openClientModal(client);
          }
        } else if (deleteBtn) {
          if (SessionManager.isReadOnly()) return;
          const id = deleteBtn.getAttribute('data-id');
          if (confirm(MESSAGES.CLIENT_DELETE_CONFIRM)) {
            try {
              await ClientService.delete(id);
              window.UIManager?.showToast(MESSAGES.CLIENT_DELETE_SUCCESS, 'success');
              await this.renderClients();
            } catch (err) {
              window.UIManager?.showToast(err.message, 'danger');
            }
          }
        }
      });
    }

    const closeBtn = document.getElementById('btn-close-client-modal');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.closeClientModal());
    }

    const cancelBtn = document.getElementById('btn-cancel-client');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => this.closeClientModal());
    }
  },

  openClientModal(data = null) {
    const modal = document.getElementById('client-modal');
    if (!modal) return;

    document.getElementById('client-id').value = data ? data.id : '';
    document.getElementById('client-name').value = data ? data.name : '';
    document.getElementById('client-phone').value = data ? data.phone || '' : '';
    document.getElementById('client-notes').value = data ? data.notes || '' : '';
    document.getElementById('client-modal-title').textContent = data ? 'تعديل عميل' : 'إضافة عميل جديد';

    modal.classList.add('show');
  },

  closeClientModal() {
    const modal = document.getElementById('client-modal');
    if (modal) modal.classList.remove('show');
  },

  /* -------------------------------------------------------------------------- */
  /* 6. بيانات الأعمال (Job Files)                                            */
  /* -------------------------------------------------------------------------- */
  async renderJobFiles() {
    const tableBody = document.getElementById('job-files-table-body');
    const filterStatus = document.getElementById('filter-job-status');
    if (!tableBody) return;

    try {
      let list = await JobFileService.getAll();
      if (filterStatus && filterStatus.value) {
        list = list.filter(j => j.status === filterStatus.value);
      }

      if (list.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="10" class="text-center text-muted" style="padding: 2rem;">لا توجد بيانات أعمال مسجلة.</td></tr>`;
        return;
      }

      const cities = await CityAuthorityService.getAll();
      const areas = await AreaService.getAll();
      const parcels = await LandParcelService.getAll();
      const clients = await ClientService.getAll();

      const citiesMap = new Map(cities.map(c => [c.id, c.name]));
      const areasMap = new Map(areas.map(a => [a.id, a.name]));
      const parcelsMap = new Map(parcels.map(p => [p.id, p.parcelNumber]));
      const clientsMap = new Map(clients.map(cl => [cl.id, cl.name]));

      tableBody.innerHTML = list.map((item, index) => {
        const isReadOnly = SessionManager.isReadOnly();

        let statusBadge = '<span class="badge badge-success">نشط</span>';
        if (item.status === 'closed') {
          statusBadge = '<span class="badge badge-secondary">مغلق</span>';
        } else if (item.status === 'pending') {
          statusBadge = '<span class="badge badge-warning">قيد الانتظار</span>';
        }

        return `
          <tr>
            <td style="text-align: center; font-weight: bold;">${index + 1}</td>
            <td style="font-weight: 700; color: var(--color-primary); text-align: center;">${Utils.escapeHtml(item.fileNumber)}</td>
            <td>${Utils.escapeHtml(citiesMap.get(item.cityAuthorityId) || '—')}</td>
            <td>${Utils.escapeHtml(areasMap.get(item.areaId) || '—')}</td>
            <td style="text-align: center; font-weight: 600;">${Utils.escapeHtml(parcelsMap.get(item.landParcelId) || '—')}</td>
            <td style="font-weight: 600;">${Utils.escapeHtml(clientsMap.get(item.clientId) || '—')}</td>
            <td>${Utils.escapeHtml(item.jobStatement || item.statement || '—')}</td>
            <td style="text-align: center; font-size: 0.85rem;">${Utils.escapeHtml(item.openDate || '—')}</td>
            <td style="text-align: center;">${statusBadge}</td>
            <td style="text-align: center;">
              <button type="button" class="btn-sm btn-summary-job" data-id="${item.id}" style="background-color: #0284c7; color: white;" title="الملخص المالي">📊 ملخص</button>
              ${!isReadOnly ? `
                <button type="button" class="btn-sm btn-edit-job" data-id="${item.id}">✏️ تعديل</button>
                <button type="button" class="btn-sm btn-danger btn-delete-job" data-id="${item.id}">🗑️ حذف</button>
              ` : ''}
            </td>
          </tr>
        `;
      }).join('');
    } catch (e) {
      console.error('[ProjectManagementUI] خطأ أثناء عرض بيانات الأعمال:', e);
    }
  },

  bindJobFileEvents() {
    const addBtn = document.getElementById('btn-add-job');
    const form = document.getElementById('job-form');
    const tableBody = document.getElementById('job-files-table-body');
    const filterStatus = document.getElementById('filter-job-status');

    const modalCitySelect = document.getElementById('job-city-id');
    const modalAreaSelect = document.getElementById('job-area-id');

    if (filterStatus) {
      filterStatus.addEventListener('change', () => this.renderJobFiles());
    }

    if (modalCitySelect) {
      modalCitySelect.addEventListener('change', async () => {
        const cityId = modalCitySelect.value;
        if (cityId) {
          const areas = await AreaService.getByCityAuthority(cityId);
          modalAreaSelect.innerHTML = `<option value="">-- اختر المنطقة --</option>` +
            areas.map(a => `<option value="${a.id}">${a.name}</option>`).join('');
        } else {
          modalAreaSelect.innerHTML = `<option value="">-- اختر جهاز المدينة أولاً --</option>`;
        }
        document.getElementById('job-parcel-id').innerHTML = `<option value="">-- اختر المنطقة أولاً --</option>`;
      });
    }

    if (modalAreaSelect) {
      modalAreaSelect.addEventListener('change', async () => {
        const areaId = modalAreaSelect.value;
        const modalParcelSelect = document.getElementById('job-parcel-id');
        if (areaId) {
          const parcels = await LandParcelService.getByArea(areaId);
          modalParcelSelect.innerHTML = `<option value="">-- اختر قطعة الأرض --</option>` +
            parcels.map(p => `<option value="${p.id}">${p.parcelNumber}</option>`).join('');
        } else {
          modalParcelSelect.innerHTML = `<option value="">-- اختر المنطقة أولاً --</option>`;
        }
      });
    }

    const modalParcelSelect = document.getElementById('job-parcel-id');
    if (modalParcelSelect) {
      modalParcelSelect.addEventListener('change', async () => {
        const parcelId = modalParcelSelect.value;
        const clientSelect = document.getElementById('job-client-id');
        if (parcelId && clientSelect) {
          const parcel = await LandParcelService.getById(parcelId);
          if (parcel && parcel.clientId) {
            clientSelect.value = parcel.clientId;
          }
        }
      });
    }

    if (addBtn) {
      addBtn.addEventListener('click', () => this.openJobModal());
    }

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (SessionManager.isReadOnly()) return;

        const id = document.getElementById('job-id').value;
        const fileNumber = document.getElementById('job-file-number').value;
        const cityAuthorityId = document.getElementById('job-city-id').value;
        const areaId = document.getElementById('job-area-id').value;
        const landParcelId = document.getElementById('job-parcel-id').value;
        const clientId = document.getElementById('job-client-id').value;
        const jobStatement = document.getElementById('job-statement').value;
        const openDate = document.getElementById('job-open-date').value;
        const status = document.getElementById('job-status').value;
        const notes = document.getElementById('job-notes').value;

        try {
          if (id) {
            await JobFileService.update(id, {
              fileNumber, cityAuthorityId, areaId, landParcelId, clientId, jobStatement, openDate, status, notes
            });
            window.UIManager?.showToast(MESSAGES.JOB_FILE_UPDATE_SUCCESS, 'success');
          } else {
            await JobFileService.add({
              fileNumber, cityAuthorityId, areaId, landParcelId, clientId, jobStatement, openDate, status, notes
            });
            window.UIManager?.showToast(MESSAGES.JOB_FILE_ADD_SUCCESS, 'success');
          }
          this.closeJobModal();
          await this.renderJobFiles();
        } catch (err) {
          window.UIManager?.showToast(err.message, 'danger');
        }
      });
    }

    if (tableBody) {
      tableBody.addEventListener('click', async (e) => {
        const summaryBtn = e.target.closest('.btn-summary-job');
        const editBtn = e.target.closest('.btn-edit-job');
        const deleteBtn = e.target.closest('.btn-delete-job');

        if (summaryBtn) {
          const id = summaryBtn.getAttribute('data-id');
          await this.openJobSummaryModal(id);
        } else if (editBtn) {
          const id = editBtn.getAttribute('data-id');
          const job = await JobFileService.getById(id);
          if (job) {
            await this.openJobModal(job);
          }
        } else if (deleteBtn) {
          if (SessionManager.isReadOnly()) return;
          const id = deleteBtn.getAttribute('data-id');
          if (confirm(MESSAGES.JOB_FILE_DELETE_CONFIRM)) {
            try {
              await JobFileService.delete(id);
              window.UIManager?.showToast(MESSAGES.JOB_FILE_DELETE_SUCCESS, 'success');
              await this.renderJobFiles();
            } catch (err) {
              window.UIManager?.showToast(err.message, 'danger');
            }
          }
        }
      });
    }

    const regenJobBtn = document.getElementById('btn-regen-job-number');
    if (regenJobBtn) {
      regenJobBtn.addEventListener('click', async () => {
        const fileNumInput = document.getElementById('job-file-number');
        if (fileNumInput) {
          fileNumInput.value = await JobFileService.generateNextFileNumber();
        }
      });
    }

    const closeBtn = document.getElementById('btn-close-job-modal');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.closeJobModal());
    }

    const cancelBtn = document.getElementById('btn-cancel-job');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => this.closeJobModal());
    }
  },

  async openJobModal(data = null) {
    const modal = document.getElementById('job-modal');
    if (!modal) return;

    const citySelect = document.getElementById('job-city-id');
    const areaSelect = document.getElementById('job-area-id');
    const parcelSelect = document.getElementById('job-parcel-id');
    const clientSelect = document.getElementById('job-client-id');

    const cities = await CityAuthorityService.getAll();
    const clients = await ClientService.getAll();

    citySelect.innerHTML = `<option value="">-- اختر جهاز المدينة --</option>` +
      cities.map(c => `<option value="${c.id}">${c.name}</option>`).join('');

    clientSelect.innerHTML = `<option value="">-- اختر العميل --</option>` +
      clients.map(cl => `<option value="${cl.id}">${cl.name}</option>`).join('');

    if (data && data.cityAuthorityId) {
      citySelect.value = data.cityAuthorityId;
      const areas = await AreaService.getByCityAuthority(data.cityAuthorityId);
      areaSelect.innerHTML = `<option value="">-- اختر المنطقة --</option>` +
        areas.map(a => `<option value="${a.id}">${a.name}</option>`).join('');
      areaSelect.value = data.areaId || '';

      if (data.areaId) {
        const parcels = await LandParcelService.getByArea(data.areaId);
        parcelSelect.innerHTML = `<option value="">-- اختر قطعة الأرض --</option>` +
          parcels.map(p => `<option value="${p.id}">${p.parcelNumber}</option>`).join('');
        parcelSelect.value = data.landParcelId || '';
      }
    } else {
      citySelect.value = '';
      areaSelect.innerHTML = `<option value="">-- اختر جهاز المدينة أولاً --</option>`;
      parcelSelect.innerHTML = `<option value="">-- اختر المنطقة أولاً --</option>`;
    }

    document.getElementById('job-id').value = data ? data.id : '';
    if (data && data.fileNumber) {
      document.getElementById('job-file-number').value = data.fileNumber;
    } else {
      document.getElementById('job-file-number').value = await JobFileService.generateNextFileNumber();
    }
    document.getElementById('job-client-id').value = data ? data.clientId : '';
    document.getElementById('job-statement').value = data ? data.jobStatement : '';
    document.getElementById('job-open-date').value = data ? (data.openDate || '') : new Date().toISOString().split('T')[0];
    document.getElementById('job-status').value = data ? data.status : 'active';
    document.getElementById('job-notes').value = data ? data.notes || '' : '';
    document.getElementById('job-modal-title').textContent = data ? 'تعديل بيان أعمال' : 'إضافة بيان أعمال جديد';

    modal.classList.add('show');
  },

  closeJobModal() {
    const modal = document.getElementById('job-modal');
    if (modal) modal.classList.remove('show');
  },

  /* -------------------------------------------------------------------------- */
  /* 7. الملخص المالي لبيان الأعمال (Job Summary Modal)                           */
  /* -------------------------------------------------------------------------- */
  bindJobSummaryEvents() {
    const closeBtn = document.getElementById('close-job-summary-modal-btn');
    const cancelBtn = document.getElementById('cancel-job-summary-btn');

    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.closeJobSummaryModal());
    }
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => this.closeJobSummaryModal());
    }

    const previewBtn = document.getElementById('job-sum-preview-btn');
    const printBtn = document.getElementById('job-sum-print-btn');
    const pdfBtn = document.getElementById('job-sum-pdf-btn');

    if (previewBtn) {
      previewBtn.addEventListener('click', () => {
        if (this.currentJobSummaryData) {
          ExportUI.handleJobSummaryExport('preview', this.currentJobSummaryData);
        }
      });
    }

    if (printBtn) {
      printBtn.addEventListener('click', () => {
        if (this.currentJobSummaryData) {
          ExportUI.handleJobSummaryExport('print', this.currentJobSummaryData);
        }
      });
    }

    if (pdfBtn) {
      pdfBtn.addEventListener('click', () => {
        if (this.currentJobSummaryData) {
          ExportUI.handleJobSummaryExport('pdf', this.currentJobSummaryData);
        }
      });
    }
  },

  closeJobSummaryModal() {
    const modal = document.getElementById('job-summary-modal');
    if (modal) modal.classList.remove('show');
  },

  async openJobSummaryModal(jobFileId) {
    try {
      const job = await JobFileService.getById(jobFileId);
      if (!job) {
        window.UIManager?.showToast('بيان الأعمال غير موجود', 'danger');
        return;
      }

      const client = job.clientId ? await ClientService.getById(job.clientId) : null;
      const city = job.cityAuthorityId ? await CityAuthorityService.getById(job.cityAuthorityId) : null;
      const area = job.areaId ? await AreaService.getById(job.areaId) : null;
      const parcel = job.landParcelId ? await LandParcelService.getById(job.landParcelId) : null;

      // ملء معلومات رأس المودال
      document.getElementById('job-sum-file-number').textContent = job.fileNumber || '-';
      document.getElementById('job-sum-city').textContent = city ? city.name : '-';
      document.getElementById('job-sum-area').textContent = area ? area.name : '-';
      document.getElementById('job-sum-parcel').textContent = parcel ? parcel.parcelNumber : '-';
      document.getElementById('job-sum-client').textContent = client ? client.name : '-';
      document.getElementById('job-sum-phone').textContent = client ? (client.phone || '-') : '-';
      document.getElementById('job-sum-statement').textContent = job.jobStatement || job.statement || '-';

      // جلب المعاملات المالية المربوطة بهذا الملف
      const allIncomes = await IncomeService.getAllIncomes();
      const jobIncomes = allIncomes.filter(i => (i.jobFileId && Number(i.jobFileId) === Number(jobFileId)) || (job.fileNumber && i.jobFileNumber === job.fileNumber));

      const allExpenses = await ExpenseService.getAllExpenses();
      const jobExpenses = allExpenses.filter(e => (e.jobFileId && Number(e.jobFileId) === Number(jobFileId)) || (job.fileNumber && e.jobFileNumber === job.fileNumber));

      const totalRevenue = jobIncomes.reduce((sum, i) => sum + (Number(i.amount) || 0), 0);
      const totalExpense = jobExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
      const netProfit = totalRevenue - totalExpense;
      const vatAmount = totalRevenue * 0.14; // Value Added Tax 14%

      // تحديث قيم الكروت الإحصائية
      document.getElementById('job-sum-total-revenue').textContent = DashboardManager.formatCurrency(totalRevenue);
      document.getElementById('job-sum-total-expense').textContent = DashboardManager.formatCurrency(totalExpense);
      
      const netProfitEl = document.getElementById('job-sum-net-profit');
      if (netProfitEl) {
        netProfitEl.textContent = DashboardManager.formatCurrency(netProfit);
        if (netProfit < 0) {
          netProfitEl.style.color = '#dc2626';
        } else {
          netProfitEl.style.color = '#1d4ed8';
        }
      }

      document.getElementById('job-sum-vat').textContent = DashboardManager.formatCurrency(vatAmount);
      document.getElementById('job-sum-income-count').textContent = jobIncomes.length.toString();
      document.getElementById('job-sum-expense-count').textContent = jobExpenses.length.toString();

      // دمج وقائمة المعاملات المالية
      const combinedTx = [
        ...jobIncomes.map(i => ({
          type: 'income',
          typeName: '🟢 إيراد',
          opNum: i.operationNumber,
          date: i.date,
          category: i.categoryName || '-',
          desc: i.description,
          amount: i.amount
        })),
        ...jobExpenses.map(e => ({
          type: 'expense',
          typeName: '🔴 مصروف',
          opNum: e.operationNumber,
          date: e.date,
          category: e.categoryName || '-',
          desc: e.description,
          amount: e.amount
        }))
      ];

      // ترتيب المعاملات حس بالـ Date تنازلياً
      combinedTx.sort((a, b) => new Date(b.date) - new Date(a.date));

      const txBody = document.getElementById('job-summary-tx-body');
      const emptyState = document.getElementById('job-summary-empty-state');

      if (combinedTx.length === 0) {
        if (txBody) txBody.innerHTML = '';
        if (emptyState) emptyState.style.display = 'block';
      } else {
        if (emptyState) emptyState.style.display = 'none';
        if (txBody) {
          txBody.innerHTML = combinedTx.map(tx => {
            const isIncome = tx.type === 'income';
            const badgeClass = isIncome ? 'badge-success' : 'badge-danger';
            const amountColor = isIncome ? 'var(--color-success)' : '#dc2626';
            const prefix = isIncome ? '+' : '-';

            return `
              <tr>
                <td><span class="badge ${badgeClass}">${Utils.escapeHtml(tx.typeName)}</span></td>
                <td style="font-weight: bold;">${Utils.escapeHtml(tx.opNum)}</td>
                <td>${Utils.escapeHtml(tx.date || '-')}</td>
                <td>${Utils.escapeHtml(tx.category)}</td>
                <td>${Utils.escapeHtml(tx.desc || '-')}</td>
                <td style="font-weight: bold; color: ${amountColor};">${prefix} ${DashboardManager.formatCurrency(tx.amount)}</td>
              </tr>
            `;
          }).join('');
        }
      }

      // حفظ كائن البيانات للاستخدام في عمليات الطباعة والتصدير
      this.currentJobSummaryData = {
        job,
        client,
        city,
        area,
        parcel,
        totalRevenue,
        totalExpense,
        netProfit,
        vatAmount,
        jobIncomes,
        jobExpenses,
        combinedTx
      };

      const modal = document.getElementById('job-summary-modal');
      if (modal) modal.classList.add('show');

    } catch (err) {
      console.error('[ProjectManagementUI] خطأ أثناء عرض الملخص المالي لبيان الأعمال:', err);
      window.UIManager?.showToast('حدث خطأ أثناء تحميل البيانات المالية للملف', 'danger');
    }
  }
};
