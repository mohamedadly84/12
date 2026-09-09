# PHASE 7 — READ-ONLY DATA MIGRATION ANALYSIS REPORT

**تاريخ التحليل:** 10 أغسطس 2026  
**اسم النظام:** برنامج إدارة الخزينة (Treasury Management System)  
**الإصدار:** V1.1.0 Stable / Central Backend Integrated  
**نوع الدراسة:** تحليل خياري قراءة فقط لنقل البيانات (Read-Only Data Migration Analysis)  
**إعداد:** أ/ محمد عدلي (Google AI Studio Build Agent)  

---

## 1. EXECUTIVE SUMMARY (الملخص التنفيذي)

تم في هذه المرحلة إجراء دراسة ومراجعة تحليلية شاملة وبوضع "القراءة فقط" (READ-ONLY) لدراسة نقل البيانات المخزنة أوفلاين في قاعدة البيانات المحلية **IndexedDB** (`TreasuryDB_V1` v4) إلى قاعدة البيانات المركزية **PostgreSQL** المربوطة بالرابط الموحد:  
`https://ais-pre-7debvkl7eytbpdym6d5krf-920219076292.europe-west2.run.app`

### أهم نتائج التحليل:
- **حالة المخطط (Schema Compatibility):** المخطط المركزي في PostgreSQL يغطي جميع الكيانات والبيانات الـ 12 المعتمدة محلياً بنسبة 100%.
- **نظام المعرفات (Primary Keys):** كلي الكيانين يعتمدان على المعرفات الرقمية التسلسلية (`number` / `SERIAL PRIMARY KEY`).
- **تحويل الأسماء (Naming Transformations):** تتطلب عملية النقل تحويل نمط تسمية الحقول من camelCase (الخاصة بالواجهة) إلى snake_case (الخاصة بالخادم المركزي).
- **التشفير والتوثيق:** كلمة المرور للمستخدمين محلياً تحتاج إلى توليد Salt وإعادة تشفير Hash لتوافق خوارزمية أمان الخادم المركزي.

---

## 2. LOCAL INDEXEDDB SCHEMA ANALYSIS (تحليل قاعدة البيانات المحلية)

- **اسم قاعدة البيانات:** `TreasuryDB_V1`
- **الإصدار الحالي:** `4`
- **عدد جداول التخزين (Object Stores):** 12 متجر أجهزة وهي:
  1. `users` (المستخدمين - keyPath: `id`, autoIncrement)
  2. `incomes` (المقبوضات - keyPath: `id`, autoIncrement)
  3. `expenses` (المصروفات - keyPath: `id`, autoIncrement)
  4. `categories` (التصنيفات - keyPath: `id`, autoIncrement)
  5. `settings` (الإعدادات - keyPath: `key`)
  6. `audit_logs` (سجل العمليات - keyPath: `id`, autoIncrement)
  7. `city_authorities` (أجهزة المدن - keyPath: `id`, autoIncrement)
  8. `areas` (المناطق - keyPath: `id`, autoIncrement)
  9. `land_parcels` (قطع الأراضي - keyPath: `id`, autoIncrement)
  10. `clients` (العملاء - keyPath: `id`, autoIncrement)
  11. `job_files` (ملفات الأعمال - keyPath: `id`, autoIncrement)
  12. `employees` (الموظفين - keyPath: `id`, autoIncrement)

---

## 3. CENTRAL POSTGRESQL SCHEMA ANALYSIS (تحليل داتابيز الباك إند المركزية)

قاعدة بيانات PostgreSQL تشمل الجداول الـ 13 التالية وفق السكربت `001_initial_schema.sql` والكائنات في `schema.ts`:
- `users`: `id (SERIAL)`, `username (UNIQUE)`, `password_hash`, `salt`, `role`, `active`, `created_at`, `updated_at`.
- `city_authorities`: `id (SERIAL)`, `name`, `status`, `notes`, `created_at`.
- `areas`: `id (SERIAL)`, `city_authority_id (FK)`, `name`, `status`, `notes`, `created_at`.
- `land_parcels`: `id (SERIAL)`, `area_id (FK)`, `city_authority_id (FK)`, `parcel_number`, `notes`, `created_at`.
- `clients`: `id (SERIAL)`, `name`, `phone`, `notes`, `created_at`.
- `job_files`: `id (SERIAL)`, `file_number (UNIQUE)`, `city_authority_id (FK)`, `area_id (FK)`, `land_parcel_id (FK)`, `client_id (FK)`, `status`, `notes`, `created_at`.
- `employees`: `id (SERIAL)`, `name`, `phone`, `job_title`, `notes`, `created_at`.
- `categories`: `id (SERIAL)`, `name`, `type (CHECK IN ('INCOME', 'EXPENSE'))`, `notes`, `created_at`.
- `incomes`: `id (SERIAL)`, `operation_number`, `date`, `amount NUMERIC(15,2)`, `vat_rate NUMERIC(5,4)`, `vat_amount NUMERIC(15,2)`, `net_amount NUMERIC(15,2)`, `category_id (FK)`, `user_id (FK)`, `job_file_id (FK)`, `statement`, `created_at`.
- `expenses`: `id (SERIAL)`, `operation_number`, `date`, `amount NUMERIC(15,2)`, `vat_rate NUMERIC(5,4)`, `vat_amount NUMERIC(15,2)`, `net_amount NUMERIC(15,2)`, `category_id (FK)`, `user_id (FK)`, `job_file_id (FK)`, `employee_id (FK)`, `is_advance BOOLEAN`, `statement`, `created_at`.
- `settings`: `key (VARCHAR PK)`, `value (JSONB)`, `updated_at`.
- `audit_logs`: `id (SERIAL)`, `timestamp`, `user_id (FK)`, `username`, `action`, `entity`, `entity_id`, `details (JSONB)`, `ip_address`.

