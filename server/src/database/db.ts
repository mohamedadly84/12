import fs from 'fs';
import path from 'path';
import {
  UserRecord,
  CityAuthorityRecord,
  AreaRecord,
  LandParcelRecord,
  ClientRecord,
  JobFileRecord,
  EmployeeRecord,
  CategoryRecord,
  IncomeRecord,
  ExpenseRecord,
  SettingsRecord,
  AuditLogRecord
} from './schema';
import { generateSalt, hashPasswordWithSalt } from '../utils/crypto';

export class CentralDatabase {
  public users: Map<number, UserRecord> = new Map();
  public cityAuthorities: Map<number, CityAuthorityRecord> = new Map();
  public areas: Map<number, AreaRecord> = new Map();
  public landParcels: Map<number, LandParcelRecord> = new Map();
  public clients: Map<number, ClientRecord> = new Map();
  public jobFiles: Map<number, JobFileRecord> = new Map();
  public employees: Map<number, EmployeeRecord> = new Map();
  public categories: Map<number, CategoryRecord> = new Map();
  public incomes: Map<number, IncomeRecord> = new Map();
  public expenses: Map<number, ExpenseRecord> = new Map();
  public settings: Map<string, SettingsRecord> = new Map();
  public auditLogs: Map<number, AuditLogRecord> = new Map();

  private sequences: Record<string, number> = {
    users: 1,
    cityAuthorities: 1,
    areas: 1,
    landParcels: 1,
    clients: 1,
    jobFiles: 1,
    employees: 1,
    categories: 1,
    incomes: 1,
    expenses: 1,
    auditLogs: 1,
  };

  private inTransaction: boolean = false;
  private transactionBackup: string | null = null;
  private dbFilePath = path.join(process.cwd(), 'data', 'treasury_db.json');

  constructor() {
    this.loadFromDisk();
    this.initDefaultSeedData();
    this.saveToDisk();
  }

