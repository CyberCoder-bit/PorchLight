// End-to-end HTTP test: runs the real app on a temporary data file and walks
// through the whole demo loop (match, schedule, complete, sparks, dashboard).

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Store } from '../src/store.js';
import { createApp } from '../src/app.js';
import { createNodeServer } from '../src/node-server.js';
import { createSparkService } from '../src/sparks/index.js';
import { buildConfig, ROOT_DIR } from '../src/config.js';
import { fetchAs } from './helpers/server.js'; // [v2 accounts] signed in as the coordinator

process.env.TZ = 'America/Indiana/Indianapolis'; // test dates use the app's Carmel clock (src/tz.js)

let server;
let base;
let store;
// [v2 accounts] Every request is signed in as the coordinator (admin) unless it
// carries its own session cookie. Signed out, a visitor sees only the public site.
const fetch = fetchAs(() => store);
let tmpDir;

before(async () => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'porchlight-test-'));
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

const get = (p) => fetch(base + p);
// Like a browser form: an array value becomes a repeated field (checkbox groups).
const encode = (data) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(data)) {
    for (const v of Array.isArray(value) ? value : [value]) params.append(key, v);
  }
  return params.toString();
};
const post = (p, data) =>
  fetch(base + p, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: encode(data),
  });
const localDate = (offsetDays) => {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

test('first run creates the data file with demo data', () => {
  assert.ok(fs.existsSync(store.filePath));
  const saved = JSON.parse(fs.readFileSync(store.filePath, 'utf8'));
  assert.equal(saved.seniors.length, 12); // [v2 accounts] the story's 4, plus 8 who are all Connected
  assert.equal(saved.volunteers.length, 10);
});

test('every page loads', async () => {
  const pages = [
    '/', '/admin/seniors', '/admin/seniors/new', '/seniors/s-dorothy', '/seniors/s-dorothy/edit',
    '/admin/volunteers', '/admin/volunteers/new', '/volunteers/v-maya', '/volunteers/v-maya/edit',
    '/admin/match', '/admin/match?seniorId=s-eugene', '/contacts', '/dashboard', '/about-ai', '/admin/demo/reset',
  ];
  for (const p of pages) {
    const res = await get(p);
    assert.equal(res.status, 200, p);
    const body = await res.text();
    assert.match(body, /<html lang="en"/, p);
    assert.match(body, /<a class="skip-link" href="#main">/, p);
    assert.equal((body.match(/<h1[\s>]/g) || []).length, 1, `${p} has exactly one h1`);
  }
  assert.equal((await get('/does-not-exist')).status, 404);
  assert.equal((await get('/seniors/nobody')).status, 404);
});

test('static files are served, and path traversal is blocked', async () => {
  assert.equal((await get('/styles.css')).status, 200);
  assert.equal((await get('/%2e%2e/package.json')).status, 404);
});

// The status a senior's dashboard card is drawn with. Each card carries the
// senior's id, and its porch light matches the status.
function cardStatus(html, seniorId) {
  const m = new RegExp(`<li class="card dash-card dash-(\\w+)" id="senior-${seniorId}">\\s*<div class="dash-head">\\s*<div class="dash-who"><svg class="porch-mark pm-(\\w+)"`).exec(html);
  assert.ok(m, `the dashboard has a card for ${seniorId}`);
  assert.equal(m[2], { ok: 'on', due_soon: 'low', at_risk: 'off', needs_match: 'none' }[m[1]], `${seniorId}: the porch light matches the status`);
  return m[1];
}

test('dashboard shows the seeded isolation-risk story', async () => {
  const html = await (await get('/dashboard')).text();
  const order = [...html.matchAll(/class="card dash-card dash-(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(order.slice(0, 4), ['at_risk', 'needs_match', 'due_soon', 'ok']);
  assert.ok(order.slice(3).every((s) => s === 'ok'), 'everyone after Rosa is Connected'); // [v2 accounts] more Connected seniors
  assert.match(html, /Contact dropping/);
});

test('full loop: match Eugene, schedule, complete, sparks, dashboard updates', async () => {
  // Matching page ranks Sam first
  const matchPage = await (await get('/admin/match?seniorId=s-eugene')).text();
  assert.ok(matchPage.indexOf('Sam Rivera') < matchPage.indexOf('Maya Patel'));
  assert.match(matchPage, /At capacity/);
  assert.match(matchPage, /No overlapping availability/);

  // Confirm the match (Post/Redirect/Get)
  let res = await post('/admin/matches', { seniorId: 's-eugene', volunteerId: 'v-sam' });
  assert.equal(res.status, 303);
  assert.equal(res.headers.get('location'), '/seniors/s-eugene?msg=matched');
  const match = store.activeMatchForSenior('s-eugene');
  assert.equal(match.volunteerId, 'v-sam');

  // Newly matched, no call yet -> "Check in soon"
  const pending = await (await get('/dashboard')).text();
  assert.equal(cardStatus(pending, 's-eugene'), 'due_soon');
  assert.match(pending, /Newly matched! Schedule the first call soon\./);

  // Can't double-match
  res = await post('/admin/matches', { seniorId: 's-eugene', volunteerId: 'v-maya' });
  assert.equal(res.status, 409);

  // Schedule a call for tomorrow afternoon
  res = await post('/contacts', { matchId: match.id, action: 'schedule', type: 'phone', date: localDate(1), time: '15:00', notes: 'First call!' });
  assert.equal(res.status, 303);
  const scheduled = store.contacts.find((c) => c.seniorId === 's-eugene' && c.status === 'scheduled');
  assert.ok(scheduled.createdAt, 'recorded with a timestamp');

  // It can't be marked done before its day (a Thursday visit can't be logged on Tuesday)
  res = await post(`/contacts/${scheduled.id}/complete`, {});
  assert.equal(res.status, 409);
  assert.match(await res.text(), /You can mark it done on that day/);
  assert.equal(store.contacts.find((c) => c.id === scheduled.id).status, 'scheduled');

  // Its time comes (pretend the call was an hour ago), then mark it completed
  scheduled.scheduledFor = new Date(Date.now() - 3600000).toISOString();
  store.save();
  res = await post(`/contacts/${scheduled.id}/complete`, {});
  assert.equal(res.status, 303);
  assert.equal(store.contacts.find((c) => c.id === scheduled.id).status, 'completed');

  // Log a past visit too
  res = await post('/contacts', { matchId: match.id, action: 'log', type: 'phone', date: localDate(-1), time: '14:00', durationMinutes: '30' });
  assert.equal(res.status, 303);

  // Eugene is now "Connected" on the dashboard
  const dash = await (await get('/dashboard')).text();
  assert.equal(cardStatus(dash, 's-eugene'), 'ok');

  // Conversation sparks: generate, then ask for different ones
  res = await post('/seniors/s-eugene/sparks', { variant: '0' });
  assert.equal(res.status, 303);
  assert.equal(res.headers.get('location'), '/seniors/s-eugene?msg=sparks#sparks');
  const first = store.latestSparkSet('s-eugene');
  assert.equal(first.sparks.length, 3);
  assert.equal(first.mode, 'mock');
  const profile = await (await get('/seniors/s-eugene')).text();
  assert.match(profile, /Conversation sparks for Gene/);
  assert.match(profile, /Show different sparks/);
  await post('/seniors/s-eugene/sparks', { variant: '1' });
  assert.notDeepEqual(store.latestSparkSet('s-eugene').sparks, first.sparks);
});

test('form validation shows an error summary and keeps what was typed', async () => {
  const res = await post('/admin/seniors', { name: '', age: '12', aboutMe: 'Hello' });
  assert.equal(res.status, 200); // the form is shown again (not a redirect)
  const html = await res.text();
  assert.match(html, /id="error-summary"/);
  assert.match(html, /href="#field-name"/);
  assert.match(html, /href="#field-interests"/);
  assert.match(html, /aria-invalid="true"/);
  assert.match(html, />Hello<\/textarea>/);

  const bad = await post('/contacts', { matchId: 'm-dorothy-maya', action: 'schedule', type: 'phone', date: localDate(-2), time: '10:00' });
  assert.equal(bad.status, 200);
  assert.match(await bad.text(), /must be in the future/);
});

test('user input is escaped (no XSS)', async () => {
  const res = await post('/admin/seniors', {
    name: '<img src=x onerror=alert(1)>',
    interests: 'gardening',
    availability: 'mon-morning',
    contactMethod: 'phone',
  });
  assert.equal(res.status, 303);
  const html = await (await get('/admin/seniors')).text();
  assert.doesNotMatch(html, /<img src=x/);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
});

test('changing the alert threshold updates the flags', async () => {
  const invalid = await post('/admin/settings', { riskThresholdDays: '0' });
  assert.equal(invalid.status, 200);
  assert.match(await invalid.text(), /whole number of days from 1 to 60/);
  const res = await post('/admin/settings', { riskThresholdDays: '4' });
  assert.equal(res.status, 303);
  assert.equal(store.settings.riskThresholdDays, 4);
  const html = await (await get('/dashboard')).text();
  assert.equal(cardStatus(html, 's-rosa'), 'at_risk');
});

test('editing a volunteer saves changes', async () => {
  const res = await post('/volunteers/v-linda', {
    name: 'Linda Okafor', affiliation: 'Retired librarian', interests: ['reading', 'travel'],
    availability: ['tue-morning', 'sat-morning'], contactMethods: ['video'], maxSeniors: '2',
  });
  assert.equal(res.status, 303);
  assert.deepEqual(store.volunteer('v-linda').availability, ['tue-morning', 'sat-morning']);
});

test('a missed call can record a reason and return to the page it came from', async () => {
  const match = store.matches.find((m) => m.active);
  let res = await post('/contacts', { matchId: match.id, action: 'schedule', type: 'phone', date: localDate(2), time: '15:00' });
  assert.equal(res.status, 303);
  const pending = () => store.contacts.filter((c) => c.matchId === undefined && c.seniorId === match.seniorId && c.status === 'scheduled').at(-1);

  // Bad reason is rejected and nothing changes
  let call = pending();
  res = await post(`/contacts/${call.id}/missed`, { reason: 'aliens' });
  assert.equal(res.status, 400);
  assert.equal(store.contacts.find((c) => c.id === call.id).status, 'scheduled');

  // A call that hasn't happened yet can't be marked missed
  res = await post(`/contacts/${call.id}/missed`, { reason: 'no_answer', reasonNote: 'Tried twice' });
  assert.equal(res.status, 409);
  assert.match(await res.text(), /hasn(’|&#39;|')t been missed yet/);
  assert.equal(store.contacts.find((c) => c.id === call.id).status, 'scheduled');

  // Valid reason + note once its time has passed, back to a same-site page
  call.scheduledFor = new Date(Date.now() - 3600000).toISOString();
  store.save();
  res = await post(`/contacts/${call.id}/missed`, { reason: 'no_answer', reasonNote: 'Tried twice', back: `/volunteers/${match.volunteerId}` });
  assert.equal(res.status, 303);
  // "No answer" comes back as a warning that says what to do today, not as a plain "missed".
  assert.equal(res.headers.get('location'), `/volunteers/${match.volunteerId}?warn=no_answer`);
  const told = await (await get(res.headers.get('location'))).text();
  assert.match(told, /banner banner-warning flash flash-warning/);
  assert.match(told, /Try calling once more in a little while\. If there is still no answer, tell the coordinator today/);
  const saved = store.contacts.find((c) => c.id === call.id);
  assert.equal(saved.status, 'missed');
  assert.equal(saved.missedReason, 'no_answer');
  assert.equal(saved.missedNote, 'Tried twice');

  // Old form (no reason) still works; off-site back is ignored
  await post('/contacts', { matchId: match.id, action: 'schedule', type: 'phone', date: localDate(3), time: '15:00' });
  call = pending();
  call.scheduledFor = new Date(Date.now() - 3600000).toISOString(); // its time has passed
  store.save();
  res = await post(`/contacts/${call.id}/missed`, { back: '//evil.example' });
  assert.equal(res.headers.get('location'), '/contacts?msg=missed');
  assert.equal(store.contacts.find((c) => c.id === call.id).missedReason, null);
});

test('sparks can return to the page that asked for them', async () => {
  let res = await post('/seniors/s-harold/sparks', { variant: '0', back: '/volunteers/v-ethan/week' });
  assert.equal(res.headers.get('location'), '/volunteers/v-ethan/week?msg=sparks');
  res = await post('/seniors/s-harold/sparks', { variant: '0', back: '//evil.example' });
  assert.equal(res.headers.get('location'), '/seniors/s-harold?msg=sparks#sparks');
});

test('text-size preference is stored in a cookie and rejects off-site redirects', async () => {
  const res = await post('/prefs/text-size', { size: 'xlarge', back: '//evil.example' });
  assert.match(res.headers.get('set-cookie'), /textsize=xlarge/);
  assert.equal(res.headers.get('location'), '/');
  const page = await (await fetch(base + '/', { headers: { cookie: 'textsize=xlarge' } })).text();
  assert.match(page, /class="text-xlarge"/);
});

test('demo reset restores the original data', async () => {
  const res = await post('/admin/demo/reset', {});
  assert.equal(res.status, 303);
  assert.equal(store.seniors.length, 12);
  assert.equal(store.activeMatchForSenior('s-eugene'), null);
  assert.equal(store.settings.riskThresholdDays, 7);
});
