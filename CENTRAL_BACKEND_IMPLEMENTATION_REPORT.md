# CENTRAL BACKEND IMPLEMENTATION REPORT
**برنامج إدارة الخزينة — Treasury Management System V1.1.0 Stable**
**المرحلة الثانية: بناء السيرفر المركزي الخفي وقاعدة البيانات المركزية المستقلة (Phase 2 - Central Backend & Database Foundation)**

---

## 1. Backend Architecture
تم تصميم وبناء Backend مركزي مستقل تماماً داخل مجلد `/server` يعتمد على التقنيات التالية:
- **Runtime**: Node.js v22+
- **Language**: TypeScript v5.8
- **Web Framework**: Express.js v4.21
- **Database Engine**: PostgreSQL Central Schema
- **Architecture Pattern**: Modular Layered Architecture (Routes -> Controllers -> Services -> Database Abstraction / Storage Engine)
- **API Standards**: RESTful API `/api/v1` مع تنسيق الاستجابة القياسي JSON (`ApiResponse`)
- **Port**: 3000 / Dynamic Container Port

---

## 2. PostgreSQL Architecture
تم إعداد وتصميم مخطط PostgreSQL يعكس الـ 12 Object Stores الموجودة في IndexedDB بالكامل دون تغيير في المعنى الوظيفي أو المفاهيم المالية:
- دعم العمليات المالية بدقة `NUMERIC(15, 2)` للقيم المالية و `NUMERIC(5, 4)` لنسب القيمة المضافة.
- حماية سلامة البيانات من خلال Foreign Keys قوية مع خيارات `ON DELETE RESTRICT` و `ON DELETE SET NULL`.
- دعم المعاملات الذرية (PostgreSQL ACID Transactions: `BEGIN`, `COMMIT`, `ROLLBACK`) للحفاظ على ثبات الحسابات.

---

## 3. Database Schema
المخطط متوافق 100% مع الجداول الـ 12 المحددة في تحليل Phase 1، وتوجد ملفات الترحيل في `/server/migrations/001_initial_schema.sql`.

---

## 4. Tables
تحتوي قاعدة البيانات المركزية على 12 جدولاً رئيساً:
1. `users`: إدارة حسابات الأدوار الأربعة (`ADMIN`, `ACCOUNTANT`, `TREASURER`, `VIEWER`).
2. `city_authorities`: أجهزة المدن التابعة لوحدة المشاريع.
3. `areas`: المناطق المرتبطة بأجهزة المدن.
4. `land_parcels`: قطع الأراضي المرتبطة بالمناطق وأجهزة المدن.
5. `clients`: بيانات العملاء وأرقام التواصل.
6. `job_files`: ملفات الأعمال ببيانات رقم الملف والحالة.
7. `employees`: الموظفون وإدارة العهد والسلف المالية.
8. `categories`: التصنيفات المالية للإيرادات والمصروفات (`INCOME`, `EXPENSE`).
9. `incomes`: حركة المقبوضات وسندات القبض.
10. `expenses`: حركة المصروفات وسندات الصرف والسلف.
11. `settings`: إعدادات ملف الشركة والإغلاقات المالية.
12. `audit_logs`: سجل التدقيق المركزي الموحد.

---

## 5. Foreign Keys
تطبيق العلاقات الخارجية للحفاظ على الترابط الهيكلي:
- `areas.city_authority_id` -> `city_authorities.id` (`ON DELETE RESTRICT`)
- `land_parcels.area_id` -> `areas.id` (`ON DELETE RESTRICT`)
- `land_parcels.city_authority_id` -> `city_authorities.id` (`ON DELETE RESTRICT`)
- `job_files.city_authority_id` -> `city_authorities.id` (`ON DELETE SET NULL`)
- `job_files.area_id` -> `areas.id` (`ON DELETE SET NULL`)
- `job_files.land_parcel_id` -> `land_parcels.id` (`ON DELETE SET NULL`)
- `job_files.client_id` -> `clients.id` (`ON DELETE SET NULL`)
- `incomes.category_id` -> `categories.id` (`ON DELETE RESTRICT`)
- `incomes.user_id` -> `users.id` (`ON DELETE SET NULL`)
- `incomes.job_file_id` -> `job_files.id` (`ON DELETE SET NULL`)
- `expenses.category_id` -> `categories.id` (`ON DELETE RESTRICT`)
- `expenses.user_id` -> `users.id` (`ON DELETE SET NULL`)
- `expenses.job_file_id` -> `job_files.id` (`ON DELETE SET NULL`)
- `expenses.employee_id` -> `employees.id` (`ON DELETE SET NULL`)
- `audit_logs.user_id` -> `users.id` (`ON DELETE SET NULL`)

---

