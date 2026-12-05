// "Ask for a call", "Tell the coordinator", and a senior confirming a logged
// call (src/care/). The real app on a temporary data file, with a clock the
// tests can move, so "today" and "after the request" are exact.
//
// The rules checked here:
//   - a senior asks only for themselves, and has one open request at a time
//   - the request shows where people act on it, and a logged call answers it
//   - a concern goes from a volunteer to the coordinator and to nobody else
//   - a senior can say whether a logged call happened, about their own calls only

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from '../helpers/server.js';
import { CARE_RULES } from '../../src/care/access.js';
import { can } from '../../src/roles/access.js';
import { assessSenior, needsAttention, attentionReason, ATTENTION_REASONS } from '../../src/risk.js';
import { buildSparkInput } from '../../src/sparks/index.js';
import { buildUserMessage } from '../../src/sparks/live.js';
import { makeApp, fakeGemini, geminiReply } from '../translate/helpers.js';

const START = new Date('2026-11-04T12:00:00'); // a Wednesday at noon in Carmel
const HOUR = 3600000;

const HAL = 'senior:s-harold';
const ROSA = 'senior:s-rosa';
const DOROTHY = 'senior:s-dorothy';
const ETHAN = 'volunteer:v-ethan'; // Hal's companion
const MAYA = 'volunteer:v-maya'; // Dorothy's companion
const LINDA = 'volunteer:v-linda'; // Rosa's companion
const MIKE = 'family:s-harold';
const KAREN = 'family:s-dorothy';

// A fresh app whose clock starts at START. `app.tick(hours)` moves it on.
async function careApp() {
  let clock = START;
  const app = await startApp({ now: () => clock, prefix: 'porchlight-care-test-' });
  app.tick = (hours) => { clock = new Date(clock.getTime() + hours * HOUR); };
  app.text = async (p, who) => {
    const res = await app.get(p, { as: who });
    assert.equal(res.status, 200, `${p} as ${who}`);
    return res.text();
  };
  return app;
}

// One senior's card on a page that lists several (the dashboard, the queue).
const cardOf = (page, seniorId) => {
  const start = page.indexOf(`id="senior-${seniorId}"`);
  assert.ok(start >= 0, `a card for ${seniorId}`);
  const end = page.indexOf('</li>\n    <li class="card dash-card', start);
  return page.slice(start, end < 0 ? page.indexOf('</ol>', start) : end);
};
// The queue's cards, in order: [{ id, text }].
const queueOf = (page) =>
  [...page.matchAll(/<li class="card dash-card dash-\w+" id="senior-([\w-]+)">/g)].map((m) => ({ id: m[1], text: cardOf(page, m[1]) }));

