
# ماموریت: ساخت مینی‌اپ تلگرام برای تیم ایجنت‌ها



تو مدیر این پروژه‌ای. اول فایل‌های AGENTS.md و docs/tgcloud-sdk.md و tgcloud/handlers/message.js را کامل بخوان تا قرارداد tgcloud را دقیق رعایت کنی. حدس نزن؛ اگر چیزی در مستندات نیست، در گزارش نهایی بنویس.



## تقسیم کار اجباری

با ابزار Task از این ساب‌ایجنت‌ها استفاده کن و خروجی هر کدام را در کار بعدی لحاظ کن:

1. product-manager: مشخصات دقیق محصول و سناریوهای کاربر

2. ux-architect: جریان صفحه‌ها و چیدمان موبایل

3. ui-designer + whimsy-injector: سیستم طراحی، رنگ، تایپوگرافی، انیمیشن‌های لطیف

4. frontend-developer: پیاده‌سازی فرانت‌اند

5. backend-architect: طراحی و پیاده‌سازی endpoint

6. code-reviewer: بازبینی کد و امنیت

7. reality-checker: تست سخت‌گیرانه و اصلاح ایرادها قبل از تحویل



## محصول

مینی‌اپ فارسی و راست‌چین برای چت با تیم ۲۰ نفره‌ی ایجنت‌ها:

backend-architect, frontend-developer, mobile-app-builder, ai-engineer, software-architect, senior-developer, rapid-prototyper, devops-automator, code-reviewer, database-optimizer, prompt-engineer, multi-agent-systems-architect, ui-designer, ux-architect, whimsy-injector, product-manager, project-shepherd, reality-checker, api-tester, performance-benchmarker

برای هر عضو: نام فارسی، نقش یک‌خطی، ایموجی و رنگ اختصاصی.



قابلیت‌ها:

- صفحه‌ی اصلی با کارت اعضای تیم، جستجو و انتخاب عضو، حالت «خودکار»

- انتخاب مدل از این لیست مجاز: google/gemini-flash-latest, google/gemini-flash-lite-latest, google/gemini-3.6-flash, google/gemini-3.8-flash, google/gemini-2.5-flash-lite

- صفحه‌ی چت با حباب پیام، انیمیشن تایپینگ و لودینگ زیبا، تاریخچه‌ی همان نشست، دکمه‌ی پاک کردن چت

- استفاده از تم تلگرام (Telegram.WebApp.themeParams)، دکمه‌ی برگشت و HapticFeedback

- طراحی موبایل‌اول، بدون اسکرول افقی، فونت خوانا، حالت تیره و روشن



## فنی

- فرانت‌اند ساده و بدون بیلد: public/index.html و فایل‌های CSS/JS کنارش. در tgcloud.jsonc مقدار static.source را "public" کن.

- اسکریپت رسمی https://telegram.org/js/telegram-web-app.js را لود کن و endpoint را فقط با Telegram.WebApp.Serverless.call صدا بزن.

- endpoint در tgcloud/endpoints/chat.js: ورودی {agent, model, messages} را اعتبارسنجی کن، مدل و ایجنت را با allowlist چک کن، برای هر ایجنت system prompt فارسی و تخصصی داشته باش، و Gemini API را از سمت سرور صدا بزن.

- کلید Gemini هرگز در فرانت‌اند نباشد. روش نگهداری secret در tgcloud را از مستندات پیدا کن؛ اگر پیدا نشد، جای آن را مشخص و در گزارش نهایی دقیق بگو کاربر کجا باید کلید را بگذارد. کلید واقعی را حدس نزن و در کد ننویس.

- خطاها را با پیام فارسی و قابل فهم برگردان. محدودیت طول پیام و تعداد تاریخچه بگذار.

- هندلر فعلی ربات را خراب نکن. اگر لازم است دکمه‌ی باز کردن مینی‌اپ به ربات اضافه شود، فقط طبق مستندات و با placeholder آدرس انجام بده و در گزارش بنویس.



## تحویل

- بعد از ساخت، endpoint را با npx tgcloud run و ورودی نمونه تست کن (بدون کلید واقعی، خطای کنترل‌شده هم قابل قبول است) و نتیجه را در گزارش بیاور.

- دیپلوی نکن، tgcloud push نزن.

- در پایان فایل REPORT.md بساز: چه ساخته شد، فایل‌ها، تصمیم‌های طراحی، تست‌ها، و قدم‌های باقی‌مانده برای کاربر.

