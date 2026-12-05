// Three safety rules around a call:
//   - a volunteer under 18 makes phone and video calls only, and needs a
//     parent or guardian's yes to sign up
//   - when a senior does not answer, the volunteer is told what to do and the
//     coordinator is told to check on them today
//   - a logged call that turns a porch light back on says so
// The real app on a temporary data file, with a fixed clock.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from '../helpers/server.js';
import { scorePair, rankVolunteers } from '../../src/matching.js';
import { buildSeedData } from '../../src/seed.js';
import { buildAttentionQueue, suggestNextStep } from '../../src/features/attention.js';

const START = new Date('2026-11-04T12:00:00'); // a Wednesday at noon in Carmel
const HOUR = 3600000;
const MINOR_REASON = 'Under 18: phone and video calls only';

async function clockApp() {
  let clock = START;
  const app = await startApp({ now: () => clock, prefix: 'porchlight-rules-test-' });
  app.tick = (hours) => { clock = new Date(clock.getTime() + hours * HOUR); };
  app.now = () => clock;
  app.text = async (p, who) => {
    const res = await app.get(p, { as: who });
    assert.equal(res.status, 200, `${p} as ${who}`);
    return res.text();
  };
  return app;
}
const queueIds = (page) => [...page.matchAll(/<li class="card dash-card dash-\w+" id="senior-([\w-]+)">/g)].map((m) => m[1]);
const cardOf = (page, id) => page.slice(page.indexOf(`id="senior-${id}"`)).split('<li class="card dash-card')[0];

// ----- volunteers under 18 -----

const senior = (over) => ({ id: 's', name: 'Pat Senior', interests: ['history'], availability: ['mon-morning'], contactMethod: 'visit', town: 'Carmel', ...over });
const vol = (over) => ({ id: 'v', name: 'Val Volunteer', interests: ['history'], availability: ['mon-morning'], contactMethods: ['visit', 'phone', 'video'], maxSeniors: 2, town: 'Carmel', ...over });

test('matching: a volunteer under 18 is not suggested for in-person visits, and the reason is given', () => {
  const minor = scorePair(senior(), vol({ ageBand: 'minor', guardianOk: true }), 0);
  assert.equal(minor.eligible, false);
  assert.deepEqual(minor.problems, [MINOR_REASON]);
  // A parent's yes does not change it: the rule is about the visit, not the permission.
  assert.equal(scorePair(senior(), vol({ ageBand: 'minor', guardianOk: false }), 0).eligible, false);

  // The same volunteer is fine for a senior who prefers the phone or video.
  for (const contactMethod of ['phone', 'video']) {
    const r = scorePair(senior({ contactMethod }), vol({ ageBand: 'minor', guardianOk: true }), 0);
    assert.equal(r.eligible, true, contactMethod);
    assert.deepEqual(r.problems, []);
  }
  // A minor who does not offer visits is left out for that reason alone, not twice.
  const noVisits = scorePair(senior(), vol({ ageBand: 'minor', contactMethods: ['phone', 'video'] }), 0);
  assert.equal(noVisits.eligible, false);
  assert.ok(!noVisits.problems.includes(MINOR_REASON));
  assert.equal(noVisits.problems.length, 1);
});

test('matching: adults, and volunteers from before the question was asked, are unaffected', () => {
  const adult = scorePair(senior(), vol({ ageBand: 'adult' }), 0);
  const unknown = scorePair(senior(), vol(), 0);
  assert.equal(adult.eligible, true);
  assert.equal(unknown.eligible, true);
  assert.deepEqual(adult.problems, []);
  // The age is a rule, never points: an adult scores the same as before.
  assert.equal(adult.score, unknown.score);
  assert.deepEqual(adult.breakdown, unknown.breakdown);
  const minorOnPhone = scorePair(senior({ contactMethod: 'phone' }), vol({ ageBand: 'minor' }), 0);
  assert.equal(minorOnPhone.score, scorePair(senior({ contactMethod: 'phone' }), vol({ ageBand: 'adult' }), 0).score);
});

