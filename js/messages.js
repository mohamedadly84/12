/**
 * ============================================================================
 * اسم المشروع: برنامج إدارة الخزينة (Treasury Management System)
 * الإصدار: V1.1.0 Stable
 * المبرمج: أ/ محمد عدلي
 * الملف: js/messages.js
 * 
 * مسؤولية الملف:
 * --------------
 * الملف الموحد لجميع الرسائل والنصوص العربية الخاصة بالنظام.
 * يمنع كتابة أي نص عربي بشكل مباشر داخل auth.js أو ui.js،
 * ويتم استدعاء جميع التنبيهات والرسائل من هذا الملف حصرًا.
 * ============================================================================
 */

export const MESSAGES = {
  // رسائل المصادقة وتجربة الدخول
  LOGIN_SUCCESS: 'تم تسجيل الدخول بنجاح',
  USERNAME_REQUIRED: 'يرجى إدخال اسم المستخدم',
  PASSWORD_REQUIRED: 'يرجى إدخال كلمة المرور',
  FIELDS_REQUIRED: 'جميع الحقول مطلوبة، يرجى ملء البيانات',
  INVALID_CREDENTIALS: 'بيانات الدخول غير صحيحة (اسم المستخدم أو كلمة المرور خطأ)',
  
  // رسائل حالة المستخدمين وقاعدة البيانات
  SEED_USER_CREATED: 'تم إنشاء المستخدم الافتراضي (admin) بنجاح في قاعدة البيانات IndexedDB',
  SEED_USER_EXISTS: 'المستخدم الافتراضي (admin) موجود بالفعل، لم يتم إجراء أي تغيير',
  DB_CONNECTED: 'تم الاتصال بقاعدة البيانات IndexedDB بنجاح',
  DB_ERROR: 'حدث خطأ في الاتصال بقاعدة البيانات المحلية',

  // رسائل وحدة إدارة المستخدمين (Phase 1 - V1.1.0 & Phase 2)
  USER_ADD_SUCCESS: 'تم إضافة المستخدم بنجاح',
  USER_UPDATE_SUCCESS: 'تم تعديل بيانات المستخدم بنجاح',
  USER_DELETE_SUCCESS: 'تم حذف المستخدم بنجاح',
  USER_ACTIVATE_SUCCESS: 'تم تفعيل حساب المستخدم بنجاح',
  USER_DEACTIVATE_SUCCESS: 'تم تعطيل حساب المستخدم بنجاح',
  USER_DUPLICATE_USERNAME: 'اسم المستخدم موجود بالفعل، يرجى اختيار اسم آخر',
  USER_CANNOT_DELETE_LAST_ADMIN: 'لا يمكن حذف آخر مدير نظام (ADMIN) في البرنامج',
  USER_CANNOT_DEACTIVATE_LAST_ADMIN: 'لا يمكن تعطيل آخر مدير نظام (ADMIN) نشط في البرنامج',
  USER_CANNOT_DEMOTE_LAST_ADMIN: 'لا يمكن خفض صلاحية آخر مدير نظام (ADMIN) في البرنامج',
  USER_NOT_FOUND: 'المستخدم غير موجود',
  USER_DELETE_CONFIRM: 'هل أنت تأكد من رغبتك في حذف هذا المستخدم؟',
  USER_FULLNAME_REQUIRED: 'يرجى إدخال الاسم الكامل',
  USER_ROLE_REQUIRED: 'يرجى اختيار دور صالح للمستخدم',
  NO_USERS_FOUND: 'لا يوجد مستخدمون مطبقون لشروط البحث',
  UNAUTHORIZED_ACCESS: 'غير مصرح لك بالوصول إلى هذه الشاشة',
  READONLY_PERMISSION_DENIED: 'حساب المشاهد (VIEWER) للعرض فقط ولا يملك صلاحية الإضافة أو التعديل أو الحذف أو الاستعادة',
  PASSWORD_RESET_SUCCESS: 'تم إعادة تعيين كلمة السر بنجاح',
  PASSWORD_MISMATCH: 'كلمتا السر غير متطابقتين',
  PASSWORD_CONFIRM_REQUIRED: 'يرجى تأكيد كلمة السر الجديدة',

  // رسائل إدارة الإيرادات (Phase 4)
  INCOME_ADD_SUCCESS: 'تم حفظ الإيراد بنجاح',
  INCOME_UPDATE_SUCCESS: 'تم تعديل الإيراد بنجاح',
  INCOME_DELETE_SUCCESS: 'تم حذف الإيراد بنجاح',
  INCOME_DELETE_CONFIRM: 'هل أنت تأكد من رغبتك في حذف هذا الإيراد؟',
  CATEGORY_REQUIRED: 'يرجى اختيار الفئة',
  DESCRIPTION_REQUIRED: 'يرجى إدخال البيان',
  AMOUNT_REQUIRED: 'يرجى إدخال المبلغ',
  AMOUNT_INVALID: 'يجب أن يكون المبلغ أكبر من صفر',
  NO_CATEGORIES_AVAILABLE: 'لا توجد تصنيفات إيرادات متاحة، يرجى إضافة تصنيف أولاً',
  NO_INCOMES_FOUND: 'لا توجد إيرادات مسجلة حالياً',

  // رسائل إدارة المصروفات (Phase 5)
  EXPENSE_ADD_SUCCESS: 'تم حفظ المصروف بنجاح',
  EXPENSE_UPDATE_SUCCESS: 'تم تعديل المصروف بنجاح',
  EXPENSE_DELETE_SUCCESS: 'تم حذف المصروف بنجاح',
  EXPENSE_DELETE_CONFIRM: 'هل أنت تأكد من رغبتك في حذف هذا المصروف؟',
  NO_EXPENSE_CATEGORIES_AVAILABLE: 'لا توجد تصنيفات مصروفات متاحة، يرجى إضافة تصنيف أولاً',
  NO_EXPENSES_FOUND: 'لا توجد مصروفات مسجلة حالياً',

  // رسائل إدارة التصنيفات (Phase 6)
  CATEGORY_ADD_SUCCESS: 'تم حفظ التصنيف بنجاح',
  CATEGORY_UPDATE_SUCCESS: 'تم تعديل التصنيف بنجاح',
  CATEGORY_DELETE_SUCCESS: 'تم حذف التصنيف بنجاح',
  CATEGORY_DELETE_CONFIRM: 'هل أنت تأكد من رغبتك في حذف هذا التصنيف؟',
  CATEGORY_NAME_REQUIRED: 'يرجى إدخال اسم التصنيف',
  CATEGORY_DUPLICATE_NAME: 'اسم التصنيف موجود بالفعل في نفس النوع',
  CATEGORY_IN_USE: 'لا يمكن حذف هذا التصنيف لأنه مستخدم في عمليات مالية.',
  NO_CATEGORIES_FOUND: 'لا توجد تصنيفات مسجلة حالياً',

  // رسائل كشف الحساب (Phase 7)
  DATE_RANGE_INVALID: 'تاريخ البداية (من تاريخ) لا يمكن أن يكون بعد تاريخ النهاية (إلى تاريخ)',
  NO_STATEMENT_DATA: 'لا توجد بيانات ضمن معايير البحث.',

  // رسائل التقارير (Phase 8)
  NO_REPORT_DATA: 'لا توجد بيانات مطابقة.',

  // رسائل النسخ الاحتياطي واستعادة البيانات (Phase 9)
  BACKUP_CREATE_SUCCESS: 'تم إنشاء وتنزيل النسخة الاحتياطية بنجاح.',
  BACKUP_RESTORE_SUCCESS: 'تمت استعادة البيانات بنجاح.',
  INVALID_BACKUP_FILE: 'ملف النسخة الاحتياطية غير صالح.',
  INCOMPATIBLE_BACKUP_VERSION: 'هذه النسخة الاحتياطية غير متوافقة مع إصدار البرنامج.',
  RESTORE_CONFIRM_MSG: 'سيتم استبدال جميع البيانات الحالية، هل تريد المتابعة؟',

  // رسائل التصدير والطباعة (Phase 10)
  NO_EXPORT_DATA: 'لا توجد بيانات للتصدير.',
  EXPORT_SUCCESS: 'تم التصدير بنجاح.',

  // رسائل إدارة المشاريع وبيانات الأعمال (Phase 5 - Project & Job Management Core)
  CITY_AUTHORITY_ADD_SUCCESS: 'تم إضافة جهاز المدينة بنجاح',
  CITY_AUTHORITY_UPDATE_SUCCESS: 'تم تعديل بيانات جهاز المدينة بنجاح',
  CITY_AUTHORITY_DELETE_SUCCESS: 'تم حذف جهاز المدينة بنجاح',
  CITY_AUTHORITY_DELETE_CONFIRM: 'هل أنت تأكد من رغبتك في حذف هذا الجهاز؟',
  CITY_AUTHORITY_NAME_REQUIRED: 'يرجى إدخال اسم جهاز المدينة',
  CITY_AUTHORITY_IN_USE: 'لا يمكن حذف جهاز المدينة لأنه مرتبط بمناطق مسجلة.',

  AREA_ADD_SUCCESS: 'تم إضافة المنطقة بنجاح',
  AREA_UPDATE_SUCCESS: 'تم تعديل المنطقة بنجاح',
  AREA_DELETE_SUCCESS: 'تم حذف المنطقة بنجاح',
  AREA_DELETE_CONFIRM: 'هل أنت تأكد من رغبتك في حذف هذه المنطقة؟',
  AREA_NAME_REQUIRED: 'يرجى إدخال اسم المنطقة',
  AREA_CITY_REQUIRED: 'يرجى اختيار جهاز المدينة التابع له',
  AREA_IN_USE: 'لا يمكن حذف المنطقة لأنها مرتبطة بقطع أراضي مسجلة.',

  LAND_PARCEL_ADD_SUCCESS: 'تم إضافة قطعة الأرض بنجاح',
  LAND_PARCEL_UPDATE_SUCCESS: 'تم تعديل بيانات قطعة الأرض بنجاح',
  LAND_PARCEL_DELETE_SUCCESS: 'تم حذف قطعة الأرض بنجاح',
  LAND_PARCEL_DELETE_CONFIRM: 'هل أنت تأكد من رغبتك في حذف قطعة الأرض هذه؟',
  LAND_PARCEL_NUMBER_REQUIRED: 'يرجى إدخال رقم قطعة الأرض',
  LAND_PARCEL_DUPLICATE_IN_AREA: 'رقم قطعة الأرض هذا موجود بالفعل داخل هذه المنطقة. يرجى اختيار رقم آخر.',
  LAND_PARCEL_AREA_REQUIRED: 'يرجى اختيار المنطقة وجهاز المدينة',
  LAND_PARCEL_IN_USE: 'لا يمكن حذف قطعة الأرض لأنها مرتبطة ببيانات أعمال مسجلة.',

  CLIENT_ADD_SUCCESS: 'تم إضافة العميل بنجاح',
  CLIENT_UPDATE_SUCCESS: 'تم تعديل بيانات العميل بنجاح',
  CLIENT_DELETE_SUCCESS: 'تم حذف العميل بنجاح',
  CLIENT_DELETE_CONFIRM: 'هل أنت تأكد من رغبتك في حذف هذا العميل؟',
  CLIENT_NAME_REQUIRED: 'يرجى إدخال اسم العميل',
  CLIENT_IN_USE: 'لا يمكن حذف العميل لأنه مرتبط ببيانات أعمال مسجلة.',

  JOB_FILE_ADD_SUCCESS: 'تم إضافة بيان الأعمال بنجاح',
  JOB_FILE_UPDATE_SUCCESS: 'تم تعديل بيان الأعمال بنجاح',
  JOB_FILE_DELETE_SUCCESS: 'تم حذف بيان الأعمال بنجاح',
  JOB_FILE_DELETE_CONFIRM: 'هل أنت تأكد من رغبتك في حذف بيان الأعمال هذا؟',
  JOB_FILE_NUMBER_REQUIRED: 'يرجى إدخال رقم الملف',
  JOB_FILE_DUPLICATE_NUMBER: 'رقم الملف موجود بالفعل، يرجى أدخال رقم ملف آخر فريد',
  JOB_FILE_STATEMENT_REQUIRED: 'يرجى إدخال بيان الأعمال',
  JOB_FILE_PARCEL_REQUIRED: 'يرجى اختيار قطعة الأرض',
  JOB_FILE_CLIENT_REQUIRED: 'يرجى اختيار العميل',
  JOB_FILE_REQUIRED: 'يرجى اختيار بيان الأعمال (Job File) الخاص بالعملية المالية',
  JOB_FILE_IN_USE: 'لا يمكن حذف بيان الأعمال لأنه مرتبط بمعاملات مالية (إيرادات أو مصروفات).',

  // رسائل وحدة إدارة الموظفين (خاص بالعهد والسلف)
  EMPLOYEE_ADD_SUCCESS: 'تم إضافة الموظف بنجاح',
  EMPLOYEE_UPDATE_SUCCESS: 'تم تعديل بيانات الموظف بنجاح',
  EMPLOYEE_DELETE_SUCCESS: 'تم حذف الموظف بنجاح',
  EMPLOYEE_DELETE_CONFIRM: 'هل أنت تأكد من رغبتك في حذف هذا الموظف؟',
  EMPLOYEE_NAME_REQUIRED: 'يرجى إدخال اسم الموظف',
  EMPLOYEE_IN_USE: 'لا يمكن حذف الموظف لأنه مرتبط بمعاملات مالية (صرف عهدة أو تصفية عهدة).',

  // رسائل عامة
  LOGOUT_SUCCESS: 'تم تسجيل الخروج بنجاح',
  FUTURE_FEATURE: 'هذه الشاشة سيتم تنفيذها في مرحلة لاحقة.',
  SYSTEM_ERROR: 'حدث خطأ غير متوقع في النظام، يرجى إعادة المحاولة'
};

console.log('[Messages] تم تحميل ملف الرسائل والنصوص الموحد بنجاح.');
