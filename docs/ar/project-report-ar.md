# التقرير التقني لنظام إدارة الوقود

FLUENTA — شرح المجلدات والخلفية البرمجية وبرنامج ESP32

تاريخ المراجعة 19 سبتمبر 2026

## 1 غرض التقرير

يشرح هذا التقرير ملفات مشروع FuelManagmentSystem وكيف تعمل معًا، من تسجيل الدخول وإدارة الشركات إلى قياس مستوى الوقود وتنفيذ جلسة الصرف. الهدف أن تستطيع تتبع العملية ومعرفة الملف والدالة المسؤولين عن كل خطوة، ثم تعديل المشروع دون خلط منطق الواجهة وقواعد العمل والتحكم بالمعدات.

النظام يدير الشركات والخزانات ومستخدمي بطاقات RFID والأجهزة وعمليات الصرف. مدير النظام ينشئ الشركات، ومدير الشركة يدير بيانات شركته، وجهاز ESP32 يقرأ الحساسات ويطلب إذنًا قبل تشغيل مخارج الصرف. كمية الخزان تقدير من حساس المستوى، أما كمية العملية فمحسوبة من نبضات عدّاد التدفق. إنشاء خزان بسعة 1000 لتر لا يولد قراءة ولا يضيف إليه وقودًا.

الأقسام الأولى تشرح البنية والخلفية، ثم تأتي ملفات الجهاز ومثال تشغيل كامل، وبعدها الاختبارات والتشخيص وحدود التنفيذ. أسماء الملفات والدوال بقيت بصيغتها الأصلية حتى يمكن العثور عليها في المحرر.

## 2 البنية العامة والتقنيات

هناك ثلاث بيئات تنفيذ. المتصفح يشغّل HTML وCSS وJavaScript ويطلب البيانات. الخادم يشغّل C# ويطبق الصلاحيات وقواعد العمل ويحفظ البيانات في SQL Server. لوحة ESP32 تشغّل C++ لقراءة الحساسات والتحكم بالمخارج والاتصال بالخادم.

```text
Browser -> PL Controllers -> BLL Services -> DAL / EF Core -> SQL Server
ESP32 -> DeviceController -> DeviceService -> DAL / EF Core -> SQL Server
Sensors -> ESP32 -> Relay and valve outputs
```

المتصفح لا يتصل بقاعدة البيانات مباشرة ولا يفتح الصمام. الجهاز يرسل قياسات ويطلب التفويض عبر HTTPS. لا يوجد MQTT أو WebSocket في هذا التنفيذ. تحديث لوحة الملخص يعتمد على طلب دوري من المتصفح.

| الجزء | التقنية الموجودة | الوظيفة |
|---|---|---|
| الخلفية | .NET 10 وASP.NET Core | استضافة الموقع ومسارات API |
| البيانات | SQL Server وEF Core 10.0.12 | تخزين الكيانات والعلاقات |
| حسابات الويب | ASP.NET Core Identity | كلمات المرور والأدوار وCookie |
| الواجهة | HTML وCSS وJavaScript | العرض والنماذج والترجمة |
| هدف الجهاز | esp32dev وArduino | تنفيذ برنامج التحكم |
| منصة البناء | espressif32@6.12.0 | حزمة منصة ESP32 |
| JSON | ArduinoJson@7.4.2 | رسائل الجهاز وردود الخادم |
| استعادة الجلسة | Preferences وNVS | حفظ بيانات في ذاكرة الجهاز |

الإصدارات أعلاه هي المثبتة في ملفات المشروع. لا توجد حاليًا بنية React أوTypeScript أوTailwind؛ التصميم نُفذ داخل الواجهة الثابتة الحالية.

## 3 خريطة المجلدات

```text
FuelManagmentSystem/
  FuelManagement.slnx
  Directory.Build.props
  README.md
  .gitignore
  FuelManagement.PL/
    Controllers/
    Extensions/
    Security/
    Properties/
    wwwroot/
    App_Data/
  FuelManagement.BLL/
    Services/
  FuelManagement.DAL/
    Models/
    Dto/
    Data/
    Configurations/
    Repository/
    Migrations/
  firmware/
    include/
    src/
    platformio.ini
  tests/
    FuelManagement.Tests/
  docs/
    ar/
```

- `FuelManagement.slnx` يجمع PL وBLL وDAL في الحل. مشروع الاختبارات منفصل في مجلده ويُشغّل صراحة؛ بناء الحل لا يعني تشغيل الاختبارات.
- `Directory.Build.props` يحدد net10.0 ويفعّل Nullable وImplicitUsings لجميع مشاريع .NET.
- `README.md` ملخص المشروع ومتطلبات التشغيل وأوامر التهيئة والتحقق وروابط الوثائق.
- `.gitignore` يستبعد مخرجات البناء وقواعد التطوير والإعداد المحلي السري للجهاز.
- `.git/` يحفظ تاريخ المستودع والفروع، وليس منطق التطبيق.
- `.vs/` إعدادات وذاكرة مؤقتة خاصة بـVisual Studio.
- `.tools/` أدوات محلية ومخرجات تحقق؛ ليس طبقة تشغيل في النظام.
- `bin/` و`obj/` داخل المشاريع مخرجات بناء وملفات وسيطة وحزم مستعادة. التعديل يكون في المصدر وليس هذه النسخ.
- `firmware/.pio/` ملفات البناء والمكتبات التي يولدها PlatformIO.
- `FuelManagement.PL/App_Data/` ملفات قاعدة LocalDB في وضع التطوير، وقد يحوي قواعد اختبارات مستقلة.
- `docs/ar/` التقرير العربي بنسختيه النصية والمنسقة.

## 4 الطبقات وعلاقات الاعتماد

PL تعني Presentation Layer، وهي استقبال HTTP واستضافة الواجهة والمصادقة. BLL تعني Business Logic Layer، وهي قواعد العمل والحسابات. DAL تعني Data Access Layer، وهي نماذج البيانات والمخطط والمستودع وسياق قاعدة البيانات.

`FuelManagement.PL.csproj` يشير إلى BLL، و`FuelManagement.BLL.csproj` يشير إلى DAL، و`FuelManagement.DAL.csproj` يضيف حزم EF Core SQL Server وIdentity. تصل PL إلى أنواع DAL عبر الاعتماد المتعدي. UserSecretsId في PL يسمح بإعدادات تطوير خارج ملفات المصدر.

تستخدم المتحكمات خدمات تُحقن في المنشئ بواسطة Dependency Injection. يسجل ServiceExtensions خدمات الأعمال والمستودع ونطاق الشركة بعمر Scoped. في الاستخدام المعتاد يحصل كل طلب على نطاقه، ويتتبع DbContext التعديلات حتى SaveChangesAsync.

المشروع لا يمرر كل عمليات البيانات عبر Repository: يستخدم ManagementService المستودع للاستعلامات المقيدة بالشركة، وDbContext مباشرة للكتابة والمعاملات وبعض الاستعلامات. DeviceService يستخدم DbContext مباشرة أيضًا. هذا التفصيل مهم لفهم البنية الفعلية بدل افتراض فصل صارم غير موجود.

## 5 بدء الخادم وإعداداته

### ملف Program

المصدر `FuelManagement.PL/Program.cs`. ينشئ WebApplicationBuilder، ويسجل المتحكمات وخدمات التطبيق ثم يبني الخادم. استخدام AddControllersWithViews لا يعني وجود صفحات Razor؛ الواجهة الحالية ملفات ثابتة في wwwroot.

يعرّف محددًا مسمى لطلبات login يسمح بـ20 طلبًا في دقيقة دون طابور. لا يوجد تقسيم صريح لهذا المحدد حسب IP أوالحساب، فلا يُفهم أنه 20 محاولة مستقلة لكل مستخدم. قفل الحساب في Identity آلية أخرى.