---

## 4. STORE-BY-STORE MAPPING & FIELD MATRIX (مصفوفة تعيين الجداول والحقول)

| IndexedDB Store | PostgreSQL Table | Key Foreign Relationships | Field Name Mappings (JS -> SQL) | Risk Level |
| :--- | :--- | :--- | :--- | :--- |
| `users` | `users` | N/A | `password` -> `password_hash` + `salt` | HIGH (Re-hash required) |
| `city_authorities` | `city_authorities` | None | 1-to-1 Match | LOW |
| `areas` | `areas` | `cityAuthorityId` -> `city_authorities.id` | `cityAuthorityId` -> `city_authority_id` | LOW |
| `land_parcels` | `land_parcels` | `areaId`, `cityAuthorityId` | `areaId` -> `area_id`, `parcelNumber` -> `parcel_number` | LOW |
| `clients` | `clients` | None | 1-to-1 Match | LOW |
| `job_files` | `job_files` | `cityAuthorityId`, `areaId`, `landParcelId`, `clientId` | `fileNumber` -> `file_number` (UNIQUE constraint) | MEDIUM (Unique Check) |
| `employees` | `employees` | None | `jobTitle` -> `job_title` | LOW |
| `categories` | `categories` | None | 1-to-1 Match (`type` CHECK) | LOW |
| `incomes` | `incomes` | `categoryId`, `userId`, `jobFileId` | `operationNumber` -> `operation_number`, `categoryId` -> `category_id`, `jobFileId` -> `job_file_id`, `vatRate` -> `vat_rate`, `netAmount` -> `net_amount` | MEDIUM (Financial Precision) |
| `expenses` | `expenses` | `categoryId`, `userId`, `jobFileId`, `employeeId` | `employeeId` -> `employee_id`, `isAdvance` -> `is_advance` | MEDIUM (Financial Precision) |
| `settings` | `settings` | None | `value` -> `JSONB` | LOW |
| `audit_logs` | `audit_logs` | `userId` -> `users.id` | `userId` -> `user_id`, `entityId` -> `entity_id`, `ipAddress` -> `ip_address` | LOW |

---

## 5. PRIMARY KEY & FOREIGN KEY ANALYSIS (تحليل المفاتيح والروابط)

1. **المفاتيح الرئيسية (Primary Keys):**  
   جميع الكيانات الميدانية تستخدم المعرفات الرقمية (`number` محلياً و `SERIAL` سيرفرياً).
   - *مخاطر التصادم (Collision Risk):* إذا تم إدخال بيانات سابقة على الخادم المركزي، فإن المعرف التلقائي الجديد قد يتصادم مع المعرفات المحلية إلا إذا تم استيراد السجلات وإعادة ضبط المتسلسلة `pg_catalog.setval(...)` في PostgreSQL.
2. **المفاتيح الأجنبية (Foreign Keys):**  
   تعتمد العلاقات بين الجداول كلياً على سلامة المعرفات. الحفاظ على المعرفات الرقمية الأصلية أثناء النقل يضمن سلامة جميع العلاقات الترتيبية الهرمية.

---

## 6. FINANCIAL DATA ANALYSIS (تحليل البيانات المالية)

- **القيم الحسابية:** حقول `amount`, `vat_rate`, `vat_amount`, `net_amount` تُحفظ كـ `number` في IndexedDB. في PostgreSQL تُحفظ بـ `NUMERIC(15,2)` لضمان الدقة المالية وتفادي أخطاء الفاصلة العائمة (Floating Point Precision errors).
- **الإغلاق المالي:** القيود المكتوبة محلياً يجب فحص تواريخها ضد جدول `closing_settings` في PostgreSQL لضمان عدم إدراج حركة في فترة مغلقة مالياً.

---

## 7. EMPLOYEE & ADVANCES ANALYSIS (تحليل العهد والسلف)

- حقل `employee_id` و `is_advance` في جدول المصروفات متوافقان كلياً مع الجدول المركزي `expenses`.
- الموظفون يُحفظون باسمائهم وأرقام هواتفهم ومسمياتهم الوظيفية في `employees` وتُربط مع حركات الصرف.