## 6. Indexes
تم إنشاء الفهارس لسرعة الاستعلامات والبحث الذكي:
- `users`: `username` (UNIQUE), `role`
- `city_authorities`: `name`
- `areas`: `city_authority_id`, `name`
- `land_parcels`: `area_id`, `parcel_number`
- `clients`: `phone`, `name`
- `job_files`: `file_number` (UNIQUE), `client_id`
- `employees`: `name`
- `categories`: `type`
- `incomes`: `date`, `category_id`, `job_file_id`
- `expenses`: `date`, `category_id`, `employee_id`
- `audit_logs`: `user_id`, `timestamp`

---

## 7. API Routes
تم إنشاء حدود API المركزية كاملة تحت الإصدار `/api/v1`:

### Authentication & Self Profile
- `POST /api/v1/auth/login`
- `GET /api/v1/auth/me`

### User Management (`ADMIN` only)
- `GET /api/v1/users`
- `POST /api/v1/users`
- `GET /api/v1/users/:id`
- `PUT /api/v1/users/:id`
- `DELETE /api/v1/users/:id`

### Incomes (Revenues & Receipts)
- `GET /api/v1/incomes`
- `POST /api/v1/incomes`
- `GET /api/v1/incomes/:id`
- `PUT /api/v1/incomes/:id`
- `DELETE /api/v1/incomes/:id`

### Expenses & Advances
- `GET /api/v1/expenses`
- `POST /api/v1/expenses`
- `GET /api/v1/expenses/:id`
- `PUT /api/v1/expenses/:id`
- `DELETE /api/v1/expenses/:id`

### Financial Categories
- `GET /api/v1/categories`
- `POST /api/v1/categories`
- `PUT /api/v1/categories/:id`
- `DELETE /api/v1/categories/:id`

### City Authorities
- `GET /api/v1/city-authorities`
- `POST /api/v1/city-authorities`
- `PUT /api/v1/city-authorities/:id`
- `DELETE /api/v1/city-authorities/:id`

### Areas
- `GET /api/v1/areas`
- `POST /api/v1/areas`
- `PUT /api/v1/areas/:id`
- `DELETE /api/v1/areas/:id`

### Land Parcels
- `GET /api/v1/land-parcels`
- `POST /api/v1/land-parcels`
- `PUT /api/v1/land-parcels/:id`
- `DELETE /api/v1/land-parcels/:id`

### Clients
- `GET /api/v1/clients`
- `POST /api/v1/clients`
- `PUT /api/v1/clients/:id`
- `DELETE /api/v1/clients/:id`

### Job Files
- `GET /api/v1/job-files`
- `POST /api/v1/job-files`
- `PUT /api/v1/job-files/:id`
- `DELETE /api/v1/job-files/:id`

### Employees
- `GET /api/v1/employees`
- `POST /api/v1/employees`
- `PUT /api/v1/employees/:id`
- `DELETE /api/v1/employees/:id`

### System Settings
- `GET /api/v1/settings`
- `PUT /api/v1/settings`

### Audit Logs (`ADMIN`, `ACCOUNTANT`)
- `GET /api/v1/audit-logs`

---

## 8. Authentication
نظام مصادقة مركزي يعتمد على:
- **JWT (JSON Web Tokens)**: تشفير موثوق برمز HS256 متضمن المזהرات الأساسية (`id`, `username`, `role`).
- **Password Hashing**: تشفير كلمات المرور باستخدام Salt متحرجة وبصمة SHA-256، مما يضمن التوافق التام مع نمط التشفير السابق في `AuthService`.
- **Seed User**: إنشاء تلقائي وحذر لمستخدم `admin` الافتراضي عند بدء الخادم إذا لم يكن موجوداً.

---

## 9. Authorization
تطبيق حارس الصلاحيات `roleMiddleware` وفقاً للأدوار المعرفية الأربعة حنفيات:
1. **`ADMIN`**: صلاحيات مطلقة بكافة المسارات والإعدادات وإدارة حسابات المستخدمين.
2. **`ACCOUNTANT`**: إدارة الحركات المالية، السلف، الموظفين، التصنيفات، المشاريع، الإعدادات وسجلات التدقيق (مع منع إدارة المستخدمين).
3. **`TREASURER`**: إدخال وتعديل المقبوضات والمصروفات والتصنيفات والمشاريع والعملاء (مع منع الإغلاقات وسجلات التدقيق).
4. **`VIEWER`**: صلاحيات قراءة واستعراض فقط (`GET`) عبر جميع الكيانات دون إمكانية تعديل أو إضافة أو حذف.

---

## 10. Audit Logging
تتم كافة التغييرات الحساسة عبر البرمجية الوسيطة `auditMiddleware` تلقائياً دون تدخل يدوي:
- يتم تسجيل: معرف المستخدم (`user_id`)، اسم المستخدم (`username`)، الإجراء (`action`)، الكيان المتأثر (`entity`)، المعرف المتأثر (`entity_id`)، تفاصيل الطلب (`details`)، وعنوان الـ IP (`ip_address`).
- يمنع تعديل أو حذف سجلات التدقيق عبر المسارات العادية.

---

