'use strict';
let language = 'ar';
try { language = localStorage.getItem('yakh-language') === 'en' ? 'en' : 'ar'; } catch {}
const translations = {
'No company is assigned to this account.':'لا توجد شركة مرتبطة بهذا الحساب.',
'Device key (copy now)':'مفتاح الجهاز (انسخه الآن)',
'Invalid credentials or inactive account.':'بيانات الدخول غير صحيحة أو الحساب غير نشط.',
'Email is already registered.':'البريد الإلكتروني مسجل بالفعل.',
'Company not found.':'الشركة غير موجودة.',
'User not found.':'المستخدم غير موجود.',
'Tank not found.':'الخزان غير موجود.',
'Device not found.':'الجهاز غير موجود.',
'RFID is already assigned in this company.':'البطاقة مرتبطة بمستخدم آخر في هذه الشركة.',
'An administrator needs an email and initial password.':'يحتاج المسؤول إلى بريد إلكتروني وكلمة مرور أولية.',
'Linked account missing.':'الحساب المرتبط غير موجود.',
'Calibrate the flow meter and level sensor before enabling a tank.':'عاير عداد التدفق وحساس المستوى قبل تمكين الخزان.',
'Check transaction and timeout limits.':'تحقق من حدود العملية والمهلة الزمنية.',
'Calibration cannot change during an unsettled transaction.':'لا يمكن تغيير المعايرة أثناء وجود عملية غير مكتملة.',
'Device ID or tank is already assigned.':'معرّف الجهاز أو الخزان مرتبط بالفعل.',
'The request could not be completed.':'تعذر إكمال الطلب.',
'This record changed or conflicts with existing data. Refresh and retry.':'تغير السجل أو تعارض مع بيانات موجودة. حدّث الصفحة وحاول مجدداً.',
'Authorized':'مصرّح بها','Dispensing':'جارٍ الصرف','Completed':'مكتملة','Aborted':'ملغاة',
'WAITING_FOR_RFID':'بانتظار البطاقة','DISPENSING':'جارٍ الصرف','IDLE':'جاهز','OFFLINE':'غير متصل','FAULT':'عطل',
'Page':'صفحة','records':'سجلات','Welcome Back':'مرحباً بعودتك','Enter your credentials to access your account.':'أدخل بياناتك للوصول إلى حسابك.','Email address':'البريد الإلكتروني','Password':'كلمة المرور','Enter your password':'أدخل كلمة المرور','Sign in':'تسجيل الدخول','Sign out':'تسجيل الخروج',
'EVERY LITER. ACCOUNTED FOR.':'كل لتر. محسوب.','A clearer view':'رؤية أوضح','of your fuel.':'لوقودك.','Tank monitoring, controlled access and dispensing records.':'مراقبة الخزانات وإدارة الوصول وسجلات صرف الوقود.','One place to manage your operation.':'مكان واحد لإدارة عملياتك.','CONNECTED FUEL OPERATIONS':'عمليات وقود متصلة',
'WORKSPACE':'مساحة العمل','Workspace':'مساحة العمل','Operations console':'لوحة العمليات','OPERATIONS CONSOLE':'لوحة العمليات','Overview':'نظرة عامة','Companies':'الشركات','Tanks':'الخزانات','Transactions':'عمليات الصرف','Users':'المستخدمون','Devices':'الأجهزة','+ Add new':'+ إضافة جديد','Create company':'إنشاء شركة','Close':'إغلاق','Save changes':'حفظ التغييرات',
'Your fuel operation at a glance.':'عمليات الوقود في لمحة.','Manage company access and workspaces.':'إدارة الشركات وحسابات الوصول.','Live estimates and calibrated tank settings.':'تقديرات مباشرة وإعدادات معايرة الخزانات.','A traceable record of every dispensing session.':'سجل قابل للتتبع لكل عملية صرف.','RFID access and company administrators.':'الوصول ببطاقات RFID ومسؤولو الشركة.','Secure connections to your dispensing hardware.':'اتصالات آمنة بأجهزة صرف الوقود.',
'TOTAL FUEL ESTIMATE':'إجمالي الوقود التقديري','CONNECTED TANKS':'الخزانات المتصلة','ACTIVE USERS':'المستخدمون النشطون','Tank levels':'مستويات الخزانات','Sensor estimates · refreshed every 10s':'تقديرات الحساسات · تحديث كل ١٠ ثوانٍ','Recent transactions':'عمليات الصرف الأخيرة','Add your first tank to begin monitoring.':'أضف خزانك الأول لبدء المراقبة.','No records yet. Your data will appear here.':'لا توجد سجلات بعد. ستظهر بياناتك هنا.',
'Company':'الشركة','Email':'البريد الإلكتروني','Status':'الحالة','Created':'تاريخ الإنشاء','Edit':'تعديل','Active':'نشط','Disabled':'معطّل','Name':'الاسم','User ID':'معرّف المستخدم','RFID':'بطاقة RFID','Administrator':'المسؤول','Yes':'نعم','No':'لا','Tank':'الخزان','User':'المستخدم','Quantity':'الكمية','Date':'التاريخ','Capacity':'السعة','Estimated quantity':'الكمية التقديرية','Pulses/L':'نبضات/لتر','Tank configuration':'إعدادات الخزانات','Device':'الجهاز','Tank ID':'معرّف الخزان','State':'الحالة','Last seen':'آخر اتصال','Disable':'تعطيل','Transaction':'عملية الصرف','User / RFID':'المستخدم / البطاقة','Pulses':'النبضات','Start':'البداية','End':'النهاية',
'Search user or RFID':'ابحث بالمستخدم أو البطاقة','Search':'بحث','From date':'من تاريخ','To date':'إلى تاريخ','Sort':'الترتيب','Newest first':'الأحدث أولاً','Highest quantity':'الأعلى كمية','Apply filters':'تطبيق الفلاتر','Previous':'السابق','Next':'التالي','L':'لتر',
'Edit company':'تعديل الشركة','Company name':'اسم الشركة','Administrator email':'بريد المسؤول','Initial password':'كلمة المرور الأولية','Edit user':'تعديل المستخدم','Add user':'إضافة مستخدم','Full name':'الاسم الكامل','RFID (bit count:hex payload)':'RFID (عدد البتات:البيانات الست عشرية)','Company administrator':'مسؤول الشركة','Admin email (new admins only)':'بريد المسؤول (للمسؤولين الجدد فقط)','Initial admin password':'كلمة المرور الأولية للمسؤول','Configure tank':'إعداد الخزان','Add tank':'إضافة خزان','Tank name':'اسم الخزان','Capacity (L)':'السعة (لتر)','Calibrated pulses per liter':'عدد النبضات المعاير لكل لتر','Measured empty voltage':'الجهد المقاس للخزان الفارغ','Measured full voltage':'الجهد المقاس للخزان الممتلئ','Maximum duration (seconds)':'المدة القصوى (ثانية)','Flow timeout (seconds)':'مهلة انقطاع التدفق (ثانية)','Maximum transaction (L)':'الحد الأقصى للعملية (لتر)','Enable dispensing (requires calibration)':'تمكين الصرف (يتطلب المعايرة)','Provision device':'إعداد جهاز','Device ID':'معرّف الجهاز',
'L remaining of':'لتر متبقٍ من أصل','L capacity':'لتر سعة الخزان','Last reading':'آخر قراءة','CRITICAL — SCHEDULE REFILL':'حرج — حدد موعد التعبئة','Level normal':'المستوى طبيعي','Stale / sensor fault':'قراءة قديمة / عطل في الحساس',
'Invalid credentials.':'بيانات الدخول غير صحيحة.','Request failed. Please try again.':'تعذر تنفيذ الطلب. حاول مرة أخرى.'
};
const originals = new WeakMap();
function tText(text) { return language === 'ar' ? (translations[text] || text) : text; }
function setLanguage(value) { language=value;try {localStorage.setItem('yakh-language',value);}catch{} }
function localize() {
 document.documentElement.lang=language; document.documentElement.dir=language==='ar'?'rtl':'ltr';
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 let node;
 while((node=walker.nextNode())) {
  const parent=node.parentElement;
  if(!parent || parent.closest('script,style,#account-name,.tank-heading h3,[data-theme-toggle]') || parent.matches('td')) continue;
  const current=node.textContent.trim();
  const saved=originals.get(node);
  const source=saved && current===saved.translated ? saved.source : current;
  if(!translations[source]) continue;
  const translated=tText(source);
  originals.set(node,{source,translated});
  if(current!==translated) node.textContent=node.textContent.replace(current,translated);
 }
 document.querySelectorAll('[placeholder],[aria-label]').forEach(el=>{
  if(el.hasAttribute('data-theme-toggle')) return;
  for(const attr of ['placeholder','aria-label']) {
   if(!el.hasAttribute(attr))continue;
   const key='data-original-'+attr;
   if(!el.hasAttribute(key))el.setAttribute(key,el.getAttribute(attr));
   el.setAttribute(attr,tText(el.getAttribute(key)));
  }
 });
 for(const id of ['language-toggle','workspace-language']) { const el=document.getElementById(id); if(el){el.textContent=language==='ar'?'English':'العربية';el.lang=language==='ar'?'en':'ar';} }
}
