// جایگزین telegram-web-app.js فقط در پیش‌نمایش محلی: نوار بالای تلگرام، تم و Serverless.call.
(() => {
  const themes = {
    light: { bg_color: '#ffffff', secondary_bg_color: '#efeff4', section_bg_color: '#ffffff', text_color: '#000000', hint_color: '#8e8e93', link_color: '#007aff', button_color: '#007aff', button_text_color: '#ffffff', destructive_text_color: '#ff3b30' },
    dark: { bg_color: '#17212b', secondary_bg_color: '#0f1720', section_bg_color: '#1c2733', text_color: '#f5f5f5', hint_color: '#708499', link_color: '#6ab3f3', button_color: '#3e88d8', button_text_color: '#ffffff', destructive_text_color: '#ec5f5f' },
  };
  const listeners = {};
  let back = () => {};
  let backButton;
  let scheme = new URLSearchParams(location.search).get('theme') ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const WebApp = {
    initData: 'preview', version: '9.0', platform: 'preview',
    get colorScheme() { return scheme; },
    get themeParams() { return themes[scheme]; },
    isVersionAtLeast: () => true,
    ready() {}, expand() {}, disableVerticalSwipes() {}, setHeaderColor() {}, setBackgroundColor() {},
    onEvent(name, fn) { (listeners[name] ??= []).push(fn); },
    openLink: (url) => window.open(url, '_blank', 'noopener'),
    showConfirm: (text, cb) => cb(window.confirm(text)),
    HapticFeedback: { impactOccurred() {}, selectionChanged() {}, notificationOccurred() {} },
    BackButton: {
      onClick(fn) { back = fn; },
      show() { backButton.style.visibility = 'visible'; },
      hide() { backButton.style.visibility = 'hidden'; },
    },
    Serverless: {
      call(name, input, cb) {
        fetch(`/api/${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) })
          .then((r) => r.json())
          .then((r) => (r.ok ? cb(null, r.result) : cb({ type: r.error_type, message: r.description, parameters: r.parameters, status: 400 })))
          .catch(() => cb({ status: 0, message: 'network' }));
      },
    },
  };
  window.Telegram = { WebApp };

  document.addEventListener('DOMContentLoaded', () => {
    const bar = document.createElement('div');
    bar.dir = 'ltr';
    bar.style.cssText = 'flex:none;display:flex;justify-content:space-between;align-items:center;height:44px;padding:0 12px;font-size:13px;color:var(--muted);border-bottom:1px solid var(--line)';
    const button = (text, fn) => Object.assign(document.createElement('button'), { textContent: text, onclick: fn, style: 'min-height:40px;padding:0 8px' });
    backButton = button('‹ Back', () => back());
    backButton.style.visibility = 'hidden';
    bar.append(backButton, 'پیش‌نمایش محلی', button('◐', () => {
      scheme = scheme === 'dark' ? 'light' : 'dark';
      (listeners.themeChanged ?? []).forEach((fn) => fn());
    }));
    document.body.prepend(bar);
  });
})();