تضيف Middleware ترويسات nosniff وسياسة CSP التي تقيد مصادر المحتوى وتمنع تضمين الصفحة في إطار. تحمل ردود API ترويسة no-store. يتحول DomainException إلى رمزه ورسالة JSON، وخطأ تحديث قاعدة البيانات إلى 409، والخطأ العام إلى 500 مع رسالة عامة ومعرّف تتبع، بينما تسجل التفاصيل على الخادم.

ثم يفعل HSTS خارج التطوير، وتحويل HTTPS، والصفحة الافتراضية والملفات الثابتة، وRouting وتحديد المعدل والمصادقة والتحقق من الصلاحيات. الملفات الثابتة تستخدم no-cache لإعادة التحقق عند التحميل؛ هذا مختلف عن منع التخزين نهائيًا بـno-store.

### التهيئة الأولية

مع `--initialize` يطبق البرنامج Migrations وينشئ SystemAdmin وCompanyAdmin عند الحاجة، ثم ينشئ حساب مدير النظام إن لم يكن البريد موجودًا. تأتي القيم من Seed:Email وSeed:Password، ويمكن تمريرها بمتغيري البيئة Seed__Email وSeed__Password.

إذا كان الحساب موجودًا لا يعيد هذا المسار تعيين كلمة مروره. تنتهي العملية بعد التهيئة؛ يلزم تشغيل عادي بعدها لاستضافة الموقع. التشغيل العادي لا يطبق Migrations تلقائيًا. `partial class Program` و`ApiAssemblyMarker` يخدمان تحديد تطبيق الويب في الاختبارات.

### الخدمات وملفات الإعداد

`Extensions/ServiceExtensions.cs` يقرأ ConnectionStrings:DefaultConnection. إذا كان فارغًا ينشئ اتصال LocalDB فقط في Development مع Database:UseLocalDb=true؛ وإلا يفشل بدء التشغيل. الاتصال المحلي يشير إلى MDF داخل App_Data.

`appsettings.json` يحتوي مستوى السجلات والمضيفين localhost و127.0.0.1 وخيار LocalDB. `Properties/launchSettings.json` يحدد بيئة التطوير وفتح المتصفح والمنفذين HTTPS 52166 وHTTP 52167. هذه عناوين تشغيل محلية وليست عنوانًا صالحًا تلقائيًا للوحة ESP32 من شبكة أخرى.

## 6 الحسابات والصلاحيات والأمان

### حساب المتصفح

`Controllers/AccountController.cs` يوفر Csrf لتوليد الرمز، وLogin للتحقق من البريد ونشاط الحساب والشركة، وMe لإعادة بيانات المستخدم والأدوار، وLogout لإنهاء الجلسة. التحقق من كلمة المرور يجري بواسطة Identity وليس مقارنة نصية داخل المتحكم.

الواجهة تبعث X-CSRF-TOKEN في الطلبات. المصادقة Cookie وليست JWT مخزنة في localStorage؛ التخزين المحلي في الواجهة مخصص لتفضيل اللغة. Cookie مضبوطة HttpOnly وSecure وSameSite=Strict ومدة انتهاء ساعة، مع بقية سلوك Identity الافتراضي حيث لم يُغيّر.

الحد الأدنى المضبوط لكلمة المرور 12 محرفًا. القفل بعد خمس محاولات فاشلة ولمدة 15 دقيقة. PasswordSignInAsync يستخدم احتساب الفشل للقفل ولا ينشئ تسجيل دخول دائمًا. OnValidatePrincipal يتحقق من نشاط الحساب والشركة وتطابق SecurityStamp. عدم تسجيل الدخول يعيد 401 ونقص الصلاحية يعيد 403 بدل التحويل إلى صفحة HTML.

### نطاق الشركة

`Security/CompanyScope.cs` يقرأ الشركة من حساب CompanyAdmin ويتجاهل اختيار شركة مختلفة في الطلب. SystemAdmin يحتاج اختيار شركة موجودة عند استخدام مسارات الإدارة. هذه الآلية تمنع تغيير companyId في الرابط من تجاوز عزل الشركات.

واجهة مدير النظام تعرض الشركات فقط، لكن سياسة CompanyAdmin في الخلفية تسمح بدوري CompanyAdmin وSystemAdmin. تبسيط التنقل لم يلغ صلاحيات SystemAdmin في API.

### هوية الجهاز

`Security/DeviceAuthenticationHandler.cs` يقرأ X-Device-ID وX-Device-Key. يرفض معرفًا فارغًا أوأطول من 64 محرفًا ومفتاحًا ليس بطول 64، ويبحث عن جهاز نشط. يحسب SHA-256 للمفتاح ويقارنه بالبصمة المخزنة باستخدام FixedTimeEquals.

عند النجاح يضع معرف الجهاز داخل Claims. DeviceController يستخرجه من الهوية بدل قبول جهاز أوشركة يختارها جسم الطلب. مفتاح الجهاز مولد من 32 بايت عشوائية إلى 64 محرفًا ست عشريًا، وتخزن بصمته فقط. يظهر المفتاح الأصلي عند الإنشاء لنسخه إلى اللوحة. تعطيل الجهاز يمنع مصادقته؛ لا توجد واجهة تدوير مفتاح مكتملة حاليًا.

## 7 المتحكمات ومسارات الإدارة

المتحكمات تربط HTTP بالخدمات ولا تحتوي معظم الحسابات. ApiController يربط المدخلات ويتحقق من DataAnnotations. الشركات والإدارة تستخدمان حماية CSRF للطلبات المغيرة للحالة؛ الجهاز يستخدم مخطط مصادقة مستقلًا.

| المتحكم | الطريقة والمسار | الغرض |
|---|---|---|
| Account | GET /api/account/csrf | رمز CSRF |
| Account | POST /api/account/login | تسجيل الدخول |
| Account | GET /api/account/me | الحساب الحالي |
| Account | POST /api/account/logout | تسجيل الخروج |
| Companies | GET /api/companies | قائمة الشركات |
| Companies | POST /api/companies | شركة وحساب مسؤول |
| Companies | PUT /api/companies/{id} | الاسم والنشاط |
| Management | GET /api/management/dashboard | الملخص |
| Management | GET وPOST /api/management/users | عرض المستخدمين أوإنشاؤهم |
| Management | PUT /api/management/users/{id} | تعديل المستخدم |
| Management | GET وPOST /api/management/tanks | عرض الخزانات أوإنشاؤها |
| Management | PUT /api/management/tanks/{id} | إعدادات الخزان |
| Management | GET /api/management/transactions | سجل الصرف والمرشحات |
| Management | GET وPOST /api/management/devices | عرض الأجهزة أوتجهيز جهاز |
| Management | DELETE /api/management/devices/{id} | تعطيل الجهاز |

`CompaniesController.cs` يشترط SystemAdmin. `ManagementController.cs` يحل نطاق الشركة قبل استدعاء الخدمة. DELETE للجهاز لا يحذف السجل؛ التنفيذ يضع IsActive=false للمحافظة على التاريخ.

## 8 خدمات الإدارة داخل BLL

المصدر `FuelManagement.BLL/Services/ManagementService.cs` والعقد `IManagementService.cs`. تعيد الدوال Task وتنتظر عمليات قاعدة البيانات بواسطة await، حتى لا تُحجز معالجة الطلب أثناء انتظار الإدخال والإخراج بالطريقة المتزامنة المعتادة.

### الشركات والملخص

Companies تعرض الشركات مرتبة دون تتبع تغييرات. CreateCompany يزيل المسافات ويوحد البريد ويمنع تكراره، ثم يفتح معاملة قاعدة بيانات وينشئ الشركة وحساب Identity ودور CompanyAdmin قبل Commit. إذا فشل إنشاء الحساب فلا تُعتمد مجموعة الخطوات كنجاح جزئي.

