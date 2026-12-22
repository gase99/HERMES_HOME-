import { AUTO, GROUPS, LIMITS, MODELS, TEAM, member } from './team.js';
import { dirOf, el, renderMarkdown } from './markdown.js';

const tg = window.Telegram?.WebApp;
const $ = (id) => document.getElementById(id);
const fa = (n) => n.toLocaleString('fa-IR');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const has = (version) => Boolean(tg?.isVersionAtLeast?.(version));

const haptic = {
  tap: () => has('6.1') && tg.HapticFeedback.impactOccurred('light'),
  pick: () => has('6.1') && tg.HapticFeedback.selectionChanged(),
  done: (type) => has('6.1') && tg.HapticFeedback.notificationOccurred(type),
};

// ---------- وضعیت ----------
// sessionStorage: تاریخچه تا پایان همین نشست می‌ماند و روی سرور ذخیره نمی‌شود.
function read(store, key, fallback) {
  try { return JSON.parse(store().getItem(key)) ?? fallback; } catch { return fallback; }
}
function write(store, key, value) {
  try { store().setItem(key, JSON.stringify(value)); } catch { /* حافظه در دسترس نیست؛ در حافظه‌ی صفحه می‌ماند */ }
}
const session = () => sessionStorage;
const local = () => localStorage;

const threads = read(session, 'threads', {});   // { [agentId]: [{ role, content, agent?, truncated?, error? }] }
const drafts = {};
const pending = new Map();                      // agentId ← شناسه‌ی درخواست در جریان
let current = null;                             // عضو صفحه‌ی چت، یا null در خانه
let model = read(local, 'model', null);
if (!MODELS.some((m) => m.id === model)) model = MODELS[0].id;

const thread = (id) => (threads[id] ??= []);
const save = () => write(session, 'threads', threads);

// ---------- تم تلگرام ----------
function applyTheme() {
  const root = document.documentElement;
  for (const [key, value] of Object.entries(tg?.themeParams ?? {})) {
    if (/^#[0-9a-f]{3,8}$/i.test(value)) root.style.setProperty(`--tg-theme-${key.replaceAll('_', '-')}`, value);
  }
  const system = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  root.dataset.scheme = (tg?.initData ? tg.colorScheme : null) ?? system;
  if (has('6.1')) {
    tg.setHeaderColor('secondary_bg_color');
    tg.setBackgroundColor('secondary_bg_color');
  }
}

// ---------- کاشی ایموجی ----------
function tile(m) {
  return el('span', { class: 'tile', 'aria-hidden': 'true', '--c': m.color }, el('span', {}, m.emoji));
}
function setTile(node, m) {
  node.style.setProperty('--c', m.color);
  node.replaceChildren(el('span', { class: 'swap' }, m.emoji));
}
// در حالت خودکار، کاشی بین اعضا می‌چرخد.
const everyone = Object.keys(TEAM).map(member);
function shuffle(node, every) {
  if (calm.matches) return () => {};
  let i = Math.floor(Math.random() * everyone.length);
  const timer = setInterval(() => {
    if (document.hidden || !node.isConnected) return;
    i = (i + 7) % everyone.length;   // ۷ و ۲۰ نسبت به هم اول‌اند، پس همه دیده می‌شوند
    setTile(node, everyone[i]);
  }, every);
  return () => clearInterval(timer);
}

// ---------- خانه ----------
const normalize = (s) => s.toLowerCase()
  .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[أإآ]/g, 'ا').replace(/ۀ|ة/g, 'ه')
  .replace(/[\u064b-\u0655\u0670]/g, '').replace(/[\u200c\-_/]/g, ' ').replace(/\s+/g, ' ').trim();
const squash = (s) => normalize(s).replaceAll(' ', '');
const index = GROUPS.flatMap((g) => g.members.map((id) => {
  const m = TEAM[id];
  return { id, text: squash([m.name, m.role, m.tags, id, g.title].join('|')) };
}));
const search = (query) => {
  const words = normalize(query).split(' ').filter(Boolean);
  return index.filter((x) => words.every((w) => x.text.includes(w))).map((x) => x.id);
};

let stopHomeShuffle = () => {};
let roll = 0;

function card(id, wide) {
  const m = member(id);
  return el('button', { type: 'button', class: wide ? 'card wide' : 'card', 'data-agent': id, '--c': m.color, '--i': roll++, onclick: () => open(id) },
    tile(m),
    el('span', {}, el('b', {}, m.name), el('small', {}, m.role)),
    badge(id));
}
function badge(id) {
  if (pending.has(id)) return el('span', { class: 'badge' }, 'می‌نویسد');
  return threads[id]?.length ? el('span', { class: 'badge' }, 'ادامه') : null;
}

