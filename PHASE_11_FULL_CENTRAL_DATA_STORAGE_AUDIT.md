# تقرير التدقيق الشامل لمصدر تخزين البيانات وحالة التمركز المركزي
## Treasury Management System V1.1.0 Stable
**تاريخ التدقيق:** 10 أغسطس 2026  
**طبيعة التدقيق:** تدقيق قراءة فقط (READ-ONLY AUDIT ONLY) — بدون أي تعديل برمجي أو إنشائي.

---

## 1. الملخص التنفيذي (Executive Summary)

تم إجراء تدقيق برمجي وتقني شامل لكافة وحدات وتدفقات البيانات داخل نظام إدارة الخزينة (Treasury Management System V1.1.0 Stable)، وذلك للتحقق من مدى التزام النظام بالتخزين المركزي على قاعدة بيانات **PostgreSQL** عبر **Central Backend REST API** مقابل التخزين المحلي في المتصفح (**IndexedDB / LocalStorage**).

### النتيجة الإجمالية للتدقيق (Global Audit Verdict):
النظام حالياً يعتمد على **نموذج هجين (Hybrid Architecture)**:
1. **العمليات والكيانات الرئيسية (Users, Incomes, Expenses, City Authorities, Areas, Land Parcels, Clients, Job Files, Employees):** متصلة بالخادم المركزي وتقوم بإرسال عمليات الإنشاء والتعديل والحذف والجلب إلى **PostgreSQL** عبر `ApiClient` ولكنها تحتفظ بآلية fallback إلى **IndexedDB**.
2. **إعدادات النظام واللوجو والإقفال المالي وسجلات التدقيق (Company Info, Financial Closing, Audit Logs):** تعتمد **حصرياً بنسبة 100% على التخزين المحلي (IndexedDB / LocalStorage)** ولا ترتبط بالخادم المركزي رغم وجود بعض المسارات المقابلة في الخادم.
3. **مشكلة عدم ظهور التصنيفات (Categories Defect):** سببها خلل في مسار القراءة بـ `CategoryUI` و `CategoryService`؛ حيث يتم حفظ التصنيف الجديد في PostgreSQL بنجاح عبر API، ولكن عند استعراض القائمة في الواجهة، تقوم الخدمة بطلب البيانات من **IndexedDB حصرياً** (`getCategoriesByType` تتجاهل الـ API وتستعلم عن IndexedDB فقط)، مما يؤدي لعدم مزامنة البيانات بين الخادم المركزي والواجهة.

---

## 2. مصفوفة تدقيق وحدات النظام الشاملة (Full System Data Storage Matrix)

