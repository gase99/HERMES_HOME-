// پیش‌نمایش محلی: npm run preview  →  http://localhost:8080
// همان endpoint واقعی را اجرا می‌کند. با GEMINI_API_KEY به Gemini وصل می‌شود؛
// بدون آن، پاسخ نمونه‌ی ثابت برمی‌گرداند.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRuntime, EndpointError } from './runtime.mjs';

const DEV = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(DEV, '..', 'public');
const PORT = Number(process.env.PORT) || 8080;
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.txt': 'text/plain' };
const SDK_TAG = 'https://telegram.org/js/telegram-web-app.js';

const SAMPLE = `این یک **پاسخ نمونه** است؛ پیش‌نمایش به Gemini وصل نیست.

### این‌ها چطور دیده می‌شوند
1. متن فارسی کنار اصطلاح انگلیسی مثل \`useEffect\`
2. مورد دوم با **تأکید**
   - یک زیرمورد

\`\`\`js
const greet = (name) => \`سلام \${name}\`;
console.log(greet('تیم'));
\`\`\`

برای جواب واقعی، پیش‌نمایش را با \`GEMINI_API_KEY\` اجرا کن.`;

async function sampleFetch(_url, init) {
  const { systemInstruction } = JSON.parse(init.body);
  const auto = systemInstruction.parts[0].text.startsWith('تو هماهنگ‌کننده');
  await new Promise((r) => { setTimeout(r, 3500); });
  const text = `${auto ? '[[frontend-developer]]\n' : ''}${SAMPLE}`;
  return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP' }] }) };
}

const live = process.env.GEMINI_API_KEY;
const runtime = await createRuntime({ fetch: live ? fetch : sampleFetch, log: (level, ...a) => console.log(`[${level}]`, ...a) });
await runtime.kv.set('secret:gemini_api_key', live || 'sample');

async function endpoint(name, req) {
  let body = '';
  for await (const chunk of req) body += chunk;
  try {
    if (name !== 'chat') throw new Error(`no endpoint ${name}`);
    const result = await runtime.run(`endpoints/${name}`, JSON.parse(body), { initData: { user: { id: 1, first_name: 'Preview' } } });
    return { ok: true, result };
  } catch (e) {
    if (e instanceof EndpointError) return { ok: false, error_type: 'ENDPOINT_ERROR', description: e.description, parameters: e.parameters };
    console.error(e);
    return { ok: false, error_type: 'INTERNAL', description: 'Internal error' };
  }
}

http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://x');
  const reply = (status, type, body) => res.writeHead(status, { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-store' }).end(body);
  if (req.method === 'POST' && pathname.startsWith('/api/')) {
    return reply(200, 'application/json', JSON.stringify(await endpoint(pathname.slice(5), req)));
  }
  if (pathname === '/__telegram-mock.js') return reply(200, 'text/javascript', await fs.readFile(path.join(DEV, 'telegram-mock.js')));
  const file = path.join(PUBLIC, pathname === '/' ? 'index.html' : path.normalize(decodeURIComponent(pathname)));
  try {
    if (!file.startsWith(PUBLIC + path.sep)) throw new Error('outside public');
    let body = await fs.readFile(file);
    if (file.endsWith('index.html')) body = body.toString().replace(SDK_TAG, '/__telegram-mock.js');
    return reply(200, TYPES[path.extname(file)] ?? 'application/octet-stream', body);
  } catch {
    return reply(404, 'text/plain', 'not found');
  }
}).listen(PORT, '0.0.0.0', () => console.log(`http://localhost:${PORT}  (${live ? 'Gemini' : 'پاسخ نمونه'})`));