// Every page `who` can reach by following links from `start`, as one long text.
async function everythingSeenBy(app, who, start) {
  const seen = new Set();
  const queue = [...start];
  let all = '';
  while (queue.length && seen.size < 60) {
    const p = queue.shift();
    if (seen.has(p)) continue;
    seen.add(p);
    const res = await app.get(p, { as: who });
    if (res.status !== 200 || !/text\/html/.test(res.headers.get('content-type') || '')) continue;
    const body = await res.text();
    all += body;
    for (const m of body.matchAll(/href="(\/[^"#?]*)(?:\?[^"#]*)?(?:#[^"]*)?"/g)) {
      if (!/\.(css|js|svg|png|ics|woff2|txt)$/.test(m[1]) && !seen.has(m[1])) queue.push(m[1]);
    }
  }
  return { pages: [...seen], all };
}

// ----- the access table -----

test('the access table: asking and confirming are for the senior, a concern for their own volunteer', async () => {
  const app = await careApp();
  try {
    const { store } = app;
    assert.deepEqual(CARE_RULES.map((r) => `${r.method} ${r.path} ${r.roles.join(',')}`), [
      'POST /seniors/:id/ask senior',
      'POST /seniors/:id/ask/withdraw senior',
      'POST /contacts/:id/confirm senior',
      'POST /seniors/:id/concern volunteer',
    ]);
    for (const rule of CARE_RULES) assert.equal(typeof rule.own, 'function', `${rule.path} also checks whose it is`);
    const hal = { kind: 'senior', id: 's-harold' };
    const rosa = { kind: 'senior', id: 's-rosa' };
    const ethan = { kind: 'volunteer', id: 'v-ethan' };
    const maya = { kind: 'volunteer', id: 'v-maya' };
    const mike = { kind: 'family', id: 's-harold' };
    const ask = (viewer, id) => can(viewer, 'POST', `/seniors/${id}/ask`, { store, body: {} });
    const concern = (viewer, id) => can(viewer, 'POST', `/seniors/${id}/concern`, { store, body: {} });
    assert.equal(ask(hal, 's-harold'), true);
    assert.equal(ask(rosa, 's-harold'), false);
    assert.equal(ask(ethan, 's-harold'), false);
    assert.equal(ask(mike, 's-harold'), false);
    assert.equal(ask(null, 's-harold'), false, 'signed out');
    assert.equal(concern(ethan, 's-harold'), true);
    assert.equal(concern(maya, 's-harold'), false);
    assert.equal(concern(ethan, 's-dorothy'), false);
    assert.equal(concern(hal, 's-harold'), false);
    assert.equal(concern(mike, 's-harold'), false);
    assert.equal(concern(null, 's-harold'), false, 'signed out');
    // Marking a concern as followed up is the coordinator's job alone.
    for (const viewer of [hal, ethan, mike, null]) assert.equal(can(viewer, 'POST', '/admin/concerns/k-1/resolve', { store, body: {} }), false);
  } finally {
    app.close();
  }
});

// ----- ask for a call -----

test('a senior can ask for a call for themselves only, and has one open request at a time', async () => {
  const app = await careApp();
  try {
    const { store } = app;
    const own = await app.text('/seniors/s-harold', HAL);
    // The button is in the welcome at the top of the page.
    assert.match(own, /<section class="porch-hero senior-welcome"[\s\S]*?Ask for a call<\/button>/);
    assert.match(own, /<form method="post" action="\/seniors\/s-harold\/ask" class="inline-form">\s*<button type="submit" class="button button-large">Ask for a call<\/button>/);
    assert.match(own, /This is not for emergencies\. If you need help right now, call 911\./);
    // Nobody else is offered the button.
    for (const who of [ETHAN, MIKE, 'admin']) assert.doesNotMatch(await app.text('/seniors/s-harold', who), /action="\/seniors\/s-harold\/ask"/, who);

    // Not for someone else, whoever they are.
    for (const who of [ROSA, ETHAN, MAYA, MIKE]) {
      const res = await app.post('/seniors/s-harold/ask', {}, { as: who });
      assert.equal(res.status, 403, who);
    }
    const signedOut = await app.post('/seniors/s-harold/ask', {});
    assert.notEqual(signedOut.headers.get('location'), '/seniors/s-harold?msg=asked');
    assert.equal(store.requests.length, 0, 'nothing was saved');

    let res = await app.post('/seniors/s-harold/ask', {}, { as: HAL });
    assert.equal(res.status, 303);
    assert.equal(res.headers.get('location'), '/seniors/s-harold?msg=asked');
    assert.equal(store.requests.length, 1);
    const request = store.requests[0];
    assert.deepEqual({ seniorId: request.seniorId, status: request.status, createdAt: request.createdAt, closedAt: request.closedAt },
      { seniorId: 's-harold', status: 'open', createdAt: START.toISOString(), closedAt: null });

    // Pressing it again (a second tab, a double click) keeps the one request.
    res = await app.post('/seniors/s-harold/ask', {}, { as: HAL });
    assert.equal(res.status, 303);
    assert.equal(store.requests.length, 1);
    assert.equal(store.openRequestForSenior('s-harold').id, request.id);

    const asked = await app.text('/seniors/s-harold?msg=asked', HAL);
    assert.match(asked, /Thank you\. We passed it on, and someone will be in touch\./);
    assert.match(asked, /<h2 id="ask-heading">You asked for a call today\.<\/h2>/);
    assert.match(asked, /Ethan and the coordinator can see it\. You do not need to do anything else\./);
    assert.doesNotMatch(asked, /action="\/seniors\/s-harold\/ask"/, 'the button is not offered twice');
    assert.match(asked, /action="\/seniors\/s-harold\/ask\/withdraw"/);

    // A senior who does not exist is a 404 for the coordinator, and nothing is saved.
    assert.equal((await app.post('/seniors/s-nobody/ask', {}, { as: 'admin' })).status, 404);
    assert.equal(store.requests.length, 1);
  } finally {
    app.close();
  }
});

test('a request shows on the volunteer\'s week, the attention queue, the dashboard, and the street', async () => {
  const app = await careApp();
  try {
    const { store } = app;
    // Before: Hal is on the queue for other reasons, with another next step.
    const before = queueOf(await app.text('/admin/attention', 'admin')).find((c) => c.id === 's-harold');
    assert.doesNotMatch(before.text, /asked for a call|Call Hal back/);

    await app.post('/seniors/s-harold/ask', {}, { as: HAL });
    app.tick(24); // the next day

    const week = await app.text('/volunteers/v-ethan/week', ETHAN);
    assert.match(week, /<h2 id="asked-heading">Someone asked for a call<\/h2>/);
    assert.match(week, /<strong>Hal asked for a call yesterday\.<\/strong>/);
    assert.match(week, /<a class="button" href="\/contacts\?matchId=m-harold-ethan">Schedule or log a call with Hal<\/a>/);
    assert.match(week, /<span class="badge badge-asked"><span class="badge-icon" aria-hidden="true">☎<\/span> Asked for a call<\/span>/);
    // Another volunteer's week says nothing about it.
    assert.doesNotMatch(await app.text('/volunteers/v-maya/week', MAYA), /asked for a call|asked-heading|badge-asked/i);

    const hal = queueOf(await app.text('/admin/attention', 'admin')).find((c) => c.id === 's-harold');
    assert.match(hal.text, /<strong>Why:<\/strong> [^<]*asked for a call yesterday/);
    assert.match(hal.text, /<h3>Suggested next step: Call Hal back<\/h3>/);
    assert.match(hal.text, /Hal asked for a call yesterday\. Ask Ethan to call, or call yourself, then log it so the request is answered\./);
    assert.match(hal.text, /<a class="button" href="\/contacts\?seniorId=s-harold">Schedule or log a call with Hal<\/a>/);
    assert.match(hal.text, /badge-asked/);

    for (const [p, who] of [['/admin/dashboard', 'admin'], ['/dashboard', MIKE]]) {
      const dash = await app.text(p, who);
      assert.match(dash, /<span class="badge badge-asked"><span class="badge-icon" aria-hidden="true">☎<\/span> Asked for a call<\/span>/, p);
    }
    const dash = await app.text('/admin/dashboard', 'admin');
    assert.match(cardOf(dash, 's-harold'), /badge-asked/);
    assert.doesNotMatch(cardOf(dash, 's-dorothy'), /badge-asked/);
    assert.match(dash, /<li class="street-house sh-off sh-dropping sh-asked">\s*<a href="#senior-s-harold">[\s\S]*?<span class="street-note">Asked for a call<\/span>/);

    // The rule behind all of them (src/risk.js).
    const a = assessSenior(store.senior('s-harold'), {
      contacts: store.contactsForSenior('s-harold'), activeMatch: store.activeMatchForSenior('s-harold'),
      thresholdDays: 7, now: new Date(START.getTime() + 24 * HOUR), request: store.openRequestForSenior('s-harold'),
    });
    assert.deepEqual(a.asked, { at: START.toISOString(), days: 1 });
    assert.equal(a.concerns, 0);
    assert.equal(attentionReason(a), 'at_risk', 'the isolation flag still comes first for Hal');
  } finally {
    app.close();
  }
});

test('asking puts a Connected senior on the queue, and that is the reason given', async () => {
  const app = await careApp();
  try {
    const { store } = app;
    assert.deepEqual(ATTENTION_REASONS, ['concern', 'at_risk', 'needs_match', 'asked', 'dropping', 'missed']);
    const assess = (extra) => assessSenior(store.senior('s-dorothy'), {
      contacts: store.contactsForSenior('s-dorothy'), activeMatch: store.activeMatchForSenior('s-dorothy'), thresholdDays: 7, now: START, ...extra,
    });
    assert.equal(assess().status, 'ok');
    assert.equal(needsAttention(assess()), false);
    assert.equal(queueOf(await app.text('/admin/attention', 'admin')).some((c) => c.id === 's-dorothy'), false);

    await app.post('/seniors/s-dorothy/ask', {}, { as: DOROTHY });
    const asked = assess({ request: store.openRequestForSenior('s-dorothy') });
    assert.equal(needsAttention(asked), true);
    assert.equal(attentionReason(asked), 'asked');
    const card = queueOf(await app.text('/admin/attention', 'admin')).find((c) => c.id === 's-dorothy');
    assert.ok(card, 'Dorothy is on the queue now');
    assert.match(card.text, /<h3>Suggested next step: Call Dorothy back<\/h3>/);
    assert.match(await app.text('/admin', 'admin'), /<a href="\/seniors\/s-dorothy">Dorothy Jensen<\/a>: asked for a call today<\/li>/);
    // Her own page still carries no label about her.
    assert.doesNotMatch(await app.text('/seniors/s-dorothy', DOROTHY), /badge-asked|Needs attention/);
  } finally {
    app.close();
  }
});

test('logging a call made after the request answers it; an earlier one does not', async () => {
  const app = await careApp();
  try {
    const { store } = app;
    await app.post('/seniors/s-dorothy/ask', {}, { as: DOROTHY }); // Wednesday at noon
    app.tick(4); // 4 PM

    // A call from that morning, written down late, is not an answer.
    let res = await app.post('/contacts', { matchId: 'm-dorothy-maya', action: 'log', type: 'phone', date: '2026-11-04', time: '09:00', durationMinutes: '15' }, { as: MAYA });
    assert.equal(res.status, 303);
    assert.equal(store.openRequestForSenior('s-dorothy')?.status, 'open');
    assert.match(await app.text('/volunteers/v-maya/week', MAYA), /Dorothy asked for a call today\./);

    // A call at 3 PM, after she asked, is.
    res = await app.post('/contacts', { matchId: 'm-dorothy-maya', action: 'log', type: 'phone', date: '2026-11-04', time: '15:00', durationMinutes: '20' }, { as: MAYA });
    assert.equal(res.status, 303);
    assert.match(res.headers.get('location'), /^\/contacts\?msg=logged/);
    assert.equal(store.openRequestForSenior('s-dorothy'), null);
    const request = store.requests[0];
    assert.equal(request.status, 'answered');
    assert.equal(request.closedAt, new Date(START.getTime() + 4 * HOUR).toISOString());

    assert.doesNotMatch(await app.text('/volunteers/v-maya/week', MAYA), /asked for a call|asked-heading|badge-asked/i);
    assert.equal(queueOf(await app.text('/admin/attention', 'admin')).some((c) => c.id === 's-dorothy'), false, 'off the queue again');
    assert.doesNotMatch(cardOf(await app.text('/admin/dashboard', 'admin'), 's-dorothy'), /badge-asked/);
    // She can ask again another day: that is a new request.
    const own = await app.text('/seniors/s-dorothy', DOROTHY);
    assert.match(own, /action="\/seniors\/s-dorothy\/ask"/);
    await app.post('/seniors/s-dorothy/ask', {}, { as: DOROTHY });
    assert.deepEqual(store.requests.map((r) => r.status), ['answered', 'open']);
  } finally {
    app.close();
  }
});

test('marking a scheduled call done on its day answers the request too', async () => {
  const app = await careApp();
  try {
    const { store } = app;
    await app.post('/seniors/s-dorothy/ask', {}, { as: DOROTHY });
    const call = store.contacts.find((c) => c.seniorId === 's-dorothy' && c.status === 'scheduled');
    app.tick(24 * 3); // past the call on Friday afternoon
    const res = await app.post(`/contacts/${call.id}/complete`, {}, { as: MAYA });
    assert.equal(res.status, 303);
    assert.equal(store.openRequestForSenior('s-dorothy'), null);
    assert.equal(store.requests[0].status, 'answered');
  } finally {
    app.close();
  }
});

test('a senior can take the request back, and only their own', async () => {
  const app = await careApp();
  try {
    const { store } = app;
    await app.post('/seniors/s-harold/ask', {}, { as: HAL });
    for (const who of [ROSA, ETHAN, MIKE]) {
      assert.equal((await app.post('/seniors/s-harold/ask/withdraw', {}, { as: who })).status, 403, who);
    }
    assert.equal(store.openRequestForSenior('s-harold')?.status, 'open');

    app.tick(1);
    const res = await app.post('/seniors/s-harold/ask/withdraw', {}, { as: HAL });
    assert.equal(res.status, 303);
    assert.equal(res.headers.get('location'), '/seniors/s-harold?msg=ask_withdrawn');
    assert.equal(store.openRequestForSenior('s-harold'), null);
    assert.equal(store.requests[0].status, 'withdrawn');
    assert.ok(store.requests[0].closedAt);

    const own = await app.text('/seniors/s-harold?msg=ask_withdrawn', HAL);
    assert.match(own, /Okay\. Your request for a call has been taken back\./);
    assert.match(own, /action="\/seniors\/s-harold\/ask"/, 'the button is back');
    assert.doesNotMatch(await app.text('/volunteers/v-ethan/week', ETHAN), /asked for a call|badge-asked/i);
    assert.doesNotMatch(queueOf(await app.text('/admin/attention', 'admin')).find((c) => c.id === 's-harold').text, /asked for a call|Call Hal back/);

    // Taking back nothing changes nothing.
    assert.equal((await app.post('/seniors/s-harold/ask/withdraw', {}, { as: HAL })).status, 303);
    assert.equal(store.requests.length, 1);
  } finally {
    app.close();
  }
});

// ----- tell the coordinator -----

const NOTE = 'She sounded confused about what day it was, twice.';

test('a volunteer can raise a concern about their own senior only, and an empty note is refused', async () => {
  const app = await careApp();
  try {
    const { store } = app;
    const page = await app.text('/seniors/s-dorothy', MAYA);
    assert.match(page, /<section class="panel concern-panel" id="concern" aria-labelledby="concern-heading" tabindex="-1">/);
    assert.match(page, /<h2 id="concern-heading">Worried about Dorothy\?<\/h2>/);
    assert.match(page, /Only the coordinator reads it\. Dorothy and the family do not, and it is never sent to the AI\./);
    assert.match(page, /If someone may be in danger right now, call 911 first\./);
    assert.match(page, /<label for="field-note">What worried you\?<\/label>/);
    // The form is for the volunteer: not the senior, the family, or the coordinator.
    for (const who of [DOROTHY, KAREN, 'admin']) assert.doesNotMatch(await app.text('/seniors/s-dorothy', who), /action="\/seniors\/s-dorothy\/concern"/, who);

    for (const who of [ETHAN, LINDA, DOROTHY, KAREN, HAL]) {
      const res = await app.post('/seniors/s-dorothy/concern', { note: NOTE }, { as: who });
      assert.equal(res.status, 403, who);
    }
    assert.equal((await app.post('/seniors/s-harold/concern', { note: NOTE }, { as: MAYA })).status, 403, 'Maya is not Hal\'s volunteer');
    const signedOut = await app.post('/seniors/s-dorothy/concern', { note: NOTE });
    assert.notEqual(signedOut.headers.get('location'), '/seniors/s-dorothy?msg=concern_sent');
    assert.equal(store.concerns.length, 0);

    // Nothing to act on: blank, only spaces, only invisible characters.
    for (const note of ['', '    ', '​​']) {
      const res = await app.post('/seniors/s-dorothy/concern', { note }, { as: MAYA });
      assert.equal(res.status, 303);
      assert.equal(res.headers.get('location'), '/seniors/s-dorothy?concern=empty#concern', JSON.stringify(note));
    }
    const empty = await app.text('/seniors/s-dorothy?concern=empty', MAYA);
    assert.match(empty, /<p class="field-error" id="error-note"><span aria-hidden="true">⚠ <\/span>Write a sentence about what worried you\.<\/p>/);
    assert.match(empty, /<textarea id="field-note" name="note" rows="3" maxlength="300" aria-describedby="hint-note error-note" aria-invalid="true">/);
    // Too long is refused as well.
    const long = await app.post('/seniors/s-dorothy/concern', { note: 'x'.repeat(301) }, { as: MAYA });
    assert.equal(long.headers.get('location'), '/seniors/s-dorothy?concern=long#concern');
    assert.match(await app.text('/seniors/s-dorothy?concern=long', MAYA), /Keep it to 300 characters or fewer\./);
    assert.equal(store.concerns.length, 0, 'nothing was saved');

    const res = await app.post('/seniors/s-dorothy/concern', { note: `  ${NOTE}  ` }, { as: MAYA });
    assert.equal(res.status, 303);
    assert.equal(res.headers.get('location'), '/seniors/s-dorothy?msg=concern_sent');
    assert.equal(store.concerns.length, 1);
    const saved = store.concerns[0];
    assert.deepEqual({ seniorId: saved.seniorId, volunteerId: saved.volunteerId, note: saved.note, status: saved.status, createdAt: saved.createdAt },
      { seniorId: 's-dorothy', volunteerId: 'v-maya', note: NOTE, status: 'open', createdAt: START.toISOString() });

    // Maya is told it was sent, and is not shown the note again.
    const after = await app.text('/seniors/s-dorothy?msg=concern_sent', MAYA);
    assert.match(after, /Thank you\. The coordinator has been told and will follow up\./);
    assert.match(after, /You told the coordinator about a concern today\. They will follow up\./);
    assert.ok(!after.includes(NOTE));
  } finally {
    app.close();
  }
});

test('a concern is escaped, and reaches the coordinator at the top of the queue', async () => {
  const app = await careApp();
  try {
    const { store } = app;
    const evil = '<script>alert("k")</script> She did not know my name.';
    await app.post('/seniors/s-dorothy/concern', { note: evil }, { as: MAYA });
    app.tick(24);

    const page = await app.text('/admin/attention', 'admin');
    assert.doesNotMatch(page, /<script>alert/);
    const queue = queueOf(page);
    // Dorothy is Connected, and still comes before Hal (isolation risk) and Gene (no companion).
    assert.equal(queue[0].id, 's-dorothy');
    assert.ok(queue.findIndex((c) => c.id === 's-harold') > 0);
    assert.ok(queue.findIndex((c) => c.id === 's-eugene') > 0);
    const card = queue[0].text;
    assert.match(card, /<span class="badge badge-concern"><span class="badge-icon" aria-hidden="true">!<\/span> Concern raised<\/span>/);
    assert.match(card, /<strong>Why:<\/strong> A volunteer raised a concern/);
    assert.match(card, /<h3>A volunteer raised a concern<\/h3>/);
    assert.match(card, /<p><strong>Maya Patel, yesterday<\/strong><\/p>\s*<p class="concern-note">&lt;script&gt;alert\(&quot;k&quot;\)&lt;\/script&gt; She did not know my name\.<\/p>/);
    assert.match(card, /<h3>Suggested next step: Follow up on the concern<\/h3>/);
    assert.match(card, /Call Dorothy or their family contact today\. If it could be an emergency, call 911\./);
    assert.match(card, new RegExp(`<form method="post" action="/admin/concerns/${store.concerns[0].id}/resolve" class="inline-form">`));

    // The coordinator also sees it on Dorothy's page, the dashboard, the seniors list, and Home.
    const profile = await app.text('/seniors/s-dorothy', 'admin');
    assert.match(profile, /class="concern-note">&lt;script&gt;/);
    assert.match(profile, /badge-concern/);
    assert.match(cardOf(await app.text('/admin/dashboard', 'admin'), 's-dorothy'), /badge-concern/);
    assert.match(await app.text('/admin', 'admin'), /<a href="\/seniors\/s-dorothy">Dorothy Jensen<\/a>: a volunteer raised a concern<\/li>/);

    const a = assessSenior(store.senior('s-dorothy'), {
      contacts: store.contactsForSenior('s-dorothy'), activeMatch: store.activeMatchForSenior('s-dorothy'), thresholdDays: 7,
      now: START, concerns: store.openConcernsForSenior('s-dorothy'),
    });
    assert.equal(a.concerns, 1);
    assert.equal(needsAttention(a), true);
    assert.equal(attentionReason(a), 'concern');
  } finally {
    app.close();
  }
});

test('the family, the senior, and other volunteers never see a concern anywhere they can open', async () => {
  const app = await careApp();
  try {
    await app.post('/seniors/s-dorothy/concern', { note: NOTE }, { as: MAYA });
    const signs = /Concern raised|badge-concern|raised a concern|concern-note|concern-list|Follow up on the concern/;
    const starts = {
      [DOROTHY]: ['/seniors/s-dorothy', '/messages', '/account', '/help', '/home'],
      [KAREN]: ['/dashboard', '/seniors/s-dorothy', '/seniors/s-dorothy/summary', '/account', '/help', '/home'],
      [ETHAN]: ['/volunteers/v-ethan/week', '/volunteers/v-ethan', '/contacts', '/messages', '/account', '/help', '/home'],
      [HAL]: ['/seniors/s-harold', '/messages', '/account', '/help'],
      [MIKE]: ['/dashboard', '/seniors/s-harold', '/account', '/help'],
    };
    for (const [who, start] of Object.entries(starts)) {
      const { pages, all } = await everythingSeenBy(app, who, start);
      assert.ok(pages.length >= start.length, `${who} opened ${pages.length} pages`);
      assert.ok(!all.includes(NOTE), `${who} can read the note`);
      assert.doesNotMatch(all, signs, `${who} can tell a concern was raised`);
    }
    // Pages that are not theirs stay shut.
    for (const who of [DOROTHY, KAREN, ETHAN]) {
      assert.equal((await app.get('/admin/attention', { as: who })).status, 403, who);
      assert.equal((await app.get('/admin/dashboard', { as: who })).status, 403, who);
    }
    assert.equal((await app.get('/seniors/s-dorothy', { as: ETHAN })).status, 403);

    // Maya, who wrote it, sees that she told the coordinator and nothing more:
    // no note, no badge, and no sign of it on her week.
    const maya = await everythingSeenBy(app, MAYA, ['/volunteers/v-maya/week', '/volunteers/v-maya', '/seniors/s-dorothy', '/contacts', '/messages', '/account', '/help']);
    assert.ok(!maya.all.includes(NOTE));
    assert.doesNotMatch(maya.all, /Concern raised|badge-concern|concern-note|concern-list|Follow up on the concern/);
    assert.match(maya.all, /You told the coordinator about a concern today\. They will follow up\./);
    // Another volunteer's concern about the same senior would not show to her
    // either: the notice is about her own only.
    app.store.concerns[0].volunteerId = 'v-linda';
    assert.doesNotMatch(await app.text('/seniors/s-dorothy', MAYA), /You told the coordinator about a concern/);

    // The coordinator is the one reader.
    const admin = await app.text('/admin/attention', 'admin');
    assert.ok(admin.includes(NOTE));
  } finally {
    app.close();
  }
});

test('the family dashboard and summary count a senior with a concern exactly as before', async () => {
  const app = await careApp();
  try {
    const before = {
      dash: await app.text('/dashboard', KAREN),
      summary: await app.text('/seniors/s-dorothy/summary', KAREN),
      own: await app.text('/seniors/s-dorothy', DOROTHY),
    };
    await app.post('/seniors/s-dorothy/concern', { note: NOTE }, { as: MAYA });
    // Nothing on these pages moves, so a concern cannot be guessed from them.
    const main = (body) => body.slice(body.indexOf('<main'), body.indexOf('</main>'));
    assert.equal(main(await app.text('/dashboard', KAREN)), main(before.dash));
    assert.equal(main(await app.text('/seniors/s-dorothy/summary', KAREN)), main(before.summary));
    assert.equal(main(await app.text('/seniors/s-dorothy', DOROTHY)), main(before.own));
  } finally {
    app.close();
  }
});

test('a concern is never sent to the AI', async () => {
  const api = await fakeGemini();
  try {
    const app = makeApp({ live: true, baseUrl: api.baseUrl });
    api.setReply(() => geminiReply({ sparks: [1, 2, 3].map((n) => ({ text: `Starter ${n}?`, based_on: 'Interest' })) }));
    let res = await app.post('/seniors/s-dorothy/concern', { note: NOTE }, MAYA);
    assert.equal(res.location, '/seniors/s-dorothy?msg=concern_sent');
    assert.equal(app.store.concerns.length, 1);
    res = await app.post('/seniors/s-dorothy/sparks', { variant: '0' }, MAYA);
    assert.equal(res.location, '/seniors/s-dorothy?msg=sparks#sparks', 'the sparks came from the live API');
    assert.ok(api.received.length >= 1);
    for (const request of api.received) {
      assert.ok(!request.raw.includes(NOTE), 'the note left PorchLight');
      assert.doesNotMatch(request.raw, /confused|concern|worried/i);
    }
    // What is gathered for the AI has no place for it.
    const input = buildSparkInput(app.store.senior('s-dorothy'), app.store.contactsForSenior('s-dorothy'), START);
    assert.deepEqual(Object.keys(input).sort(), ['aboutMe', 'contactMethod', 'daysSince', 'interests', 'lastContactDay', 'lastContactType', 'name', 'now', 'season', 'seniorId', 'seniorLanguage', 'town']);
    assert.ok(!buildUserMessage(input).includes(NOTE));
  } finally {
    await api.close();
  }
});

test('the coordinator marks a concern as followed up, and it leaves the queue', async () => {
  const app = await careApp();
  try {
    const { store } = app;
    await app.post('/seniors/s-dorothy/concern', { note: NOTE }, { as: MAYA });
    const { id } = store.concerns[0];
    for (const who of [MAYA, DOROTHY, KAREN, ETHAN]) {
      assert.equal((await app.post(`/admin/concerns/${id}/resolve`, {}, { as: who })).status, 403, who);
    }
    assert.equal(store.concerns[0].status, 'open');
    assert.equal((await app.post('/admin/concerns/k-nope/resolve', {}, { as: 'admin' })).status, 404);

    app.tick(2);
    const res = await app.post(`/admin/concerns/${id}/resolve`, {}, { as: 'admin' });
    assert.equal(res.status, 303);
    assert.equal(res.headers.get('location'), '/admin/attention?msg=concern_resolved#senior-s-dorothy');
    assert.equal(store.concerns[0].status, 'resolved');
    assert.equal(store.concerns[0].resolvedAt, new Date(START.getTime() + 2 * HOUR).toISOString());
    assert.deepEqual(store.openConcernsForSenior('s-dorothy'), []);

    const page = await app.text('/admin/attention?msg=concern_resolved', 'admin');
    assert.match(page, /Marked as followed up\./);
    assert.equal(queueOf(page).some((c) => c.id === 's-dorothy'), false, 'Dorothy is Connected again, so she is off the queue');
    assert.ok(!page.includes(NOTE));
    assert.doesNotMatch(cardOf(await app.text('/admin/dashboard', 'admin'), 's-dorothy'), /badge-concern/);
    assert.doesNotMatch(await app.text('/seniors/s-dorothy', 'admin'), /concern-note|badge-concern/);
    // Maya's own notice goes too: there is nothing open to wait on.
    assert.doesNotMatch(await app.text('/seniors/s-dorothy', MAYA), /You told the coordinator about a concern/);
    // Pressing it twice keeps the first time.
    await app.post(`/admin/concerns/${id}/resolve`, {}, { as: 'admin' });
    assert.equal(store.concerns[0].resolvedAt, new Date(START.getTime() + 2 * HOUR).toISOString());
  } finally {
    app.close();
  }
});

// ----- did this call happen? -----

const lastDone = (store, seniorId) =>
  store.contactsForSenior(seniorId).filter((c) => c.status === 'completed').sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt))[0];