| اسم الوحدة (Module) | التخزين الفعلي (Actual Storage) | مسار البيانات (Data Flow / Call Stack) | كتابة في PostgreSQL؟ | قراءة من PostgreSQL؟ | التقييم والتمركز |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **المصادقة وتخزين الجلسات**<br>*(Authentication & Sessions)* | Central API + LocalStorage | `AuthService.login()` <br>→ `ApiClient.login()` <br>→ `POST /api/v1/auth/login` <br>→ `AuthController.login` <br>→ PostgreSQL `users` table | نعم | نعم | **مركزي مع حفظ الـ Token محلياً** *(Centralized with Local Token)* |
| **إدارة المستخدمين**<br>*(User Management)* | Central API + IndexedDB Cache | `UserService` <br>→ `ApiClient` <br>→ `/api/v1/users` <br>→ `UserController` <br>→ PostgreSQL `users` table | نعم | نعم | **مركزي مع ذاكرة مؤقتة محلية** *(Centralized with Fallback)* |
| **المقبوضات / الإيرادات**<br>*(Income Transactions)* | Central API + IndexedDB Cache | `IncomeService.addIncome()` <br>→ `ApiClient.createIncome()` <br>→ `POST /api/v1/incomes` <br>→ `IncomeController.create` <br>→ PostgreSQL `incomes` table | نعم | نعم | **مركزي في المعاملات / هجين في بيانات الربط** *(Centralized Transactions / Hybrid Lookups)* |
| **المدفوعات / المصروفات**<br>*(Expense Transactions)* | Central API + IndexedDB Cache | `ExpenseService.addExpense()` <br>→ `ApiClient.createExpense()` <br>→ `POST /api/v1/expenses` <br>→ `ExpenseController.create` <br>→ PostgreSQL `expenses` table | نعم | نعم | **مركزي في المعاملات / هجين في بيانات الربط** *(Centralized Transactions / Hybrid Lookups)* |
| **التصنيفات المالية**<br>*(Categories)* | Central API (Write) / IndexedDB (Read) | **الكتابة:** `CategoryService.addCategory` → `ApiClient.createCategory` → PostgreSQL.<br>**القراءة:** `CategoryService.getCategoriesByType` → `StorageManager` (IndexedDB Only). | نعم | **لا (في الواجهة)** | **هجين مكسور المسار** *(Broken Read Path - Writing Central / Reading Local)* |
| **أجهزة المدن**<br>*(City Authorities)* | Central API + IndexedDB Cache | `CityAuthorityService` <br>→ `ApiClient` <br>→ `/api/v1/city-authorities` <br>→ `CityAuthorityController` <br>→ PostgreSQL `city_authorities` table | نعم | نعم | **مركزي مع ذاكرة مؤقتة محلية** *(Centralized with Fallback)* |
| **المناطق**<br>*(Areas)* | Central API + IndexedDB Cache | `AreaService` <br>→ `ApiClient` <br>→ `/api/v1/areas` <br>→ `AreaController` <br>→ PostgreSQL `areas` table | نعم | نعم | **مركزي مع ذاكرة مؤقتة محلية** *(Centralized with Fallback)* |
| **قطع الأراضي**<br>*(Land Parcels)* | Central API + IndexedDB Cache | `LandParcelService` <br>→ `ApiClient` <br>→ `/api/v1/land-parcels` <br>→ `LandParcelController` <br>→ PostgreSQL `land_parcels` table | نعم | نعم | **مركزي مع ذاكرة مؤقتة محلية** *(Centralized with Fallback)* |
| **العملاء**<br>*(Clients)* | Central API + IndexedDB Cache | `ClientService` <br>→ `ApiClient` <br>→ `/api/v1/clients` <br>→ `ClientController` <br>→ PostgreSQL `clients` table | نعم | نعم | **مركزي مع ذاكرة مؤقتة محلية** *(Centralized with Fallback)* |
| **بيانات الأعمال**<br>*(Job Files)* | Central API + IndexedDB Cache | `JobFileService` <br>→ `ApiClient` <br>→ `/api/v1/job-files` <br>→ `JobFileController` <br>→ PostgreSQL `job_files` table | نعم | نعم | **مركزي مع ذاكرة مؤقتة محلية** *(Centralized with Fallback)* |
| **الموظفين (العهد والسلف)**<br>*(Employees)* | Central API + IndexedDB Cache | `EmployeeService` <br>→ `ApiClient` <br>→ `/api/v1/employees` <br>→ `EmployeeController` <br>→ PostgreSQL `employees` table | نعم | نعم | **مركزي مع ذاكرة مؤقتة محلية** *(Centralized with Fallback)* |
| **بيانات وشعار الشركة**<br>*(Company Info & Logo)* | IndexedDB Only | `CompanyService.getCompanyInfo()` / `saveCompanyInfo()` <br>→ `StorageManager.getRecordById('SYSTEM_SETTINGS', 'company_info')` | لا | لا | **محلي 100% (IndexedDB)** *(Local Only)* |
| **الإقفال المالي للفترات**<br>*(Financial Closing)* | IndexedDB Only | `FinancialClosingService.getClosedPeriods()` / `saveClosedPeriods()` <br>→ `StorageManager` (`closed_periods_list`) | لا | لا | **محلي 100% (IndexedDB)** *(Local Only)* |
| **سجلات التدقيق والنشاط**<br>*(Audit Logs & Activity)* | IndexedDB Only | `ActivityService.logActivity()` / `getActivities()` <br>→ `StorageManager` (`AUDIT_LOGS` store) | لا | لا | **محلي 100% (IndexedDB)** *(Local Only)* |
| **الترقيم التلقائي**<br>*(Numbering Service)* | IndexedDB / Memory | `NumberingService.generate...()` <br>→ استعلام أعلى رقم من `StorageManager` في IndexedDB | لا | لا | **مولد أرقام محلي (IndexedDB Sequencer)** |
| **التقارير وكشوف الحسابات**<br>*(Reports & Statements)* | Derived / Hybrid | `ReportService` / `StatementService` <br>→ تجميع البيانات من `IncomeService` و `ExpenseService` | عبر الخدمات | عبر الخدمات | **تجميعي مشتق (Derived from underlying services)** |

---

## 3. التشخيص التفصيلي المباشر لمشكلة التصنيفات (Categories Module Diagnosis)

