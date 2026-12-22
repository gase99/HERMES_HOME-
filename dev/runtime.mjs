// اجرای محلی ماژول‌های tgcloud/ برای تست و پیش‌نمایش؛ روی پلتفرم منتشر نمی‌شود.
// هر ماژول در یک context خام V8 اجرا می‌شود، پس مثل پلتفرم خبری از URL،
// setTimeout، process و AbortController نیست. sdk شبیه‌سازی شده، طبق docs/tgcloud-sdk.md.
import vm from 'node:vm';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'tgcloud');

export class EndpointError extends Error {
  constructor(description, parameters) {
    if (typeof description !== 'string') throw new TypeError('description must be a string');
    super(description);
    this.description = description;
    this.parameters = parameters ?? {};
  }
}

function createStore() {
  const map = new Map();
  const json = (v) => {
    if (v == null) throw new TypeError('null can not be stored');
    return JSON.stringify(v);
  };
  const checkKey = (k) => {
    if (typeof k !== 'string') throw new TypeError('key must be a string');
    if (!/^[A-Za-z0-9_\-.:/]{1,128}$/.test(k)) throw Object.assign(new Error('bad key'), { type: 'INVALID_REQUEST' });
  };
  const read = (k) => {
    checkKey(k);
    const e = map.get(k);
    if (!e || (e.until && e.until <= Date.now())) return null;
    return JSON.parse(e.v);
  };
  const until = (ttl) => (ttl ? Date.now() + ttl * 1000 : 0);
  return {
    map,
    async get(k) { return read(k); },
    async getMany(ks) { return ks.map(read); },
    async set(k, v, o = {}) { checkKey(k); map.set(k, { v: json(v), until: until(o.ttl) }); return true; },
    async delete(k) { checkKey(k); return map.delete(k); },
    async incr(k, d = 1, o = {}) {
      const cur = read(k);
      const n = (cur ?? 0) + d;
      map.set(k, { v: json(n), until: cur === null ? until(o.ttl) : map.get(k).until });
      return n;
    },
  };
}

export async function createRuntime({ fetch, api = {}, log = () => {} }) {
  const kv = createStore();
  const cache = createStore();
  const console = Object.fromEntries(
    ['log', 'debug', 'info', 'warn', 'error'].map((l) => [l, (...a) => log(l, ...a)]),
  );
  const context = vm.createContext({ console });
  const sdk = { EndpointError, api, cache, fetch, kv };
  const modules = new Map();

  function load(file) {
    if (!modules.has(file)) {
      modules.set(file, fs.readFile(file, 'utf8')
        .then((src) => new vm.SourceTextModule(src, { context, identifier: file })));
    }
    return modules.get(file);
  }
  const sdkModule = new vm.SyntheticModule(Object.keys(sdk), function () {
    for (const [k, v] of Object.entries(sdk)) this.setExport(k, v);
  }, { context, identifier: 'sdk' });

  async function link(spec, from) {
    if (spec === 'sdk') return sdkModule;
    if (!spec.startsWith('.') || !spec.endsWith('.js')) throw new Error(`import not allowed: ${spec}`);
    const file = path.resolve(path.dirname(from.identifier), spec);
    if (!file.startsWith(ROOT + path.sep)) throw new Error(`outside tgcloud/: ${spec}`);
    return load(file);
  }

  async function module(name) {
    const m = await load(path.join(ROOT, `${name}.js`));
    if (m.status === 'unlinked') await m.link(link);
    if (m.status === 'linked') await m.evaluate();
    return m.namespace;
  }

  return {
    kv,
    cache,
    module,
    async run(name, input, ctx) {
      const plain = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
      const ns = await module(name);
      return plain(await ns.default(plain(input), plain(ctx ?? {})));
    },
  };
}
