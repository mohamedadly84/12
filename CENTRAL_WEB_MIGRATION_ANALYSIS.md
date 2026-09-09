# CENTRAL WEB MIGRATION ANALYSIS
**تحديد وتحليل بنية نظام إدارة الخزينة (Treasury Management System V1.1.0 Stable)**
**المرحلة الأولى: الفحص الشامل للتحول نحو نظام ويب مركزي متعدد المستخدمين**

---

## 1. Current Architecture

### Overview
التطبيق الحالي عبارة عن Single Page Application (SPA) يعتمد على الهندسة البرمجية للواجهات الأمامية المستقلة بالكامل (Client-Side Architecture). يعمل بدون سيرفر أوفلاين/أونلاين محلياً داخل المتصفح عبر حزمة Vite / ES Modules.

### Core Architecture Layers:
1. **Presentation & UI Layer (`js/*UI.js` & `index.html`)**:
   - واجهة المستخدم المبنية باللغة العربية مع دعم RTL.
   - مكونات شاشية مخصصة بدون أي إطار عمل أثقيل مثل React أو Vue في وقت التشغيل الأصلي.
   - إدارة الأحداث المحلية وتحديث DOM ديناميكياً.
2. **Business & Financial Logic Layer (`js/businessEngine.js`, `js/engines/*.js`)**:
   - محركات حسابية منفصلة تماماً عن الواجهة وقواعد البيانات: `balanceEngine`, `vatEngine`, `dashboardEngine`, `advanceEngine`, `statementEngine`, `reportEngine`, `sortEngine`.
3. **Domain Services Layer (`js/*Service.js`)**:
   - 15 خدمة متخصصة تتعامل مع معالجة منطق الأعمال (Validation, Numbering, Auditing, Filtering, Aggregation).
4. **Data Access & Storage Abstraction Layer (`js/storage.js`, `js/database.js`)**:
   - وسيط تخزين أسنكروني يغلف IndexedDB الأصلي في المتصفح.
   - كلاس `DatabaseManager` لإدارة الاتصالات والترقيات والفهارس.
   - كلاس `StorageManager` لتنفيذ CRUD عبر Promises.

---

## 2. Current Data Storage Architecture

يعتمد النظام حالياً على نظام تخزين ثنائي محلي:

### A. IndexedDB (`TreasuryDB_V1` - Version 4)
- يمثل قاعدة البيانات الرئيسية للتشغيل المحلي غير المتصل بشبكة.
- يحتوي على **12 Object Stores** تغطي كافة العمليات المالية والإدارية والمستخدمين والسجلات.
- جميع الاستعلامات والعمليات تتم أسنكرونياً (Async Promises).

### B. LocalStorage
- يقتصر حصرياً على تخزين التفضيلات البسيطة المؤقتة فقط (`LOCAL_STORAGE_KEYS`):
  1. `treasury_theme_mode`: الوضع الداكن / الفاتح (`dark`/`light`).
  2. `treasury_last_user`: اسم آخر مستخدم سجل دخوله (لتسهيل نموذج الدخول).
  3. `treasury_ui_prefs`: تفضيلات الجداول وتوزيع الشاشات.
  4. `treasury_current_session`: بيانات جلسة المستخدم الحالي النشطة.
  5. `treasury_active_sessions`: قائمة بجميع الجلسات النشطة محلياً للتتبع المباشر.

---

## 3. IndexedDB Object Stores

قاعدة البيانات: `TreasuryDB_V1` | الإصدار الحالي: `4`