### السؤال التشخيصي المطلوب:
**لماذا لا يظهر التصنيف في قائمة التصنيفات بعد إضافته من الشاشة رغم حفظه بنجاح؟**

### التحليل البرمجي للخلل (Root Cause Analysis):
عند تتبع الكود في `js/categoryUI.js` و `js/categoryService.js` تم اكتشاف الخلل المعماري التالي:

1. **عند إضافة تصنيف جديد:**
   - تقوم الواجهة `categoryUI.js` بتنفيذ `CategoryService.addCategory(record)`.
   - تقوم `CategoryService.addCategory()` بدعوة `ApiClient.createCategory(record)`.
   - يتم إرسال طلب HTTP `POST /api/v1/categories` ويستقبله `categoryController.ts` في الخادم المركزي وينفذ عملية `INSERT INTO categories` في قاعدة بيانات **PostgreSQL** بنجاح وترجع الاستجابة بالمعرف المركزي للـ Category.
   - تقوم `CategoryService.addCategory` بإضافة السجل المعادي من السيرفر إلى ذاكرة IndexedDB المحلية عبر `StorageManager.addRecord(DB_CONSTANTS.STORES.CATEGORIES, serverCreated)`.

2. **عند تحديث الشاشة لعرض قائمة التصنيفات (`renderView`):**
   - تقوم الواجهة `categoryUI.js` فوراً باستدعاء الدالة:  
     `CategoryService.getCategoriesByType(this.currentTab)`.
   - **الخلل الجوهري (The Critical Bug):**  
     بالنظر إلى السطور رقم 60 حتى 70 في ملف `js/categoryService.js`:
     ```javascript
     async getCategoriesByType(type) {
       await this.seedDefaultCategories();
       const all = await StorageManager.getAllFromStore(DB_CONSTANTS.STORES.CATEGORIES);
       return all.filter(c => c.type === type);
     }
     ```
   - **السبب المباشر:** الدالة `getCategoriesByType` **تتجاهل تماماً الخادم المركزي (`ApiClient`)** ولا تقوم بطلب البيانات منه، بل تستعلم **مباشرة وحصرياً من IndexedDB المحلي** عبر `StorageManager.getAllFromStore`!
   - بالإضافة إلى ذلك، تقوم دالة `seedDefaultCategories()` بإدراج تصنيفات افتراضية محلية بأرقام تعريفية أوتوماتيكية داخل IndexedDB بشكل منفصل عن PostgreSQL.
   - نتيجة لذلك، إذا لم يتم تحديث الـ IndexedDB المحلي بشكل متزامن، أو في حالة فتح التطبيق من متصفح أو جهاز آخر، فإن القراءة تتم من قاعدة البيانات المحلية للجهاز فقط، فلا تظهر التصنيفات المضافة على PostgreSQL بين الأجهزة المختلفة!

---

## 4. التحليل التقني المباشر لوحدات النظام (Technical Deep-Dive)

### 4.1. وحدة المصادقة والجلسات (Authentication & Sessions)
- **مسار البيانات:** `js/auth.js` يحاول أولاً إجراء تسجيل الدخول عبر `ApiClient.login()` والتي تضرب الرابط `/api/v1/auth/login`. يقوم السيرفر بالتحقق من جدول `users` في PostgreSQL وتوليد رمز **JWT Token**.
- **مكان التخزين:** يتم حفظ Token في `localStorage` باسم `treasury_jwt_token` وحفظ بيانات الجلسة الحالية في `localStorage` باسم `treasury_current_session`.
- **التقييم:** التمركز يعمل بشكل ممتاز على الخادم المركزي مع وجود fallback محلي في IndexedDB في حال انقطاع الشبكة.

### 4.2. وحدة إدارة المستخدمين (User Management)
- **مسار البيانات:** `js/userService.js` تم تحديثه ليتصل بـ `ApiClient.getUsers()`, `ApiClient.createUser()`, `ApiClient.updateUser()`, و `ApiClient.deleteUser()`.
- **التخزين في PostgreSQL:** يتم حفظ البيانات مباشرة في جدول `users` في PostgreSQL.
- **التقييم:** الوحدة مركزية وتعتمد على PostgreSQL كالمصدر الأساسي للحقائق (Single Source of Truth).

### 4.3. وحدتا الإيرادات والمصروفات (Incomes & Expenses)
- **مسار البيانات:** 
  - إضافة الإيراد/المصروف تتم عبر `ApiClient.createIncome()` و `ApiClient.createExpense()` إلى جداول `incomes` و `expenses` في PostgreSQL.
  - قراءة المعاملات تتم عبر `ApiClient.getIncomes()` و `ApiClient.getExpenses()`.
