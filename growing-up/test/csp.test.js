// The page's Content-Security-Policy names its one inline script by hash; a changed script would silently not run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(/\r\n/g, '\n'); // as browsers read it
const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];

test('the inline script is allowed by its hash', () => {
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.equal(inline.length, 1);
  assert.ok(csp.includes(`'sha256-${createHash('sha256').update(inline[0]).digest('base64')}'`),
    `put this in the policy: sha256-${createHash('sha256').update(inline[0]).digest('base64')}`);
});

test('no open script permission and no inline handlers', () => {
  const scripts = csp.match(/script-src ([^;]+)/)[1];
  assert.ok(!/unsafe-|\*|https:(\s|$)/.test(scripts), scripts);
  assert.ok(!/<[^>]+\son[a-z]+\s*=/i.test(html.replace(/<(script|style)>[\s\S]*?<\/\1>/g, '')));
});

test('the site’s address is still sent along', () => {
  // The Firebase key only answers requests from pumbafluffycorgi.com: with "no-referrer" nobody could sign in.
  assert.ok(!/name="referrer"/.test(html));
});