| # | Object Store | KeyPath | AutoIncrement | Indexes | Purpose |
|---|--------------|---------|---------------|---------|---------|
| 1 | `users` | `id` | `true` | `username` (unique), `role` | إدارة حسابات المستخدمين وكلمات المرور المشفرة بـ SHA-256 + Salt |
| 2 | `incomes` | `id` | `true` | `date`, `categoryId`, `userId`, `jobFileId`, `operationNumber` | حركة الإيرادات والمقبوضات سندات القبض |
| 3 | `expenses` | `id` | `true` | `date`, `categoryId`, `userId`, `jobFileId`, `operationNumber` | حركة المصروفات والسحوبات وسندات الصرف |
| 4 | `categories` | `id` | `true` | `name`, `type` | التصنيفات المالية (إيرادات / مصروفات) |
| 5 | `settings` | `key` | `false` | None | إعدادات النظام (ملف الشركة، العدادات تلقائية الترقيم، الإغلاقات المالية) |
| 6 | `audit_logs` | `id` | `true` | `timestamp`, `userId` | سجل التدقيق والعمليات الشامل الحساسة |
| 7 | `city_authorities` | `id` | `true` | `name`, `status` | أجهزة المدن التابعة لوحدة المشاريع |
| 8 | `areas` | `id` | `true` | `cityAuthorityId`, `name`, `status` | المناطق التابعة لأجهزة المدن |
| 9 | `land_parcels` | `id` | `true` | `areaId`, `cityAuthorityId`, `parcelNumber` | قطع الأراضي التابعة للمناطق الأجهزة |
| 10 | `clients` | `id` | `true` | `name`, `phone` | العملاء وأرقام التواصل |
| 11 | `job_files` | `id` | `true` | `fileNumber` (unique), `cityAuthorityId`, `areaId`, `landParcelId`, `clientId`, `status` | ملفات بيانات الأعمال والمشاريع |
| 12 | `employees` | `id` | `true` | `name`, `phone` | الموظفين وإدارة العهد والسلف المالية |

---

## 4. Database Relationships

تتم إدارات العلاقات منطقياً داخل الخدمات (Logical Foreign Keys Application Level) دون خيوط خارجية متصلة في IndexedDB (حيث أن IndexedDB لا يدعم Foreign Key Constraints تلقائياً):

```
city_authorities (1) ────> (N) areas (1) ────> (N) land_parcels (1) ────> (N) job_files
                                                                                │
clients (1) ────────────────────────────────────────────────────────────────────┤ (N)
                                                                                │
users (1) ─────────────────────────────────────────────────────────────┐        │
                                                                       ▼        ▼
employees (1) ───(عهدة/سلفة)───> expenses (N) <──────────── (1) categories (1) ───> incomes (N)
```

### العلاقات التفصيلية:
1. `areas.cityAuthorityId` ──> `city_authorities.id`
2. `land_parcels.areaId` ──> `areas.id`
3. `land_parcels.cityAuthorityId` ──> `city_authorities.id`
4. `job_files.cityAuthorityId` ──> `city_authorities.id`
5. `job_files.areaId` ──> `areas.id`
6. `job_files.landParcelId` ──> `land_parcels.id`
7. `job_files.clientId` ──> `clients.id`
8. `incomes.jobFileId` ──> `job_files.id` (اختياري)
9. `incomes.categoryId` ──> `categories.id`
10. `incomes.userId` ──> `users.id`
11. `expenses.jobFileId` ──> `job_files.id` (اختياري)
12. `expenses.categoryId` ──> `categories.id`
13. `expenses.userId` ──> `users.id`
14. `expenses.employeeId` ──> `employees.id` (اختياري عند تسجيل سلفة/عهدة)

---

## 5. CRUD Operations Map

| Store Name | Read Methods | Write Methods | Update Methods | Delete Methods |
|------------|--------------|---------------|----------------|----------------|
| `users` | `getAllFromStore`, `getRecordByIndex`, `getRecordById` | `addRecord` | `updateRecord` | `deleteRecord` |
| `incomes` | `getAllFromStore`, `getRecordById`, `getRecordByIndex` | `addRecord`, `addBatchToStore` | `updateRecord` | `deleteRecord` |
| `expenses` | `getAllFromStore`, `getRecordById`, `getRecordByIndex` | `addRecord`, `addBatchToStore` | `updateRecord` | `deleteRecord` |
| `categories` | `getAllFromStore`, `getRecordById`, `getRecordByIndex` | `addRecord`, `addBatchToStore` | `updateRecord` | `deleteRecord` |
| `settings` | `getAllFromStore`, `getRecordById` | `addRecord`, `updateRecord` | `updateRecord` | `deleteRecord` |
| `audit_logs` | `getAllFromStore`, `getRecordByIndex` | `addRecord`, `addBatchToStore` | N/A | N/A |
| `city_authorities` | `getAllFromStore`, `getRecordById` | `addRecord`, `addBatchToStore` | `updateRecord` | `deleteRecord` |
| `areas` | `getAllFromStore`, `getRecordById`, `getRecordByIndex` | `addRecord`, `addBatchToStore` | `updateRecord` | `deleteRecord` |
| `land_parcels` | `getAllFromStore`, `getRecordById`, `getRecordByIndex` | `addRecord`, `addBatchToStore` | `updateRecord` | `deleteRecord` |
| `clients` | `getAllFromStore`, `getRecordById`, `getRecordByIndex` | `addRecord`, `addBatchToStore` | `updateRecord` | `deleteRecord` |
| `job_files` | `getAllFromStore`, `getRecordById`, `getRecordByIndex` | `addRecord`, `addBatchToStore` | `updateRecord` | `deleteRecord` |
| `employees` | `getAllFromStore`, `getRecordById` | `addRecord`, `addBatchToStore` | `updateRecord` | `deleteRecord` |

