// Design checks: the demo tour, navigation wayfinding, one h1 per page, and
// on-camera wording. Uses the same harness as test/app.test.js: the real app on
// a temporary data file. Routes built by other modules (/attention, /help,
// /volunteers/:id/week) are only linked to here, never requested.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Store } from '../../src/store.js';
import { createApp } from '../../src/app.js';
import { createNodeServer } from '../../src/node-server.js';
import { createSparkService } from '../../src/sparks/index.js';
import { buildConfig, ROOT_DIR } from '../../src/config.js';
import { COMMUNITY } from '../../src/community.js';
import { fetchAs } from '../helpers/server.js'; // [v2 accounts] signed in as the coordinator

process.env.TZ = 'America/Indiana/Indianapolis'; // match test/app.test.js

let server;
let base;
let tmpDir;
let store;
// [v2 accounts] Every request is signed in as the coordinator (admin) unless it
// carries its own session cookie. Signed out, a visitor sees only the public site.
const fetch = fetchAs(() => store);

before(async () => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'porchlight-design-test-'));
  store = new Store(path.join(tmpDir, 'db.json'));
  store.open();
  const sparks = createSparkService(buildConfig({}), { effective: 'mock', reason: 'test', warning: null });
  server = createNodeServer({ handle: createApp({ store, sparks }), publicDir: path.join(ROOT_DIR, 'public') });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
  server.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

const get = (p, headers = {}) => fetch(base + p, { headers });
const page = async (p, headers) => {
  const res = await get(p, headers);
  assert.equal(res.status, 200, p);
  return res.text();
};
const mainOf = (body) => body.slice(body.indexOf('<main'), body.indexOf('</main>'));

// Pages this module's tests may request (all served by src/app.js or extra.js).
const PAGES = [
  '/', '/admin', '/tour', '/dashboard', '/admin/seniors', '/admin/seniors/new', '/seniors/s-harold', '/seniors/s-harold/edit',
  '/admin/volunteers', '/admin/volunteers/new', '/volunteers/v-ethan', '/volunteers/v-ethan/edit',
  '/admin/match', '/admin/match?seniorId=s-eugene', '/admin/match?seniorId=s-harold', '/contacts', '/about-ai', '/admin/demo/reset',
];