test('ranking lists a minor under "not eligible" for a visit senior, with the reason', () => {
  const volunteers = [
    vol({ id: 'v-adult', name: 'Ada Adult', ageBand: 'adult' }),
    vol({ id: 'v-minor', name: 'Max Minor', ageBand: 'minor', guardianOk: true }),
  ];
  const visit = rankVolunteers(senior(), volunteers, []);
  assert.deepEqual(visit.eligible.map((r) => r.volunteer.id), ['v-adult']);
  assert.deepEqual(visit.ineligible.map((r) => [r.volunteer.id, r.problems]), [['v-minor', [MINOR_REASON]]]);
  const phone = rankVolunteers(senior({ contactMethod: 'phone' }), volunteers, []);
  assert.deepEqual(phone.eligible.map((r) => r.volunteer.id).sort(), ['v-adult', 'v-minor']);
  assert.deepEqual(phone.ineligible, []);
});

test('seed: every volunteer has an age band, minors have a guardian\'s yes, and none is matched for visits', () => {
  const db = buildSeedData(START);
  for (const v of db.volunteers) {
    assert.ok(['adult', 'minor'].includes(v.ageBand), `${v.name} has an age band`);
    if (v.ageBand === 'minor') {
      assert.equal(v.guardianOk, true, `${v.name}: a parent or guardian said yes`);
      assert.ok(!v.contactMethods.includes('visit'), `${v.name} does not offer visits`);
    }
    if (v.status === 'active') assert.deepEqual(Object.keys(v.screening || {}).sort(), ['check', 'training'], `${v.name} has a screening record`);
  }
  assert.ok(db.volunteers.some((v) => v.ageBand === 'minor') && db.volunteers.some((v) => v.ageBand === 'adult'));
  for (const m of db.matches.filter((x) => x.active)) {
    const s = db.seniors.find((x) => x.id === m.seniorId);
    const v = db.volunteers.find((x) => x.id === m.volunteerId);
    if (s.contactMethod === 'visit') assert.equal(v.ageBand, 'adult', `${s.name} gets visits from an adult`);
  }
  // Every senior in the demo has a family code.
  for (const s of db.seniors) assert.match(s.familyCode, /^[A-Z0-9]{6}$/, s.name);
});

test('over HTTP: the match page explains it, and the match itself is refused', async () => {
  const app = await clockApp();
  try {
    const { store } = app;
    // Gene now wants visits, and Sam (under 18) says he can visit.
    store.senior('s-eugene').contactMethod = 'visit';
    store.volunteer('v-sam').contactMethods = ['phone', 'video', 'visit'];
    store.save();
    assert.equal(store.volunteer('v-sam').ageBand, 'minor');

    const page = await app.text('/admin/match?seniorId=s-eugene', 'admin');
    const notEligible = page.slice(page.indexOf('Sam Rivera'));
    assert.ok(page.includes(MINOR_REASON), 'the reason is on the page');
    assert.match(notEligible, new RegExp(MINOR_REASON));
    assert.doesNotMatch(page, /<input type="hidden" name="volunteerId" value="v-sam">/, 'there is no button to match Sam');

    const res = await app.post('/admin/matches', { seniorId: 's-eugene', volunteerId: 'v-sam' }, { as: 'admin' });
    assert.equal(res.status, 409);
    assert.equal(store.activeMatchForSenior('s-eugene'), null);

    // On the phone, the same pair is fine.
    store.senior('s-eugene').contactMethod = 'phone';
    store.save();
    assert.equal((await app.post('/admin/matches', { seniorId: 's-eugene', volunteerId: 'v-sam' }, { as: 'admin' })).status, 303);
  } finally {
    app.close();
  }
});

const SIGN_UP = {
  name: 'Riley Sun', password: 'a fine long passphrase',
  interests: 'reading', availability: 'mon-morning', contactMethods: 'phone', town: 'Carmel',
};

