// Public release gate: run with Node 22+ after deployment.
// node tests/public-release-smoke.mjs https://ovacare-ai-bd.vercel.app
// No login, bypass headers, API keys, real health records, or database writes.
import assert from 'node:assert/strict';

const origin = new URL(process.argv[2] || 'https://ovacare-ai-bd.vercel.app');
assert.ok(['https:', 'http:'].includes(origin.protocol), 'HTTP(S) URL required');
assert.ok(!origin.username && !origin.password, 'Do not put credentials in the URL');
const base = origin.origin;
const results = [];

async function get(path) {
  let url = new URL(path, base);
  for (let hop = 0; hop <= 5; hop++) {
    assert.equal(url.origin, base, 'Unexpected cross-origin redirect: ' + url.origin);
    const response = await fetch(url, {
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
      headers: { 'Cache-Control': 'no-cache' },
    });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const target = response.headers.get('location');
      assert.ok(target, 'Redirect missing Location: ' + path);
      await response.body?.cancel();
      url = new URL(target, url);
      continue;
    }
    const body = await response.text();
    assert.equal(response.status, 200, path + ': expected public HTTP 200; got ' + response.status);
    assert.ok(body.trim(), path + ': empty response');
    return { body, type: response.headers.get('content-type') || '', url };
  }
  throw new Error('Too many redirects: ' + path);
}

async function check(label, test) {
  try {
    await test();
    results.push({ label, ok: true });
    console.log('PASS ' + label);
  } catch (error) {
    results.push({ label, ok: false });
    console.error('FAIL ' + label + ': ' + error.message);
  }
}

function requireScript(response, path) {
  assert.match(response.type, /javascript|ecmascript/i, path + ': unexpected content type');
  assert.doesNotMatch(response.body.slice(0, 300), /<!doctype html|<html/i, path + ': HTML fallback instead of JavaScript');
}

await check('Public landing page exposes integrated app', async () => {
  const page = await get('/');
  assert.match(page.body, /OvaCare/i);
  assert.ok(/live\.html|live\.js/i.test(page.body) || page.url.pathname === '/live.html',
    'Landing page does not expose integrated application');
});

await check('Judge demo is accessible without Vercel login', async () => {
  const page = await get('/live.html?demo=1');
  assert.match(page.type, /text\/html/i);
  assert.match(page.body, /OvaCare/i);
  assert.match(page.body, /live-content/);
  assert.match(page.body, /live\.js/);
  assert.match(page.body, /live\.css/);
});

for (const path of ['/live.js', '/live-install.js', '/live-sw.js', '/core/safety-core.js',
  '/core/cycle-intelligence.js', '/core/knowledge.js']) {
  await check('Public asset ' + path, async () => requireScript(await get(path), path));
}

for (const path of ['/styles.css', '/live.css']) {
  await check('Stylesheet ' + path, async () => {
    const page = await get(path);
    assert.match(page.type, /text\/css/i);
  });
}

await check('Installable app manifest', async () => {
  const page = await get('/live.webmanifest');
  const manifest = JSON.parse(page.body);
  assert.ok(manifest.name || manifest.short_name, 'Manifest lacks an app name');
  assert.ok(manifest.start_url, 'Manifest lacks a start URL');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length, 'Manifest lacks icons');
});

const failed = results.filter(r => !r.ok).length;
console.log((results.length - failed) + '/' + results.length + ' public HTTP checks passed');
if (failed) process.exitCode = 1;
// A pass does not establish AI safety, private account behavior, or browser interactivity.
// Also run live safety tests and a real incognito/mobile demo before the competition.
