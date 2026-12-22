// POST /api/chat — یک نوبت گفت‌وگو با یکی از اعضای تیم.
//   ورودی: { agent, model, messages: [{ role: 'user' | 'assistant', content }] }
//   خروجی: { reply, agent, truncated }   (در حالت خودکار، agent عضو پاسخ‌دهنده است)
import { cache, kv, EndpointError } from 'sdk';
import { AUTO, isAgent, splitAutoReply, systemPrompt } from '../lib/agents.js';
import { KV_ALLOWED_USERS, KV_GEMINI_KEY, LIMITS, MODELS } from '../lib/config.js';
import { generate } from '../lib/gemini.js';

const fail = (code, message, extra) => new EndpointError(message, { code, ...extra });
const fa = (n) => n.toLocaleString('fa-IR');

function validate(input) {
  const { agent, model, messages } = input ?? {};
  if (!isAgent(agent)) throw fail('BAD_AGENT', 'این عضو در تیم نیست. از صفحه‌ی اصلی یکی را انتخاب کن.');
  if (typeof model !== 'string' || !Object.hasOwn(MODELS, model)) {
    throw fail('BAD_MODEL', 'این مدل مجاز نیست. یکی از مدل‌های فهرست را انتخاب کن.');
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    throw fail('BAD_MESSAGES', 'پیامی نرسید. متن را بنویس و دوباره بفرست.');
  }
  if (messages.length > LIMITS.messages) {
    throw fail('HISTORY_TOO_LONG', `گفت‌وگو بیشتر از ${fa(LIMITS.messages)} پیام شده. چت را پاک کن و ادامه بده.`);
  }

  let total = 0;
  const clean = messages.map((m) => {
    const known = m?.role === 'user' || m?.role === 'assistant';
    if (!known || typeof m.content !== 'string') {
      throw fail('BAD_MESSAGES', 'قالب پیام‌ها درست نیست. چت را پاک کن و دوباره شروع کن.');
    }
    const content = m.content.trim();
    if (!content) throw fail('BAD_MESSAGES', 'پیام خالی است. متن را بنویس و دوباره بفرست.');
    const max = m.role === 'user' ? LIMITS.userChars : LIMITS.assistantChars;
    if (content.length > max) {
      throw fail('MESSAGE_TOO_LONG', `پیام خیلی بلند است. حداکثر ${fa(max)} نویسه مجاز است.`);
    }
    total += content.length;
    return { role: m.role, content };
  });
  if (total > LIMITS.totalChars) {
    throw fail('HISTORY_TOO_LONG', 'متن گفت‌وگو خیلی بلند شده. چت را پاک کن و ادامه بده.');
  }
  if (clean[clean.length - 1].role !== 'user') {
    throw fail('BAD_MESSAGES', 'آخرین پیام باید از طرف تو باشد. دوباره بفرست.');
  }
  // Gemini گفت‌وگو را با پیام کاربر شروع می‌کند.
  while (clean[0].role !== 'user') clean.shift();
  return { agent, model: MODELS[model], messages: clean };
}

async function rateLimit(userId) {
  let minute = 0;
  let day = 0;
  try {
    minute = await cache.incr(`chat:min:${userId}`, 1, { ttl: 60 });
    if (minute <= LIMITS.perMinute) {
      const date = new Date().toISOString().slice(0, 10);
      day = await kv.incr(`chat:day:${date}:${userId}`, 1, { ttl: 172800 });
    }
  } catch (e) {
    // خرابی شمارنده نباید چت را از کار بیندازد.
    console.warn('chat: rate limit store failed', e?.type, e?.message);
  }
  if (minute > LIMITS.perMinute) {
    throw fail('RATE_LIMITED', 'کمی تند رفتی! یک دقیقه‌ی دیگر دوباره بفرست.');
  }
  if (day > LIMITS.perDay) {
    throw fail('RATE_LIMITED', 'سهم امروزت تمام شد. فردا ادامه می‌دهیم.');
  }
}

export default async function (input, ctx) {
  const userId = ctx?.initData?.user?.id;
  if (!userId) throw fail('NO_USER', 'کاربر تلگرام شناخته نشد. مینی‌اپ را از داخل ربات باز کن.');

  const { agent, model, messages } = validate(input);

  const [key, allowed] = await kv.getMany([KV_GEMINI_KEY, KV_ALLOWED_USERS]);
  if (Array.isArray(allowed) && allowed.length && !allowed.includes(String(userId))) {
    throw fail('NOT_ALLOWED', 'این مینی‌اپ خصوصی است و حساب تو در فهرست مجاز نیست.');
  }
  if (!key) {
    throw fail('KEY_MISSING', 'کلید Gemini هنوز روی سرور ثبت نشده. مدیر ربات باید آن را ثبت کند.');
  }
  await rateLimit(userId);

  const { text, truncated } = await generate({ key, model, system: systemPrompt(agent), messages });
  const answer = agent === AUTO ? splitAutoReply(text) : { agent, text };
  if (!answer.text) throw fail('EMPTY', 'جواب خالی برگشت. دوباره بفرست یا سؤال را کوتاه‌تر کن.');
  return { reply: answer.text, agent: answer.agent, truncated };
}