---

## 6. Services → Database Dependencies

| Service Name | Dependent IndexedDB Stores | Key Logic Handled |
|--------------|---------------------------|-------------------|
| `AuthService` | `users`, `audit_logs` | التحقق من المستخدم، مطابقة كلمة المرور بـ Salt + SHA-256، إنشاء `admin` بذور |
| `UserService` | `users`, `audit_logs` | إدارة المستخدمين، تعديل الأدوار، تعطيل الحسابات |
| `IncomeService` | `incomes`, `categories`, `job_files`, `settings`, `audit_logs` | إضافة/تعديل/حذف المقبوضات، الترقية التلقائية لسند القبض، الحماية من تعديل الفترات المغلقة |
| `ExpenseService` | `expenses`, `categories`, `job_files`, `employees`, `settings`, `audit_logs` | إضافة/تعديل/حذف المصروفات وسندات الصرف والسلف |
| `CategoryService` | `categories`, `incomes`, `expenses`, `audit_logs` | إدارة التصنيفات ومنع حذف التصنيفات المرتبطة بمعاملات |
| `CityAuthorityService` | `city_authorities`, `areas`, `audit_logs` | أجهزة المدن والربط مع المناطق |
| `AreaService` | `areas`, `land_parcels`, `audit_logs` | المناطق والربط مع قطع الأراضي |
| `LandParcelService` | `land_parcels`, `job_files`, `audit_logs` | قطع الأراضي والربط ببيانات الأعمال |
| `ClientService` | `clients`, `job_files`, `audit_logs` | سجلات العملاء والربط مع المشاريع |
| `JobFileService` | `job_files`, `incomes`, `expenses`, `audit_logs` | ملفات بيانات الأعمال، التحقق من عدم تكرار رقم الملف |
| `EmployeeService` | `employees`, `expenses`, `audit_logs` | سجلات الموظفين وسلفهم |
| `FinancialClosingService` | `settings`, `audit_logs` | الفترات المالية المغلقة (يومية/شهرية/سنوية) |
| `CompanyService` | `settings` | ملف الشركة للشعارات والترويسة |
| `NumberingService` | `settings` | العدادات التلقائية لرقم السندات والعمليات |
| `ActivityService` | `audit_logs` | تتبع وتسجيل كافة الأحداث الحساسة للنظام |
| `SmartSearchService` | `job_files`, `land_parcels`, `clients`, `areas`, `city_authorities`, `incomes`, `expenses` | استعلام مفهرس شامل عبر الكاش أوفلاين |
| `ReportService` | `incomes`, `expenses`, `categories`, `job_files` | تجميع التقارير المالية والتحليلات |
| `StatementService` | `incomes`, `expenses`, `categories` | كشوفات الحساب وحساب الأرصدة المتراكمة |
| `BackupService` | All 12 Object Stores | إنشاء وإرجاع النسخ الاحتياطية الشاملة بـ JSON |

---

## 7. UI → Services Dependencies

