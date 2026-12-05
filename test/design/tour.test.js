// The demo tour and the two demo helpers that are off unless asked for:
//   - every stop on /tour can be opened by whoever is looking (no dead cards)
//   - the one-click coordinator sign-in exists only with demo.coordinatorButton
//   - with demo.autoResetHours the demo story starts over by itself
// The real app on a temporary data file.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startApp, sessionFrom, demoPassword } from '../helpers/server.js';
import { TOUR_SECTIONS, TOUR_STEPS } from '../../src/views/pages/extra.js';
import { DEMO_ACCOUNTS, SEED_ADMIN_EMAIL } from '../../src/auth/routes.js';
import { buildAppConfig } from '../../src/app-config.js';
import { EN } from '../../src/i18n/index.js';

const HOUR = 3600000;
const mainOf = (body) => body.slice(body.indexOf('<main'), body.indexOf('</main>'));
const decode = (s) => s.replace(/&amp;/g, '&');

// The cards on /tour: [{ id, n, title, form: { as, next } | null, link: href | null, buttons }].
function stops(main) {
  return main.split('<li class="card tour-step"').slice(1).map((chunk) => {
    const card = chunk.split('</li>')[0];
    const form = /<form method="post" action="\/sign-in\/demo" class="inline-form">\s*<input type="hidden" name="as" value="([^"]+)">\s*(?:<input type="hidden" name="next" value="([^"]+)">)?\s*<button type="submit" class="([^"]+)">/.exec(card);
    const link = /<a class="(button[^"]*)" href="([^"]+)">([^<]+)<\/a>/.exec(card);
    return {
      id: / id="stop-([\w-]+)"/.exec(card)[1],
      n: Number(/<h3>Step (\d+): /.exec(card)[1]),
      title: /<h3>Step \d+: ([^<]+)<\/h3>/.exec(card)[1],
      form: form ? { as: form[1], next: decode(form[2] || '') } : null,
      link: link ? decode(link[2]) : null,
      label: form ? (/<span>([^<]+)<\/span><\/button>/.exec(card) || [])[1] : link ? link[3] : null,
      primary: (form ? form[3] : link ? link[1] : '').split(' ').includes('button') && !(form ? form[3] : link ? link[1] : '').includes('button-secondary'),
    };
  });
}

test('the tour is built from its sections: 11 stops, numbered straight through', () => {
  assert.deepEqual(TOUR_SECTIONS.map((s) => [s.id, s.stops.map((x) => x.id)]), [
    ['story', ['family', 'sparks', 'week', 'ask']],
    ['languages', ['samira', 'jordan']],
    ['coordinator', ['street', 'attention', 'match', 'reset']],
    ['everyone', ['help']],
  ]);
  assert.equal(TOUR_STEPS.length, 11);
  assert.deepEqual(TOUR_STEPS, TOUR_SECTIONS.flatMap((s) => s.stops));
  for (const step of TOUR_STEPS) {
    // Words come from the catalog, and each stop says how it is opened.
    for (const part of ['title', 'notice', 'action']) {
      assert.equal(step[part], EN[`core.tour.${step.id}.${part}`], `${step.id}.${part}`);
      assert.ok(step[part] && !step[part].startsWith('core.'), `${step.id}.${part} has words`);
    }
    assert.match(step.href, /^\/[a-z]/);
    assert.ok(!(step.demo && step.coordinator), `${step.id} is opened one way`);
    if (step.demo) assert.ok(DEMO_ACCOUNTS[step.demo], `${step.id}: "${step.demo}" is a demo person`);
  }
  for (const section of TOUR_SECTIONS) assert.ok(EN[`core.tour.section.${section.id}`], section.id);
  // A coordinator stop is never a demo person, and no stop signs in as an admin.
  assert.ok(TOUR_STEPS.every((s) => s.demo !== 'coordinator' && s.demo !== 'admin'));
});