EditCompany يغير الاسم والنشاط فقط. Dashboard يعيد الخزانات وعدد FuelUsers النشطين وآخر ثماني عمليات. عدد المستخدمين هنا ليس عدد جميع حسابات Identity.

### مستخدمو RFID

Users يعرض الاسم والبطاقة والنشاط وحساب المسؤول المرتبط إن وجد. SaveUser يحول البطاقة إلى أحرف كبيرة ويمنع تكرارها داخل الشركة ويجري الإنشاء أوالتعديل داخل معاملة.

عند جعل المستخدم مسؤولًا دون حساب سابق يلزم بريد وكلمة مرور لإنشاء ApplicationUser. إذا كان له حساب يُحدّث الاسم والنشاط والطابع الأمني. نزع صفة المسؤول يعطل حسابه المرتبط عبر IsActive=r.IsActive&&r.IsAdmin، مع بقاء تاريخ FuelUser. التعديل المعتاد لا يعيد ضبط كلمة المرور ولا يغير البريد.

### الخزانات

Tanks يعيد المعايرة والحدود وآخر قراءة. SaveTank يمنع التمكين دون PulsesPerLiter موجب وجهد امتلاء أعلى من الفراغ، ويمنع حد عملية أعلى من السعة ومهلة تدفق تساوي مدة العملية أوتزيد عليها.

مع عملية Authorized أوDispensing يمنع تغيير السعة وجهدي المعايرة والنبضات لكل لتر. الجلسة تحتفظ بلقطة إعداداتها. عند حفظ الخزان يقيد الكمية الحالية بالسعة ويعيد حساب النسبة، ولا يضيف كمية تعبئة يدوية.

### السجل والأجهزة

Transactions يطبق شرط الشركة والبحث بالاسم أوRFID والخزان ونطاق التاريخ، ويرتب بالأحدث أوبالكمية، ويعيد 20 سجلًا في الصفحة مع العدد الكلي. بعض مرشحات API مثل tankId لا تملك حقل اختيار مستقلًا في الواجهة الحالية.

Devices يعرض الهوية والخزان والحالة وآخر اتصال. ProvisionDevice يتحقق من الخزان ومن عدم حجز معرف الجهاز أوالخزان، وينشئ المفتاح وبصمته. DisableDevice يغير النشاط فقط؛ حتى الجهاز المعطل يظل يحجز علاقة الخزان وفق قيد التفرد الحالي.

Hash يحسب SHA-256 وCheck يحول أخطاء Identity إلى DomainException. `DomainException.cs` يحمل رسالة ورمز HTTP افتراضيًا 400، وتلتقطه Middleware في PL.

## 9 نماذج البيانات وسياق قاعدة البيانات

`FuelManagement.DAL/Models/Entities.cs` يجمع كيانات المشروع.

| الكيان | البيانات الأساسية | المعنى |
|---|---|---|
| Company | الاسم والبريد والنشاط والإنشاء | المؤسسة وحدود بياناتها |
| ApplicationUser | Identity والاسم والشركة والنشاط | حساب دخول الموقع |
| FuelUser | الاسم وRFID وحساب اختياري | شخص يصرف الوقود |
| Tank | السعة والكمية والنسبة والمعايرة والحدود | الخزان وآخر قياس |
| Device | المعرف والخزان وبصمة المفتاح | هوية وحدة التحكم |
| DispensingTransaction | UUID والنبضات والكمية والحدود والحالة | جلسة صرف |
| SecurityEvent | الشركة والجهاز والسبب والوقت | رفض تفويض في المسار الحالي |

ApplicationUser يختلف عن FuelUser: السائق قد يحمل بطاقة دون حساب موقع، ومسؤول الشركة الأول قد يكون له حساب دون سجل بطاقة مقابل. Tank تحفظ آخر عينة فقط، ولا يوجد جدول تاريخ لكل قياسات المستوى. Version في الخزان والعملية مخصص للتزامن وليس رقمًا للمستخدم.

`Data/ApplicationDbContext.cs` يرث IdentityDbContext ويضيف DbSet للشركات والمستخدمين والخزانات والأجهزة والعمليات والأحداث. OnModelCreating يطبق نموذج Identity ثم إعدادات IEntityTypeConfiguration الموجودة في DAL.

`Repository/IFuelRepository.cs` يحدد استعلامات الخزانات والمستخدمين والعمليات والأجهزة، و`FuelRepository.cs` يضيف CompanyId لكل استعلام. يعيد IQueryable لتكمل الخدمة التصفية قبل التنفيذ. AsNoTracking مناسب لقراءات لا يلزم تتبع تعديلاتها.

### القيود والعلاقات

`Configurations/EntityConfigurations.cs` يحدد أطوال النصوص ودقة الحقول والعلاقات والفهارس. بريد الشركة فريد، والبطاقة فريدة داخل الشركة. الكميات بدقة ثلاث منازل، ومعايرة النبضات بست منازل. CheckConstraint يمنع سعة غير موجبة وكمية سالبة أوأكبر من السعة ونبضات سالبة.

مفاتيح العلاقات المركبة تضم CompanyId مع معرف الخزان أوالمستخدم أوالجهاز لمنع الربط بين شركات مختلفة. الفهرس الفريد على TankId في الأجهزة يفرض جهازًا واحدًا للخزان. فهرس العمليات المشروط يسمح بعملية مفتوحة واحدة لكل خزان عندما تكون Authorized أوDispensing.

DeleteBehavior.Restrict يمنع الحذف المتسلسل في علاقات الأعمال المحددة. فهرس الشركة والتاريخ يساعد قراءة السجل. RowVersion يكشف تعارض تحديثين لكنه لا يضمن دقة الحساس أوالإيقاف الفيزيائي.

### DTO والترحيلات

`Dto/Requests.cs` يعرّف LoginRequest وCompanyRequest وCompanyEditRequest وUserRequest وTankRequest وDeviceRequest وRfidRequest وSessionRequest وCompletionRequest وStatusRequest. Required وRange وEmailAddress وRegularExpression تتحقق من المدخلات. Result<T> موجود لكنه ليس الغلاف المستخدم لجميع الردود الحالية.

TankRequest يقيد الجهد بين 0 و3.3، والمدة بين 10 و3600 ثانية، ومهلة التدفق بين 2 و60 ثانية. StatusRequest يقيد ADC بين 0 و4095 والتيار الاختياري بين 0 و30. هذه قيود برمجية وليست حماية كهربائية.

`Migrations/20260915160521_InitialCreate.cs` ينشئ المخطط في Up ويزيله في Down. ملف Designer الموافق يصف نموذج تلك الترحيلة، وApplicationDbContextModelSnapshot.cs يحفظ آخر نموذج لمقارنة التعديلات التالية. التطوير الطبيعي يبدأ بتعديل Models وConfigurations ثم إضافة Migration جديدة.

## 10 منطق الجهاز في الخادم

المصدر `FuelManagement.BLL/Services/DeviceService.cs` والعقد `IDeviceService.cs` والمتحكم `Controllers/DeviceController.cs`. يحدد المتحكم معرف الجهاز من المصادقة ثم يمرره للخدمة.

### Ready وConfiguration وStatus

Ready تشترط نشاط الجهاز والشركة وتمكين الخزان، وحساسًا صالحًا وقراءة أحدث من 20 ثانية، ومعايرة تدفق موجبة وجهد امتلاء أعلى من الفراغ وكمية متبقية موجبة. بطاقة معروفة وحدها لا تكفي.

Configuration يعيد السعة والمعايرة والحدود وleaseSeconds=8. enabled هنا هو تمكين الجهاز والشركة والخزان، وليس فحص Ready الكامل.

