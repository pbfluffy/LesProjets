import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WORDS, translate } from '../lang.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const known = (texts, where) => assert.deepEqual([...new Set(texts)].filter((t) => !Object.hasOwn(WORDS, t)), [], `no translation for these texts in ${where}`);
const unquote = (s) => s.slice(1, -1).replace(/\\(.)/g, '$1');

test('every text in index.html is translated', () => {
  const body = read('index.html').split('<body>')[1].replace(/<script[\s\S]*?<\/script>/g, '');
  const texts = body.split(/<[^>]*>/).map((t) => t.trim()).filter((t) => /[a-z]/i.test(t));
  const attrs = [...body.matchAll(/(?:aria-label|title)="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(texts.length > 50);
  known([...texts, ...attrs].filter((t) => !['Growing up', 'EN', 'TH', 'FR', '?'].includes(t)), 'index.html');
});

test('every text in app.js and calc.js is translated', () => {
  const app = read('app.js');
  const calls = [...app.matchAll(/\b(?:tx|msg|gate|say)\(\s*('(?:[^'\\\n]|\\.)+'|"(?:[^"\\\n]|\\.)+")/g)].map((m) => unquote(m[1]));
  assert.ok(calls.length > 80);
  known(calls, 'app.js');
  known([...app.match(/const COLS = \[([\s\S]*?)\n\];/)[1].matchAll(/\['\w+', '([^']+)'/g)].map((m) => m[1]), 'COLS');
  known([...read('calc.js').matchAll(/error: '([^']+)'/g)].map((m) => m[1]), 'calc.js');
});

test('translations are complete and keep their placeholders', () => {
  const slots = (s) => (s.match(/\{\d\}/g) || []).sort().join();
  for (const [en, words] of Object.entries(WORDS)) {
    assert.equal(words.length, 2, en);
    for (const w of words) { assert.ok(w.trim(), en); assert.equal(slots(w), slots(en), en); }
  }
  assert.equal(translate('th', 'Edit {0}', 2026), 'แก้ไข 2026');
  assert.equal(translate('fr', 'Sign-in failed: {0}', 'x'), 'Échec de la connexion\u00a0: x');
  assert.equal(translate('en', 'Edit {0}', 2026), 'Edit 2026');
});