function renderHome(animate = false) {
  stopHomeShuffle();
  roll = 0;
  const query = $('search').value.trim();
  const roster = $('roster');
  $('search-clear').hidden = !query;
  roster.classList.toggle('enter', animate);

  if (query) {
    const found = search(query);
    roster.replaceChildren(found.length
      ? el('div', { class: 'grid' }, ...found.map((id) => card(id)))
      : el('div', { class: 'none' },
        el('p', {}, 'عضوی با این نام یا تخصص نداریم.'),
        el('button', { type: 'button', onclick: () => { drafts.auto = query; open('auto'); } }, 'از حالت خودکار بپرس')));
    return;
  }

  const autoTile = tile(AUTO);
  roster.replaceChildren(
    el('button', { type: 'button', class: 'auto', 'data-agent': 'auto', '--i': roll++, onclick: () => open('auto') },
      autoTile, el('span', {}, el('b', {}, AUTO.name), el('small', {}, AUTO.role))),
    ...GROUPS.map((g) => el('section', { class: 'group' },
      el('h2', {}, g.title),
      el('div', { class: 'grid' }, ...g.members.map((id, i) => card(id, i === 0 && g.members.length % 2 === 1))))),
  );
  stopHomeShuffle = shuffle(autoTile, 2400);
}

// ---------- جابه‌جایی بین صفحه‌ها ----------
let homeScroll = 0;

// کاشی عضو از کارت به بالای صفحه‌ی چت می‌رود (و برعکس).
function transition(id, change) {
  const cardTile = () => document.querySelector(`#home [data-agent="${id}"] .tile`);
  const name = (node, value) => { if (node) node.style.viewTransitionName = value; };
  if (!document.startViewTransition || calm.matches || document.hidden) return change();
  const from = current ? $('chat-tile') : cardTile();
  name(from, 'member');
  const t = document.startViewTransition(() => {
    name(from, '');
    change();
    name(current ? $('chat-tile') : cardTile(), 'member');
  });
  const clean = () => { name($('chat-tile'), ''); name(cardTile(), ''); };
  t.finished.then(clean, clean);
  t.ready.catch(() => {});
}

function open(id) {
  haptic.tap();
  $('search').blur();
  transition(id, () => {
    homeScroll = $('home').scrollTop;
    stopHomeShuffle();
    current = id;
    $('home').hidden = true;
    $('chat').hidden = false;
    $('input').value = drafts[id] ?? '';
    const last = [...thread(id)].reverse().find((m) => m.role === 'assistant');
    setTile($('chat-tile'), id === 'auto' && last?.agent ? member(last.agent) : member(id));
    $('chat-name').textContent = member(id).name;
    renderChat();
    resize();
    $('log').scrollTop = $('log').scrollHeight;
    if (has('6.1')) tg.BackButton.show(); else $('back').hidden = false;
    $('chat-name').focus({ preventScroll: true });
  });
}

function goHome() {
  if (!current) return;
  if ($('models').open) return $('models').close();
  const id = current;
  haptic.tap();
  transition(id, () => {
    drafts[id] = $('input').value;
    current = null;
    stopChatShuffle();
    $('chat').hidden = true;
    $('home').hidden = false;
    renderHome();
    $('home').scrollTop = homeScroll;
    if (has('6.1')) tg.BackButton.hide();
    ($('home').querySelector(`[data-agent="${id}"]`) ?? $('home').querySelector('h1')).focus({ preventScroll: true });
  });
}

// ---------- چت ----------
async function copy(text, button) {
  const label = button.textContent;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // بعضی WebViewها clipboard API را می‌بندند.
    const t = el('textarea', { readonly: true, style: 'position:fixed;opacity:0' });
    t.value = text;
    document.body.append(t);
    t.select();
    const ok = document.execCommand('copy');
    t.remove();
    if (!ok) return;
  }
  haptic.done('success');
  button.textContent = 'کپی شد';
  setTimeout(() => { button.textContent = label; }, 1500);
}

function messageNode(m, id, fresh) {
  const cls = `${fresh ? ' fresh' : ''}`;
  if (m.role === 'user') {
    return el('div', { class: `msg user${cls}` }, el('div', { class: 'bubble', dir: dirOf(m.content) }, m.content));
  }
  const from = member(m.agent && (m.agent === 'auto' || TEAM[m.agent]) ? m.agent : id);
  return el('div', { class: `msg bot${cls}`, '--c': from.color },
    id === 'auto' && from.id !== 'auto' && el('div', { class: 'who' }, el('span', { 'aria-hidden': 'true' }, from.emoji), from.name),
    el('div', { class: 'bubble' }, renderMarkdown(m.content, { onCopy: copy })),
    el('div', { class: 'tools' },
      el('button', { type: 'button', class: 'text-btn', onclick: (e) => copy(m.content, e.currentTarget) }, 'کپی'),
      m.truncated && el('span', {}, 'جواب ناتمام ماند؛ بنویس «ادامه بده»')));
}