Status يحدث آخر اتصال والجهد وADC والتيار ووقت القراءة. صحة العينة تتطلب sensorValid من الجهاز وجهدًا منتهيًا ومعايرة صحيحة وجهدًا داخل المجال مع سماحية 0.05 فولت عند كل طرف. يحسب النسبة والكمية عند الصحة، ويحتفظ بآخر كمية عند الخطأ مع SensorValid=false. LastReadingAt يتحدث حتى للعينة غير الصالحة. enabled في هذا الرد يستخدم Ready الكامل، بخلاف Configuration.

### Authorize

يرفض UUID الفارغ. يقبل إعادة التفويض لنفس المعرف فقط إذا تطابق الجهاز والبطاقة وبقيت الحالة Authorized والصلاحية والجاهزية صحيحتين. يبحث عن بطاقة مستخدم نشط ضمن شركة الجهاز ويسجل SecurityEvent عند الرفض.

يغلق التفويضات المنتهية التي لم تبدأ بحالة Expired، ويرفض وجود جلسة أخرى مفتوحة. ينشئ جلسة مع لقطة PulsesPerLiter وحدودها، ويحدد LimitLiters بالأصغر بين المخزون التقديري وحد العملية. التفويض صالح للبدء 15 ثانية ولا يفتح الصمام مباشرة.

### Start وHeartbeat

Start يعيد فحص الجاهزية والمستخدم والحالة والمهلة، ثم يحدد Dispensing ووقت البداية وإذن ثماني ثوانٍ ويعيد الحدود. إعادة Start بعد النجاح تُرفض حتى لا يعاد فتح الصمام برد قديم.

Heartbeat يجدد الإذن إذا استمرت الشروط ولم تنته مدة الجلسة أوالإذن. رفض التجديد يترجم إلى إيقاف محلي في ESP32؛ الخادم لا يقطع الطاقة بنفسه.

### Complete

يحسب اللترات من النبضات ومعايرة الجلسة، ومعدل التدفق من الحجم والزمن. وقت النهاية هو وقت البدء في الخادم، أووقت إنشاء التفويض عند عدم البدء، مضافًا إليه الزمن المنقضي الذي أرسله الجهاز.

Restart أوتجاوز حد الحجم أوالزمن يؤدي إلى ReviewRequired وتعطيل الخزان. FlowTimeout وUserStop يصنفان Completed، والأسباب الأخرى Interrupted. وجود UserStop في الخادم لا يعني وجود زر منفصل يولده firmware الحالي.

تكرار الإتمام النهائي يعيد النتيجة السابقة عند تطابق النبضات والسبب، ويرفض التعارض بـ409. لا يقارن هذا الفرع elapsedMilliseconds، فلا يعني ذلك مطابقة جميع الحقول. لا يطرح Complete كمية العملية من Tank.Quantity لأن قراءة المستوى تقدير مطلق وقد شملت الصرف بالفعل.

## 11 خريطة ملفات برنامج ESP32

firmware مشروع مستقل عن .NET، وملفاته تنتج برنامجًا للوحة ولا تعمل داخل خادم الويب.

| الملف | المسؤولية |
|---|---|
| platformio.ini | المنصة واللوحة والمكتبات وسرعة Serial |
| include/config.h | الإعداد المحلي أوالتعطيل الافتراضي والثوابت |
| include/config.local.example.h | نموذج إعداد دون أسرار حقيقية |
| include/config.local.h | إعداد الموقع إن أُنشئ محليًا ومستبعد من Git |
| src/main.cpp | المهام والحالات والبدء والصرف والتوقف |
| src/hardware.h | تعريف وظائف التعامل مع العتاد |
| src/hardware.cpp | GPIO والحساس والمقاطعات وRFID |
| src/api.h | تعريف واجهة الاتصال بالخادم |
| src/api.cpp | WiFi وHTTPS وJSON |
| src/journal.h | بنية سجل الجلسة وواجهة التخزين |
| src/journal.cpp | حفظ الجلسة واستعادتها في NVS |

ملفات h تعرّف الثوابت والواجهات المشتركة، وcpp تنفذ السلوك. pragma once يمنع إدراج الرأس أكثر من مرة. namespace يجمع الدوال تحت أسماء Hardware وApi وStorage لتوضيح المسؤوليات.

### config والإعداد المحلي

config.h يستخدم __has_include لتحميل config.local.h عند وجوده. بدونه تكون COMMISSIONED=false والأرجل -1 وبيانات الاتصال فارغة. لا تُخمن الأسلاك أوالمعايرة أوالمفاتيح بمجرد بناء المشروع.

النموذج المحلي يحتوي WIFI_SSID وWIFI_PASSWORD وAPI_URL وDEVICE_ID وDEVICE_KEY وTLS_ROOT_CA، وأرجل الريليه والصمام والتدفق وD0 وD1 والمستوى والإيقاف، وقطبية التشغيل ومعاملات تحويل التيار. أما السعة وجهدا المعايرة والنبضات لكل لتر وحدود الصرف فتأتي من الخادم.

| التوقيت | القيمة | الاستخدام |
|---|---|---|
| API_TIMEOUT_MS | 2500 ms | مهل الاتصال وقراءة HTTP المضبوطة |
| STATUS_INTERVAL_MS | 3000 ms | إرسال القياس |
| HEARTBEAT_INTERVAL_MS | 2000 ms | تجديد إذن الصرف |
| LEASE_MS | 8000 ms | صلاحية الإذن محليًا |
| جلب Configuration | 5000 ms | خارج الصرف والتفويض |
| قراءة المستوى | 100 ms | في حلقة التحكم |
| حفظ checkpoint | 1000 ms | أثناء الصرف |
| تأخير loop | 5 ms | بين دورات التحكم |

هذه فترات مستهدفة، وليست ضمانًا لوصول كل طلب في لحظة محددة؛ الانتظار الشبكي والأجهزة يؤثران في الزمن الفعلي.

## 12 البيانات المشتركة وبدء تشغيل اللوحة

`Shared` داخل main.cpp يحتوي الحالة والتمكين وصحة الإعداد والحساس وإذن البدء وطلب abort، والمعايرة والحدود والأوقات والنبضات والبطاقة وسبب التوقف. `snapshot` يأخذ نسخة تحت حماية Semaphore، و`fail` يضع طلب الإيقاف وسببه تحت الحماية نفسها.

الفصل بين المهام يبقي HTTPS بعيدًا عن حلقة التحكم. networkTask مثبتة على النواة 0، وحلقة Arduino تعمل وفق إعداد إطار اللوحة. المزامنة مهمة لأن مهمة الشبكة والحلقة تتبادلان بيانات مشتركة. عدادات المقاطعات لها حماية خاصة بمقاطع حرجة.

### setup

يبدأ Serial بسرعة 115200 ويستدعي Hardware.begin. إذا لم يكن التجهيز صحيحًا يطبع SYSTEM_DISABLED ويبقى في انتظار؛ لا يصل إلى إنشاء مهمة الشبكة. إذا نجح يغلق المخارج وينشئ القفل ويفتح التخزين.

إذا وجد Journal قديمًا يدخل مسار ERROR. السجل غير المنتهي يُعلّم Restart ويُستعاد ما فيه من نبضات وزمن. يفعّل Watchdog بمهلة ثانيتين لحلقة التحكم، وينشئ مهمة الشبكة. وجود Watchdog لا يغني عن إيقاف كهربائي مستقل.

### آلة الحالات

| الحالة | معناها | العمل الأساسي |
|---|---|---|
| SYSTEM_DISABLED | غير جاهز | إغلاق المخارج وإعادة فحص الجاهزية |
| WAITING_FOR_RFID | جاهز للبطاقة | انتظار إطار بطاقة صحيح |
| AUTHORIZING | تفويض وبدء | حفظ UUID وانتظار الخادم |
| DISPENSING | صرف جارٍ | عد النبضات وفحص الإيقاف |
| STOPPING | جلسة تحتاج إنهاء | حفظ النتيجة وإرسالها |
| ERROR | حالة استعادة أوخطأ | إبقاء المخارج مغلقة والتسوية |