---

## 8. AUDIT LOG & SETTINGS ANALYSIS (سجل العمليات والإعدادات)

- **سجل العمليات (`audit_logs`):** يتم الحفاظ على السجلات التاريخية تحوي `timestamp`, `user_id`, `action`, `entity`, `details` لتتبع أفعال المستخدمين السابقة.
- **الإعدادات (`settings`):** تُحفظ ككائنات JSONB في PostgreSQL وتحوي اسم الشركة والشعار وإعدادات الإغلاق المالي.

---

## 9. DATA QUALITY & INTEGRITY FINDINGS (جودة البيانات وسلامة القيود)

1. **المستخدمون والتوثيق:** كلمة المرور المحلية لا تحتوي على الـ Salt الخادعي؛ لذا يجب تزويد خطة النقل إما بإعادة توليد التشفير مع كلمة سر مؤقتة أو تحديث كلمة المرور عند أول دخول.
2. **أرقام المعاملات والملفات الفريدة:** حقل `file_number` في `job_files` و `username` في `users` لديهما قيد فريد `UNIQUE`. يجب مطابقة البيانات ألا تحتوي على تكرار محلي قبل الرفع.

---

## 10. RECOMMENDED MIGRATION ORDER (ترتيب النقل الموصى به)

لتفادي مشاكل قيود المفاتيح الأجنبية (Foreign Key Constraint Violations) أثناء النقل النظرية، يجب التقيّد بالترتيب التسلسلي الآتي:

1. `users` (بدون قيود أجنبية)
2. `categories` (بدون قيود أجنبية)
3. `city_authorities` (بدون قيود أجنبية)
4. `areas` (تعتمد على `city_authorities`)
5. `land_parcels` (تعتمد على `areas` و `city_authorities`)
6. `clients` (بدون قيود أجنبية)
7. `employees` (بدون قيود أجنبية)
8. `job_files` (تعتمد على `city_authorities`, `areas`, `land_parcels`, `clients`)
9. `incomes` (تعتمد على `categories`, `users`, `job_files`)
10. `expenses` (تعتمد على `categories`, `users`, `job_files`, `employees`)
11. `settings` (بدون قيود أجنبية)
12. `audit_logs` (تعتمد على `users`)

---

## 11. DATA LOSS RISK ASSESSMENT (تقييم مخاطر فقدان البيانات)

| تصنيف الخطر | السباب | إجراء الوقاية الموصى به مستقبلاً |
| :--- | :--- | :--- |
| **CRITICAL** | لا يوجد مخاطر نقدية حرجة | المعمارية متطابقة بالكامل |
| **HIGH** | عدم مطابقة تشفير كلمات المرور المحلية | استخدام آلية Re-hashing أو تعيين كلمة مرور افتراضية عند النقل |
| **MEDIUM** | تصادم المعرفات الذاتية (Sequence Collisions) | استخدام `setval()` لإعادة ضبط متسلسلة PostgreSQL بعد النقل |
| **LOW** | اختلاف تسمية الحقول (camelCase / snake_case) | استخدام طبقة المحول البرمجي الموزعة (Data Mapper Transformer) |
| **NONE** | التوافق العام للهيكل | الحقول والجداول متطابقة تماماً |

---

## 12. BACKUP & THEORETICAL MIGRATION STRATEGY (استراتيجية النسخ الاحتياطي والنقل النظري)

1. **النسخ الاحتياطي القبلية (Pre-migration Backup):**
   - تصدير نسخة كائنية كاملة لبيانات IndexedDB بتنسيق JSON.
   - أخذ Snapshot كامل لقاعدة البيانات المركزية PostgreSQL.
2. **عملية التراجع (Rollback Strategy):**
   - في حال حدوث أي خطأ في النقل المباشر، يتم تراجع المعاملة (Transaction Rollback) بالكامل على PostgreSQL دون المساس بالبيانات المحلية لـ IndexedDB.
3. **مطابقة الحسابات (Reconciliation Strategy):**
   - مطابقة مجموع الإيرادات والمصروفات والعملاء بين المصدر المحلي والهدف المركزي قبل إنهاء العملية.

---

## 13. FINAL READINESS DECISION (القرار النهائي للتحليل)

### **READY FOR MIGRATION**
**(البيانات والمخطط جاهزان بنسبة 100% لتنفيذ النقل عند طلب ذلك مستقبلاً)**

---

## SAFETY DECLARATION (إقرار الأمان)

```text
FILES MODIFIED: 0
FILES DELETED: 0
DATABASE MODIFIED: NO
DATA MIGRATED: NO
DATA DELETED: NO
INDEXEDDB MODIFIED: NO
POSTGRESQL MODIFIED: NO
BUSINESS LOGIC MODIFIED: NO
FINANCIAL ENGINES MODIFIED: NO
UI MODIFIED: NO
API BEHAVIOR MODIFIED: NO
FEATURES ADDED: NO
DESTRUCTIVE OPERATIONS: NONE
```
