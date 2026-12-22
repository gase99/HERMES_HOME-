// داده‌ی نمایشی تیم، مدل‌ها و محدودیت‌ها.
// شناسه‌ها، نام‌ها و اعداد باید با tgcloud/lib یکی باشند (test/parity.test.mjs چک می‌کند).

export const AUTO = {
  id: 'auto',
  name: 'خودکار',
  role: 'سؤالت را بپرس؛ مناسب‌ترین عضو تیم جواب می‌دهد',
  emoji: '🧩',
  color: '#5b7cfa',
  busy: 'دارم می‌پرسم کی این را بهتر بلد است',
  starters: [
    'یک ایده‌ی اپ دارم؛ از کجا شروع کنم؟',
    'سایتم کند شده، چه چیزی را اول بررسی کنم؟',
    'برای یک تیم سه‌نفره برنامه‌ی دوهفته‌ای بچین',
  ],
};

export const GROUPS = [
  { title: 'ساخت', members: ['frontend-developer', 'mobile-app-builder', 'senior-developer', 'rapid-prototyper'] },
  { title: 'معماری و زیرساخت', members: ['software-architect', 'backend-architect', 'devops-automator', 'database-optimizer'] },
  { title: 'هوش مصنوعی', members: ['ai-engineer', 'prompt-engineer', 'multi-agent-systems-architect'] },
  { title: 'طراحی', members: ['ui-designer', 'ux-architect', 'whimsy-injector'] },
  { title: 'محصول و برنامه', members: ['product-manager', 'project-shepherd'] },
  { title: 'کیفیت', members: ['code-reviewer', 'reality-checker', 'api-tester', 'performance-benchmarker'] },
];