| UI Module | Direct Services Used | Views Rendered |
|-----------|----------------------|----------------|
| `app.js` | `AuthService`, `SessionManager`, `CompanyService`, `NumberingService`, `dbManager` | شاشة التهيئة العامة، شاشات الدخول والواجهة الرئيسية |
| `incomeUI.js` | `IncomeService`, `CategoryService`, `JobFileService`, `ActivityService` | شاشة الإيرادات وسندات القبض |
| `expenseUI.js` | `ExpenseService`, `CategoryService`, `JobFileService`, `EmployeeService`, `ActivityService` | شاشة المصروفات وسندات الصرف والسلف |
| `categoryUI.js` | `CategoryService`, `ActivityService` | شاشة التصنيفات المالية |
| `projectManagementUI.js` | `CityAuthorityService`, `AreaService`, `LandParcelService`, `ClientService`, `JobFileService` | إدارة أجهزة المدن والمناطق وقطع الأراضي والعملاء وبيانات الأعمال |
| `employeeUI.js` | `EmployeeService`, `ExpenseService` | شاشة سجلات الموظفين والعهد السلف |
| `userUI.js` | `UserService`, `ActivityService` | شاشة إدارة المستخدمين وتحديد الصلاحيات |
| `financialClosingUI.js` | `FinancialClosingService`, `ActivityService` | شاشة الإغلاقات المالية |
| `smartSearchUI.js` | `SmartSearchService` | شاشة البحث الذكي والسريع |
| `reportUI.js` | `ReportService`, `ExportService` | شاشة التقارير المالية |
| `statementUI.js` | `StatementService`, `ExportService` | شاشة كشف الحساب التفضيلية |
| `executiveDashboardUI.js` | `DashboardEngine`, `ReportService` | شاشة لوحة القيادة والتنفيذيين |
| `backupUI.js` | `BackupService` | شاشة النسخ الاحتياطي والاستعادة |
| `onlineUsersUI.js` | `SessionManager` | شاشة المتصلين والمستخدمين النشطين |

---

## 8. Financial Engines → Data Dependencies

محركات منطقية حساسة جداً تعمل ببيانات صافية (Pure Data Arrays In, Result Object Out):

1. **`balanceEngine.js`**:
   - المدخلات: مصفوفة `incomes` ومصفوفة `expenses`.
   - العمليات: `calculateBalance(incomes, expenses)` -> إجمالي المقبوضات، إجمالي المصروفات، صافي الرصيد الحالي.
2. **`vatEngine.js`**:
   - العمليات: `calculateVAT(amount, rate=0.14)` -> حساب قيمة الضريبة والمبلغ الصافي قبل وبعد الضريبة.
3. **`dashboardEngine.js`**:
   - المدخلات: `incomes`, `expenses`, `jobFiles`, `clients`.
   - العمليات: تجميع مؤشرات الأداء الحالية المقارنة، والرسوم البيانية الشهرية والسنوية.
4. **`advanceEngine.js`**:
   - المدخلات: `expenses` ذات العلاقة بالموظف (`employeeId`).
   - العمليات: حساب إجمالي السلف والعهد المسلمة، المسدد منها، والرصيد المتبقي ذمة على الموظف.
5. **`statementEngine.js`**:
   - المدخلات: `incomes`, `expenses` المفترزة حسب التاريخ والحساب.
   - العمليات: حساب الرصيد المتراكم التراكمي (Running Balance) خطوة بخطوة لكل معاملة.
6. **`reportEngine.js`**:
   - المدخلات: `incomes`, `expenses`, `categories`, `jobFiles`.
   - العمليات: التجميع حسب الفترات والقطاعات والتصنيفات وحساب صافي الأرباح.
7. **`sortEngine.js`**:
   - ترتيب القوائم المالية بناءً على التاريخ ورقم المعاملة بدقة بدون تغيير مصفوفة الأصل.

---

## 9. Authentication & Authorization Analysis

### Authentication (`AuthService`)
- يتم التشفير محلياً باستخدام **Web Crypto API**:
  - `generateSalt(16)` -> توليد Salt فريد.
  - `hashPasswordWithSalt(password, salt)` -> استخدام `SHA-256`.
- يتم حفظ الناتجة في جدول `users`: `{ username, passwordHash, salt, role, active }`.
- المستخدم الافتراضي: `admin` / `admin123`.

### Authorization (`SessionManager.hasRole`, `canAccessView`)
الأدوار الحالية المصرح بها:
1. **`ADMIN`**: صلاحيات مطلقة بكافة الشاشات والإعدادات وإدارة المستخدمين والنسخ والمسح.
2. **`ACCOUNTANT`**: صلاحية كاملة للإيرادات والمصروفات والتصنيفات والمشاريع والتقارير والإغلاقات (بدون إدارة المستخدمين).
3. **`TREASURER`**: صلاحية إضافة وتعديل المقبوضات والمصروفات والتصنيفات والمشاريع (بدون التقارير الحساسة أو الإغلاقات أو المستخدمين).
4. **`VIEWER`**: قراءة فقط لجميع الشاشات الأساسية دون إمكانية الإضافة أو التعديل أو الحذف.

