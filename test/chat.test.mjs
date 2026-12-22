import test from 'node:test';
import assert from 'node:assert/strict';
import { createRuntime, EndpointError } from '../dev/runtime.mjs';

const KEY = 'test-key-not-real-0123456789';
const MODEL = 'google/gemini-flash-latest';
const ctx = { initData: { user: { id: 42 } } };
const ask = (over = {}) => ({
  agent: 'code-reviewer', model: MODEL, messages: [{ role: 'user', content: 'سلام' }], ...over,
});

const reply = (text, extra = {}) => ({
  status: 200, body: { candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP', ...extra }] },
});

async function setup({ respond = () => reply('جواب'), key = KEY } = {}) {
  const calls = [];
  const logs = [];
  const apiCalls = [];
  const rt = await createRuntime({
    fetch: async (url, init) => {
      calls.push({ url, headers: init.headers, body: JSON.parse(init.body) });
      const r = await respond(calls.length);
      if (r instanceof Error) throw r;
      return { ok: r.status < 300, status: r.status, json: async () => r.body };
    },
    api: { setChatMenuButton: async (p) => { apiCalls.push(p); return true; } },
    log: (...a) => logs.push(a.join(' ')),
  });
  if (key) await rt.kv.set('secret:gemini_api_key', key);
  return { rt, calls, logs, apiCalls, chat: (input, c = ctx) => rt.run('endpoints/chat', input, c) };
}

const rejects = (p, code) => assert.rejects(p, (e) => {
  assert.ok(e instanceof EndpointError, `expected EndpointError, got ${e}`);
  assert.equal(e.parameters.code, code);
  assert.match(e.description, /[\u0600-\u06ff]/);
  assert.ok(!e.description.includes(KEY));
  return true;
});

test('پاسخ عادی و شکل درخواست Gemini', async () => {
  const { chat, calls } = await setup();
  const out = await chat(ask({
    messages: [
      { role: 'user', content: 'یک' }, { role: 'assistant', content: 'دو' }, { role: 'user', content: ' سه ' },
    ],
  }));
  assert.deepEqual(out, { reply: 'جواب', agent: 'code-reviewer', truncated: false });
  const { url, headers, body } = calls[0];
  assert.equal(url, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent');
  assert.equal(headers['x-goog-api-key'], KEY);
  assert.deepEqual(body.contents.map((c) => [c.role, c.parts[0].text]), [['user', 'یک'], ['model', 'دو'], ['user', 'سه']]);
  assert.match(body.systemInstruction.parts[0].text, /بازبین کد/);
  assert.equal(body.generationConfig.temperature, undefined);
});

test('هر پنج مدل مجاز؛ thinkingLevel فقط برای مدل‌های سازگار', async () => {
  const { chat, calls } = await setup();
  const levels = {
    'gemini-flash-latest': 'LOW', 'gemini-flash-lite-latest': undefined, 'gemini-3.6-flash': 'LOW',
    'gemini-3.8-flash': 'LOW', 'gemini-2.5-flash-lite': undefined,
  };
  for (const [id, level] of Object.entries(levels)) {
    await chat(ask({ model: `google/${id}` }));
    const c = calls.at(-1);
    assert.ok(c.url.endsWith(`/${id}:generateContent`));
    assert.equal(c.body.generationConfig.thinkingConfig?.thinkingLevel, level);
  }
});

test('همه‌ی ۲۰ عضو system prompt جدا دارند', async () => {
  const { rt } = await setup();
  const { AGENTS, systemPrompt } = await rt.module('lib/agents');
  const prompts = Object.keys(AGENTS).map(systemPrompt);
  assert.equal(prompts.length, 20);
  assert.equal(new Set(prompts).size, 20);
  const auto = systemPrompt('auto');
  for (const id of Object.keys(AGENTS)) assert.ok(auto.includes(`- ${id}:`));
});

test('حالت خودکار عضو را از خط اول می‌خواند', async () => {
  const cases = [
    ['[[database-optimizer]]\nایندکس بساز', 'database-optimizer', 'ایندکس بساز'],
    ['**[[ui-designer]]** رنگ', 'ui-designer', 'رنگ'],
    ['[[ناشناس]] متن', 'auto', '[[ناشناس]] متن'],
    ['[[constructor]]\nمتن', 'auto', 'متن'],
    ['بدون برچسب', 'auto', 'بدون برچسب'],
  ];
  for (const [text, agent, out] of cases) {
    const { chat } = await setup({ respond: () => reply(text) });
    const r = await chat(ask({ agent: 'auto' }));
    assert.deepEqual([r.agent, r.reply], [agent, out]);
  }
  const { chat } = await setup({ respond: () => reply('[[ui-designer]]') });
  await rejects(chat(ask({ agent: 'auto' })), 'EMPTY');
});

test('ورودی نامعتبر قبل از تماس با Gemini رد می‌شود', async () => {
  const { chat, calls } = await setup();
  const u = (content) => ({ role: 'user', content });
  const bad = [
    [undefined, 'BAD_AGENT'], [{}, 'BAD_AGENT'],
    [ask({ agent: 'hacker' }), 'BAD_AGENT'], [ask({ agent: '__proto__' }), 'BAD_AGENT'],
    [ask({ agent: 'constructor' }), 'BAD_AGENT'], [ask({ agent: ['auto'] }), 'BAD_AGENT'],
    [ask({ model: 'google/gemini-4-carbon' }), 'BAD_MODEL'], [ask({ model: 'toString' }), 'BAD_MODEL'],
    [ask({ model: 'gemini-flash-latest' }), 'BAD_MODEL'], [ask({ model: null }), 'BAD_MODEL'],
    [ask({ messages: [] }), 'BAD_MESSAGES'], [ask({ messages: 'x' }), 'BAD_MESSAGES'],
    [ask({ messages: [null] }), 'BAD_MESSAGES'], [ask({ messages: [u(5)] }), 'BAD_MESSAGES'],
    [ask({ messages: [u('   ')] }), 'BAD_MESSAGES'],
    [ask({ messages: [{ role: 'system', content: 'x' }] }), 'BAD_MESSAGES'],
    [ask({ messages: [u('a'), { role: 'assistant', content: 'b' }] }), 'BAD_MESSAGES'],
    [ask({ messages: [u('a'.repeat(4001))] }), 'MESSAGE_TOO_LONG'],
    [ask({ messages: Array(21).fill(u('a')) }), 'HISTORY_TOO_LONG'],
    [ask({ messages: Array(11).fill(u('a'.repeat(4000))) }), 'HISTORY_TOO_LONG'],
  ];
  for (const [input, code] of bad) await rejects(chat(input), code);
  assert.equal(calls.length, 0);
  await chat(ask({ messages: Array(10).fill(u('a'.repeat(4000))) }));   // دقیقاً روی مرز
});

test('تاریخچه با پیام کاربر شروع می‌شود', async () => {
  const { chat, calls } = await setup();
  await chat(ask({ messages: [{ role: 'assistant', content: 'قدیمی' }, { role: 'user', content: 'نو' }] }));
  assert.deepEqual(calls[0].body.contents.map((c) => c.role), ['user']);
});

test('بدون کاربر، بدون کلید و کاربر غیرمجاز', async () => {
  const a = await setup();
  await rejects(a.chat(ask(), {}), 'NO_USER');
  const b = await setup({ key: null });
  await rejects(b.chat(ask()), 'KEY_MISSING');
  const c = await setup();
  await c.rt.run('tasks/setup', { allowedUserIds: [7] });
  await rejects(c.chat(ask()), 'NOT_ALLOWED');
  await c.chat(ask(), { initData: { user: { id: 7 } } });
  assert.equal(c.calls.length, 1);
});

test('خطاهای Gemini فارسی و بدون نشت کلید', async () => {
  const e = (status, reason) => ({ status, body: { error: { status: 'X', message: `raw ${KEY}`, details: reason ? [{ reason }] : undefined } } });
  const cases = [
    [e(400, 'API_KEY_INVALID'), 'KEY_REJECTED'], [e(403), 'KEY_REJECTED'], [e(404), 'MODEL_UNAVAILABLE'],
    [e(429), 'QUOTA'], [e(503), 'UPSTREAM'], [e(400), 'UPSTREAM'],
    [{ status: 502, body: null }, 'UPSTREAM'], [new TypeError('fetch: request failed'), 'NETWORK'],
    [{ status: 200, body: { promptFeedback: { blockReason: 'SAFETY' } } }, 'BLOCKED'],
    [reply('', { finishReason: 'SAFETY' }), 'BLOCKED'], [reply('', { finishReason: 'MAX_TOKENS' }), 'EMPTY'],
    [{ status: 200, body: {} }, 'EMPTY'], [{ status: 200, body: null }, 'EMPTY'],
  ];
  for (const [res, code] of cases) {
    const { chat, logs } = await setup({ respond: () => res });
    await rejects(chat(ask()), code);
    assert.ok(!logs.join('\n').includes(KEY), 'کلید در لاگ');
  }
});

test('پاسخ ناتمام علامت می‌خورد و thought حذف می‌شود', async () => {
  const { chat } = await setup({
    respond: () => ({ status: 200, body: { candidates: [{
      finishReason: 'MAX_TOKENS', content: { parts: [{ text: 'فکر', thought: true }, { text: 'نیمه' }] },
    }] } }),
  });
  assert.deepEqual(await chat(ask()), { reply: 'نیمه', agent: 'code-reviewer', truncated: true });
});

test('محدودیت نرخ برای هر کاربر جداست و خرابی شمارنده چت را نمی‌خواباند', async () => {
  const { chat, rt, calls } = await setup();
  for (let i = 0; i < 12; i++) await chat(ask());
  await rejects(chat(ask()), 'RATE_LIMITED');
  assert.equal(calls.length, 12);
  await chat(ask(), { initData: { user: { id: 43 } } });

  const date = new Date().toISOString().slice(0, 10);
  await rt.kv.set(`chat:day:${date}:44`, 200);
  await rejects(chat(ask(), { initData: { user: { id: 44 } } }), 'RATE_LIMITED');

  rt.cache.incr = async () => { throw Object.assign(new Error('down'), { type: 'UNAVAILABLE' }); };
  await chat(ask());
});

test('task راه‌اندازی: ذخیره، حذف، اعتبارسنجی و دکمه‌ی منو', async () => {
  const { rt, apiCalls } = await setup({ key: null });
  const run = (i) => rt.run('tasks/setup', i);
  assert.deepEqual(await run(undefined), { geminiKeySaved: false, allowedUserIds: 'همه', menuButtonSet: false });

  const saved = await run({ geminiKey: KEY, allowedUserIds: [1, '2'] });
  assert.deepEqual(saved, { geminiKeySaved: true, allowedUserIds: ['1', '2'], menuButtonSet: false });
  assert.ok(!JSON.stringify(saved).includes(KEY));

  for (const bad of [{ geminiKey: 'short' }, { geminiKey: `${KEY} x` }, { geminiKey: 5 }, { gemini_key: KEY },
    { allowedUserIds: ['abc'] }, { allowedUserIds: 5 }, { miniAppUrl: 'http://x.y' }]) {
    await assert.rejects(run(bad));
  }
  await assert.rejects(run({ geminiKey: 'another-key-0123456789', miniAppUrl: 'nope' }));
  assert.equal(await rt.kv.get('secret:gemini_api_key'), KEY);   // ورودی خراب چیزی را عوض نکرد

  await run({ miniAppUrl: 'https://app1.tgcloud.ai/' });
  assert.equal(apiCalls[0].menu_button.web_app.url, 'https://app1.tgcloud.ai/');
  assert.equal((await run({ geminiKey: null, allowedUserIds: [] })).geminiKeySaved, false);
});
