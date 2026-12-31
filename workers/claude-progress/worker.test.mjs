// node --test workers/claude-progress/worker.test.mjs   (made-up data; no network)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const worker = (await import('data:text/javascript;base64,' + readFileSync(new URL('./worker.js', import.meta.url)).toString('base64'))).default;
const wait = () => new Promise((r) => setTimeout(r, 5));
const setup = (start = {}) => {
  const m = new Map(Object.entries(start).map(([k, v]) => [k, JSON.stringify(v)]));
  const env = { PROGRESS_KEY: 'test-key', PROGRESS: {
    get: async (k) => { const v = m.get(k); await wait(); return v ? JSON.parse(v) : null; },
    put: async (k, v) => { await wait(); m.set(k, v); } } };
  const put = (path, body, key = 'test-key') => worker.fetch(new Request('https://x.test' + path, { method: 'PUT', headers: { Authorization: 'Bearer ' + key }, body: JSON.stringify(body) }), env);
  const get = async () => (await worker.fetch(new Request('https://x.test/'), env)).json();
  const status = () => worker.fetch(new Request('https://x.test/studio/status'), env);
  return { put, get, status };
};
const old = { at: 'A', job: { title: 'Old job', state: 'working' }, tasks: [{ name: 'a', label: 'a', pct: 10 }], codex: { weekly: 5 }, todo: { at: 'B', items: [] } };
const done = { job: { title: 'Job', state: 'done' }, tasks: [{ name: 'a', pct: 100 }] };

test('updates sent at the same moment all stay', async () => {
  const { put, get } = setup({ state: old });
  await Promise.all([put('/tasks', done), put('/todo', { items: [{ who: 'you', text: 'x' }] }), put('/codex', { weekly: 7 })]);
  const s = await get();
  assert.deepEqual([s.job.state, s.tasks[0].pct, s.todo.items.length, s.codex.weekly], ['done', 100, 1, 7]);
});
test('data saved the old way still shows, also after one new update', async () => {
  const { put, get } = setup({ state: old });
  assert.deepEqual(await get(), old);
  await put('/tasks', done);
  const s = await get();
  assert.deepEqual([s.job.state, s.codex, s.todo], ['done', old.codex, old.todo]);
});
test('empty storage', async () => assert.deepEqual(await setup().get(), { at: null, job: null, tasks: [], codex: null }));
test('refuses a wrong or missing key, other paths and bad data', async () => {
  const { put, get } = setup({ state: old });
  const codes = [];
  for (const a of [['/tasks', done, 'wrong-ke'], ['/tasks', done, ''], ['/state', {}], ['/', {}], ['/tasks', {}], ['/todo', {}], ['/codex', null]]) codes.push((await put(...a)).status);
  assert.deepEqual(codes, [403, 403, 404, 404, 400, 400, 400]);
  assert.deepEqual(await get(), old);
});
test('the office page only learns whether someone is working', async () => {
  const at = (min) => new Date(Date.now() - min * 60e3).toISOString();
  const ask = async (start) => { const r = await setup(start).status(); return r.json(); };
  const t = (state, min) => ({ tasks: { at: at(min), job: { title: 'Secret name', state }, tasks: [] } });
  assert.deepEqual(await ask(t('working', 5)), { working: true });
  for (const s of [t('working', 60), t('waiting', 1), t('done', 1), {}]) assert.deepEqual(await ask(s), { working: false });
});