---

## 10. Session Management Analysis

- يتم الاحتفاظ برمز الجلسة الحالي في `localStorage` تحت مفتاح `treasury_current_session`.
- يتم تتبع الحركة والنشاط من خلال استماع المتصفح لأحداث الماوس واللوحة: `click`, `keydown`, `mousemove`, `scroll`.
- مهلة الخمول (Idle Timeout): **15 دقيقة** (تحول الحالة من `Online` إلى `Idle`).
- الجلسات الكلية المسجلة: `treasury_active_sessions` في `localStorage` لإعطاء نظرة محلية عن المستخدمين النشطين.

---

## 11. LocalStorage / SessionStorage Dependencies

### LocalStorage
1. `treasury_theme_mode`: حفظ ثيم الواجهة.
2. `treasury_last_user`: حفظ اسم آخر مستخدم.
3. `treasury_ui_prefs`: تفضيلات الجداول المظهرية.
4. `treasury_current_session`: كائن المستخدم الحالي للجلسة.
5. `treasury_active_sessions`: سجل الجلسات النشطة.

### SessionStorage
- لا يتم استخدامه حالياً نهائياً لضمان استقرار الجلسات عبر التبويبات المتعددة لنفس المتصفح.

---

## 12. Backup & Restore Dependencies

تنفذ بأسلوب متكامل عبر `BackupService`:
- **Backup**: يقرأ كافة الـ **12 Object Stores** من IndexedDB أسنكرونياً بالكامل.
- يُنشئ كائن JSON موحد يحتوي على:
  - `version`: "1.1.0"
  - `dbVersion`: 4
  - `timestamp`: التاريخ الحالي
  - `data`: كائن يحتوي على كافة المصفوفات التابعة للـ 12 جدولاً.
- **Restore**: يقوم بـ `clearStore` لجميع الـ 12 جدولاً بالكامل، ثم يستورد المصفوفات باستخدام `addBatchToStore`.

---

## 13. Current Offline Dependencies

البرنامج مصمم ليعمل بدون شبكة إطلاقاً (100% Offline-First):
- تعتمد المعاملات والعمليات على الوقت والتاريخ المحلي للجهاز.
- الترقية والتوليد الذاتي للأرقام يتم محلياً من جدول `settings` (`numbering_counters`).
- تشفير كلمات المرور يمر بمكتبة المتصفح المدمجة `window.crypto.subtle`.

---

## 14. Required Future Backend Boundaries

عند تحويل التطبيق إلى **مركزي أونلاين عبر الإنترنت**، سيتم حصر وظائف السيرفر الخفي (Backend Boundaries) في:
1. **API Endpoints (Express / Node.js)** لتوليد وإدارة البيانات مركزياً.
2. **Central Authentication Service**:
   - استخدام JWT (JSON Web Tokens) أو Session Cookies آمنة مع `HttpOnly` و `SameSite`.
   - التشفير المركزي باستخدام `bcrypt` أو `argon2`.
3. **Database Transaction Management**:
   - حماية السندات والعمليات المالية عبر معاملات SQL مركزي (ACID Transactions).
4. **Central Auto-Numbering Engine**:
   - ضمان توليد أرقام السندات والعمليات التنازلية عبر حفل متسلسل محمي في قاعدة البيانات لمنع تكرار الأرقام (Race Conditions) عند إدخال عدة مستخدمين في نفس اللحظة.
5. **Central Financial Closing Guard**:
   - التحقق في السيرفر قبل إدخال أو تغيير أي معاملة أن تاريخ المعاملة لا يقع ضمن فترة مغلقة.
6. **Central Audit Log**:
   - تسجيل عمليات المستخدمين بطلب مباشر مع رقم IP وبيانات الجلسة.

---

## 15. Required Future API Boundaries

قائمة مسارات API المقترحة مستقبلاً دون المساس بأسماء البيانات الحالية:

- `POST /api/auth/login` & `POST /api/auth/logout` & `GET /api/auth/me`
- `GET/POST/PUT/DELETE /api/users`
- `GET/POST/PUT/DELETE /api/incomes`
- `GET/POST/PUT/DELETE /api/expenses`
- `GET/POST/PUT/DELETE /api/categories`
- `GET/POST/PUT/DELETE /api/city-authorities`
- `GET/POST/PUT/DELETE /api/areas`
- `GET/POST/PUT/DELETE /api/land-parcels`
- `GET/POST/PUT/DELETE /api/clients`
- `GET/POST/PUT/DELETE /api/job-files`
- `GET/POST/PUT/DELETE /api/employees`
- `GET/PUT /api/settings`
- `GET /api/reports/*`
- `GET /api/statements/*`
- `GET/POST /api/backup/export` & `POST /api/backup/import`