test('the demo tour renders its 11 stops in four sections, each with a way in', async () => {
  const body = await page('/tour');
  assert.match(body, /<h1>The 2-minute demo tour<\/h1>/);
  const main = mainOf(body);
  // Four sections, each with its own heading and a numbered list that carries on counting.
  const sections = [...main.matchAll(/<section class="tour-section" aria-labelledby="tour-([a-z]+)">\s*<h2 id="tour-\1">/g)].map((m) => m[1]);
  assert.deepEqual(sections, ['story', 'languages', 'coordinator', 'everyone']);
  assert.deepEqual([...main.matchAll(/<ol class="tour-steps" role="list" start="(\d+)">/g)].map((m) => m[1]), ['1', '5', '7', '11']);
  // The coordinator is signed in here, so the coordinator stops are plain
  // links (the last one is the reset) and nobody is told to sign in first.
  const links = [...main.matchAll(/<a class="button[^"]*" href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
  assert.deepEqual(links, [
    '/admin/dashboard',
    '/admin/attention',
    '/admin/match?seniorId=s-eugene',
    '/admin/demo/reset',
    '/help',
  ]);
  assert.doesNotMatch(main, /These stops need the coordinator sign-in/);
  // The first six stops are one-click demo people, each landing on its own page.
  const demos = [...main.matchAll(/<input type="hidden" name="as" value="([^"]+)">\s*<input type="hidden" name="next" value="([^"]+)">/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(demos, [
    ['family', '/dashboard'],
    ['volunteer', '/seniors/s-harold#sparks'],
    ['volunteer', '/volunteers/v-ethan/week'],
    ['senior', '/seniors/s-harold#ask'],
    ['senior-ar', '/messages/m-samira-jordan'],
    ['volunteer-translate', '/seniors/s-samira#sparks'],
  ]);
  assert.equal((main.match(/action="\/sign-in\/demo"/g) || []).length, 6);
  assert.doesNotMatch(main, /name="as" value="(admin|coordinator)"/);
  // Numbered steps, each with one "what to notice" sentence.
  assert.deepEqual([...main.matchAll(/<h3>Step (\d+): /g)].map((m) => Number(m[1])), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.equal((main.match(/What to notice:/g) || []).length, 11);
  // A no-JS A++ button that comes back to the tour.
  assert.match(main, /action="\/prefs\/text-size"/);
  assert.match(main, /name="back" value="\/tour"/);
  assert.match(main, /name="size" value="xlarge"/);
});

// [v2] The coordinator home moved from / to /admin (the public home is in site.test.js).
const ADMIN = { cookie: 'viewer=coordinator' };

test('the coordinator home explains the loop and offers the tour', async () => {
  const body = await page('/admin');
  const main = mainOf(body);
  assert.match(main, /href="\/tour"[^>]*>Take the 2-minute demo tour/);
  for (const step of ['Match', 'Connect', 'Spark', 'Watch']) assert.match(main, new RegExp(`</span> ${step}</h3>`));
  // The line above the heading comes from the community profile.
  assert.match(main, new RegExp(`Built for Indiana communities, starting in ${COMMUNITY.town}, ${COMMUNITY.county}`));
  // The "Needs attention today" panel links to the queue.
  assert.match(main, /href="\/admin\/attention"/);
  // Work comes first: today's heading, the street, the counts, who needs
  // attention, then the loop, and the demo tools last.
  assert.match(main, /<h1 id="today-heading">Today<\/h1>/);
  const order = ['id="today-heading"', '<section class="street"', '<section class="summary-tiles"', 'id="attention-heading"', 'id="loop-heading"', 'id="demo-heading"']
    .map((mark) => main.indexOf(mark));
  assert.ok(order.every((at) => at >= 0), 'every part of the home page is there');
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  const demo = main.slice(main.indexOf('id="demo-heading"'));
  assert.match(demo, /^id="demo-heading">Showing the demo<\/h2>/);
  assert.match(demo, /href="\/tour"/);
  assert.match(demo, /<a class="button button-secondary" href="\/admin\/demo\/reset">Reset the demo data<\/a>/);
  // The old welcome copy and the "Who are you?" cards are gone.
  assert.doesNotMatch(main, /Who are you\?|Why it matters/);
});

test('the nav marks the current page with aria-current and includes the new sections', async () => {
  const cases = [
    ['/admin', '/admin'],
    ['/admin/seniors', '/admin/seniors'],
    ['/seniors/s-harold', '/admin/seniors'],
    ['/volunteers/v-ethan', '/admin/volunteers'],
    ['/admin/match?seniorId=s-eugene', '/admin/match'],
    ['/contacts', '/contacts'],
    ['/admin/dashboard', '/admin/dashboard'],
  ];
  for (const [url, current] of cases) {
    const body = await page(url, ADMIN);
    const nav = body.slice(body.indexOf('<nav class="site-nav"'), body.indexOf('</nav>'));
    const marked = [...nav.matchAll(/<a href="([^"]+)" aria-current="page">/g)].map((m) => m[1]);
    assert.deepEqual(marked, [current], `${url} marks ${current}`);
    assert.match(nav, /<a href="\/admin\/attention"[^>]*>Needs attention<\/a>/);
    assert.match(nav, /<a href="\/help"[^>]*>Get help<\/a>/);
  }
});

test('every page has exactly one h1, normal and A++ text', async () => {
  for (const cookie of ['', 'textsize=xlarge']) {
    for (const p of PAGES) {
      const body = await page(p, cookie ? { cookie } : {});
      assert.equal((body.match(/<h1[\s>]/g) || []).length, 1, `${p} has exactly one h1`);
    }
  }
});

test('flagged numbers say exactly what they count', async () => {
  const dash = await page('/dashboard');
  assert.doesNotMatch(dash, /seniors? flagged/);
  assert.match(dash, /2 seniors need attention: 1 at isolation risk, 1 waiting for a companion\./);
  assert.match(dash, /1<\/p><p class="tile-label"><span aria-hidden="true">⚠<\/span> senior at isolation risk/);

  const home = await page('/admin');
  assert.doesNotMatch(home, /seniors? flagged/);
  assert.match(home, /seniors need attention<\/p>\s*<p class="tile-detail">1 at isolation risk, 1 waiting for a companion<\/p>/);
});

test('sub-pages have a "Back to" link, and volunteers link to their week', async () => {
  const backs = {
    '/seniors/s-harold': '/admin/seniors',
    '/admin/seniors/new': '/admin/seniors',
    '/seniors/s-harold/edit': '/seniors/s-harold',
    '/volunteers/v-ethan': '/admin/volunteers',
    '/admin/volunteers/new': '/admin/volunteers',
    '/volunteers/v-ethan/edit': '/volunteers/v-ethan',
    '/admin/match?seniorId=s-eugene': '/admin/match',
    '/about-ai': '/',
    '/tour': '/',
  };
  for (const [url, parent] of Object.entries(backs)) {
    const body = await page(url);
    assert.match(body, new RegExp(`<p class="back-link"><a href="${parent.replace(/\//g, '\\/')}"><span aria-hidden="true">←</span> Back to `), url);
  }
  const ethan = await page('/volunteers/v-ethan');
  assert.match(ethan, /href="\/volunteers\/v-ethan\/week"/);
});

test('feedback banners pair an icon and a word with the color', async () => {
  const res = await get('/dashboard?msg=reset');
  const body = await res.text();
  assert.match(body, /class="banner banner-success flash flash-success" role="status"/);
  assert.match(body, /<span class="banner-icon" aria-hidden="true">✓<\/span>/);
  assert.match(body, /<strong class="banner-word">Done:<\/strong> Demo data reset/);
  // The success message names the next step.
  assert.match(body, /<a href="\/tour">Continue the 2-minute demo tour/);

  const warn = await (await get('/contacts?msg=scheduled&warn=outside_hours')).text();
  assert.match(warn, /banner banner-warning flash flash-warning/);
  assert.doesNotMatch(warn, /Heads up:<\/strong> Heads up/);

  const missing = await get('/seniors/nobody');
  assert.equal(missing.status, 404);
  assert.match(await missing.text(), /class="banner banner-error" role="alert"/);
});

test('the scrolling data table is a labeled, focusable region, and the footer note is there', async () => {
  const body = await page('/contacts');
  assert.match(body, /<div class="table-wrap" role="region" aria-labelledby="recent-heading" tabindex="0">/);
  assert.match(body, /A student prototype for Nextech CSforGood 2026\. Everyone in the demo is fictional\./);
});

test('the stylesheet keeps the design rules: press feedback, reduced motion, contrast, print', async () => {
  const css = await (await get('/styles.css')).text();
  assert.match(css, /\.button:active \{[^}]*transform: scale\(0\.98\)/);
  assert.match(css, /--press: 100ms/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /@media \(prefers-contrast: more\)/);
  assert.match(css, /@media \(forced-colors: active\)/);
  assert.match(css, /@media print/);
  // Motion is a spring that settles without a bounce, with a plain curve for older browsers.
  assert.match(css, /--spring-curve: linear\(0, [^;]+, 1\);/);
  assert.match(css, /--spring: \d+ms var\(--spring-curve\);/);
  assert.match(css, /--ease-out: cubic-bezier\(/);
  // One see-through layer: only the riding nav bar blurs what is behind it
  // (test/accessibility/contrast.test.js checks its colors and fallbacks).
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [, selector, rule] of plain.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (/backdrop-filter|blur\(/.test(rule)) assert.equal(selector.trim(), 'html.nav-stuck .site-header > .site-nav');
  }
  assert.match(plain, /html\.nav-stuck \.site-header > \.site-nav \{[^}]*backdrop-filter: [^;]*blur\(/);
  // No text smaller than 1rem: every rem/em font-size is at least 1 (or the small "aka" em tweak).
  const tooSmall = [...css.matchAll(/font-size:\s*(0?\.\d+)rem/g)].map((m) => m[0]);
  assert.deepEqual(tooSmall, []);
});