```text
SYSTEM_DISABLED -> WAITING_FOR_RFID -> AUTHORIZING -> DISPENSING
DISPENSING -> STOPPING -> SYSTEM_DISABLED
Restart with journal -> ERROR -> settlement -> SYSTEM_DISABLED
```

في الانتظار يلزم إعداد صالح وتمكين وحساس صحيح وشبكة متصلة وعدم طلب الإيقاف. بطاقة مقروءة تنقل الحالة إلى AUTHORIZING وتصفّر بيانات الجلسة المشتركة، لكنها لا تشغل المخارج مباشرة.

### loop أثناء التشغيل

تغذي Watchdog وتقرأ الجهد وADC دوريًا. أثناء DISPENSING تتابع عداد التدفق وتحدّث وقت آخر نبضة. تفحص بالتسلسل الإيقاف الخارجي، وabort، والحساس، وWiFi وانتهاء الإذن، وحد المدة، وحد اللترات، ومهلة غياب التدفق.

عند تحقق سبب تغلق المخارج فورًا في مسار البرنامج ثم تحفظ السبب وتنقل الحالة إلى STOPPING. ترتيب الشروط يحدد السبب المسجل إذا حدث أكثر من شرط في دورة واحدة. الزمن الفيزيائي للإغلاق يعتمد كذلك على الدائرة والصمام.

في AUTHORIZING لا تبدأ إلا بعد startGranted وصحة الحساس وبقاء الإذن. تصفر عداد النبضات وتحدد زمن البدء المحلي عند تشغيل المخارج. في الحالات الأخرى تبقي المخارج مغلقة، وتستهلك البطاقات غير الملائمة للحالة حتى لا تتحول قراءة قديمة إلى طلب لاحق.

## 13 مهمة الشبكة ودوال API

networkTask تبدأ Api ثم تدور مع تأخير قصير. أولويتها تسوية Journal في STOPPING أوERROR. تحفظ النتيجة قبل إرسالها وتكرر الطلب عند الفشل، فلا تبدأ عملية أخرى بينما هذا المسار معلق.

في AUTHORIZING تولد UUID باستخدام esp_fill_random وتضبط بتات الإصدار، وتحفظه قبل التفويض. تطلب authenticate-rfid ثم dispensing/start. تتحقق من وصول الرد ضمن مهلة الإذن ومن صلاحية معايرة التدفق وحدود الجلسة، ثم تضع startGranted كي تبدأ الحلقة المحلية.

أثناء الصرف تحفظ checkpoint وتجدد الإذن. وقت إرسال طلب Start أوHeartbeat هو أساس leaseAt المحلي، لا وقت وصول الرد؛ لذلك الرد البطيء لا يضيف وقت تشغيل غير مقصود. رفض التجديد أوتأخره يضع طلب إيقاف.

خارج الصرف والتفويض تجلب Configuration كل خمس ثوانٍ. ترسل Status دوريًا؛ إذا عاد enabled=false تلغي التمكين وتطلب التوقف إن كانت تصرف. بعد نجاح التسوية ومسح السجل تعود إلى SYSTEM_DISABLED لإعادة تقييم الحالة.

### api.cpp

Api.begin يضبط WiFi على وضع محطة ويطلب إعادة الاتصال الآلي ويبدأ مزامنة NTP. Api.request يرفض المحاولة إذا كانت الشبكة غير متصلة أوالوقت غير مهيأ أوالعنوان لا يبدأ بـhttps://.

يستخدم WiFiClientSecure مع TLS_ROOT_CA، ومهلة مصافحة ثلاث ثوانٍ ومهل HTTP المضبوطة. يضيف ترويسات هوية الجهاز ومفتاحه وContent-Type. وجود body يعني POST وعدم وجوده يعني GET. يحول الرد إلى JSON ويعيد رمز HTTP. قد تعيد مكتبة HTTP أخطاء سالبة؛ يستخدم المسار -1 لإخفاقات محلية و-2 إذا تعذر تحليل رد 200 كـJSON.

| المسار بعد /api/device | المدخلات | الغرض |
|---|---|---|
| GET configuration | لا جسم | المعايرة والحدود والتمكين |
| POST status | الحالة وADC والجهد والتيار وصحة الحساس | تحديث تقدير المستوى |
| POST authenticate-rfid | UUID والبطاقة | تفويض العملية |
| POST dispensing/start | UUID | بدء جلسة وإذن قصير |
| POST dispensing/heartbeat | UUID | تجديد الإذن |
| POST dispensing/transaction | UUID والنبضات والزمن والسبب | إنهاء الجلسة |

مثال قياس تعليمي وليس إعداد معايرة جاهزًا:

```json
{
  "state": "WAITING_FOR_RFID",
  "rawAdc": 2048,
  "voltage": 1.5,
  "currentMa": null,
  "sensorValid": true
}
```

لا يحتاج الجهاز CompanyId في الرسالة؛ الخادم يستخرجه من سجل الهوية. localhost على ESP32 يشير إلى اللوحة نفسها، لذلك يجب استخدام عنوان خادم يستطيع الجهاز الوصول إليه وشهادة موثوقة وإعداد AllowedHosts مناسب.

## 14 التعامل مع العتاد والمقاطعات

Hardware.begin يتحقق من COMMISSIONED وصلاحية الأرجل وعدم تكرارها، ومن صلاحية أرجل المخارج ورجل مستوى بين 32 و39 بحسب التحقق الحالي. يضبط المستوى غير النشط للريليه والصمام قبل جعلهما OUTPUT، ويضبط المداخل ودقة ADC إلى 12 بت وتوهين ADC.

Hardware.outputs يستخدم قطبية RELAY_ACTIVE_HIGH وVALVE_ACTIVE_HIGH. أمر تشغيل GPIO لا يؤكد تحرك الصمام؛ لا يوجد حساس رجوع لوضعه. Hardware.stopped يعتبر أي قيمة غير LOW طلب إيقاف، وفق حلقة normally-closed إلى الأرض ومقاومة سحب خارجية يصفها نموذج الإعداد.

### عد التدفق

FLOW_PIN له مقاطعة RISING. pulse تزيد عداد 64 بت داخل مقطع حرج. pulses تعيد نسخة متسقة وresetPulses تصفره. لا تُنفذ عمليات HTTP داخل المقاطعة.

لا يوجد ترشيح برمجي لارتداد الإشارة في هذا التنفيذ؛ النبضات المشوشة قد تزيد العداد. IRAM_ATTR يرتبط بوضع دالة المقاطعة في الذاكرة المناسبة ولا يعوض تكييف الإشارة ومعايرة العداد.

### Wiegand

مقاطعتا D0 وD1 تضيفان صفرًا أوواحدًا. بعد 25000 ميكروثانية دون بت جديد تعتبر rfid الإطار مكتملًا. تقبل 26 أو34 بت، وتتحقق من parity، وتزيل بتّي التكافؤ وتولد نصًا مثل `26:123456` مع الأصفار اللازمة.

الصيغة تضم طول الإطار والحمولة الست عشرية. تحقق DTO في الخادم أوسع من دعم القارئ الفعلي؛ قبول نص عبر API لا يعني دعم تنسيق قارئ جديد في hardware.cpp. البطاقة هنا معرّف وليست مصادقة تشفيرية تتحدى أصالة البطاقة.

### الحساس والتيار

adc تستخدم analogRead وvoltage تستخدم analogReadMilliVolts مقسومًا على 1000. هما قراءتان منفصلتان متقاربتان، وليس الجهد تحويلًا للـraw نفسه. يحسب الخادم النسبة من الجهد المرسل.