function typingNode(id) {
  const m = member(id);
  const words = el('span', { class: 'words' }, `${m.busy}…`);
  // اگر طول کشید، بگو هنوز در جریان است.
  setTimeout(() => { if (words.isConnected) words.textContent = 'هنوز مشغول است، کمی بیشتر طول کشید…'; }, 12000);
  return el('div', { class: 'msg bot fresh', '--c': m.color },
    el('div', { class: 'bubble typing' }, el('span', { class: 'dots', 'aria-hidden': 'true' }, el('i'), el('i'), el('i')), words));
}

function helloNode(id) {
  const m = member(id);
  return el('div', { class: 'hello' }, tile(m), el('p', {}, m.role),
    el('div', { class: 'starters' }, ...m.starters.map((text) => el('button', {
      type: 'button',
      dir: dirOf(text),
      onclick: () => {
        haptic.pick();
        $('input').value = text.endsWith(':') ? `${text}\n` : text;
        resize();
        $('input').focus();
      },
    }, text))));
}

let stopChatShuffle = () => {};

function renderChat({ fresh = false } = {}) {
  if (!current) return;
  const id = current;
  const list = thread(id);
  const busy = pending.has(id);
  const nodes = list.map((m, i) => messageNode(m, id, fresh && i === list.length - 1 && !busy));
  const error = list.at(-1)?.error;
  if (busy) nodes.push(typingNode(id));
  else if (error) {
    nodes.push(el('div', { class: 'error', role: 'alert' }, el('div', {}, error),
      el('button', { type: 'button', onclick: () => ask(id) }, 'دوباره بفرست')));
  }
  $('log').replaceChildren(...(nodes.length ? nodes : [helloNode(id)]));
  $('clear').disabled = !list.length;
  $('chat-tile').classList.toggle('thinking', busy && id !== 'auto');
  stopChatShuffle();
  if (busy && id === 'auto') stopChatShuffle = shuffle($('chat-tile'), 420);
  updateSend();
}

function updateSend() {
  const length = $('input').value.trim().length;
  const over = length > LIMITS.userChars;
  $('send').disabled = !length || over || pending.has(current);
  $('counter').hidden = length < LIMITS.userChars * 0.85;
  $('counter').classList.toggle('over', over);
  $('counter').textContent = `${fa(length)} از ${fa(LIMITS.userChars)}`;
}

function resize() {
  const input = $('input');
  input.style.height = 'auto';
  input.style.height = `${Math.min(input.scrollHeight, 140)}px`;
  updateSend();
}

// تازه‌ترین پیام‌ها تا سقفی که endpoint قبول می‌کند.
function historyFor(id) {
  const out = [];
  let total = 0;
  for (const m of [...thread(id)].reverse()) {
    const max = m.role === 'user' ? LIMITS.userChars : LIMITS.assistantChars;
    const content = m.content.slice(0, max);
    if (out.length === LIMITS.messages || total + content.length > LIMITS.totalChars) break;
    total += content.length;
    out.unshift({ role: m.role, content });
  }
  return out;
}

function errorText(err) {
  if (err.type === 'ENDPOINT_ERROR' && err.message) return err.message;
  if (err.type === 'UNAUTHORIZED' || err.status === 401) return 'نشست تلگرام معتبر نیست. مینی‌اپ را ببند و دوباره از داخل ربات باز کن.';
  if (err.type === 'UNAVAILABLE') return 'این صفحه فقط داخل تلگرام کار می‌کند. آن را از ربات باز کن.';
  if (err.type === 'TIMEOUT') return 'جواب بیش از حد طول کشید. دوباره بفرست یا مدل سریع‌تری انتخاب کن.';
  if (err.status === 0) return 'ارتباط قطع شد. اینترنت را بررسی کن و دوباره بفرست.';
  return 'سرور نتوانست جواب بدهد. دوباره بفرست؛ اگر تکرار شد، سؤال را کوتاه‌تر کن.';
}

function call(input) {
  return new Promise((resolve, reject) => {
    if (!tg?.initData || !tg.Serverless?.call) {
      reject({ type: 'UNAVAILABLE' });
      return;
    }
    const timer = setTimeout(() => reject({ type: 'TIMEOUT' }), 60000);
    tg.Serverless.call('chat', input, (err, result) => {
      clearTimeout(timer);
      if (err) reject(err); else resolve(result);
    });
  });
}