const VIEWERS = [
  ['a signed-out visitor', null],
  ['Ethan (a volunteer)', 'volunteer:v-ethan'],
  ['Mike (family)', 'family:s-harold'],
  ['the coordinator', 'admin'],
];

test('every stop has a button or a link for a visitor, for Ethan, for Mike, and for the coordinator', async () => {
  const app = await startApp({ prefix: 'porchlight-tour-test-' });
  try {
    for (const [name, who] of VIEWERS) {
      const res = await app.get('/tour', who ? { as: who } : {});
      assert.equal(res.status, 200, name);
      const body = await res.text();
      const main = mainOf(body);
      assert.equal((body.match(/<h1[\s>]/g) || []).length, 1, name);
      const cards = stops(main);
      assert.deepEqual(cards.map((c) => c.id), TOUR_STEPS.map((s) => s.id), name);
      assert.deepEqual(cards.map((c) => c.n), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], name);
      assert.equal((main.match(/<li class="card tour-step"/g) || []).length, 11, name);

      for (const [i, card] of cards.entries()) {
        const step = TOUR_STEPS[i];
        // No dead cards: exactly one way in, with words on it.
        assert.ok(card.form || card.link, `${name}: stop ${card.n} (${card.id}) has no button`);
        assert.ok(card.label && card.label.trim(), `${name}: stop ${card.n} has a button with no words`);
        assert.equal(card.primary, i === 0, `${name}: only the first stop is the main button`);
        if (step.demo) {
          assert.deepEqual(card.form, { as: step.demo, next: step.href }, `${name}: stop ${card.n}`);
        } else if (step.coordinator && who !== 'admin') {
          // Not the coordinator: the stop goes through the sign-in page and comes back.
          assert.equal(card.form, null, `${name}: no one-click coordinator`);
          assert.equal(card.link, `/sign-in?next=${encodeURIComponent(step.href)}`, `${name}: stop ${card.n}`);
        } else {
          assert.equal(card.link, step.href, `${name}: stop ${card.n}`);
        }
      }
      // Someone who is not the coordinator is told which sign-in those stops need.
      const note = /These stops need the coordinator sign-in: admin@porchlight\.example, with the demo password from our handout or the README\./;
      if (who === 'admin') assert.doesNotMatch(main, note);
      else assert.match(main, note, name);
      assert.doesNotMatch(main, /name="as" value="(coordinator|admin)"/, `${name}: never a one-click coordinator by default`);
      // The page ends with what comes next.
      assert.match(main, /<a href="\/roadmap">See what comes next<\/a>/);
    }
  } finally {
    app.close();
  }
});

test('every stop leads somewhere that opens, whoever presses it', async () => {
  const app = await startApp({ prefix: 'porchlight-tour-test-' });
  try {
    for (const [name, who] of VIEWERS) {
      const cards = stops(mainOf(await (await app.get('/tour', who ? { as: who } : {})).text()));
      for (const card of cards) {
        if (card.form) {
          // A one-click demo person: a new session, landing on the stop's own page.
          const res = await app.post('/sign-in/demo', card.form, who ? { as: who } : {});
          assert.equal(res.status, 303, `${name}: stop ${card.n}`);
          assert.equal(res.headers.get('location'), card.form.next, `${name}: stop ${card.n} lands on its page`);
          const session = sessionFrom(res);
          assert.ok(session, `${name}: stop ${card.n} signs in`);
          const page = await app.get(card.form.next.split('#')[0], { cookie: session });
          assert.equal(page.status, 200, `${name}: ${card.form.next} opens for ${card.form.as}`);
          // The part of the page the stop points at is there.
          const anchor = card.form.next.split('#')[1];
          if (anchor) assert.match(await page.text(), new RegExp(` id="${anchor}"`), `${card.form.next} has #${anchor}`);
        } else {
          const res = await app.get(card.link, who ? { as: who } : {});
          assert.equal(res.status, 200, `${name}: stop ${card.n} (${card.link})`);
          if (card.link.startsWith('/sign-in?next=')) {
            // The sign-in form remembers where the stop was going.
            const next = decodeURIComponent(card.link.split('next=')[1]);
            assert.ok((await res.text()).includes(`name="next" value="${next.replace(/&/g, '&amp;')}"`), `${name}: stop ${card.n} keeps ${next}`);
          }
        }
      }
    }
    // Signing in with the password from a coordinator stop goes on to that stop.
    for (const step of TOUR_STEPS.filter((s) => s.coordinator)) {
      const res = await app.post('/sign-in', { email: SEED_ADMIN_EMAIL, password: demoPassword(), next: step.href });
      assert.equal(res.status, 303, step.id);
      assert.equal(res.headers.get('location'), step.href, step.id);
    }
  } finally {
    app.close();
  }
});

