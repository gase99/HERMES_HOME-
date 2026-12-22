import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRuntime } from '../dev/runtime.mjs';
import { AUTO, GROUPS, LIMITS, MODELS, TEAM } from '../public/team.js';

const rt = await createRuntime({ fetch: async () => {} });
const server = { ...(await rt.module('lib/agents')), ...(await rt.module('lib/config')) };
const plain = (v) => JSON.parse(JSON.stringify(v));

test('اعضا، نام‌ها، مدل‌ها و محدودیت‌ها در فرانت و سرور یکی‌اند', () => {
  assert.equal(Object.keys(TEAM).length, 20);
  assert.deepEqual(Object.keys(TEAM).sort(), plain(Object.keys(server.AGENTS)).sort());
  for (const id of Object.keys(TEAM)) assert.equal(TEAM[id].name, server.AGENTS[id].name);
  assert.equal(AUTO.id, server.AUTO);
  assert.deepEqual(MODELS.map((m) => m.id).sort(), plain(Object.keys(server.MODELS)).sort());
  for (const [k, v] of Object.entries(LIMITS)) assert.equal(v, server.LIMITS[k]);
});

test('هر عضو یک بار در گروه‌ها هست و ایموجی و رنگ یکتا دارد', () => {
  assert.deepEqual(GROUPS.flatMap((g) => g.members).sort(), Object.keys(TEAM).sort());
  for (const key of ['name', 'role', 'emoji', 'color', 'busy']) {
    assert.equal(new Set(Object.values(TEAM).map((m) => m[key])).size, 20, key);
  }
});

test('در فرانت‌اند خبری از کلید و آدرس Gemini یا fetch مستقیم نیست', () => {
  for (const f of ['index.html', 'app.js', 'team.js', 'markdown.js']) {
    const src = fs.readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /googleapis|api[-_]?key|AIza|\bfetch\(|XMLHttpRequest|\.innerHTML/i, f);
  }
});