---

## 16. Required Future Central Database Mapping

توضيح مقابلة جداول IndexedDB بجداول قاعدة البيانات المركزية المقترحة (PostgreSQL):

| IndexedDB Store | Central DB Table | Primary Key | Foreign Keys | Key Indexes |
|-----------------|------------------|-------------|--------------|-------------|
| `users` | `users` | `id SERIAL` | None | `username UNIQUE` |
| `city_authorities` | `city_authorities` | `id SERIAL` | None | `name` |
| `areas` | `areas` | `id SERIAL` | `city_authority_id REFERENCES city_authorities(id)` | `city_authority_id`, `name` |
| `land_parcels` | `land_parcels` | `id SERIAL` | `area_id REFERENCES areas(id)`, `city_authority_id REFERENCES city_authorities(id)` | `area_id`, `parcel_number` |
| `clients` | `clients` | `id SERIAL` | None | `phone`, `name` |
| `job_files` | `job_files` | `id SERIAL` | `city_authority_id`, `area_id`, `land_parcel_id`, `client_id` | `file_number UNIQUE` |
| `employees` | `employees` | `id SERIAL` | None | `name` |
| `categories` | `categories` | `id SERIAL` | None | `name`, `type` |
| `incomes` | `incomes` | `id SERIAL` | `category_id`, `user_id`, `job_file_id` | `date`, `operation_number` |
| `expenses` | `expenses` | `id SERIAL` | `category_id`, `user_id`, `job_file_id`, `employee_id` | `date`, `operation_number` |
| `settings` | `system_settings` | `key VARCHAR` | None | `key PRIMARY KEY` |
| `audit_logs` | `audit_logs` | `id SERIAL` | `user_id REFERENCES users(id)` | `timestamp`, `user_id` |

---

## 17. Files That Must NOT Be Changed During Migration

هذه الملفات تحتوي على المنطق المالي وتصميم الواجهات والأنماط الهيكلية الحساسة ويجب الحفاظ عليها كما هي دون تعديل منطق الحسابات:

1. `index.html` - الهيكل العام للواجهة.
2. `css/style.css`, `css/variables.css`, `css/reset.css` - أنماط الواجهات والألوان والتنسيقات.
3. `js/businessEngine.js` - المحرك المالي العام.
4. `js/engines/balanceEngine.js` - حسابات الرصيد.
5. `js/engines/vatEngine.js` - حسابات القيمة المضافة.
6. `js/engines/dashboardEngine.js` - حسابات لوحة القيادة.
7. `js/engines/advanceEngine.js` - حسابات سلف الموظفين.
8. `js/engines/statementEngine.js` - كشوف الحسابات والتراكمي.
9. `js/engines/reportEngine.js` - محرك التقارير.
10. `js/engines/sortEngine.js` - فرز القوائم.
11. `js/tafqeetService.js` - تفقيط المبالغ المالية.
12. `js/messages.js` - رسائل النظام والتنبيهات.
13. `js/constants.js` - أسماء الشاشات والثوابت المالية (مع إضافة مفاتيح API مستقبلاً عند الحاجة).

---

## 18. Files That Will Eventually Require Changes

الملفات التي ستحتاج للتعديل في مرحلة لاحقة فقط لربطها بـ API السيرفر بدلاً من `StorageManager`:

1. `js/storage.js` - إما بتحويله ليستدعي `fetch('/api/...')` مع الحفاظ على نفس أسماء الدوال الأسنكرونية بنفس الـ Signatures تماماً دون تغيير كود الواجهات.
2. `js/auth.js` - تحويل دالة `login` لاستدعاء `/api/auth/login`.
3. `js/sessionManager.js` - ربط التحقق من الجلسة بالسيرفر (JWT Token Store).
4. `js/backupService.js` - تحويل النسخ والاستعادة ليتم عبر API السيرفر الرئيسي بدلاً من قاعدة بيانات المتصفح المحلية.

---

## 19. Migration Risks

