// Markdown ساده به DOM. هیچ‌جا innerHTML نیست، پس متن مدل نمی‌تواند HTML تزریق کند.

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/;
const LTR = /[A-Za-z]/;

// dir="auto" با اولین حرف تصمیم می‌گیرد و جمله‌ی «React را نصب کن» را برعکس می‌کند.
export function dirOf(text) {
  return !RTL.test(text) && LTR.test(text) ? 'ltr' : 'rtl';
}

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k === 'class') node.className = v;
    else if (k.startsWith('--')) node.style.setProperty(k, v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...children.filter((c) => c != null && c !== false));
  return node;
}

const INLINE = /(`+)(.+?)\1|\*\*(.+?)\*\*|\*([^\s*](?:[^*]*[^\s*])?)\*|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g;

function inline(parent, text) {
  let last = 0;
  for (const m of text.matchAll(INLINE)) {
    parent.append(text.slice(last, m.index));
    if (m[2] !== undefined) parent.append(el('code', { dir: 'ltr' }, m[2].trim()));
    else if (m[3] !== undefined) parent.append(inline(el('strong'), m[3]));
    else if (m[4] !== undefined) parent.append(inline(el('em'), m[4]));
    else parent.append(inline(el('a', { href: m[6], target: '_blank', rel: 'noopener noreferrer' }), m[5]));
    last = m.index + m[0].length;
  }
  parent.append(text.slice(last));
  return parent;
}

function table(rows) {
  const cells = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
  const isRule = (r) => /^[\s|:-]+$/.test(r);
  const hasHead = rows.length > 1 && isRule(rows[1]);
  const t = el('table', { dir: dirOf(rows.join(' ')) });
  rows.filter((r) => !isRule(r)).forEach((r, i) => {
    t.append(el('tr', {}, ...cells(r).map((c) => inline(el(hasHead && i === 0 ? 'th' : 'td'), c))));
  });
  return el('div', { class: 'scroll-x', tabindex: 0 }, t);
}

function codeBlock(code, lang, onCopy) {
  return el('div', { class: 'code', dir: 'ltr' },
    el('div', { class: 'code-bar' },
      el('span', {}, lang || 'code'),
      el('button', { type: 'button', class: 'text-btn', dir: 'rtl', onclick: (e) => onCopy(code, e.currentTarget) }, 'کپی')),
    el('pre', { tabindex: 0 }, el('code', {}, code)));
}

const FENCE = /^\s*(`{3,}|~{3,})\s*([\w+#.-]*)/;
const HEADING = /^\s{0,3}(#{1,6})\s+(.+?)\s*#*$/;
const ITEM = /^(\s*)(?:([-*+•])|(\d{1,4}|[۰-۹]{1,4})[.)])\s+(.*)$/;
const RULE = /^\s*([-*_])(?:\s*\1){2,}\s*$/;
const toNumber = (s) => Number(s.replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x06f0));

export function renderMarkdown(source, { onCopy }) {
  const out = document.createDocumentFragment();
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const startsBlock = (l) => FENCE.test(l) || HEADING.test(l) || ITEM.test(l) || RULE.test(l) || /^\s*[>|]/.test(l);
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    let m;

    if (!line.trim()) { i++; continue; }

    if ((m = FENCE.exec(line))) {
      const indent = /^\s*/.exec(line)[0].length;
      const body = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(m[1])) {
        body.push(lines[i].slice(Math.min(indent, /^\s*/.exec(lines[i])[0].length)));
        i++;
      }
      i++;
      out.append(codeBlock(body.join('\n'), m[2], onCopy));
      continue;
    }

    if ((m = HEADING.exec(line))) {
      out.append(inline(el('h3', { dir: dirOf(m[2]) }), m[2]));
      i++;
      continue;
    }

    if (RULE.test(line)) { out.append(el('hr')); i++; continue; }

    if (/^\s*\|/.test(line)) {
      const rows = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(lines[i++]);
      out.append(table(rows));
      continue;
    }

    if (/^\s*>/.test(line)) {
      const quote = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) quote.push(lines[i++].replace(/^\s*>\s?/, ''));
      out.append(el('blockquote', { dir: dirOf(quote.join(' ')) }, renderMarkdown(quote.join('\n'), { onCopy })));
      continue;
    }

    if ((m = ITEM.exec(line))) {
      const ordered = m[3] !== undefined;
      const items = [];
      while (i < lines.length && (m = ITEM.exec(lines[i])) && !RULE.test(lines[i]) && (m[3] !== undefined) === ordered) {
        let text = m[4];
        i++;
        // خط ادامه‌ی همان مورد
        while (i < lines.length && /^\s+\S/.test(lines[i]) && !startsBlock(lines[i])) text += ` ${lines[i++].trim()}`;
        const depth = Math.min(3, Math.floor(m[1].replace(/\t/g, '  ').length / 2));
        items.push(inline(el('li', { '--depth': depth, value: ordered ? toNumber(m[3]) : undefined }), text));
        // خط خالی بین موردها فهرست را تمام نمی‌کند
        if (i + 1 < lines.length && !lines[i].trim() && ITEM.test(lines[i + 1])) i++;
      }
      out.append(el(ordered ? 'ol' : 'ul', { dir: dirOf(items.map((n) => n.textContent).join(' ')) }, ...items));
      continue;
    }

    const para = [line.trim()];
    i++;
    while (i < lines.length && lines[i].trim() && !startsBlock(lines[i])) para.push(lines[i++].trim());
    const p = el('p', { dir: dirOf(para.join(' ')) });
    para.forEach((t, n) => { if (n) p.append(el('br')); inline(p, t); });
    out.append(p);
  }
  return out;
}