async function ask(id) {
  const list = thread(id);
  delete list.at(-1).error;
  const token = Symbol(id);
  pending.set(id, token);
  save();
  renderChat({ fresh: true });
  $('log').scrollTop = $('log').scrollHeight;

  let ok = false;
  try {
    const result = await call({ agent: id, model, messages: historyFor(id) });
    if (pending.get(id) !== token) return;   // چت در این فاصله پاک شده
    if (typeof result?.reply !== 'string' || !result.reply) throw {};
    list.push({ role: 'assistant', content: result.reply, agent: result.agent, truncated: result.truncated || undefined });
    ok = true;
  } catch (err) {
    if (pending.get(id) !== token) return;
    list.at(-1).error = errorText(err ?? {});
  }
  pending.delete(id);
  save();
  haptic.done(ok ? 'success' : 'error');

  if (current === id) {
    if (id === 'auto') setTile($('chat-tile'), member(ok && TEAM[list.at(-1).agent] ? list.at(-1).agent : 'auto'));
    renderChat({ fresh: true });
    // جواب بلند را از اولش نشان بده، نه از آخرش.
    const log = $('log');
    const last = log.lastElementChild;
    log.scrollTop = Math.min(log.scrollHeight, last.offsetTop - log.offsetTop - 12);
  } else if (!current) {
    const card = $('home').querySelector(`.card[data-agent="${id}"]`);
    card?.querySelector('.badge')?.replaceWith(badge(id));
  }
}

function send() {
  const text = $('input').value.trim();
  if (!current || !text || text.length > LIMITS.userChars || pending.has(current)) return;
  haptic.tap();
  delete thread(current).at(-1)?.error;
  thread(current).push({ role: 'user', content: text });
  $('input').value = '';
  drafts[current] = '';
  resize();
  ask(current);
}

function confirmClear() {
  const id = current;
  const clear = (yes) => {
    if (!yes) return;
    pending.delete(id);
    delete threads[id];
    save();
    haptic.done('warning');
    if (current !== id) return;
    if (id === 'auto') setTile($('chat-tile'), AUTO);
    renderChat();
  };
  const question = 'همه‌ی پیام‌های این چت پاک شود؟';
  if (has('6.2')) tg.showConfirm(question, clear); else clear(window.confirm(question));
}

// ---------- انتخاب مدل ----------
function renderModel() {
  const name = MODELS.find((m) => m.id === model).name;
  for (const node of document.querySelectorAll('[data-model-name]')) node.textContent = name;
  for (const node of document.querySelectorAll('[data-open-models]')) node.setAttribute('aria-label', `مدل: ${name}. تغییر مدل`);
}
function openModels() {
  haptic.tap();
  $('model-list').replaceChildren(...MODELS.map((m) => el('label', { class: 'option' },
    el('input', { type: 'radio', name: 'model', value: m.id, checked: m.id === model }),
    el('span', {}, el('b', {}, m.name), el('small', {}, m.note)))));
  $('models').showModal();
}
$('model-list').addEventListener('change', (e) => {
  model = e.target.value;
  write(local, 'model', model);
  renderModel();
  haptic.pick();
});
// با لمس یا کلیک ببند؛ با کلیدهای جهت‌نما باز بماند تا بشود بین گزینه‌ها حرکت کرد.
$('model-list').addEventListener('click', (e) => { if (e.detail && e.target.closest('.option')) setTimeout(() => $('models').close(), 180); });
$('models').addEventListener('click', (e) => { if (e.target === $('models')) $('models').close(); });

// ---------- شروع ----------
for (const b of document.querySelectorAll('[data-open-models]')) b.addEventListener('click', openModels);
$('search').addEventListener('input', () => renderHome());
$('search-clear').addEventListener('click', () => { $('search').value = ''; renderHome(); $('search').focus(); });
$('back').addEventListener('click', goHome);
$('clear').addEventListener('click', confirmClear);
$('composer').addEventListener('submit', (e) => { e.preventDefault(); send(); });
$('input').addEventListener('input', resize);
$('input').addEventListener('keydown', (e) => {
  // روی دسکتاپ Enter می‌فرستد؛ روی موبایل خط جدید می‌سازد.
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !matchMedia('(pointer: coarse)').matches) { e.preventDefault(); send(); }
});
$('log').addEventListener('click', (e) => {
  const link = e.target.closest('a[href]');
  if (link && tg?.initData) { e.preventDefault(); tg.openLink(link.href); }
});

applyTheme();
if (tg) {
  tg.onEvent?.('themeChanged', applyTheme);
  if (has('6.1')) tg.BackButton.onClick(goHome);
  if (has('7.7')) tg.disableVerticalSwipes();   // اسکرول چت نباید مینی‌اپ را ببندد
  tg.expand?.();
}
if (!tg?.initData) {
  $('notice').textContent = 'برای گفت‌وگو، این صفحه را از داخل ربات تلگرام باز کن.';
  $('notice').hidden = false;
}
renderModel();
renderHome(true);
tg?.ready?.();
