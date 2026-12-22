// فراخوانی Gemini از سمت سرور. کلید فقط در header می‌رود، نه در آدرس یا لاگ.
import { fetch, EndpointError } from 'sdk';

const BASE = 'https://generativelanguage.googleapis.com/v1beta/models/';
const MAX_OUTPUT_TOKENS = 4096;

const fail = (code, message) => new EndpointError(message, { code });

function httpError(status, reason) {
  if (reason === 'API_KEY_INVALID' || status === 401 || status === 403) {
    return fail('KEY_REJECTED', 'Gemini کلید سرور را نپذیرفت. مدیر ربات باید کلید را بررسی کند.');
  }
  if (status === 404) {
    return fail('MODEL_UNAVAILABLE', 'این مدل برای حساب Gemini ربات در دسترس نیست. مدل دیگری انتخاب کن.');
  }
  if (status === 429) {
    return fail('QUOTA', 'سهمیه‌ی Gemini فعلاً پر شده. کمی بعد دوباره بفرست یا مدل دیگری انتخاب کن.');
  }
  if (status >= 500) {
    return fail('UPSTREAM', 'Gemini الان شلوغ یا از دسترس خارج است. چند لحظه بعد دوباره بفرست.');
  }
  return fail('UPSTREAM', 'Gemini این درخواست را نپذیرفت. مدل دیگری را امتحان کن یا چت را پاک کن.');
}

export async function generate({ key, model, system, messages }) {
  const generationConfig = { maxOutputTokens: MAX_OUTPUT_TOKENS };
  if (model.thinkingLevel) generationConfig.thinkingConfig = { thinkingLevel: model.thinkingLevel };

  let res;
  let data;
  try {
    res = await fetch(`${BASE}${model.id}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: messages.map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        })),
        generationConfig,
      }),
    });
    data = await res.json().catch(() => null);
  } catch (e) {
    console.warn('gemini: network error', e?.message);
    throw fail('NETWORK', 'سرور نتوانست به Gemini وصل شود. چند لحظه بعد دوباره بفرست.');
  }

  if (!res.ok) {
    const details = data?.error?.details;
    const reason = Array.isArray(details) ? details.find((d) => d?.reason)?.reason : undefined;
    console.warn('gemini: http', res.status, data?.error?.status, reason, model.id);
    throw httpError(res.status, reason);
  }

  const candidate = data?.candidates?.[0];
  const text = (candidate?.content?.parts ?? [])
    .filter((p) => typeof p?.text === 'string' && !p.thought)
    .map((p) => p.text)
    .join('')
    .trim();
  const finish = candidate?.finishReason;

  if (!text) {
    console.warn('gemini: empty reply', finish, data?.promptFeedback?.blockReason);
    if (data?.promptFeedback?.blockReason || (finish && finish !== 'STOP' && finish !== 'MAX_TOKENS')) {
      throw fail('BLOCKED', 'Gemini به این پیام جواب نداد، چون با قوانین محتوایی‌اش نمی‌خواند. جور دیگری بپرس.');
    }
    throw fail('EMPTY', 'جواب خالی برگشت. دوباره بفرست یا سؤال را کوتاه‌تر کن.');
  }
  return { text, truncated: finish === 'MAX_TOKENS' };
}
