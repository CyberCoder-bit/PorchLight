// The porch light: PorchLight's mark, drawn lit, dim, dark, or waiting, as a
// picture of how connected a senior is (src/views/porch.js). The picture is
// decoration, so every check here is also a check that the same thing is said
// in words. The real app on a temporary data file, with a fixed clock.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from '../helpers/server.js';
import { LIGHT_FOR_STATUS, lightFor, porchMark, porchScene, porchStreet, doorName, PORCH_DEFS } from '../../src/views/porch.js';
import { STATUS_INFO, dashboardSummary } from '../../src/risk.js';

const NOW = new Date('2026-11-04T12:00:00');
let app;
before(async () => { app = await startApp({ now: () => NOW, prefix: 'porchlight-porch-test-' }); });
after(() => app.close());

const text = async (p, who) => {
  const res = await app.get(p, who ? { as: who } : {});
  assert.equal(res.status, 200, `${p} as ${who || 'a visitor'}`);
  return res.text();
};
const mainOf = (body) => body.slice(body.indexOf('<main'), body.indexOf('</main>'));
const streetOf = (body) => {
  const start = body.indexOf('<section class="street"');
  return start < 0 ? '' : body.slice(start, body.indexOf('</section>', start));
};
// The houses on a street: [{ light, href, name, status, note }].
const houses = (street) =>
  [...street.matchAll(/<li class="street-house sh-(\w+)[^"]*">\s*<a href="([^"]+)">\s*<svg class="porch-mark pm-(\w+)"[^>]*>[\s\S]*?<\/svg>\s*<span class="street-name">([^<]+)<\/span>\s*<span class="street-status">([^<]+)(?:<span class="visually-hidden">([^<]+)<\/span>)?<\/span>(?:\s*<span class="street-note">([^<]+)<\/span>)?/g)]
    .map((m) => ({ light: m[1], href: m[2], mark: m[3], name: m[4], status: m[5], hidden: m[6] || '', note: m[7] || '' }));

test('each status has one light: on, low, off, or none', () => {
  assert.deepEqual({ ...LIGHT_FOR_STATUS }, { ok: 'on', due_soon: 'low', at_risk: 'off', needs_match: 'none' });
  // Every status the app knows has a light, and no two share one.
  assert.deepEqual(Object.keys(LIGHT_FOR_STATUS).sort(), Object.keys(STATUS_INFO).sort());
  assert.equal(new Set(Object.values(LIGHT_FOR_STATUS)).size, 4);
  for (const [status, light] of Object.entries(LIGHT_FOR_STATUS)) assert.equal(lightFor(status), light);
  // A status nobody has heard of is never drawn as "fine".
  assert.equal(lightFor('something-new'), 'off');
  assert.equal(lightFor(undefined), 'off');
  assert.ok(Object.isFrozen(LIGHT_FOR_STATUS));
});

test('the mark and the scene are decoration: aria-hidden, not focusable, with a class for each light', () => {
  for (const light of ['on', 'low', 'off', 'none']) {
    const mark = String(porchMark(light));
    assert.match(mark, new RegExp(`^<svg class="porch-mark pm-${light}" viewBox="0 0 48 48" width="48" height="48" aria-hidden="true" focusable="false">`));
    assert.doesNotMatch(mark, /<title|<text|aria-label/);
    const scene = String(porchScene(light));
    assert.match(scene, new RegExp(`^<svg class="porch-scene ps-${light}" viewBox="0 0 320 240" aria-hidden="true" focusable="false">`));
    assert.doesNotMatch(scene, /<title|<text|aria-label/);
  }
  // The four pictures are told apart by shape too: each has the door, the lamp, and the plus to show or hide.
  for (const part of ['pm-roof', 'pm-door', 'pm-glow', 'pm-core', 'pm-plus', 'pm-step', 'pm-halo']) assert.ok(String(porchMark('on')).includes(`class="${part}"`), part);
  assert.match(String(porchMark('on', { className: 'pm-large' })), /class="porch-mark pm-on pm-large"/);
  assert.match(String(PORCH_DEFS), /^<svg class="porch-defs" width="0" height="0" aria-hidden="true" focusable="false">/);
  // Only an id we made ourselves becomes a CSS name on the mark.
  assert.equal(doorName('s-harold'), 'door-s-harold');
  assert.equal(doorName('s-1a2b3c4d'), 'door-s-1a2b3c4d');
  for (const odd of ['', 's harold', 'x;color:red', '"><script>', '9lives']) assert.equal(doorName(odd), '', odd);
  assert.match(String(porchMark('on', { transitionName: doorName('s-harold') })), /style="view-transition-name: door-s-harold"/);
});

test('every inline svg on every page is aria-hidden, for each kind of person', async () => {
  const pages = {
    '': ['/', '/how-it-works', '/for-seniors', '/for-families', '/safety', '/roadmap', '/about-ai', '/tour', '/sign-in', '/help'],
    admin: ['/admin', '/admin/dashboard', '/admin/attention', '/admin/seniors', '/seniors/s-harold', '/seniors/s-eugene', '/admin/match?seniorId=s-eugene', '/volunteers/v-ethan', '/volunteers/v-ethan/week', '/contacts', '/tour'],
    'volunteer:v-ethan': ['/volunteers/v-ethan/week', '/volunteers/v-ethan', '/seniors/s-harold', '/contacts'],
    'family:s-harold': ['/dashboard', '/seniors/s-harold', '/seniors/s-harold/summary'],
    'senior:s-harold': ['/seniors/s-harold', '/account'],
    'senior:s-eugene': ['/seniors/s-eugene'],
  };
  let marks = 0;
  for (const [who, list] of Object.entries(pages)) {
    for (const p of list) {
      const body = await text(p, who);
      const svgs = body.match(/<svg\b[^>]*>/g) || [];
      assert.ok(svgs.length > 0, `${p} has the logo`);
      for (const svg of svgs) {
        // The weekly chart is the one picture that carries data: it is an image with a title.
        if (/role="img"/.test(svg)) {
          assert.match(svg, /aria-labelledby="chart-[\w-]+-title"/, `${p}: ${svg}`);
          continue;
        }
        assert.match(svg, /\baria-hidden="true"/, `${p} as ${who || 'a visitor'}: ${svg}`);
        assert.match(svg, /focusable="false"/, svg);
      }
      // Every porch light, small or large, is decoration.
      for (const svg of body.match(/<svg class="porch-[^>]*>/g) || []) assert.match(svg, /aria-hidden="true" focusable="false"/, `${p}: ${svg}`);
      marks += (body.match(/<svg class="porch-(mark|scene)/g) || []).length;
      // The glow that every lit porch uses is drawn once per page.
      assert.equal((body.match(/id="porch-glow"/g) || []).length, 1, `${p}: one glow gradient`);
    }
  }
  assert.ok(marks > 40, `porch lights were drawn on these pages (${marks})`);
});

test('the street lists every senior, each with their status in words', async () => {
  const dash = await text('/admin/dashboard', 'admin');
  const street = streetOf(dash);
  assert.match(street, /^<section class="street" aria-labelledby="street-heading">/);
  assert.match(street, /<h2 id="street-heading">Porch lights on: 10 of 12<\/h2>/);
  assert.match(street, /A light is on when a senior has had a call or visit lately\. It burns low when the next one is due, and it goes dark when too many days pass\./);
  assert.match(street, /<ol class="street-row" role="list">/);

  const row = houses(street);
  const summary = dashboardSummary(app.store, NOW);
  assert.equal(row.length, app.store.seniors.length, 'one porch for each senior');
  assert.equal((street.match(/<li class="street-house/g) || []).length, row.length, 'every porch has a name and a status in text');
  // The same people in the same order as the cards below, most urgent first.
  assert.deepEqual(row.map((h) => h.href), summary.map((a) => `#senior-${a.senior.id}`));
  for (const [i, a] of summary.entries()) {
    const house = row[i];
    const first = a.senior.preferredName || a.senior.name.split(' ')[0];
    assert.equal(house.name, first);
    assert.equal(house.status, STATUS_INFO[a.status].label, `${first}: the status is written out`);
    assert.equal(house.light, LIGHT_FOR_STATUS[a.status], `${first}: the porch matches the status`);
    assert.equal(house.mark, house.light, `${first}: the picture matches the class on the house`);
    // Each porch jumps to that senior's card on the same page.
    assert.ok(dash.includes(`<li class="card dash-card dash-${a.status}" id="senior-${a.senior.id}">`), `a card with id senior-${a.senior.id}`);
  }
  // The demo story: Hal's light is out and fading, Gene is waiting, Rosa's is low.
  assert.deepEqual(row.slice(0, 3).map((h) => [h.name, h.light, h.status, h.note]), [
    ['Hal', 'off', 'Isolation risk', '12 days'],
    ['Gene', 'none', 'Needs a companion', 'Waiting'],
    ['Rosa', 'low', 'Check in soon', '5 days'],
  ]);
  assert.equal(row[0].hidden, ', Contact dropping', 'a fading pattern is said in words, not only by a class');
  assert.equal(row.filter((h) => h.light === 'on').length + row.filter((h) => h.light === 'low').length, 10, 'the count in the heading is the number lit');
  assert.ok(row.slice(3).every((h) => h.light === 'on' && h.status === 'Connected' && h.note === ''));
});

test('the coordinator home has the same street, linking to the cards on the dashboard', async () => {
  const home = streetOf(await text('/admin', 'admin'));
  const dash = streetOf(await text('/admin/dashboard', 'admin'));
  const onHome = houses(home);
  assert.equal(onHome.length, 12);
  assert.deepEqual(onHome.map((h) => h.href), houses(dash).map((h) => `/admin/dashboard${h.href}`));
  assert.deepEqual(onHome.map((h) => [h.name, h.light, h.status]), houses(dash).map((h) => [h.name, h.light, h.status]));
  // With a town picked, the street shows that town's seniors only, and counts them.
  const carmel = streetOf(await text('/admin/dashboard?town=Carmel', 'admin'));
  const inCarmel = app.store.seniors.filter((s) => s.town === 'Carmel').length;
  assert.equal(houses(carmel).length, inCarmel);
  assert.match(carmel, new RegExp(`Porch lights on: \\d+ of ${inCarmel}<`));
  // No seniors, no street (and no empty heading).
  assert.equal(String(porchStreet({ assessments: [] })), '');
});

test('a family member gets one porch for their own senior: never the street, the counts, or the flag setting', async () => {
  for (const [who, name, light, heading] of [
    ['family:s-harold', 'Hal', 'off', 'Hal&#39;s porch light is out'],
    ['family:s-dorothy', 'Dorothy', 'on', 'Dorothy&#39;s porch light is on'],
    ['family:s-rosa', 'Rosa', 'low', 'Rosa&#39;s porch light is burning low'],
    ['family:s-eugene', 'Gene', 'none', 'Gene is waiting for a companion'],
  ]) {
    const main = mainOf(await text('/dashboard', who));
    assert.doesNotMatch(main, /class="street"|street-house|street-row|Porch lights on:/, `${who} sees the street`);
    assert.doesNotMatch(main, /class="summary-tiles"|tile-value|class="status-line"/, `${who} sees the count tiles`);
    assert.doesNotMatch(main, /When to raise a flag|threshold-panel|action="\/admin\/settings"/, `${who} sees the flag setting`);
    // Their senior's porch, with the sentence that says the same thing.
    assert.match(main, new RegExp(`<section class="porch-hero" aria-labelledby="porch-heading">\\s*<svg class="porch-scene ps-${light}"[^>]*aria-hidden="true"`), who);
    assert.match(main, new RegExp(`<h2 id="porch-heading">${heading}</h2>`), who);
    assert.match(main, /<p class="big">[^<]+<\/p>/);
    // One senior, one card, and nobody else's name anywhere.
    assert.equal((main.match(/<li class="card dash-card/g) || []).length, 1, who);
    assert.match(main, /<h2 class="section-heading">The details<\/h2>/);
    for (const other of app.store.seniors.filter((s) => (s.preferredName || s.name.split(' ')[0]) !== name)) {
      assert.ok(!main.includes(other.name), `${who} can read ${other.name}`);
    }
    // How the flags work is still explained, with what a flag cannot know.
    assert.match(main, /<h2 id="flags-heading">How the flags work<\/h2>/);
    assert.match(main, /PorchLight cannot see time spent with family, neighbors, or other programs\./);
  }
  // The coordinator's own view of the same address keeps all three.
  const admin = mainOf(await text('/dashboard', 'admin'));
  assert.match(admin, /class="street"/);
  assert.match(admin, /class="summary-tiles"/);
  assert.match(admin, /<h2 id="threshold-heading">When to raise a flag<\/h2>/);
  assert.doesNotMatch(admin, /class="porch-hero"/);
  // The street and the settings stay shut to a family member who asks for them by address.
  assert.equal((await app.get('/admin/dashboard', { as: 'family:s-harold' })).status, 403);
  assert.equal((await app.get('/admin', { as: 'family:s-harold' })).status, 403);
  assert.equal((await app.post('/admin/settings', { riskThresholdDays: '3' }, { as: 'family:s-harold' })).status, 403);
});

test('the count tiles carry the same four lights as a key, each beside its words', async () => {
  const dash = mainOf(await text('/admin/dashboard', 'admin'));
  const tiles = [...dash.matchAll(/<div class="tile tile-key tile-(\w+)"><svg class="porch-mark pm-(\w+)"[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/svg><p class="tile-value">(\d+)<\/p><p class="tile-label"><span aria-hidden="true">[^<]+<\/span> ([^<]+)<\/p>/g)]
    .map((m) => [m[1], m[2], Number(m[3]), m[4]]);
  assert.deepEqual(tiles, [
    ['at_risk', 'off', 1, 'senior at isolation risk'],
    ['needs_match', 'none', 1, 'senior waiting for a companion'],
    ['due_soon', 'low', 1, 'senior to check in with soon'],
    ['ok', 'on', 9, 'seniors connected'],
  ]);
});

test("a senior's own page never shows a dark porch or a label about them", async () => {
  // Every senior in the demo: at risk (Hal), waiting (Gene), due soon (Rosa), and Connected.
  const byStatus = Object.fromEntries(dashboardSummary(app.store, NOW).map((a) => [a.senior.id, a.status]));
  assert.equal(byStatus['s-harold'], 'at_risk');
  assert.equal(byStatus['s-eugene'], 'needs_match');
  for (const senior of app.store.seniors) {
    const who = `senior:${senior.id}`;
    const body = await text(`/seniors/${senior.id}`, who);
    const main = mainOf(body);
    assert.doesNotMatch(main, /\bpm-off\b|\bps-off\b/, `${senior.name} is shown an unlit porch`);
    assert.doesNotMatch(main, /\bpm-(low|none)\b|\bps-(low|none)\b/, `${senior.name} is shown a dim or waiting porch`);
    assert.doesNotMatch(main, /Isolation risk|Check in soon|Needs a companion|Contact dropping|badge-at_risk|badge-due_soon|badge-needs_match|badge-dropping/, `${senior.name} sees a label about themselves`);
    // What they do see: their own porch with the light on, and a greeting.
    const first = senior.preferredName || senior.name.split(' ')[0];
    assert.match(main, /<section class="porch-hero senior-welcome" aria-labelledby="welcome-heading">\s*<svg class="porch-scene ps-on"[^>]*aria-hidden="true"/, senior.name);
    assert.match(main, new RegExp(`<h1 id="welcome-heading">[^<]*${first}[^<]*</h1>`), 'greeted by first name');
    // Rosa reads Spanish and Samira reads Arabic; everyone else gets the English words.
    if (!app.store.users.find((u) => u.seniorId === senior.id).uiLanguage) {
      assert.match(main, new RegExp(`<h1 id="welcome-heading">Hi ${first}! Here is your PorchLight\\.</h1>`));
      assert.match(main, /<h2 id="about-heading">About you<\/h2>/);
    }
    assert.equal((body.match(/<h1[\s>]/g) || []).length, 1);
  }
  // The coordinator, looking at Hal's page, does see the dark porch and the label.
  const admin = mainOf(await text('/seniors/s-harold', 'admin'));
  assert.match(admin, /<svg class="porch-mark pm-off pm-large"/);
  assert.match(admin, /Isolation risk/);
  assert.match(admin, /<h2 id="about-heading">About Hal<\/h2>/);
  assert.doesNotMatch(admin, /senior-welcome|Here is your PorchLight/);
});

test("a volunteer sees their senior's porch, and no age, neighborhood, or family contact rows at all", async () => {
  const hal = app.store.senior('s-harold');
  const main = mainOf(await text('/seniors/s-harold', 'volunteer:v-ethan'));
  const about = main.slice(main.indexOf('id="about-heading"'), main.indexOf('</section>', main.indexOf('id="about-heading"')));
  const rows = [...about.matchAll(/<dt>([^<]+)<\/dt>/g)].map((m) => m[1]);
  for (const hidden of ['Age', 'Neighborhood', 'Family contact']) assert.ok(!rows.includes(hidden), `the ${hidden} row is left out, not shown as "Not given"`);
  assert.ok(rows.includes('Town'));
  assert.doesNotMatch(about, /Not given/);
  assert.ok(!main.includes(hal.neighborhood), 'the neighborhood itself');
  assert.ok(!main.includes(hal.caregiver.name), 'the family contact');
  assert.ok(!main.includes(hal.familyCode), 'the family code');
  assert.match(about, /You see what you need for a good conversation\. Hal(&#39;|')s age, neighborhood, and family contact are kept private\./);
  // The coordinator still has those rows.
  const admin = mainOf(await text('/seniors/s-harold', 'admin'));
  for (const shown of ['<dt>Age</dt>', '<dt>Neighborhood</dt>', '<dt>Family contact</dt>']) assert.ok(admin.includes(shown), shown);
  assert.ok(admin.includes(hal.familyCode));
  // On their week, each of the volunteer's seniors has a porch and the status in words.
  const week = mainOf(await text('/volunteers/v-ethan/week', 'volunteer:v-ethan'));
  assert.match(week, /<div class="dash-who"><svg class="porch-mark pm-off"[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/svg><h3 class="card-title"><a href="\/seniors\/s-harold">[^<]+<\/a><\/h3><\/div>\s*<p class="badges"><span class="badge badge-at_risk">/);
});