1. **Race Conditions / Concurrent Operations**:
   - *الخطر*: قيام مستخدمين بإدخال سند في نفس الثانية، مما قد يؤدي لتكرار رقم السند أو العملية.
   - *الحل*: استخدام Atomic Sequence Generators في قاعدة البيانات المركزية.
2. **Offline Data Discrepancy**:
   - *الخطر*: في حال وجود بيانات قديمة مخزنة في متصفح مستخدم ما لم تُنقل إلى السيرفر الرئيسي.
   - *الحل*: توفير أداة استيراد موحدة في شاشة النسخ الاحتياطي لرفع البيانات المحلية دفعة واحدة إلى قاعدة البيانات المركزية.
3. **Session Interruption & Network Lag**:
   - *الخطر*: انقطاع شبكة الإنترنت أثناء حفظ المعاملة المالية.
   - *الحل*: استخدام أسلوب التنبيهات الفورية مع retry policy آمن للـ HTTP Client.

---

## 20. Data Safety Risks

1. **بيانات المستخدمين الحالية محلياً**:
   - يجب ضمان إمكانية تصدير خيار `Backup` الحالي بملف JSON من النسخة أوفلاين ورفعه مباشرة بـ `Restore Central` في النسخة المركزية دون فقدان أي حقل.
2. **السلامة المالية وحساب القيمة المضافة**:
   - بقاء المحركات المالية الحالية (`balanceEngine`, `vatEngine`) لتعمل على البيانات الواردة من السيرفر بنفس الطريقة يضمن 100% تطابق الحسابات والنتائج.

---

## 21. Recommended Migration Order

### المرحلة 1 (المنفذة حالياً):
- الفحص الشامل وتوثيق البنية الحالية دون تعديل أي ملف (Phase 1 Audit Complete).

### المرحلة 2 (إعداد السيرفر وقاعدة البيانات المركزية):
- بناء سيرفر Express + Node.js بسيط مع ربطه بقاعدة بيانات مركزي (مثل PostgreSQL / MySQL).
- إنشاء مخطط الجداول الـ 12 مع العلاقات والفهارس (ACID Schema).

### المرحلة 3 (إعداد خدمات API):
- إنشاء endpoints لجميع الجداول مع التحقق من صلاحيات الأمان برمز JWT.

### المرحلة 4 (ربط طبقة StorageManager بـ API):
- تحديث طبقة التخزين الوسيطة `js/storage.js` للتعامل مع API بدلاً من IndexedDB مع الحفاظ الكامل على واجهات الدوال والـ UI كما هي تماماً.

### المرحلة 5 (استيراد البيانات الحالية والاختبار النهائي):
- رفع النسخة الاحتياطية المجمعة من IndexedDB إلى السيرفر الرئيسي واختبار العمل المتزامن من عدة أجهزة عبر الإنترنت.

---

## 22. Phase 1 Conclusion

تم الفحص وتوثيق كافة أجزاء نظام إدارة الخزينة (V1.1.0 Stable) بدقة كاملة. البنية الحالية معزولة بشكل ممتاز بفضل الفصل بين محركات الحسابات (`engines`)، والخدمات (`services`)، وطبقة التخزين الوسيطة (`storage.js`). هذا الفصل المعماري المتقن يضمن تحويل التطبيق أونلاين بسلاسة فائقة دون كسر أو تغيير في الواجهات أو المعادلات المالية.

---

### تقرير المراجعة النهائية والجاهزية:

1. **Architecture Audit Status**: PASS
2. **Database Analysis Status**: PASS
3. **Authentication Analysis Status**: PASS
4. **Authorization Analysis Status**: PASS
5. **Backup Analysis Status**: PASS
6. **Business Logic Analysis Status**: PASS
7. **Migration Risk Level**: LOW (بفضل التجريد المكتمل لطبقة StorageManager)
8. **Recommended Backend**: Node.js / Express
9. **Recommended Database**: PostgreSQL
10. **Recommended Deployment Architecture**: Single URL Web Cloud Server (e.g. Cloud Run / Docker) + Central PostgreSQL DB
11. **المرحلة التالية المقترحة**: المرحلة 2 (إنشاء وتوصيل السيرفر الخفي وقاعدة البيانات المركزية بناءً على موافقتك)

---

**PHASE 1 CENTRAL WEB ARCHITECTURE AUDIT COMPLETE — ZERO CODE MODIFICATIONS**