test('volunteer sign-up asks for an age band, and a minor needs a parent or guardian\'s yes', async () => {
  const app = await clockApp();
  try {
    const { store } = app;
    const form = await app.text('/sign-up/volunteer');
    assert.match(form, /<fieldset class="choice-group" id="field-ageBand" tabindex="-1">\s*<legend>Your age<\/legend>/);
    assert.match(form, /<input type="radio" id="ageBand-adult" name="ageBand" value="adult"><label for="ageBand-adult">I am 18 or older<\/label>/);
    assert.match(form, /<input type="radio" id="ageBand-minor" name="ageBand" value="minor"><label for="ageBand-minor">I am under 18<\/label>/);
    assert.match(form, /<input type="checkbox" id="field-guardianOk" name="guardianOk" value="yes"><label for="field-guardianOk">Under 18 only: a parent or guardian has said yes to my volunteering<\/label>/);

    // No answer, or one that is not on the list.
    for (const ageBand of [undefined, '', 'teen']) {
      const res = await app.post('/sign-up/volunteer', { ...SIGN_UP, email: 'r1@example.org', ...(ageBand === undefined ? {} : { ageBand }) });
      assert.equal(res.status, 200, String(ageBand));
      const body = await res.text();
      assert.match(body, /Choose whether you are 18 or older\./);
      assert.match(body, /value="Riley Sun"/, 'what was typed is kept');
    }
    // Under 18 without the yes.
    for (const guardianOk of [undefined, 'no', 'on']) {
      const res = await app.post('/sign-up/volunteer', { ...SIGN_UP, email: 'r1@example.org', ageBand: 'minor', ...(guardianOk ? { guardianOk } : {}) });
      assert.equal(res.status, 200, String(guardianOk));
      const body = await res.text();
      assert.match(body, /A parent or guardian needs to say yes before you can volunteer\./);
      assert.match(body, /name="ageBand" value="minor" checked/, 'the choice is kept');
    }
    assert.equal(store.userByEmail('r1@example.org'), null, 'no account was made');

    let res = await app.post('/sign-up/volunteer', { ...SIGN_UP, email: 'minor@example.org', ageBand: 'minor', guardianOk: 'yes' });
    assert.equal(res.status, 303);
    const minor = store.volunteer(store.userByEmail('minor@example.org').volunteerId);
    assert.deepEqual({ ageBand: minor.ageBand, guardianOk: minor.guardianOk, status: minor.status }, { ageBand: 'minor', guardianOk: true, status: 'pending' });

    // An adult's form cannot carry a guardian's yes by accident.
    res = await app.post('/sign-up/volunteer', { ...SIGN_UP, email: 'adult@example.org', ageBand: 'adult', guardianOk: 'yes' });
    assert.equal(res.status, 303);
    const adult = store.volunteer(store.userByEmail('adult@example.org').volunteerId);
    assert.deepEqual({ ageBand: adult.ageBand, guardianOk: adult.guardianOk }, { ageBand: 'adult', guardianOk: false });

    // The coordinator sees both facts before approving.
    const approvals = await app.text('/admin/approvals', 'admin');
    assert.match(approvals, /Under 18: phone and video calls only\. A parent or guardian has said yes\./);
    assert.match(approvals, /18 or older\./);

    // Editing a volunteer's profile later keeps the age band.
    res = await app.post(`/volunteers/${minor.id}`, { name: 'Riley Sun', interests: ['reading'], availability: ['mon-morning'], contactMethods: ['phone', 'visit'], maxSeniors: '1', town: 'Carmel' }, { as: 'admin' });
    assert.equal(res.status, 303);
    assert.equal(store.volunteer(minor.id).ageBand, 'minor');
    assert.equal(store.volunteer(minor.id).guardianOk, true);
  } finally {
    app.close();
  }
});

test('a senior added by the coordinator gets a family code of their own', async () => {
  const app = await clockApp();
  try {
    const { store } = app;
    const form = { name: 'Nora Field', age: '81', interests: ['music'], availability: ['mon-morning'], contactMethod: 'phone', town: 'Carmel' };
    const codes = new Set(store.seniors.map((s) => s.familyCode));
    for (const name of ['Nora Field', 'Otis Field']) {
      const res = await app.post('/admin/seniors', { ...form, name }, { as: 'admin' });
      assert.equal(res.status, 303);
      const added = store.seniors.at(-1);
      assert.equal(added.name, name);
      assert.match(added.familyCode, /^[A-Z0-9]{6,}$/);
      assert.ok(!codes.has(added.familyCode), 'the code is not someone else\'s');
      codes.add(added.familyCode);
      // The coordinator can read it out; the volunteer page never shows it.
      assert.ok((await app.text(`/seniors/${added.id}`, 'admin')).includes(added.familyCode));
    }
  } finally {
    app.close();
  }
});