test('a senior is asked about their newest logged call, and "yes" shows a confirmed badge', async () => {
  const app = await careApp();
  try {
    const { store } = app;
    const call = lastDone(store, 's-dorothy');
    const own = await app.text('/seniors/s-dorothy', DOROTHY);
    assert.match(own, /<section class="panel welcome confirm-panel" id="confirm" aria-labelledby="confirm-heading">\s*<h2 id="confirm-heading">Did Maya call on [^<]+\?<\/h2>/);
    assert.match(own, /Your answer helps us keep the calendar right\. Nobody gets in trouble\./);
    assert.match(own, new RegExp(`<form method="post" action="/contacts/${call.id}/confirm" class="button-row">`));
    assert.deepEqual([...own.matchAll(/name="answer" value="(\w+)">([^<]+)</g)].map((m) => [m[1], m[2]]), [['yes', 'Yes'], ['no', 'No'], ['unsure', 'I&#39;m not sure']]);
    // Only the senior is asked.
    for (const who of [MAYA, KAREN, 'admin']) assert.doesNotMatch(await app.text('/seniors/s-dorothy', who), /confirm-panel|\/confirm"/, who);
    // Hal's last visit was 12 days ago: too long ago to ask about.
    assert.doesNotMatch(await app.text('/seniors/s-harold', HAL), /confirm-panel/);

    // An answer that is not one of the three is refused.
    assert.equal((await app.post(`/contacts/${call.id}/confirm`, { answer: 'maybe' }, { as: DOROTHY })).status, 400);
    assert.equal(call.confirmed, undefined);

    const res = await app.post(`/contacts/${call.id}/confirm`, { answer: 'yes' }, { as: DOROTHY });
    assert.equal(res.status, 303);
    assert.equal(res.headers.get('location'), '/seniors/s-dorothy?msg=confirmed');
    assert.equal(call.confirmed, 'yes');
    assert.equal(call.confirmedAt, START.toISOString());
    assert.equal(store.concerns.length, 0, 'a "yes" raises nothing');

    const badge = /<span class="badge badge-ok"><span class="badge-icon" aria-hidden="true">✓<\/span> Confirmed by Dorothy<\/span>/;
    const after = await app.text('/seniors/s-dorothy?msg=confirmed', DOROTHY);
    assert.match(after, /Thank you\. Your answer is saved\./);
    assert.ok(!after.includes(`/contacts/${call.id}/confirm`), 'she is not asked about the same call twice');
    assert.equal((after.match(/Confirmed by Dorothy/g) || []).length, 1, 'one call, one badge');
    for (const who of [DOROTHY, MAYA, KAREN, 'admin']) assert.match(await app.text('/seniors/s-dorothy', who), badge, who);

    // A second answer does not replace the first.
    await app.post(`/contacts/${call.id}/confirm`, { answer: 'no' }, { as: DOROTHY });
    assert.equal(call.confirmed, 'yes');
    assert.equal(store.concerns.length, 0);
  } finally {
    app.close();
  }
});

test('a senior who says "no" raises a concern only the coordinator sees', async () => {
  const app = await careApp();
  try {
    const { store } = app;
    const call = lastDone(store, 's-rosa');
    const res = await app.post(`/contacts/${call.id}/confirm`, { answer: 'no' }, { as: ROSA });
    assert.equal(res.status, 303);
    assert.equal(call.confirmed, 'no');
    assert.equal(store.concerns.length, 1);
    const concern = store.concerns[0];
    assert.deepEqual({ seniorId: concern.seniorId, volunteerId: concern.volunteerId, kind: concern.kind, contactId: concern.contactId, status: concern.status },
      { seniorId: 's-rosa', volunteerId: 'v-linda', kind: 'not_confirmed', contactId: call.id, status: 'open' });

    // The coordinator: top of the queue, with what to do, and no verdict about anyone.
    const queue = queueOf(await app.text('/admin/attention', 'admin'));
    assert.equal(queue[0].id, 's-rosa');
    assert.match(queue[0].text, /<strong>The senior said a logged call or visit did not happen \(today\)<\/strong>/);
    assert.match(queue[0].text, /Call the senior and Linda Okafor to find out what happened\. It may be a mix-up about the day\./);
    assert.match(queue[0].text, /<h3>Suggested next step: Ask about a visit Rosa does not remember<\/h3>/);

    // Nobody else: not Rosa, not her son, not Linda (it is no "you told the coordinator" of hers).
    const hidden = /said a logged call or visit did not happen|mix-up about the day|Concern raised|badge-concern|raised a concern|concern-note|You told the coordinator about a concern/;
    const starts = {
      [ROSA]: ['/seniors/s-rosa', '/messages', '/account', '/help'],
      'family:s-rosa': ['/dashboard', '/seniors/s-rosa', '/seniors/s-rosa/summary', '/account'],
      [LINDA]: ['/volunteers/v-linda/week', '/volunteers/v-linda', '/seniors/s-rosa', '/contacts', '/messages'],
    };
    for (const [who, start] of Object.entries(starts)) {
      const { all } = await everythingSeenBy(app, who, start);
      assert.doesNotMatch(all, hidden, who);
    }
    // No badge for a "no", and "not sure" raises nothing at all.
    assert.doesNotMatch(await app.text('/seniors/s-rosa', 'admin'), /Confirmed by Rosa/);
    const other = lastDone(store, 's-dorothy');
    await app.post(`/contacts/${other.id}/confirm`, { answer: 'unsure' }, { as: DOROTHY });
    assert.equal(other.confirmed, 'unsure');
    assert.equal(store.concerns.length, 1);
    assert.doesNotMatch(await app.text('/seniors/s-dorothy', 'admin'), /Confirmed by Dorothy|badge-concern/);

    // Followed up like any other concern.
    await app.post(`/admin/concerns/${concern.id}/resolve`, {}, { as: 'admin' });
    assert.equal(queueOf(await app.text('/admin/attention', 'admin')).some((c) => /did not happen/.test(c.text)), false);
  } finally {
    app.close();
  }
});

test('nobody can confirm a call that is not their own', async () => {
  const app = await careApp();
  try {
    const { store } = app;
    const call = lastDone(store, 's-dorothy');
    for (const who of [HAL, ROSA, MAYA, ETHAN, KAREN]) {
      for (const answer of ['yes', 'no']) {
        const res = await app.post(`/contacts/${call.id}/confirm`, { answer }, { as: who });
        assert.equal(res.status, 403, `${who} answered ${answer}`);
      }
    }
    const signedOut = await app.post(`/contacts/${call.id}/confirm`, { answer: 'no' });
    assert.notEqual(signedOut.headers.get('location'), '/seniors/s-dorothy?msg=confirmed');
    assert.equal(call.confirmed, undefined);
    assert.equal(store.concerns.length, 0);

    // Her own call that has not happened yet cannot be confirmed either.
    const scheduled = store.contacts.find((c) => c.seniorId === 's-dorothy' && c.status === 'scheduled');
    assert.equal((await app.post(`/contacts/${scheduled.id}/confirm`, { answer: 'yes' }, { as: DOROTHY })).status, 404);
    assert.equal(scheduled.confirmed, undefined);
    assert.equal((await app.post('/contacts/c-nope/confirm', { answer: 'yes' }, { as: DOROTHY })).status, 403);
  } finally {
    app.close();
  }
});