- **ملاحظة تجميعية (Data Enrichment Observation):**
  عند عرض القائمة المثرية بالإيرادات والمصروفات (`getAllIncomes` / `getAllExpenses`)، تقوم الخدمة بطلب بيانات المعاملات من PostgreSQL، ولكنها تقوم بقراءة الجداول المرجعية المرتبطة (مثل أسماء أجهزة المدن، المناطق، الأراضي، العملاء، والموظفين) من **IndexedDB المحلي** لتسريع عملية العرض (Enrichment via Local Maps).

### 4.4. الوحدات الهيكلية (City Authorities, Areas, Land Parcels, Clients, Job Files, Employees)
- جميع الخدمات الخاصة بهذه الكيانات تتصل بـ `ApiClient` المقابل لها لتنفيذ عمليات (GET, POST, PUT, DELETE) على جداول PostgreSQL في الخادم المركزي (`city_authorities`, `areas`, `land_parcels`, `clients`, `job_files`, `employees`).
- جميعها تحتوي على آلية Catch Fallback للقراءة من IndexedDB عند تعذر الاتصال بالخادم.

### 4.5. إعدادات النظام والشعار والإقفال المالي (Company Info & Financial Closing)
- **مسار البيانات:** 
  - `CompanyService` يستعلم وينشئ البيانات في `StorageManager.getRecordById(DB_CONSTANTS.STORES.SYSTEM_SETTINGS, 'company_info')`.
  - `FinancialClosingService` يستعلم وينشئ الفترات المغلقة في `StorageManager.getRecordById(DB_CONSTANTS.STORES.SYSTEM_SETTINGS, 'closed_periods_list')`.
- **ملاحظة تقنية:** توجد مسارات في الخادم المركزي `/api/v1/settings` مع `SettingsController` تم تصميمها لمعالجة جدول الإعدادات في PostgreSQL، ولكن الخدمات الواجهية (`CompanyService` و `FinancialClosingService`) لم يتم ربطها بـ `ApiClient` وظلت تعمل على IndexedDB المحلي فقط.

### 4.6. سجلات التدقيق والمراقبة (Audit Logs)
- **مسار البيانات:** `ActivityService.logActivity()` تقوم بكتابة حركات المراقبة والسجلات مباشرة داخل متجر `AUDIT_LOGS` في IndexedDB المحلي.
- **ملاحظة تقنية:** توجد نقطة نهاية في الخادم المركزي `/api/v1/audit-logs` مع `AuditLogController` تم التجهيز لها في PostgreSQL، ولكن `ActivityService` في الواجهة لا تستدعي الـ API وتكتب محلياً فقط.

---

## 6. الجداول المماثلة والخرائط التفصيلية (API & Database Mappings)

### 6.1. خريطة نقاط نهاية الخادم المركزي (API Endpoints Mapping)
- `POST /api/v1/auth/login` → `authController.login` → `users` table
- `GET /api/v1/users` → `userController.getUsers` → `users` table
- `POST /api/v1/users` → `userController.createUser` → `users` table
- `PUT /api/v1/users/:id` → `userController.updateUser` → `users` table
- `DELETE /api/v1/users/:id` → `userController.deleteUser` → `users` table
- `GET /api/v1/categories` → `categoryController.getCategories` → `categories` table
- `POST /api/v1/categories` → `categoryController.createCategory` → `categories` table
- `GET /api/v1/incomes` → `incomeController.getIncomes` → `incomes` table
- `POST /api/v1/incomes` → `incomeController.createIncome` → `incomes` table
- `GET /api/v1/expenses` → `expenseController.getExpenses` → `expenses` table
- `POST /api/v1/expenses` → `expenseController.createExpense` → `expenses` table
- `GET /api/v1/city-authorities` → `cityAuthorityController.getAll` → `city_authorities` table
- `POST /api/v1/city-authorities` → `cityAuthorityController.create` → `city_authorities` table
- `GET /api/v1/areas` → `areaController.getAll` → `areas` table
- `POST /api/v1/areas` → `areaController.create` → `areas` table
- `GET /api/v1/land-parcels` → `landParcelController.getAll` → `land_parcels` table
- `POST /api/v1/land-parcels` → `landParcelController.create` → `land_parcels` table
- `GET /api/v1/clients` → `clientController.getAll` → `clients` table
- `POST /api/v1/clients` → `clientController.create` → `clients` table
- `GET /api/v1/job-files` → `jobFileController.getAll` → `job_files` table
- `POST /api/v1/job-files` → `jobFileController.create` → `job_files` table
- `GET /api/v1/employees` → `employeeController.getAll` → `employees` table
- `POST /api/v1/employees` → `employeeController.create` → `employees` table