// ----- nobody answered -----

// A senior's scheduled call (Dorothy's with Maya unless another is named),
// moved to an hour ago so it can be marked. A pair with nothing planned gets a call first.
function dueCall(app, seniorId = 's-dorothy') {
  const { store } = app;
  let call = store.contacts.find((c) => c.seniorId === seniorId && c.status === 'scheduled');
  if (!call) {
    const match = store.activeMatchForSenior(seniorId);
    call = { id: store.newId('c'), seniorId, volunteerId: match.volunteerId, type: 'phone', status: 'scheduled', completedAt: null, durationMinutes: null, notes: '', createdAt: app.now().toISOString() };
    store.contacts.push(call);
  }
  call.scheduledFor = new Date(app.now().getTime() - HOUR).toISOString();
  store.save();
  return call;
}

test('"no answer" comes back as a warning that says what to do today', async () => {
  const app = await clockApp();
  try {
    const call = dueCall(app);
    const res = await app.post(`/contacts/${call.id}/missed`, { reason: 'no_answer', back: '/volunteers/v-maya/week' }, { as: 'volunteer:v-maya' });
    assert.equal(res.status, 303);
    assert.equal(res.headers.get('location'), '/volunteers/v-maya/week?warn=no_answer');
    assert.equal(call.status, 'missed');
    assert.equal(call.missedReason, 'no_answer');

    const page = await app.text('/volunteers/v-maya/week?warn=no_answer', 'volunteer:v-maya');
    assert.match(page, /class="banner banner-warning flash flash-warning"/);
    assert.match(page, /Marked as missed\. Try calling once more in a little while\. If there is still no answer, tell the coordinator today: open the senior&#39;s page and use &quot;Tell the coordinator&quot;\./);
    assert.doesNotMatch(page, /Next step: pick a new time for the call/);

    // Without a page to go back to, it lands on Calls & Visits with the same warning.
    const second = dueCall(app, 's-rosa');
    const plain = await app.post(`/contacts/${second.id}/missed`, { reason: 'no_answer' }, { as: 'admin' });
    assert.equal(plain.headers.get('location'), '/contacts?warn=no_answer');
    // A page that already has a query keeps it.
    const third = dueCall(app, 's-mei');
    const query = await app.post(`/contacts/${third.id}/missed`, { reason: 'no_answer', back: '/contacts?seniorId=s-mei' }, { as: 'admin' });
    assert.equal(query.headers.get('location'), '/contacts?seniorId=s-mei&warn=no_answer');
  } finally {
    app.close();
  }
});

test('every other reason, and no reason, still says "missed"', async () => {
  const app = await clockApp();
  try {
    for (const [seniorId, reason] of [['s-dorothy', 'volunteer_conflict'], ['s-rosa', 'senior_unavailable'], ['s-mei', '']]) {
      const call = dueCall(app, seniorId);
      const res = await app.post(`/contacts/${call.id}/missed`, reason ? { reason } : {}, { as: 'admin' });
      assert.equal(res.headers.get('location'), '/contacts?msg=missed', reason || 'no reason');
    }
    assert.match(await app.text('/contacts?msg=missed', 'admin'), /Marked as missed\. Next step: pick a new time for the call\./);
  } finally {
    app.close();
  }
});

test('the queue says "Check on ... today" and puts it above seniors waiting for a match', async () => {
  const app = await clockApp();
  try {
    const { store } = app;
    const before = queueIds(await app.text('/admin/attention', 'admin'));
    assert.deepEqual(before.slice(0, 2), ['s-harold', 's-eugene'], 'the seeded order: isolation risk, then waiting for a companion');
    assert.ok(!before.includes('s-dorothy'));

    const call = dueCall(app);
    await app.post(`/contacts/${call.id}/missed`, { reason: 'no_answer' }, { as: 'volunteer:v-maya' });

    const page = await app.text('/admin/attention', 'admin');
    const ids = queueIds(page);
    assert.equal(ids[0], 's-dorothy', 'Dorothy is Connected, and still comes first today');
    assert.ok(ids.indexOf('s-dorothy') < ids.indexOf('s-eugene'), 'above Gene, who is waiting for a match');
    assert.ok(ids.indexOf('s-dorothy') < ids.indexOf('s-harold'));
    assert.deepEqual(ids.slice(1), before, 'everyone else keeps their order');
    const card = cardOf(page, 's-dorothy');
    assert.match(card, /<h3>Suggested next step: Check on Dorothy today<\/h3>/);
    assert.match(card, /Dorothy did not answer today at 11:00 AM\. Call Dorothy\. If there is still no answer, call Karen Jensen\./);
    assert.match(card, /welfare check/);
    assert.match(card, /911/);
    assert.match(card, /<a class="button" href="\/help">Open Get help<\/a>/);

    const queue = buildAttentionQueue(store, app.now());
    assert.deepEqual(queue.items.slice(0, 3).map((i) => [i.senior.id, i.step.kind]), [['s-dorothy', 'check_today'], ['s-harold', queue.items[1].step.kind], ['s-eugene', 'first_companion']]);

    // A volunteer's concern about someone else comes before even that.
    await app.post('/seniors/s-rosa/concern', { note: 'Rosa mentioned she has not been eating.' }, { as: 'volunteer:v-linda' });
    assert.deepEqual(queueIds(await app.text('/admin/attention', 'admin')).slice(0, 2), ['s-rosa', 's-dorothy']);
  } finally {
    app.close();
  }
});

test('"Check on ... today" lasts two days, then it is an ordinary missed call', async () => {
  const app = await clockApp();
  try {
    const { store } = app;
    const call = dueCall(app);
    await app.post(`/contacts/${call.id}/missed`, { reason: 'no_answer' }, { as: 'volunteer:v-maya' });
    const stepFor = () => buildAttentionQueue(store, app.now()).items.find((i) => i.senior.id === 's-dorothy').step.kind;
    assert.equal(stepFor(), 'check_today');
    app.tick(48);
    assert.equal(stepFor(), 'check_today', 'two days later it is still urgent');
    app.tick(24);
    assert.notEqual(stepFor(), 'check_today', 'on the third day it is not');
    const ids = buildAttentionQueue(store, app.now()).items.map((i) => i.senior.id);
    assert.ok(ids.indexOf('s-eugene') < ids.indexOf('s-dorothy'), 'and Gene, still waiting, is ahead again');
  } finally {
    app.close();
  }
});

test('the next step is picked by fixed rules: concern, no companion, no answer, then asked', () => {
  const base = {
    senior: { id: 's-x', name: 'Pat Senior', contactMethod: 'phone', caregiver: { name: 'Sam Senior' } },
    status: 'ok', daysSince: 2, lastContact: {}, nextScheduled: null, trend: { dropping: false }, asked: null, concerns: 0,
  };
  const missed = [{ missedReason: 'no_answer', scheduledFor: new Date(START.getTime() - HOUR).toISOString(), volunteerId: 'v-x' }];
  const facts = { match: { volunteerId: 'v-x' }, volunteer: { id: 'v-x', name: 'Val Volunteer' }, missed, hadCompanion: false, thresholdDays: 7, help: null, now: START };
  assert.equal(suggestNextStep(base, facts).kind, 'check_today');
  // A call nobody answered comes before "asked for a call": the unanswered call is the alarm.
  assert.equal(suggestNextStep({ ...base, asked: { at: START.toISOString(), days: 0 } }, facts).kind, 'check_today');
  assert.equal(suggestNextStep({ ...base, asked: { at: START.toISOString(), days: 0 } }, { ...facts, missed: [] }).kind, 'asked');
  assert.equal(suggestNextStep({ ...base, asked: { at: START.toISOString(), days: 0 }, concerns: 1 }, facts).kind, 'concern');
  assert.equal(suggestNextStep({ ...base, status: 'needs_match' }, { ...facts, match: null, volunteer: null }).kind, 'first_companion');
  // The same facts always give the same step.
  assert.deepEqual(suggestNextStep(base, facts), suggestNextStep(base, facts));
});

// ----- the porch light comes back on -----

test('logging the call that brings a senior back to Connected says their porch light is back on', async () => {
  const app = await clockApp();
  try {
    const { store } = app;
    const ethan = 'volunteer:v-ethan';
    // Hal has gone 12 days without a visit. Ethan logs one from this morning.
    let res = await app.post('/contacts', { matchId: 'm-harold-ethan', action: 'log', type: 'visit', date: '2026-11-04', time: '10:00', durationMinutes: '40' }, { as: ethan });
    assert.equal(res.status, 303);
    assert.equal(res.headers.get('location'), '/contacts?msg=logged&lit=s-harold');
    const page = await app.text('/contacts?msg=logged&lit=s-harold', ethan);
    assert.match(page, /Call logged\. The dashboard is updated\. Hal&#39;s porch light is back on\./);

    // The coordinator's street lights that one porch as the page arrives.
    const dash = await app.text('/admin/dashboard?msg=logged&lit=s-harold', 'admin');
    assert.match(dash, /<li class="street-house sh-on sh-dropping sh-just-lit">\s*<a href="#senior-s-harold">/);
    assert.equal((dash.match(/sh-just-lit/g) || []).length, 1);
    assert.match(dash, /Hal&#39;s porch light is back on\./);

    // A second call the same day changes nothing, so it says nothing more.
    res = await app.post('/contacts', { matchId: 'm-harold-ethan', action: 'log', type: 'phone', date: '2026-11-04', time: '11:00', durationMinutes: '10' }, { as: ethan });
    assert.equal(res.headers.get('location'), '/contacts?msg=logged');
    // Neither does a call for someone whose light was already on.
    res = await app.post('/contacts', { matchId: 'm-dorothy-maya', action: 'log', type: 'phone', date: '2026-11-04', time: '10:00', durationMinutes: '10' }, { as: 'volunteer:v-maya' });
    assert.equal(res.headers.get('location'), '/contacts?msg=logged');
    assert.doesNotMatch(await app.text('/contacts?msg=logged', 'volunteer:v-maya'), /porch light is back on/);
    assert.equal(store.contacts.filter((c) => c.seniorId === 's-harold' && c.status === 'completed' && c.completedAt.startsWith('2026-11-04')).length, 2);
  } finally {
    app.close();
  }
});

test('the "back on" message names a senior only to someone who may see them, and only a real id', async () => {
  const app = await clockApp();
  try {
    const said = /porch light is back on/;
    // Maya is not Hal's volunteer; Mike is Hal's son; Karen is Dorothy's daughter.
    assert.doesNotMatch(await app.text('/volunteers/v-maya/week?msg=completed&lit=s-harold', 'volunteer:v-maya'), said);
    assert.doesNotMatch(await app.text('/dashboard?msg=logged&lit=s-harold', 'family:s-dorothy'), /Hal|Harold/);
    assert.match(await app.text('/dashboard?msg=logged&lit=s-harold', 'family:s-harold'), /Hal&#39;s porch light is back on\./);
    // Only after a logged or completed call, never on another message or by itself.
    assert.doesNotMatch(await app.text('/admin/dashboard?lit=s-harold', 'admin'), said);
    assert.doesNotMatch(await app.text('/admin/dashboard?msg=threshold&lit=s-harold', 'admin'), said);
    // An id that is not a senior, or not an id at all, is ignored and never echoed.
    for (const lit of ['s-nobody', '%3Cscript%3Ealert(1)%3C/script%3E', 's-harold%22%20onload=%22x']) {
      const page = await app.text(`/admin/dashboard?msg=logged&lit=${lit}`, 'admin');
      assert.doesNotMatch(page, said, lit);
      assert.doesNotMatch(page, /<script>alert|onload="x|sh-just-lit/, lit);
    }
  } finally {
    app.close();
  }
});
