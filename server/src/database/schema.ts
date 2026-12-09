export type UserRole = 'ADMIN' | 'ACCOUNTANT' | 'TREASURER' | 'VIEWER';

export interface UserRecord {
  id: number;
  username: string;
  password_hash: string;
  salt: string;
  role: UserRole;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CityAuthorityRecord {
  id: number;
  name: string;
  status?: 'ACTIVE' | 'INACTIVE';
  notes?: string;
  created_at: string;
}

export interface AreaRecord {
  id: number;
  city_authority_id: number;
  name: string;
  status?: 'ACTIVE' | 'INACTIVE';
  notes?: string;
  created_at: string;
}

export interface LandParcelRecord {
  id: number;
  area_id: number;
  city_authority_id: number;
  parcel_number: string;
  notes?: string;
  created_at: string;
}

export interface ClientRecord {
  id: number;
  name: string;
  phone?: string;
  notes?: string;
  created_at: string;
}

export interface JobFileRecord {
  id: number;
  file_number: string;
  city_authority_id?: number;
  area_id?: number;
  land_parcel_id?: number;
  client_id?: number;
  job_statement?: string;
  statement?: string;
  open_date?: string;
  status?: 'OPEN' | 'CLOSED' | 'PENDING' | 'active' | string;
  notes?: string;
  created_at: string;
}

export interface EmployeeRecord {
  id: number;
  name: string;
  phone?: string;
  job_title?: string;
  notes?: string;
  created_at: string;
}

export interface CategoryRecord {
  id: number;
  name: string;
  type: 'INCOME' | 'EXPENSE';
  notes?: string;
  created_at: string;
}

export interface IncomeRecord {
  id: number;
  operation_number?: string;
  date: string;
  amount: number;
  vat_rate: number;
  vat_amount: number;
  net_amount: number;
  category_id?: number;
  user_id?: number;
  job_file_id?: number;
  statement?: string;
  created_at: string;
}

export interface ExpenseRecord {
  id: number;
  operation_number?: string;
  date: string;
  amount: number;
  vat_rate: number;
  vat_amount: number;
  net_amount: number;
  category_id?: number;
  user_id?: number;
  job_file_id?: number;
  employee_id?: number;
  is_advance: boolean;
  statement?: string;
  created_at: string;
}

export interface SettingsRecord {
  key: string;
  value: any;
  updated_at: string;
}

export interface AuditLogRecord {
  id: number;
  timestamp: string;
  user_id?: number;
  username?: string;
  action: string;
  entity: string;
  entity_id?: string;
  details?: any;
  ip_address?: string;
}