// tags فقط برای جستجوست. busy هنگام انتظار برای جواب نمایش داده می‌شود.
export const TEAM = {
  'backend-architect': {
    name: 'معمار بک‌اند', role: 'طراحی API، داده و سرویس‌ها', emoji: '🏗️', color: '#3f7fd6',
    tags: 'backend server سرور بکند rest graphql صف کش',
    busy: 'دارد جعبه‌ها و فلش‌ها را می‌کشد',
    starters: ['API یک سیستم رزرو را طراحی کن', 'کی باید از صف پیام استفاده کنم؟'],
  },
  'frontend-developer': {
    name: 'توسعه‌دهنده‌ی فرانت‌اند', role: 'رابط وب سریع و در دسترس همه', emoji: '🖥️', color: '#1597b8',
    tags: 'frontend react vue css html javascript وب فرانت',
    busy: 'دارد یک div را وسط‌چین می‌کند',
    starters: ['یک منوی کشویی دسترس‌پذیر بنویس', 'چرا صفحه‌ام موقع لود می‌پرد؟'],
  },
  'mobile-app-builder': {
    name: 'سازنده‌ی اپ موبایل', role: 'اپ iOS، اندروید و چندسکویی', emoji: '📱', color: '#7a5fd0',
    tags: 'mobile flutter swift kotlin react native ios android موبایل',
    busy: 'دارد روی دو گوشی هم‌زمان امتحان می‌کند',
    starters: ['Flutter بهتر است یا React Native؟', 'حالت آفلاین را چطور پیاده کنم؟'],
  },
  'ai-engineer': {
    name: 'مهندس هوش مصنوعی', role: 'مدل زبانی، RAG و ارزیابی', emoji: '🧠', color: '#d0569a',
    tags: 'ai ml llm rag embedding مدل یادگیری ماشین',
    busy: 'دارد وزن حرف‌هایش را می‌سنجد',
    starters: ['برای اسناد شرکتم RAG بسازم یا fine-tune؟', 'کیفیت چت‌بات را چطور بسنجم؟'],
  },
  'software-architect': {
    name: 'معمار نرم‌افزار', role: 'تصمیم‌های کلان و مرز ماژول‌ها', emoji: '🧭', color: '#4a6fa5',
    tags: 'architecture معماری مونولیت میکروسرویس ddd adr',
    busy: 'دارد از بالا به نقشه نگاه می‌کند',
    starters: ['مونولیت را کی به سرویس‌ها بشکنم؟', 'برای انتخاب دیتابیس یک ADR بنویس'],
  },
  'senior-developer': {
    name: 'توسعه‌دهنده‌ی ارشد', role: 'کد تمیز و رفع باگ‌های سخت', emoji: '🧑‍💻', color: '#2f9e7e',
    tags: 'developer code کدنویس برنامه‌نویس python javascript باگ',
    busy: 'دارد قهوه و کد را هم‌زمان هم می‌زند',
    starters: ['این باگ گاهی پیش می‌آید؛ چطور پیدایش کنم؟', 'یک تابع retry تمیز در JavaScript بنویس'],
  },
  'rapid-prototyper': {
    name: 'نمونه‌ساز سریع', role: 'از ایده تا نسخه‌ی قابل‌لمس', emoji: '⚡', color: '#d9971a',
    tags: 'prototype mvp نمونه ایده استارتاپ',
    busy: 'دارد با چسب و مقوا سرهمش می‌کند',
    starters: ['برای ایده‌ام MVP یک‌هفته‌ای بچین', 'با چه ابزاری سریع‌تر به نمونه می‌رسم؟'],
  },
  'devops-automator': {
    name: 'خودکارساز دواپس', role: 'CI/CD، سرور و پایش', emoji: '🚢', color: '#3a8f9f',
    tags: 'devops docker kubernetes linux deploy دیپلوی استقرار لینوکس',
    busy: 'دارد منتظر سبز شدن pipeline می‌ماند',
    starters: ['یک GitHub Actions برای تست و دیپلوی بنویس', 'Dockerfile سبک برای Node بده'],
  },
  'code-reviewer': {
    name: 'بازبین کد', role: 'باگ، امنیت و خوانایی', emoji: '🔍', color: '#c2553f',
    tags: 'review security ریویو امنیت کد',
    busy: 'دارد خط‌به‌خط می‌خواند',
    starters: ['این کد را بازبینی کن:', 'چک‌لیست امنیتی برای یک PR بده'],
  },
  'database-optimizer': {
    name: 'بهینه‌ساز دیتابیس', role: 'کوئری کند، ایندکس و مهاجرت', emoji: '🗄️', color: '#7d7f3a',
    tags: 'database sql postgres mysql sqlite دیتابیس پایگاه داده index',
    busy: 'دارد EXPLAIN می‌گیرد',
    starters: ['این کوئری کند است؛ چه کنم؟', 'ایندکس ترکیبی را چطور انتخاب کنم؟'],
  },
  'prompt-engineer': {
    name: 'مهندس پرامپت', role: 'دستور دقیق برای مدل‌های زبانی', emoji: '✍️', color: '#b0682e',
    tags: 'prompt پرامپت chatgpt gemini دستور',
    busy: 'دارد یک کلمه را ده بار عوض می‌کند',
    starters: ['برای خلاصه کردن جلسه پرامپت بنویس', 'این پرامپت را بهتر کن:'],
  },
  'multi-agent-systems-architect': {
    name: 'معمار سیستم‌های چندایجنتی', role: 'تقسیم کار و هماهنگی ایجنت‌ها', emoji: '🕸️', color: '#6b6fc9',
    tags: 'multi agent orchestration ایجنت چندعاملی',
    busy: 'دارد همه را سر یک میز می‌نشاند',
    starters: ['برای پشتیبانی مشتری چند ایجنت لازم است؟', 'جلوی حلقه‌ی بی‌پایان ایجنت‌ها را چطور بگیرم؟'],
  },
  'ui-designer': {
    name: 'طراح رابط', role: 'رنگ، تایپ و سیستم طراحی', emoji: '🎨', color: '#e0607e',
    tags: 'ui design color typography رنگ فونت دیزاین طراحی',
    busy: 'دارد بین دو آبی مردد است',
    starters: ['برای اپ یک کافه پالت رنگ بده', 'مقیاس تایپوگرافی فارسی پیشنهاد کن'],
  },
  'ux-architect': {
    name: 'معمار تجربه‌ی کاربر', role: 'جریان، ساختار و چیدمان', emoji: '🗺️', color: '#4b9a57',
    tags: 'ux flow wireframe تجربه کاربری یوایکس',
    busy: 'دارد یک قدم از مسیر کم می‌کند',
    starters: ['جریان ثبت‌نام را کوتاه‌تر کن', 'صفحه‌ی خالی اپم چه نشان بدهد؟'],
  },
  'whimsy-injector': {
    name: 'چاشنی‌زن', role: 'جزئیات بامزه و به‌یادماندنی', emoji: '🪄', color: '#a558c4',
    tags: 'whimsy fun animation انیمیشن شوخی میکرواینتراکشن',
    busy: 'دارد کمی اکلیل می‌پاشد',
    starters: ['صفحه‌ی ۴۰۴ را بامزه کن', 'برای تمام شدن کار یک انیمیشن کوچک پیشنهاد بده'],
  },
  'product-manager': {
    name: 'مدیر محصول', role: 'اولویت، مشخصات و معیار موفقیت', emoji: '🎯', color: '#cf4d4d',
    tags: 'product prd roadmap محصول اولویت',
    busy: 'دارد می‌پرسد «چرا؟»',
    starters: ['برای این قابلیت یک PRD کوتاه بنویس', 'بین این سه قابلیت کدام اول؟'],
  },
  'project-shepherd': {
    name: 'چوپان پروژه', role: 'زمان‌بندی، وابستگی و پیگیری', emoji: '🐑', color: '#6f8f3c',
    tags: 'project planning مدیریت پروژه برنامه‌ریزی زمان',
    busy: 'دارد کارها را می‌شمارد تا گم نشوند',
    starters: ['این پروژه را به کارهای هفتگی بشکن', 'از برنامه عقبیم؛ چه چیزی را حذف کنیم؟'],
  },
  'reality-checker': {
    name: 'واقعیت‌سنج', role: 'مدرک می‌خواهد، نه ادعا', emoji: '⚖️', color: '#8a6d4f',
    tags: 'reality qa ریسک نقد آمادگی',
    busy: 'دارد یک ابرو بالا می‌اندازد',
    starters: ['این طرح کجا شکست می‌خورد؟', 'آیا برای انتشار آماده‌ایم؟'],
  },
  'api-tester': {
    name: 'آزمونگر API', role: 'قرارداد، مرزها و خطاها', emoji: '🔌', color: '#2b8ac6',
    tags: 'api test تست postman curl',
    busy: 'دارد عدد منفی می‌فرستد ببیند چه می‌شود',
    starters: ['برای endpoint ورود سناریوی تست بده', 'محدودیت نرخ را چطور تست کنم؟'],
  },
  'performance-benchmarker': {
    name: 'سنجشگر کارایی', role: 'اندازه‌گیری، گلوگاه و بودجه', emoji: '⏱️', color: '#c97a16',
    tags: 'performance benchmark load سرعت پرفورمنس کندی',
    busy: 'دارد کرنومتر را صفر می‌کند',
    starters: ['تست بار را از کجا شروع کنم؟', 'LCP سایتم ۴ ثانیه است؛ چه کنم؟'],
  },
};

export const MODELS = [
  { id: 'google/gemini-flash-latest', name: 'Flash، آخرین نسخه', note: 'همیشه به تازه‌ترین Flash وصل است' },
  { id: 'google/gemini-flash-lite-latest', name: 'Flash Lite، آخرین نسخه', note: 'سریع‌تر و کم‌هزینه‌تر، برای سؤال‌های ساده' },
  { id: 'google/gemini-3.8-flash', name: 'Gemini 3.8 Flash', note: 'قوی‌تر در کدنویسی و کار چندمرحله‌ای' },
  { id: 'google/gemini-3.6-flash', name: 'Gemini 3.6 Flash', note: 'تعادل سرعت و توان' },
  { id: 'google/gemini-2.5-flash-lite', name: 'Gemini 2.5 Flash Lite', note: 'فقط حساب‌هایی که قبلاً از ۲.۵ استفاده کرده‌اند' },
];

export const LIMITS = { messages: 20, userChars: 4000, assistantChars: 16000, totalChars: 40000 };

export const member = (id) => (id === AUTO.id ? AUTO : { id, ...TEAM[id] });
