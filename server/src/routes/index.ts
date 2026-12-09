import { Router } from 'express';
import { AuthController } from '../modules/auth/authController';
import { UserController } from '../modules/users/userController';
import { IncomeController } from '../modules/incomes/incomeController';
import { ExpenseController } from '../modules/expenses/expenseController';
import { CategoryController } from '../modules/categories/categoryController';
import { CityAuthorityController } from '../modules/cityAuthorities/cityAuthorityController';
import { AreaController } from '../modules/areas/areaController';
import { LandParcelController } from '../modules/landParcels/landParcelController';
import { ClientController } from '../modules/clients/clientController';
import { JobFileController } from '../modules/jobFiles/jobFileController';
import { EmployeeController } from '../modules/employees/employeeController';
import { SettingsController } from '../modules/settings/settingsController';
import { AuditLogController } from '../modules/auditLogs/auditLogController';
import { BackupController } from '../modules/backup/backupController';

import { authMiddleware, optionalAuthMiddleware } from '../middleware/authMiddleware';
import { roleMiddleware } from '../middleware/roleMiddleware';
import { auditMiddleware } from '../middleware/auditMiddleware';

const router = Router();

// --- Auth Routes ---
router.post('/auth/login', AuthController.login);
router.get('/auth/me', authMiddleware, AuthController.me);

// --- Users Routes (ADMIN only) ---
router.get('/users', authMiddleware, roleMiddleware(['ADMIN']), UserController.getAll);
router.get('/users/:id', authMiddleware, roleMiddleware(['ADMIN']), UserController.getById);
router.post('/users', authMiddleware, roleMiddleware(['ADMIN']), auditMiddleware('CREATE_USER', 'users'), UserController.create);
router.put('/users/:id', authMiddleware, roleMiddleware(['ADMIN']), auditMiddleware('UPDATE_USER', 'users'), UserController.update);
router.delete('/users/:id', authMiddleware, roleMiddleware(['ADMIN']), auditMiddleware('DELETE_USER', 'users'), UserController.delete);

// --- Incomes Routes ---
router.get('/incomes', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER', 'VIEWER']), IncomeController.getAll);
router.get('/incomes/:id', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER', 'VIEWER']), IncomeController.getById);
router.post('/incomes', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER']), auditMiddleware('CREATE_INCOME', 'incomes'), IncomeController.create);
router.put('/incomes/:id', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER']), auditMiddleware('UPDATE_INCOME', 'incomes'), IncomeController.update);
router.delete('/incomes/:id', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER']), auditMiddleware('DELETE_INCOME', 'incomes'), IncomeController.delete);

// --- Expenses Routes ---
router.get('/expenses', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER', 'VIEWER']), ExpenseController.getAll);
router.get('/expenses/:id', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER', 'VIEWER']), ExpenseController.getById);
router.post('/expenses', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER']), auditMiddleware('CREATE_EXPENSE', 'expenses'), ExpenseController.create);
router.put('/expenses/:id', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER']), auditMiddleware('UPDATE_EXPENSE', 'expenses'), ExpenseController.update);
router.delete('/expenses/:id', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER']), auditMiddleware('DELETE_EXPENSE', 'expenses'), ExpenseController.delete);

// --- Categories Routes ---
router.get('/categories', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER', 'VIEWER']), CategoryController.getAll);
router.post('/categories', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER']), auditMiddleware('CREATE_CATEGORY', 'categories'), CategoryController.create);
router.put('/categories/:id', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER']), auditMiddleware('UPDATE_CATEGORY', 'categories'), CategoryController.update);
router.delete('/categories/:id', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER']), auditMiddleware('DELETE_CATEGORY', 'categories'), CategoryController.delete);

// --- City Authorities Routes ---
router.get('/city-authorities', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER', 'VIEWER']), CityAuthorityController.getAll);
router.post('/city-authorities', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER']), auditMiddleware('CREATE_CITY_AUTHORITY', 'city_authorities'), CityAuthorityController.create);
router.put('/city-authorities/:id', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER']), auditMiddleware('UPDATE_CITY_AUTHORITY', 'city_authorities'), CityAuthorityController.update);
router.delete('/city-authorities/:id', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER']), auditMiddleware('DELETE_CITY_AUTHORITY', 'city_authorities'), CityAuthorityController.delete);

// --- Areas Routes ---
router.get('/areas', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER', 'VIEWER']), AreaController.getAll);
router.post('/areas', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER']), auditMiddleware('CREATE_AREA', 'areas'), AreaController.create);
router.put('/areas/:id', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER']), auditMiddleware('UPDATE_AREA', 'areas'), AreaController.update);
router.delete('/areas/:id', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER']), auditMiddleware('DELETE_AREA', 'areas'), AreaController.delete);

// --- Land Parcels Routes ---
router.get('/land-parcels', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER', 'VIEWER']), LandParcelController.getAll);
router.post('/land-parcels', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER']), auditMiddleware('CREATE_LAND_PARCEL', 'land_parcels'), LandParcelController.create);
router.put('/land-parcels/:id', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER']), auditMiddleware('UPDATE_LAND_PARCEL', 'land_parcels'), LandParcelController.update);
router.delete('/land-parcels/:id', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER']), auditMiddleware('DELETE_LAND_PARCEL', 'land_parcels'), LandParcelController.delete);

// --- Clients Routes ---
router.get('/clients', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER', 'VIEWER']), ClientController.getAll);
router.post('/clients', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER']), auditMiddleware('CREATE_CLIENT', 'clients'), ClientController.create);
router.put('/clients/:id', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER']), auditMiddleware('UPDATE_CLIENT', 'clients'), ClientController.update);
router.delete('/clients/:id', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER']), auditMiddleware('DELETE_CLIENT', 'clients'), ClientController.delete);

// --- Job Files Routes ---
router.get('/job-files', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER', 'VIEWER']), JobFileController.getAll);
router.post('/job-files', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER']), auditMiddleware('CREATE_JOB_FILE', 'job_files'), JobFileController.create);
router.put('/job-files/:id', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER']), auditMiddleware('UPDATE_JOB_FILE', 'job_files'), JobFileController.update);
router.delete('/job-files/:id', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER']), auditMiddleware('DELETE_JOB_FILE', 'job_files'), JobFileController.delete);

// --- Employees Routes ---
router.get('/employees', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT', 'TREASURER', 'VIEWER']), EmployeeController.getAll);
router.post('/employees', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT']), auditMiddleware('CREATE_EMPLOYEE', 'employees'), EmployeeController.create);
router.put('/employees/:id', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT']), auditMiddleware('UPDATE_EMPLOYEE', 'employees'), EmployeeController.update);
router.delete('/employees/:id', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT']), auditMiddleware('DELETE_EMPLOYEE', 'employees'), EmployeeController.delete);

// --- Audit Logs Routes (ADMIN, ACCOUNTANT) ---
router.get('/audit-logs', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT']), AuditLogController.getAll);

// --- Settings Routes ---
router.get('/settings', optionalAuthMiddleware, SettingsController.getSettings);
router.put('/settings', authMiddleware, roleMiddleware(['ADMIN']), auditMiddleware('UPDATE_SETTINGS', 'settings'), SettingsController.updateSettings);

// --- Backup & Restore Routes (Comprehensive full backup of all system and financial data) ---
router.get('/backup', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT']), BackupController.getBackup);
router.post('/backup/restore', authMiddleware, roleMiddleware(['ADMIN', 'ACCOUNTANT']), auditMiddleware('RESTORE_BACKUP', 'system'), BackupController.restoreBackup);

export default router;