إذا كان CURRENT_VOLTS_PER_MA موجبًا يحسب التيار من الجهد ومعامل الصفر؛ وإلا currentMa=null. لا يستنتج الكود خريطة جهد المحول لمجرد أن الحساس موصوف بأنه 4 إلى20 mA. هذا يحتاج مواصفات وقياسًا للدائرة الفعلية، ولا يقدم التقرير مخطط توصيل معتمدًا.

## 15 حفظ الجلسة والاستعادة

Journal في journal.h يحتوي marker ومعرف الجلسة والنبضات والزمن والسبب وfinished. journal.cpp يفتح Preferences باسم fuel ويحفظ بنية السجل تحت session. write يتحقق من عدد البايتات المكتوبة وclear يحذف المفتاح بعد التسوية.

read يميز عدم وجود سجل، أوحجمًا مختلفًا، أوmarker غير صحيح. عند التلف يضع المعرف CORRUPT ويعيد أن سجلًا موجود. لا توجد CRC شاملة لكل البايتات أوترحيل لإصدار بنية Journal، لذلك فحص الحجم والعلامة لا يكتشف كل فساد ممكن.

يمكن أن تضيع النبضات منذ آخر checkpoint عند انقطاع الكهرباء. لا يستأنف الجهاز الصرف تلقائيًا؛ يرسل المحفوظ بسبب Restart، فيصنفه الخادم ReviewRequired ويعطل الخزان للمراجعة. هذا يوفر أثرًا للتحقيق ولا يضمن حفظ كل قطرة بعد انقطاع عشوائي.

إذا وصل الإتمام للخادم وفقد الجهاز الرد، يعيد نفس UUID، ويمنع Complete إضافة سجل جديد عند التكرار المتوافق. 404 مقبول لمسح السجل فقط في حالة AuthorizationFailed المحددة في الكود. السجل التالف لا يمسح لمجرد فشل الإرسال، وقد يبقى الجهاز معطلًا حتى صيانة الحالة.

## 16 مثال حسابي وتسلسل العملية

افترض خزانًا سعته 1000 لتر، وجهد فراغ 0.5 فولت وامتلاء 2.5 فولت، ومعايرة 100 نبضة لكل لتر. هذه أرقام تعليمية وليست معايرة لمعدات الموقع.

```text
LevelPercentage = clamp((Voltage - EmptyVoltage)
                        / (FullVoltage - EmptyVoltage) * 100, 0, 100)
TankQuantity = Capacity * LevelPercentage / 100
DispensedLiters = PulseCount / SessionPulsesPerLiter
FlowRate = DispensedLiters * 60000 / ElapsedMilliseconds
```

1. عند جهد 1.5 فولت وعينة صالحة تصبح النسبة 50% والكمية 500 لتر ويرتفع الرسم إلى النصف.
2. يقرأ الجهاز البطاقة ويحفظ UUID ويطلب التفويض. إذا كانت الشركة والبطاقة والخزان مؤهلة تُنشأ جلسة Authorized.
3. يطلب Start ويحصل على الحدود والإذن. إذا كان حد العملية 50 لترًا تكون هذه حدود الجلسة لأن المخزون أكبر منها.
4. تفتح الحلقة المخارج وتعد النبضات وتتابع المهمة تجديد الإذن. 1250 نبضة تساوي 12.5 لترًا.
5. عند غياب التدفق يغلق الجهاز ويرسل FlowTimeout والنبضات والزمن. إذا كانت المدة 60000 ms فالمعدل المتوسط 12.5 لترًا في الدقيقة.
6. تسجل Complete النتيجة دون طرحها من تقدير الخزان مرة ثانية.
7. القراءة التالية 1.475 فولت تعطي 48.75% و487.5 لترًا، فتتغير كمية الرسم وفق هذه العينة.

عند تعبئة الخزان خارجيًا ترتفع قراءة الحساس فيرتفع الرسم. المشروع لا يتحكم تلقائيًا بتعبئة الخزان ولا يسجل إيصال توريد مستقلًا. العلاقة الخطية تفترض أن نسبة الحجم تتبع القياس خطيًا؛ الأشكال مثل الأسطوانة الأفقية تحتاج معادلة هندسية أوجدول معايرة حجميًا غير منفذ حاليًا.

## 17 واجهة المستخدم وملفات wwwroot

index.html يحتوي شاشة الدخول وهيكل مساحة العمل والتنقل ونافذة التحرير. الاسم FLUENTA والاتجاه الأولي RTL واللغة العربية. عند اختيار الإنجليزية يعود النص الإنجليزي. روابط CSS وJS تتضمن بصمات إصدار.

app.css يحدد الثيم الداكن والخطوط والنماذج والجداول والخزانات والتخطيط المتجاوب. خصائص inline المنطقية تساعد اتجاهي اللغة، والجداول قابلة للتمرير في العرض الضيق. system-admin يخفي تسميات مساحة التشغيل الزائدة ويترك الشركات وإجراء الإنشاء.

app.js يحتوي الحالة والطلبات والعرض. api ترسل fetch وJSON وCSRF، وenter يقرأ الحساب والأدوار ويختار القائمة، وrender يجلب محتوى الصفحة. table ينشئ الجداول، وedit وopenEditor يولدان النماذج، وrenderTransactions يطبق المرشحات والترقيم.

esc يهرب محارف HTML قبل إدراج بيانات المستخدم. number وdate ينسقان الأرقام والوقت وفق اللغة ومنطقة المتصفح. نطاق الشركة الحقيقي يبقى في الخلفية حتى لو تغيّر متغير companyId في المتصفح.

tankCard يحدد ارتفاع الرسم بين صفر و100 ويعرض آخر قراءة. عند نسبة لا تزيد على15% تظهر شارة التعبئة إذا كان الخزان ممكّنًا والقراءة صالحة وحديثة؛ شارة التعطيل أوعطل الحساس لها الأولوية. حد 15% خاص بالعرض ولا ينشئ طلب تعبئة تلقائيًا.

Overview تتحدث كل عشر ثوانٍ عندما لا تكون نافذة التحرير مفتوحة. Tanks لا تملك تحديثًا دوريًا مستقلًا. قيمة CONNECTED TANKS هي عدد الخزانات في الاستجابة وليست نتيجة اختبار اتصال حي لكل جهاز.

i18n.js يحفظ اللغة تحت yakh-language ويضبط lang وdir ويترجم النصوص المعروفة وبعض خصائص الحقول. WeakMap يحتفظ بالنص الأصلي لاستعادة الإنجليزية. يتجنب أسماء الخزانات والحساب وخلايا معينة حتى لا يترجم بيانات المستخدم مصادفة، وتُمرر قيم ديناميكية إلى tText صراحة. لا يمثل القاموس ترجمة شاملة لجميع رسائل الخادم؛ بعض الرسائل غير المعروفة قد تبقى بالإنجليزية.

particles.js يرسم Canvas ويستخدم ضوضاء لتحديد اتجاه الجسيمات، ويضبط العدد وفق المساحة ودقة الشاشة. يوقف الحركة عند اختفاء الدخول أوالصفحة أوتفعيل تقليل الحركة. لا علاقة للخلفية بقياس الوقود أوالمصادقة.

## 18 الاختبارات والوثائق

`tests/FuelManagement.Tests/Program.cs` برنامج اختبارات تنفيذي يستخدم WebApplicationFactory وخط HTTP الفعلي وIdentity وEF. ينشئ قاعدة LocalDB فريدة ويولد بيانات اختبار ويجرب الطلبات دون الحاجة إلى خادم منشور. csproj يربطه بـPL وحزمة Microsoft.AspNetCore.Mvc.Testing.