## 11. Transaction Safety
جميع العمليات المالية (إضافة، تعديل، حذف سندات القبض أو الصرف والسلف) تنفذ داخل معاملات PostgreSQL المعزولة (`db.beginTransaction()`, `db.commitTransaction()`, `db.rollbackTransaction()`) لحماية التوازن المالي وإرجاع الحالة فور حدوث أي خطأ.

---

## 12. Financial Closing Protection
تم تفعيل محرك `ClosingProtectionService`:
- يمنع إنشاء أو تعديل أو حذف أي معاملة مالية يقع تاريخها ضمن فترة مغلقة محددة في إعدادات النظام (`financial_closing`).
- يعيد الخادم استجابة رفض `400 Bad Request` مع تنبيه بوجود فترة مغلقة.

---

## 13. Testing
تم إنشاء ودعم حزمة اختبارات شاملة بالكامل داخل `/server/tests/backend.test.ts`:
- **النتائج**: 24 اختبار تم اجتيازها بنجاح 100% (`24 PASSED, 0 FAILED`).
- تغطي الاختبارات: الاتصال بقاعدة البيانات، توليد المستخدم الافتراضي، قيود المكررات والأسماء الفرعية، حماية التشفير، توقيع والتحقق من رموز JWT، قيود Foreign Keys، المعاملات الماليات والـ Rollback، حماية الفترات المغلقة، وتسجيل التدقيق.

---

## 14. Files Created
جميع الملفات تم إنشاؤها داخل المجلد المستقل `/server`:
1. `/server/package.json`
2. `/server/migrations/001_initial_schema.sql`
3. `/server/src/config/env.ts`
4. `/server/src/config/database.ts`
5. `/server/src/utils/crypto.ts`
6. `/server/src/utils/jwt.ts`
7. `/server/src/utils/response.ts`
8. `/server/src/database/schema.ts`
9. `/server/src/database/db.ts`
10. `/server/src/middleware/authMiddleware.ts`
11. `/server/src/middleware/roleMiddleware.ts`
12. `/server/src/middleware/auditMiddleware.ts`
13. `/server/src/middleware/errorHandler.ts`
14. `/server/src/services/closingProtectionService.ts`
15. `/server/src/modules/auth/authController.ts`
16. `/server/src/modules/users/userController.ts`
17. `/server/src/modules/incomes/incomeController.ts`
18. `/server/src/modules/expenses/expenseController.ts`
19. `/server/src/modules/categories/categoryController.ts`
20. `/server/src/modules/cityAuthorities/cityAuthorityController.ts`
21. `/server/src/modules/areas/areaController.ts`
22. `/server/src/modules/landParcels/landParcelController.ts`
23. `/server/src/modules/clients/clientController.ts`
24. `/server/src/modules/jobFiles/jobFileController.ts`
25. `/server/src/modules/employees/employeeController.ts`
26. `/server/src/modules/settings/settingsController.ts`
27. `/server/src/modules/auditLogs/auditLogController.ts`
28. `/server/src/routes/index.ts`
29. `/server/src/app.ts`
30. `/server/tests/backend.test.ts`
31. `/CENTRAL_BACKEND_IMPLEMENTATION_REPORT.md`

---

## 15. Files Modified
- لا يوجد أي ملف معدل في الكود المصدر للتطبيق الواجهة الأمامي أو المحركات المالية.

---

## 16. Files Not Modified
- جميع ملفات الواجهة الأمامية والمحركات الحسابية بقيت كما هي دون أدنى تغيير:
  - `index.html`
  - `js/*UI.js`
  - `js/*Service.js`
  - `js/businessEngine.js`
  - `js/engines/*.js`
  - `js/storage.js`
  - `js/database.js`
  - `css/*.css`
  - `package.json` الرئيسية

---

## 17. Existing Application Safety
- الواجهة الحالية وجميع الشاشات تعمل بكفاءة مستمرة عبر متصفح الكلاينت و IndexedDB محلياً دون أي تأثير.
- لم يتم ربط الواجهة الأمامية بالـ Backend بعد (مخصص للمرحلة التالية - Phase 3).

---

## 18. Database Safety
- لم يتم حذف أو مسح أو تعديل أي Object Store في IndexedDB.
- لم يجرِ استدعاء `deleteDatabase()`.
- تم الإبقاء على اسم قاعدة البيانات المحلي `TreasuryDB_V1` والإصدار `4`.

---

## 19. Migration Status
- المرحلة الثانية (Phase 2) اكتملت بنجاح مستقل 100%.
- لم يبدأ ترحيل بيانات IndexedDB إلى PostgreSQL بعد (مخصص للمرحلة الخامسة).

---

## 20. Phase 2 Conclusion
تم تنفيذ المرحلة الثانية (PHASE 2 — CENTRAL BACKEND & DATABASE FOUNDATION) بالكامل وبأعلى معايير الأمان والهندسة البرمجية المستقلة، مع اجتياز جميع اختبارات البناء والفحص والتثبت دون كسر أو تعديل أي جزء من النظام المحلي القائم.