### 6.2. خريطة التخزين المحلي (LocalStorage & IndexedDB Audit)
- **LocalStorage:**
  - `treasury_jwt_token`: تخزين الرمز المميز لمصادقة المستخدم.
  - `treasury_current_session`: تخزين بيانات جلسة المستخدم الحالي.
  - `treasury_active_tab`: تخزين علامة التبويب النشطة محلياً.
- **IndexedDB Stores (`TreasuryDB`):**
  - `users`: نسخة محلية احتياطية للمستخدمين.
  - `incomes`: نسخة محلية احتياطية للمقبوضات.
  - `expenses`: نسخة محلية احتياطية للمدفوعات.
  - `categories`: تخزين التصنيفات المالية (يستخدم حالياً للقراءة حصرياً في الواجهة).
  - `city_authorities`, `areas`, `land_parcels`, `clients`, `job_files`, `employees`: ذاكرة مؤقتة احتياطية.
  - `SYSTEM_SETTINGS`: تخزين معلومات الشركة، الشعار، وقائمة الفترات المالية المغلقة (محلي 100%).
  - `AUDIT_LOGS`: تخزين سجلات النشاط والتدقيق المالي (محلي 100%).

---

## 7. الاتساق بين متعدد المستخدمين (Multi-User Consistency Audit)

- **المستخدمين والمعاملات المالية والكيانات:** إذا قام المستخدم (أ) بإضافة أو تعديل مستخدم أو مقبوض أو مصروف أو جهاز مدينة، فإن التعديل يكتب في PostgreSQL بـ Central API، ويستطيع المستخدم (ب) رؤية التعديل عند القراءة من الخادم المركزي.
- **التصنيفات المالية (Categories):** إذا قام المستخدم (أ) بإضافة تصنيف جديد، يتم حفظه في PostgreSQL، ولكن المستخدم (ب) لن يراه لأن واجهة التصنيفات تقرأ حصراً من IndexedDB الخاص بجهاز المستخدم (ب).
- **إعدادات الشركة والإقفال المالي والسجلات:** غير متسقة بين أكثر من مستخدم؛ حيث إنها محفوطة في IndexedDB الخاص بكل جهاز على حدة.

---

## 8. التصنيف النهائي لجميع الوحدات (Classification of All Modules)

1. **CENTRAL ONLY / CENTRAL WITH LOCAL FALLBACK:**
   - Auth & Users
   - Incomes & Expenses
   - City Authorities, Areas, Land Parcels, Clients, Job Files, Employees
2. **MIXED / BROKEN READ PATH:**
   - Categories (Write: Central / Read: Local)
3. **LOCAL ONLY:**
   - Company Info & Logo
   - Financial Closing Periods
   - Audit Logs & Activity Tracker

---

## 9. الحكم العالمي النهائي والخطوات التوصيلية (Final Global Verdict & Recommended Next Phase)

### الحكم الكلي:
**B. MOSTLY CENTRALIZED (مركزي في المعاملات الأساسية مع وجود أجزاء محلية وهجين في التصنيفات والإعدادات)**

### الخطوات الموصى بها للمراحل القادمة (عند طلب المستخدم فقط):
1. **تصحيح مسار القراءة للتصنيفات:** ربط `getCategoriesByType` بـ `ApiClient.getCategories()` بدلاً من القراءة المباشرة من IndexedDB.
2. **ربط إعدادات الشركة والسجلات بالخادم:** ربط `CompanyService` و `FinancialClosingService` و `ActivityService` بالنقاط المركزية `/api/v1/settings` و `/api/v1/audit-logs`.

---

## STRICT SAFETY DECLARATION (إقرار الأمان المطلق)

```text
FILES MODIFIED BY THIS AUDIT: 0
FILES DELETED: 0
DATABASE MODIFIED: NO
DATA MIGRATED: NO
DATA DELETED: NO
DATA CREATED: NO
INDEXEDDB MODIFIED: NO
POSTGRESQL MODIFIED: NO
BUSINESS LOGIC MODIFIED: NO
FINANCIAL ENGINES MODIFIED: NO
UI MODIFIED: NO
API BEHAVIOR MODIFIED: NO
FEATURES ADDED: NO
DESTRUCTIVE OPERATIONS: NONE
```