تغطي الشيفرة الدخول ومنع التسجيل العام وإنشاء الشركات والمستخدمين والخزانات والتكرار وعزل الشركات ومصادقة الجهاز والتفويض والبدء والتجديد وحساب النبضات وتكرار الإتمام وصحة الحساس وانتهاء الإذن والتعطيل والاستعادة وحماية CSRF. لا تختبر جهد الأسلاك أوزمن إغلاق صمام حقيقي.

| الوثيقة | ما تشرحه |
|---|---|
| docs/device-protocol.md | عقد الرسائل والمهل والتكرار والاستعادة |
| docs/hardware.md | التجهيز والمعايرة وحدود المعدات |
| docs/database-and-deployment.md | LocalDB والترحيلات والنشر ونقل البيانات |
| docs/testing.md | سجل تحقق سابق وخطة قبول يدوية |
| docs/reference-analysis.md | المرجع KASHOP والفروق عنه |
| docs/ar/project-report-ar.md | التقرير النصي العربي |
| docs/ar/project-report-ar.html | التقرير المنسق القابل للطباعة |

reference-analysis يذكر JWT وSMTP وMapster الموجودة في المرجع، وليس معنى ذلك أنها مستخدمة في التطبيق الحالي. نتائج testing.md سجل تاريخي وليست نتيجة اختبار جديد بمجرد وجود الوثيقة.

في آخر محاولة تحقق ضمن جلسة العمل نجح البناء وفحص JavaScript، لكن اختبار التكامل لم يكتمل بسبب فشل بدء LocalDB. إعداد هذا التقرير لا يمثل اختبار صرف فعليًا أوشهادة سلامة معدات.

## 19 التشغيل والتطوير

من جذر المشروع، هذه أوامر الاستعادة والبناء والتشغيل بالملف المحلي:

```powershell
dotnet restore FuelManagement.slnx
dotnet build FuelManagement.slnx --no-restore
dotnet run --project FuelManagement.PL
```

افتح https://localhost:52166. للقاعدة الجديدة اتبع --initialize ومتغيرات Seed الموضحة في README. لا توجد كلمة مرور افتراضية داخل التقرير. يلزم LocalDB صالح أواتصال SQL Server صريح. دون launch profile يجب ضبط البيئة والمنفذ والاتصال بنفسك.

أنشئ شركة بمدير النظام، ثم ادخل بحساب الشركة وأنشئ خزانًا ومعايرته ومستخدمي RFID، وجهّز جهازًا مرتبطًا بالخزان وانسخ مفتاحه عند الإنشاء. تمكين الصرف يحتاج المعايرة، وظهور قراءة يحتاج الجهاز وStatus فعليًا.

لبناء برنامج اللوحة:

```powershell
pio run --project-dir firmware
```

هذا بناء فقط، وليس رفعًا إلى ESP32. الرفع يحتاج اللوحة والمنفذ والإعداد المحلي المناسب. لا تُفعّل COMMISSIONED قبل التجهيز والتحقق على المعدات المناسبة. أسرار WiFi ومفتاح الجهاز تبقى في config.local.h خارج Git.

لتحقق البرمجيات:

```powershell
node --check FuelManagement.PL/wwwroot/app.js
node --check FuelManagement.PL/wwwroot/i18n.js
node --check FuelManagement.PL/wwwroot/particles.js
dotnet run --project tests/FuelManagement.Tests
```

الواجهة لا تحتاج Node لتعمل؛ الفحص فقط يستخدمه. الاختبارات تحتاج LocalDB وتحتفظ بقاعدتها للتحقيق. App_Data قد يحتوي قاعدة التطبيق الفعلية، فلا يُعامل كله كملفات مؤقتة.

## 20 التشخيص وحدود التنفيذ

### الخزان يبقى عند الصفر

Last reading بشرطة يعني عدم وجود قراءة مسجلة. افحص تجاوز Hardware.begin ثم الاتصال والمفتاح ووصول Status ومعايرة الجهد وصحة الحساس. السعة ليست كمية الوقود. تعطيل الخزان لا يمنع استقبال القياس من جهاز ما زال مصادقًا عليه. الصفر الافتراضي قبل أول عينة لا يثبت فراغ الخزان الحقيقي.

### الصرف لا يبدأ

افحص نشاط الشركة والجهاز والخزان، ومعايرة التدفق والجهد، وحداثة العينة وصحتها والكمية، وصلاحية البطاقة ضمن الشركة، والجلسة المعلقة، ونجاح Start ومدخل الإيقاف. بعد Restart قد تبقى الحالة ReviewRequired والخزان معطلًا حتى المراجعة والتسوية المناسبة.

### الواجهة لا تتغير

افحص عنوان الخادم ومسار العملية والـHTML الفعلي وروابط CSS وJS. index.html يستخدم بصمات إصدار والخادم يعيد التحقق من الملفات. عند تغيير الموارد لاحقًا حدّث هذه البصمات أيضًا؛ لا يوجد نظام npm آلي يولدها حاليًا.

### حدود يجب معرفتها

- state المرسلة في networkTask هي DISPENSING أثناء الصرف وWAITING_FOR_RFID في الحالات الأخرى التي يصل فيها الإرسال؛ لا تعكس كل حالات Shared حرفيًا.
- LEASE_MS في الجهاز ثابتة 8000 ms والخادم يستخدم ثماني ثوانٍ. لا يستنتج الجهاز كل توقيته من leaseSeconds في الرد؛ تغيير أحد الطرفين يحتاج مراجعة الآخر.
- Status وHeartbeat في مهمة واحدة قد تنتظر HTTP، لذلك الفترات ليست مواعيد وصول مضمونة.
- NVS يحفظ سجل جلسة واحدة وليس طابورًا غير محدود أوعدادًا عتاديًا دائمًا، وقد تضيع نبضات بعد آخر checkpoint.
- تصنيف تجاوز الحدود لا يمثل تحليلًا شاملًا لمعقولية كل أنماط النبضات أومقارنة مستقلة بين جميع الحساسات.
- لا يوجد تاريخ لكل العينات أوتعبئة آلية أوسجل توريد مستقل أوواجهة كاملة لتسوية السجل التالف وتدوير المفتاح.
- لا يوجد تحكم برمجي بشاشة LCD أوتغذية راجعة تثبت وضع الصمام والريليه؛ التشخيص الأولي عبر Serial.
- الإغلاق البرمجي لا يكتشف ريليه ملتصقًا أوصمامًا عالقًا. وصف الدائرة في ملفات المشروع يتطلب إيقافًا عتاديًا مستقلًا، ولا توفر الشيفرة وحدها هذا الجزء.

## 21 دليل إضافة ميزة

حقل خزان جديد يبدأ من Tank ثم Configurations وTankRequest وSaveTank وTanks، مع Migration إذا تغير التخزين. بعد ذلك تعدل openEditor والعرض والترجمة. إن احتاجه ESP32، أضفه إلى Configuration وتحليل الرد وحدد السلوك عند غيابه.

نقطة API جديدة تحتاج DTO والتحقق وواجهة خدمة وتنفيذًا ومتحكمًا وصلاحية ونطاق شركة. اختبر حالة رفض الوصول عبر شركة مختلفة وليس النجاح فقط.

دعم قارئ RFID جديد يبدأ من hardware.cpp وفهم الإطار والتكافؤ والتمثيل النصي. حساب حجم غير خطي يبدأ من DeviceService ونموذج المعايرة وليس CSS. سياسة توقف جديدة تحتاج تحديد ما يُنفذ محليًا دون انتظار الشبكة، ثم سبب الإنهاء وتصنيف Complete واختبارات الاستعادة.

## 22 المصطلحات ومسار قراءة الشيفرة