test('a demo sign-in only lands on a page that person may open', async () => {
  const app = await startApp({ prefix: 'porchlight-tour-test-' });
  try {
    // Mike may not open the coordinator's dashboard, another senior, or another site.
    for (const next of ['/admin/dashboard', '/admin/demo/reset', '/seniors/s-dorothy', '//evil.example', 'https://evil.example/', '/\\evil.example']) {
      const res = await app.post('/sign-in/demo', { as: 'family', next });
      assert.equal(res.status, 303, next);
      assert.equal(res.headers.get('location'), '/dashboard?msg=signed_in', `${next} is ignored`);
    }
    // A page of his own is fine.
    assert.equal((await app.post('/sign-in/demo', { as: 'family', next: '/seniors/s-harold/summary' })).headers.get('location'), '/seniors/s-harold/summary');
    // No `next` at all still works, as before.
    assert.equal((await app.post('/sign-in/demo', { as: 'volunteer' })).headers.get('location'), '/volunteers/v-ethan/week?msg=signed_in');
  } finally {
    app.close();
  }
});

// ----- the one-click coordinator -----

test('by default there is no coordinator demo sign-in, on any page or by any name', async () => {
  const app = await startApp({ prefix: 'porchlight-tour-test-' });
  try {
    for (const as of ['coordinator', 'admin', SEED_ADMIN_EMAIL, 'Coordinator', ' coordinator', '']) {
      for (const next of ['', '/admin/dashboard']) {
        const res = await app.post('/sign-in/demo', { as, next });
        assert.equal(res.status, 200, `as=${as}`);
        assert.equal(sessionFrom(res), null, `as=${as} got a session`);
        assert.match(await res.text(), /<h1>Sign in<\/h1>/);
      }
    }
    assert.equal(app.store.sessions.length, 0, 'no session was made');
    for (const p of ['/sign-in', '/tour', '/sign-in?next=%2Fadmin%2Fdashboard']) {
      assert.doesNotMatch(await (await app.get(p)).text(), /name="as" value="(coordinator|admin)"/, p);
    }
    // The setting is off unless it is plainly turned on.
    for (const value of [undefined, '', '0', 'false', 'no', 'off', 'maybe']) {
      assert.equal(buildAppConfig({ DEMO_COORDINATOR_BUTTON: value }).demoCoordinatorButton, false, String(value));
    }
    for (const value of ['1', 'true', 'TRUE', 'yes']) assert.equal(buildAppConfig({ DEMO_COORDINATOR_BUTTON: value }).demoCoordinatorButton, true, value);
  } finally {
    app.close();
  }
});

