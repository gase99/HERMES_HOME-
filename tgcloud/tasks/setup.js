// تنظیمات یک‌باره‌ی مدیر ربات. فقط از CLI اجرا می‌شود؛ task از بیرون قابل صدا زدن نیست.
//   npx tgcloud run tasks/setup                     وضعیت فعلی
//   npx tgcloud run tasks/setup "$(cat setup.local.json5)"
// ورودی (همه اختیاری):
//   geminiKey       کلید Gemini؛ null یعنی حذف
//   allowedUserIds  آرایه‌ی شناسه‌ی تلگرام کاربران مجاز؛ [] یعنی همه
//   miniAppUrl      آدرس مینی‌اپ برای دکمه‌ی منوی ربات
import { api, kv } from 'sdk';
import { KV_ALLOWED_USERS, KV_GEMINI_KEY } from '../lib/config.js';

const KNOWN = ['geminiKey', 'allowedUserIds', 'miniAppUrl'];

export default async function (input) {
  const { geminiKey, allowedUserIds, miniAppUrl } = input ?? {};

  // اول همه‌ی ورودی‌ها را بسنج تا چیزی نیمه‌کاره ذخیره نشود.
  const unknown = Object.keys(input ?? {}).filter((k) => !KNOWN.includes(k));
  if (unknown.length) throw new Error(`گزینه‌ی ناشناخته: ${unknown.join('، ')}`);
  if (geminiKey != null && !(typeof geminiKey === 'string' && /^[\x21-\x7e]{20,300}$/.test(geminiKey))) {
    throw new Error('geminiKey معتبر نیست: یک رشته‌ی بدون فاصله لازم است.');
  }
  if (allowedUserIds !== undefined
    && !(Array.isArray(allowedUserIds) && allowedUserIds.every((id) => /^\d{1,20}$/.test(String(id))))) {
    throw new Error('allowedUserIds باید آرایه‌ای از شناسه‌های عددی باشد.');
  }
  if (miniAppUrl !== undefined && !/^https:\/\/[a-z0-9.-]+(\/\S*)?$/i.test(String(miniAppUrl))) {
    throw new Error('miniAppUrl باید یک آدرس https کامل باشد.');
  }

  if (geminiKey === null) await kv.delete(KV_GEMINI_KEY);
  else if (geminiKey !== undefined) await kv.set(KV_GEMINI_KEY, geminiKey);

  if (allowedUserIds !== undefined) await kv.set(KV_ALLOWED_USERS, allowedUserIds.map(String));

  if (miniAppUrl !== undefined) {
    await api.setChatMenuButton({
      menu_button: { type: 'web_app', text: 'تیم ایجنت‌ها', web_app: { url: miniAppUrl } },
    });
  }

  const key = await kv.get(KV_GEMINI_KEY, { consistent: true });
  const allowed = await kv.get(KV_ALLOWED_USERS, { consistent: true });
  return {
    geminiKeySaved: Boolean(key),   // خود کلید هرگز برنمی‌گردد
    allowedUserIds: allowed?.length ? allowed : 'همه',
    menuButtonSet: miniAppUrl !== undefined,
  };
}