| المصطلح | المعنى |
|---|---|
| API | نقاط HTTP لتبادل البيانات |
| DTO | بنية طلب أوبيانات نقل |
| EF Core | ربط كائنات C# بقاعدة البيانات |
| Migration | انتقال موصوف بين مخططين لقاعدة البيانات |
| CSRF | حماية طلبات المتصفح من التزوير باسم الجلسة |
| Scope | نطاق الشركة أوعمر الخدمة بحسب السياق |
| UUID | معرف جلسة يستخدم في منع تكرار العملية |
| Lease | إذن صرف قصير يحتاج تجديدًا |
| Heartbeat | طلب تجديد الإذن |
| ADC | تحويل الجهد إلى قراءة رقمية |
| ISR | دالة استجابة لمقاطعة |
| NVS | تخزين غير متطاير على ESP32 |
| Checkpoint | نسخة دورية من جلسة جارية |
| Idempotency | إعادة طلب متوافق دون إنشاء أثر مكرر |

للخلفية اقرأ بالترتيب Program ثم ServiceExtensions ثم AccountController وCompanyScope ثم ManagementController وManagementService ثم DeviceController وDeviceService، وبعدها Entities وEntityConfigurations وApplicationDbContext. للجهاز اقرأ config.h ثم main.cpp ثم api.cpp وhardware.cpp وjournal.cpp مع رؤوسها.

مصدر وصف السلوك هو ملفات المشروع المذكورة، وليس افتراضات عن منتج آخر. ينبغي تحديث التقرير عند تغيير البروتوكول أوالدوال أوالتوقيت أوالمعايرة أوالتخزين. الغرض أن تبقى سلسلة القرار واضحة: الحساس يقيس، والجهاز ينفذ محليًا، والخادم يصرح ويحفظ، والواجهة تعرض.

## 23 فهرس ملفات المصدر

الروابط التالية تفتح الملفات الأصلية عند قراءة نسخة Markdown داخل المشروع. يتيح الفهرس مراجعة الشرح مقابل المصدر. الملفات المولدة وقت البناء وإعداد الجهاز السري غير مدرجة.

- [`.gitignore`](../../.gitignore)
- [`Directory.Build.props`](../../Directory.Build.props)
- [`FuelManagement.BLL/FuelManagement.BLL.csproj`](../../FuelManagement.BLL/FuelManagement.BLL.csproj)
- [`FuelManagement.BLL/Services/DeviceService.cs`](../../FuelManagement.BLL/Services/DeviceService.cs)
- [`FuelManagement.BLL/Services/DomainException.cs`](../../FuelManagement.BLL/Services/DomainException.cs)
- [`FuelManagement.BLL/Services/IDeviceService.cs`](../../FuelManagement.BLL/Services/IDeviceService.cs)
- [`FuelManagement.BLL/Services/IManagementService.cs`](../../FuelManagement.BLL/Services/IManagementService.cs)
- [`FuelManagement.BLL/Services/ManagementService.cs`](../../FuelManagement.BLL/Services/ManagementService.cs)
- [`FuelManagement.DAL/Configurations/EntityConfigurations.cs`](../../FuelManagement.DAL/Configurations/EntityConfigurations.cs)
- [`FuelManagement.DAL/Data/ApplicationDbContext.cs`](../../FuelManagement.DAL/Data/ApplicationDbContext.cs)
- [`FuelManagement.DAL/Dto/Requests.cs`](../../FuelManagement.DAL/Dto/Requests.cs)
- [`FuelManagement.DAL/FuelManagement.DAL.csproj`](../../FuelManagement.DAL/FuelManagement.DAL.csproj)
- [`FuelManagement.DAL/Migrations/20260915160521_InitialCreate.Designer.cs`](../../FuelManagement.DAL/Migrations/20260915160521_InitialCreate.Designer.cs)
- [`FuelManagement.DAL/Migrations/20260915160521_InitialCreate.cs`](../../FuelManagement.DAL/Migrations/20260915160521_InitialCreate.cs)
- [`FuelManagement.DAL/Migrations/ApplicationDbContextModelSnapshot.cs`](../../FuelManagement.DAL/Migrations/ApplicationDbContextModelSnapshot.cs)
- [`FuelManagement.DAL/Models/Entities.cs`](../../FuelManagement.DAL/Models/Entities.cs)
- [`FuelManagement.DAL/Repository/FuelRepository.cs`](../../FuelManagement.DAL/Repository/FuelRepository.cs)
- [`FuelManagement.DAL/Repository/IFuelRepository.cs`](../../FuelManagement.DAL/Repository/IFuelRepository.cs)
- [`FuelManagement.PL/Controllers/AccountController.cs`](../../FuelManagement.PL/Controllers/AccountController.cs)
- [`FuelManagement.PL/Controllers/CompaniesController.cs`](../../FuelManagement.PL/Controllers/CompaniesController.cs)
- [`FuelManagement.PL/Controllers/DeviceController.cs`](../../FuelManagement.PL/Controllers/DeviceController.cs)
- [`FuelManagement.PL/Controllers/ManagementController.cs`](../../FuelManagement.PL/Controllers/ManagementController.cs)
- [`FuelManagement.PL/Extensions/ServiceExtensions.cs`](../../FuelManagement.PL/Extensions/ServiceExtensions.cs)
- [`FuelManagement.PL/FuelManagement.PL.csproj`](../../FuelManagement.PL/FuelManagement.PL.csproj)
- [`FuelManagement.PL/Program.cs`](../../FuelManagement.PL/Program.cs)
- [`FuelManagement.PL/Properties/launchSettings.json`](../../FuelManagement.PL/Properties/launchSettings.json)
- [`FuelManagement.PL/Security/CompanyScope.cs`](../../FuelManagement.PL/Security/CompanyScope.cs)
- [`FuelManagement.PL/Security/DeviceAuthenticationHandler.cs`](../../FuelManagement.PL/Security/DeviceAuthenticationHandler.cs)
- [`FuelManagement.PL/appsettings.json`](../../FuelManagement.PL/appsettings.json)
- [`FuelManagement.PL/wwwroot/app.css`](../../FuelManagement.PL/wwwroot/app.css)
- [`FuelManagement.PL/wwwroot/app.js`](../../FuelManagement.PL/wwwroot/app.js)
- [`FuelManagement.PL/wwwroot/i18n.js`](../../FuelManagement.PL/wwwroot/i18n.js)
- [`FuelManagement.PL/wwwroot/index.html`](../../FuelManagement.PL/wwwroot/index.html)
- [`FuelManagement.PL/wwwroot/particles.js`](../../FuelManagement.PL/wwwroot/particles.js)
- [`FuelManagement.slnx`](../../FuelManagement.slnx)
- [`README.md`](../../README.md)
- [`docs/database-and-deployment.md`](../../docs/database-and-deployment.md)
- [`docs/device-protocol.md`](../../docs/device-protocol.md)
- [`docs/hardware.md`](../../docs/hardware.md)
- [`docs/reference-analysis.md`](../../docs/reference-analysis.md)
- [`docs/testing.md`](../../docs/testing.md)
- [`firmware/include/config.h`](../../firmware/include/config.h)
- [`firmware/include/config.local.example.h`](../../firmware/include/config.local.example.h)
- [`firmware/platformio.ini`](../../firmware/platformio.ini)
- [`firmware/src/api.cpp`](../../firmware/src/api.cpp)
- [`firmware/src/api.h`](../../firmware/src/api.h)
- [`firmware/src/hardware.cpp`](../../firmware/src/hardware.cpp)
- [`firmware/src/hardware.h`](../../firmware/src/hardware.h)
- [`firmware/src/journal.cpp`](../../firmware/src/journal.cpp)
- [`firmware/src/journal.h`](../../firmware/src/journal.h)
- [`firmware/src/main.cpp`](../../firmware/src/main.cpp)
- [`tests/FuelManagement.Tests/FuelManagement.Tests.csproj`](../../tests/FuelManagement.Tests/FuelManagement.Tests.csproj)
- [`tests/FuelManagement.Tests/Program.cs`](../../tests/FuelManagement.Tests/Program.cs)