  public saveToDisk() {
    try {
      const dir = path.dirname(this.dbFilePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const data = {
        users: Array.from(this.users.entries()),
        cityAuthorities: Array.from(this.cityAuthorities.entries()),
        areas: Array.from(this.areas.entries()),
        landParcels: Array.from(this.landParcels.entries()),
        clients: Array.from(this.clients.entries()),
        jobFiles: Array.from(this.jobFiles.entries()),
        employees: Array.from(this.employees.entries()),
        categories: Array.from(this.categories.entries()),
        incomes: Array.from(this.incomes.entries()),
        expenses: Array.from(this.expenses.entries()),
        settings: Array.from(this.settings.entries()),
        auditLogs: Array.from(this.auditLogs.entries()),
        sequences: this.sequences,
      };
      fs.writeFileSync(this.dbFilePath, JSON.stringify(data, null, 2), 'utf-8');
    } catch (e) {
      console.error('[CentralDatabase] Failed to save DB to disk:', e);
    }
  }

  public loadFromDisk(): boolean {
    try {
      if (fs.existsSync(this.dbFilePath)) {
        const raw = fs.readFileSync(this.dbFilePath, 'utf-8');
        const state = JSON.parse(raw);
        if (state.users) this.users = new Map(state.users);
        if (state.cityAuthorities) this.cityAuthorities = new Map(state.cityAuthorities);
        if (state.areas) this.areas = new Map(state.areas);
        if (state.landParcels) this.landParcels = new Map(state.landParcels);
        if (state.clients) this.clients = new Map(state.clients);
        if (state.jobFiles) this.jobFiles = new Map(state.jobFiles);
        if (state.employees) this.employees = new Map(state.employees);
        if (state.categories) this.categories = new Map(state.categories);
        if (state.incomes) this.incomes = new Map(state.incomes);
        if (state.expenses) this.expenses = new Map(state.expenses);
        if (state.settings) this.settings = new Map(state.settings);
        if (state.auditLogs) this.auditLogs = new Map(state.auditLogs);
        if (state.sequences) this.sequences = { ...this.sequences, ...state.sequences };
        return true;
      }
    } catch (e) {
      console.error('[CentralDatabase] Failed to load DB from disk:', e);
    }
    return false;
  }

  public initDefaultSeedData() {
    // Seed default admin user
    if (this.users.size === 0) {
      const salt = generateSalt();
      const passwordHash = hashPasswordWithSalt('admin123', salt);
      const adminUser: UserRecord = {
        id: this.getNextId('users'),
        username: 'admin',
        password_hash: passwordHash,
        salt,
        role: 'ADMIN',
        active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      this.users.set(adminUser.id, adminUser);
    }

    // Seed default company settings
    if (!this.settings.has('company_profile')) {
      this.settings.set('company_profile', {
        key: 'company_profile',
        value: {
          companyName: 'شركة بيت الخبرة للتصميمات الهندسية',
          headerTitle: 'وحدة التمويل والمكافآت والتحصيل',
          logoPath: '/images/logo.jpg',
          taxNumber: '300000000000003',
        },
        updated_at: new Date().toISOString(),
      });
    }

    // Seed default financial closing settings
    if (!this.settings.has('financial_closing')) {
      this.settings.set('financial_closing', {
        key: 'financial_closing',
        value: {
          lastClosedDate: null,
          closings: [],
        },
        updated_at: new Date().toISOString(),
      });
    }

    // Seed default categories
    if (this.categories.size === 0) {
      const defaultCategories = [
        { name: 'مبيعات', type: 'income', notes: 'إيرادات المبيعات والمنتجات' },
        { name: 'خدمات', type: 'income', notes: 'إيرادات أجور الخدمات والاستشارات' },
        { name: 'إيرادات أخرى', type: 'income', notes: 'إيرادات متفرقة أو غير عادية' },
        { name: 'رواتب', type: 'expense', notes: 'رواتب وأجور الموظفين والمكافآت' },
        { name: 'إيجارات', type: 'expense', notes: 'إيجارات مقرات العمل والمخازن' },
        { name: 'مصروفات تشغيل', type: 'expense', notes: 'تكاليف ومصروفات التشغيل المباشرة' },
        { name: 'مصروفات أخرى', type: 'expense', notes: 'مصروفات ونثريات متفرقة' }
      ];

      for (const cat of defaultCategories) {
        const id = this.getNextId('categories');
        this.categories.set(id, {
          id,
          name: cat.name,
          type: cat.type as any,
          notes: cat.notes,
          created_at: new Date().toISOString()
        });
      }
    }
  }

  private getNextId(sequenceKey: string): number {
    const nextVal = this.sequences[sequenceKey] || 1;
    this.sequences[sequenceKey] = nextVal + 1;
    return nextVal;
  }

  // --- Transaction Support ---
  public beginTransaction() {
    if (this.inTransaction) {
      throw new Error('Transaction already in progress');
    }
    this.inTransaction = true;
    this.transactionBackup = JSON.stringify({
      users: Array.from(this.users.entries()),
      cityAuthorities: Array.from(this.cityAuthorities.entries()),
      areas: Array.from(this.areas.entries()),
      landParcels: Array.from(this.landParcels.entries()),
      clients: Array.from(this.clients.entries()),
      jobFiles: Array.from(this.jobFiles.entries()),
      employees: Array.from(this.employees.entries()),
      categories: Array.from(this.categories.entries()),
      incomes: Array.from(this.incomes.entries()),
      expenses: Array.from(this.expenses.entries()),
      settings: Array.from(this.settings.entries()),
      auditLogs: Array.from(this.auditLogs.entries()),
      sequences: { ...this.sequences },
    });
  }

  public commitTransaction() {
    if (!this.inTransaction) {
      throw new Error('No active transaction to commit');
    }
    this.inTransaction = false;
    this.transactionBackup = null;
    this.saveToDisk();
  }

  public rollbackTransaction() {
    if (!this.inTransaction || !this.transactionBackup) {
      throw new Error('No active transaction to rollback');
    }
    const state = JSON.parse(this.transactionBackup);
    this.users = new Map(state.users);
    this.cityAuthorities = new Map(state.cityAuthorities);
    this.areas = new Map(state.areas);
    this.landParcels = new Map(state.landParcels);
    this.clients = new Map(state.clients);
    this.jobFiles = new Map(state.jobFiles);
    this.employees = new Map(state.employees);
    this.categories = new Map(state.categories);
    this.incomes = new Map(state.incomes);
    this.expenses = new Map(state.expenses);
    this.settings = new Map(state.settings);
    this.auditLogs = new Map(state.auditLogs);
    this.sequences = { ...state.sequences };

    this.inTransaction = false;
    this.transactionBackup = null;
  }

  // --- Users Operations ---
  public getUserByUsername(username: string): UserRecord | undefined {
    return Array.from(this.users.values()).find((u) => u.username === username);
  }

  public getUserById(id: number): UserRecord | undefined {
    return this.users.get(id);
  }

  public createUser(data: Omit<UserRecord, 'id' | 'created_at' | 'updated_at'>): UserRecord {
    if (this.getUserByUsername(data.username)) {
      throw new Error(`Username '${data.username}' already exists`);
    }
    const id = this.getNextId('users');
    const now = new Date().toISOString();
    const user: UserRecord = {
      id,
      ...data,
      created_at: now,
      updated_at: now,
    };
    this.users.set(id, user);
    this.saveToDisk();
    return user;
  }

  public updateUser(id: number, data: Partial<UserRecord>): UserRecord {
    const user = this.users.get(id);
    if (!user) throw new Error(`User with id ${id} not found`);
    if (data.username && data.username !== user.username && this.getUserByUsername(data.username)) {
      throw new Error(`Username '${data.username}' already exists`);
    }
    const updated: UserRecord = {
      ...user,
      ...data,
      updated_at: new Date().toISOString(),
    };
    this.users.set(id, updated);
    this.saveToDisk();
    return updated;
  }

  public deleteUser(id: number): boolean {
    const res = this.users.delete(id);
    this.saveToDisk();
    return res;
  }

  // --- City Authorities Operations ---
  public createCityAuthority(data: Omit<CityAuthorityRecord, 'id' | 'created_at'>): CityAuthorityRecord {
    const id = this.getNextId('cityAuthorities');
    const record: CityAuthorityRecord = {
      id,
      ...data,
      created_at: new Date().toISOString(),
    };
    this.cityAuthorities.set(id, record);
    this.saveToDisk();
    return record;
  }

  // --- Areas Operations ---
  public createArea(data: Omit<AreaRecord, 'id' | 'created_at'>): AreaRecord {
    const id = this.getNextId('areas');
    const record: AreaRecord = {
      id,
      ...data,
      created_at: new Date().toISOString(),
    };
    this.areas.set(id, record);
    this.saveToDisk();
    return record;
  }

  // --- Land Parcels Operations ---
  public createLandParcel(data: Omit<LandParcelRecord, 'id' | 'created_at'>): LandParcelRecord {
    const id = this.getNextId('landParcels');
    const record: LandParcelRecord = {
      id,
      ...data,
      created_at: new Date().toISOString(),
    };
    this.landParcels.set(id, record);
    this.saveToDisk();
    return record;
  }

  // --- Clients Operations ---
  public createClient(data: Omit<ClientRecord, 'id' | 'created_at'>): ClientRecord {
    const id = this.getNextId('clients');
    const record: ClientRecord = {
      id,
      ...data,
      created_at: new Date().toISOString(),
    };
    this.clients.set(id, record);
    this.saveToDisk();
    return record;
  }

  // --- Job Files Operations ---
  public createJobFile(data: Omit<JobFileRecord, 'id' | 'created_at'>): JobFileRecord {
    const existing = Array.from(this.jobFiles.values()).find((j) => j.file_number === data.file_number);
    if (existing) {
      throw new Error(`Job file number '${data.file_number}' already exists`);
    }
    const id = this.getNextId('jobFiles');
    const record: JobFileRecord = {
      id,
      ...data,
      created_at: new Date().toISOString(),
    };
    this.jobFiles.set(id, record);
    this.saveToDisk();
    return record;
  }

  // --- Employees Operations ---
  public createEmployee(data: Omit<EmployeeRecord, 'id' | 'created_at'>): EmployeeRecord {
    const id = this.getNextId('employees');
    const record: EmployeeRecord = {
      id,
      ...data,
      created_at: new Date().toISOString(),
    };
    this.employees.set(id, record);
    this.saveToDisk();
    return record;
  }

  // --- Categories Operations ---
  public createCategory(data: Omit<CategoryRecord, 'id' | 'created_at'>): CategoryRecord {
    const id = this.getNextId('categories');
    const record: CategoryRecord = {
      id,
      ...data,
      created_at: new Date().toISOString(),
    };
    this.categories.set(id, record);
    this.saveToDisk();
    return record;
  }

  // --- Incomes Operations ---
  public createIncome(data: Omit<IncomeRecord, 'id' | 'created_at'>): IncomeRecord {
    const id = this.getNextId('incomes');
    const record: IncomeRecord = {
      id,
      ...data,
      created_at: new Date().toISOString(),
    };
    this.incomes.set(id, record);
    this.saveToDisk();
    return record;
  }

  // --- Expenses Operations ---
  public createExpense(data: Omit<ExpenseRecord, 'id' | 'created_at'>): ExpenseRecord {
    const id = this.getNextId('expenses');
    const record: ExpenseRecord = {
      id,
      ...data,
      created_at: new Date().toISOString(),
    };
    this.expenses.set(id, record);
    this.saveToDisk();
    return record;
  }

  // --- Audit Logs Operations ---
  public createAuditLog(data: Omit<AuditLogRecord, 'id' | 'timestamp'>): AuditLogRecord {
    const id = this.getNextId('auditLogs');
    const record: AuditLogRecord = {
      id,
      ...data,
      timestamp: new Date().toISOString(),
    };
    this.auditLogs.set(id, record);
    return record;
  }
}

export const db = new CentralDatabase();
