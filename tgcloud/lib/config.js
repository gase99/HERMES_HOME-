// محدودیت‌ها و کلیدهای kv که endpoint و task مشترک استفاده می‌کنند.

export const LIMITS = {
  messages: 20,        // تعداد پیام‌های تاریخچه، همراه پیام جدید
  userChars: 4000,     // طول هر پیام کاربر
  assistantChars: 16000,
  totalChars: 40000,
  perMinute: 12,       // درخواست هر کاربر
  perDay: 200,
};

// شناسه‌ی مجاز در مینی‌اپ ← نام مدل در Gemini API.
// thinking کم است چون هر اجرا سقف زمانی دارد؛ خانواده‌ی 2.5 این گزینه را
// با خطا رد می‌کند و مدل‌های lite به‌طور پیش‌فرض کم فکر می‌کنند.
export const MODELS = {
  'google/gemini-flash-latest': { id: 'gemini-flash-latest', thinkingLevel: 'LOW' },
  'google/gemini-flash-lite-latest': { id: 'gemini-flash-lite-latest' },
  'google/gemini-3.6-flash': { id: 'gemini-3.6-flash', thinkingLevel: 'LOW' },
  'google/gemini-3.8-flash': { id: 'gemini-3.8-flash', thinkingLevel: 'LOW' },
  'google/gemini-2.5-flash-lite': { id: 'gemini-2.5-flash-lite' },
};

export const KV_GEMINI_KEY = 'secret:gemini_api_key';
export const KV_ALLOWED_USERS = 'config:allowed_user_ids';