test('with demo.coordinatorButton the coordinator stops are one click, and the sign-in works', async () => {
  const app = await startApp({ demo: { coordinatorButton: true }, prefix: 'porchlight-tour-test-' });
  try {
    const main = mainOf(await (await app.get('/tour')).text());
    const cards = stops(main);
    for (const [i, card] of cards.entries()) {
      const step = TOUR_STEPS[i];
      if (step.coordinator) assert.deepEqual(card.form, { as: 'coordinator', next: step.href }, `stop ${card.n}`);
      else if (step.demo) assert.deepEqual(card.form, { as: step.demo, next: step.href });
      else assert.equal(card.link, step.href);
    }
    assert.doesNotMatch(main, /These stops need the coordinator sign-in/, 'nothing to explain: the buttons work');
    assert.doesNotMatch(main, /href="\/sign-in\?next=/);
    // The sign-in page lists the coordinator first.
    const signIn = await (await app.get('/sign-in')).text();
    assert.deepEqual([...signIn.matchAll(/<input type="hidden" name="as" value="([^"]+)">/g)].map((m) => m[1]).slice(0, 2), ['coordinator', 'senior']);

    const res = await app.post('/sign-in/demo', { as: 'coordinator', next: '/admin/match?seniorId=s-eugene' });
    assert.equal(res.status, 303);
    assert.equal(res.headers.get('location'), '/admin/match?seniorId=s-eugene');
    const session = sessionFrom(res);
    assert.ok(session);
    assert.equal((await app.get('/admin/dashboard', { cookie: session })).status, 200);
    assert.match(await (await app.get('/admin', { cookie: session })).text(), /Casey Reed \(coordinator\)/);
    // Without a place to go, the coordinator lands at home.
    assert.equal((await app.post('/sign-in/demo', { as: 'coordinator' })).headers.get('location'), '/admin?msg=signed_in');
    // Only that one word is the coordinator; "admin" and the email are still refused.
    for (const as of ['admin', SEED_ADMIN_EMAIL]) {
      const refused = await app.post('/sign-in/demo', { as });
      assert.equal(refused.status, 200, as);
      assert.equal(sessionFrom(refused), null, as);
    }
    // Signed in as the coordinator, the stops are plain links again.
    const own = stops(mainOf(await (await app.get('/tour', { cookie: session })).text()));
    assert.deepEqual(own.filter((c) => TOUR_STEPS.find((s) => s.id === c.id).coordinator).map((c) => c.link), ['/admin/dashboard', '/admin/attention', '/admin/match?seniorId=s-eugene', '/admin/demo/reset']);
  } finally {
    app.close();
  }
});

// ----- demo data that starts over by itself -----

// An app with a clock the test can move. Seeded at `start`.
async function clockApp(demo) {
  const start = new Date('2026-11-04T12:00:00');
  let clock = start;
  const app = await startApp({ now: () => clock, ...(demo ? { demo } : {}), prefix: 'porchlight-reset-test-' });
  app.start = start;
  app.tick = (hours) => { clock = new Date(clock.getTime() + hours * HOUR); return clock; };
  return app;
}
// Something a visitor changed: Gene is matched, and the flag setting is 3 days.
async function changeTheDemo(app) {
  assert.equal((await app.post('/admin/matches', { seniorId: 's-eugene', volunteerId: 'v-sam' }, { as: 'admin' })).status, 303);
  assert.equal((await app.post('/admin/settings', { riskThresholdDays: '3' }, { as: 'admin' })).status, 303);
  assert.equal((await app.post('/seniors/s-harold/ask', {}, { as: 'senior:s-harold' })).status, 303);
  assert.ok(app.store.activeMatchForSenior('s-eugene'));
}

test('with demo.autoResetHours, the data is re-seeded once the clock passes the limit', async () => {
  const app = await clockApp({ autoResetHours: 24 });
  try {
    const { store } = app;
    assert.equal(store.data.meta.seededAt, app.start.toISOString());
    await changeTheDemo(app);

    // Inside the limit, and exactly on it: nothing happens.
    for (const hours of [1, 22, 1]) {
      app.tick(hours);
      assert.equal((await app.get('/')).status, 200);
      assert.equal(store.data.meta.seededAt, app.start.toISOString(), 'still the first seed');
      assert.ok(store.activeMatchForSenior('s-eugene'), 'the change is still there');
    }

    // One minute past it: the next request, whatever it is, starts the story over first.
    const later = app.tick(1 / 60);
    const res = await app.get('/styles.css');
    assert.equal(res.status, 200);
    const page = await app.get('/');
    assert.equal(page.status, 200);
    assert.equal(store.data.meta.seededAt, later.toISOString(), 'seeded again at the new time');
    assert.equal(store.activeMatchForSenior('s-eugene'), null, 'Gene is waiting again');
    assert.equal(store.settings.riskThresholdDays, 7);
    assert.equal(store.requests.length, 0);
    assert.equal(store.seniors.length, 12);
    // The story's dates are counted from the new day, so Hal is 12 days out again.
    const dash = await (await app.get('/admin/dashboard', { as: 'admin' })).text();
    assert.match(dash, /<span class="street-note">12 days<\/span>/);
    assert.match(dash, /Porch lights on: 10 of 12/);

    // It does not reset again until another full day has passed.
    await changeTheDemo(app);
    app.tick(23);
    await app.get('/');
    assert.ok(store.activeMatchForSenior('s-eugene'));
    assert.equal(store.data.meta.seededAt, later.toISOString());
    app.tick(2);
    await app.get('/');
    assert.equal(store.activeMatchForSenior('s-eugene'), null);
  } finally {
    app.close();
  }
});

test('an automatic reset signs everyone out, and the page they asked for still answers', async () => {
  const app = await clockApp({ autoResetHours: 6 });
  try {
    const ethan = await app.cookieFor('volunteer:v-ethan');
    assert.equal((await app.get('/volunteers/v-ethan/week', { cookie: ethan })).status, 200);
    app.tick(7);
    const res = await app.get('/volunteers/v-ethan/week', { cookie: ethan });
    assert.equal(res.status, 303, 'the old session is gone with the old data');
    assert.match(res.headers.get('location'), /^\/sign-in/);
    assert.equal((await app.get('/tour')).status, 200);
    assert.equal(app.store.sessions.length, 0);
  } finally {
    app.close();
  }
});

test('without demo.autoResetHours the data is never re-seeded, however old it gets', async () => {
  for (const demo of [undefined, {}, { autoResetHours: 0 }, { coordinatorButton: true }]) {
    const app = await clockApp(demo);
    try {
      const { store } = app;
      await changeTheDemo(app);
      for (const hours of [25, 24 * 30, 24 * 365]) {
        app.tick(hours);
        assert.equal((await app.get('/')).status, 200);
        assert.equal((await app.get('/admin/dashboard', { as: 'admin' })).status, 200);
        assert.equal(store.data.meta.seededAt, app.start.toISOString(), JSON.stringify(demo));
        assert.ok(store.activeMatchForSenior('s-eugene'), 'the change is kept');
        assert.equal(store.settings.riskThresholdDays, 3);
        assert.equal(store.requests.length, 1);
      }
      // The coordinator is told the story has drifted, and can still reset it by hand.
      const home = await (await app.get('/admin', { as: 'admin' })).text();
      assert.match(home, /The demo story was last started over [^<]*, so its dates have drifted\. Reset it before you show it\./);
      assert.equal((await app.post('/admin/demo/reset', {}, { as: 'admin' })).status, 303);
      assert.equal(store.activeMatchForSenior('s-eugene'), null);
    } finally {
      app.close();
    }
  }
});

test('the reset setting reads whole hours, and is off for anything else', () => {
  assert.equal(buildAppConfig({}).demoAutoResetHours, 0);
  assert.equal(buildAppConfig({ DEMO_AUTO_RESET_HOURS: '24' }).demoAutoResetHours, 24);
  for (const value of ['', 'soon', '-5', '0']) assert.equal(buildAppConfig({ DEMO_AUTO_RESET_HOURS: value }).demoAutoResetHours, 0, value);
  assert.equal(buildAppConfig({ DEMO_AUTO_RESET_HOURS: '99999' }).demoAutoResetHours, 24 * 30, 'at most 30 days');
});
