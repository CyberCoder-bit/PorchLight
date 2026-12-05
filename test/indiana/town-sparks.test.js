// Sparks use the senior's own town. The community's local touches (the Monon
// Trail, the Palladium) are for seniors who live in that town; a senior in
// Westfield or Fishers is never asked about Carmel's places as if they were
// theirs. Checked for the offline sparks, the LIVE request, and over HTTP.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateMockSparks } from '../../src/sparks/mock.js';
import { INDIANA_TOUCHES } from '../../src/sparks/templates.js';
import { buildUserMessage, systemPromptFor, SYSTEM_PROMPT } from '../../src/sparks/live.js';
import { buildSparkInput } from '../../src/sparks/index.js';
import { COMMUNITY, COMMUNITIES } from '../../src/community.js';
import { INTERESTS } from '../../src/vocab.js';
import { fromLocal } from '../../src/tz.js';
import { buildSeedData } from '../../src/seed.js';
import { makeApp, fakeGemini, geminiReply, userOf, systemOf } from '../translate/helpers.js';

process.env.TZ = 'America/Indiana/Indianapolis';

const CARMEL_ONLY = /Carmel|Monon|Palladium|Christkindl|Arts & Design|Morse|Geist|Farmers Market/i;
const IDS = INTERESTS.map((i) => i.id);
const carmel = COMMUNITIES.carmel;
const carmelTouches = carmel.localTouches.map((t) => t.text.replace('{town}', 'Carmel'));

// Many inputs: every month, several gaps, interest mixes, and variants.
function* inputs(town) {
  for (let month = 1; month <= 12; month++) {
    const now = fromLocal(2026, month, 15, 12);
    for (let k = 0; k < IDS.length; k++) {
      for (const interests of [[], [IDS[k]], [IDS[k], IDS[(k + 3) % IDS.length]]]) {
        for (const daysSince of [null, 2, 14]) {
          for (let variant = 0; variant < 3; variant++) {
            yield [{ seniorId: `s-${k}`, name: 'Pat', town, interests, daysSince, lastContactDay: daysSince == null ? null : '2026-10-30', now }, variant];
          }
        }
      }
    }
  }
}

test("a senior outside the community's town never gets its name or its local touches", () => {
  assert.ok(carmelTouches.length >= 5, 'the Carmel profile has local touches to keep away');
  for (const town of ['Westfield', 'Fishers', 'Indianapolis', 'Evansville']) {
    let named = 0;
    let statewide = 0;
    const indiana = new Set(INDIANA_TOUCHES.map((t) => t.text.replace('{town}', town)));
    for (const [input, variant] of inputs(town)) {
      const { sparks } = generateMockSparks(input, variant, carmel);
      assert.equal(sparks.length, 3);
      for (const s of sparks) {
        assert.doesNotMatch(s.text, CARMEL_ONLY, `${town}: ${s.text}`);
        assert.ok(!carmelTouches.includes(s.text), `${town} got a Carmel touch: ${s.text}`);
        assert.doesNotMatch(s.text, /\{\w+\}/, 'no unfilled placeholders');
        assert.doesNotMatch(s.basedOn, CARMEL_ONLY);
        if (s.text.includes(town)) named++;
        if (indiana.has(s.text)) statewide++;
      }
    }
    // They are not left with nothing local: their own town's name, and the statewide touches.
    assert.ok(named > 0, `${town}: sparks use the senior's own town name`);
    assert.ok(statewide > 0, `${town}: statewide Indiana touches show up`);
  }
});

test("a senior in the community's town still gets its local touches, and no town means the community's", () => {
  for (const town of ['Carmel', null, undefined, '']) {
    let local = 0;
    for (const [input, variant] of inputs(town)) {
      for (const s of generateMockSparks(input, variant, carmel).sparks) if (carmelTouches.includes(s.text)) local++;
    }
    assert.ok(local > 0, `town ${JSON.stringify(town)}: Carmel touches show up`);
  }
  // Leaving the town out is the same as living in the community's town.
  const [input] = inputs(undefined).next().value;
  assert.deepEqual(generateMockSparks(input, 0, carmel), generateMockSparks({ ...input, town: 'Carmel' }, 0, carmel));
  assert.deepEqual(generateMockSparks(input, 0), generateMockSparks(input, 0, COMMUNITY));
});

test('the town changes only the local parts: the same senior gets the same opener in any town', () => {
  const base = { seniorId: 's-x', name: 'Hal', interests: ['basketball', 'history'], daysSince: 12, lastContactDay: '2026-10-21', now: fromLocal(2026, 11, 2, 12) };
  const here = generateMockSparks({ ...base, town: 'Carmel' }, 0, carmel);
  const there = generateMockSparks({ ...base, town: 'Westfield' }, 0, carmel);
  assert.equal(there.sparks[0].basedOn, here.sparks[0].basedOn);
  assert.match(there.sparks[0].basedOn, /12 days since last contact, warm reconnect/);
  assert.equal(there.sparks[0].text.replaceAll('Westfield', 'Carmel'), here.sparks[0].text, 'the opener is chosen before anything local');
  // And it is still the same every time it is asked for.
  assert.deepEqual(generateMockSparks({ ...base, town: 'Westfield' }, 0, carmel), there);
});

test("what is gathered for a spark includes the senior's own town", () => {
  const now = fromLocal(2026, 11, 4, 12);
  const db = buildSeedData(now);
  const input = (id) => buildSparkInput(db.seniors.find((s) => s.id === id), db.contacts.filter((c) => c.seniorId === id), now);
  assert.equal(input('s-rosa').town, 'Westfield');
  assert.equal(input('s-samira').town, 'Fishers');
  assert.equal(input('s-harold').town, 'Carmel');
  // Older records with no town fall back to the community's when the spark is written.
  assert.equal(buildSparkInput({ id: 's-old', name: 'Old Record', interests: [], contactMethod: 'phone' }, [], now).town, null);

  // Rosa lives in Westfield: none of Carmel's places, in any variant.
  for (let variant = 0; variant < 40; variant++) {
    for (const s of generateMockSparks(input('s-rosa'), variant).sparks) assert.doesNotMatch(s.text, CARMEL_ONLY, `variant ${variant}: ${s.text}`);
  }
});

test("the LIVE request names the senior's town on its own line, and the prompt tells the AI to use that one", () => {
  const base = { name: 'Rosa', interests: ['gardening'], aboutMe: '', daysSince: 5, lastContactType: 'video', contactMethod: 'video', season: 'fall', now: fromLocal(2026, 11, 4, 12) };
  const lines = buildUserMessage({ ...base, town: 'Westfield' }).split('\n');
  assert.equal(lines[1], "Senior's preferred name: Rosa");
  assert.equal(lines[2], "Senior's town: Westfield, Indiana");
  assert.equal(lines.filter((l) => l.startsWith("Senior's town:")).length, 1);
  assert.doesNotMatch(lines.join('\n'), /Carmel/);
  // No town on file: no line at all, rather than someone else's town.
  for (const town of [null, undefined, '']) {
    const without = buildUserMessage({ ...base, town });
    assert.doesNotMatch(without, /Senior's town/);
    assert.equal(without.split('\n').length, lines.length - 1);
  }
  // The system prompt points at that line, and does not offer the program's town as "local".
  for (const prompt of [SYSTEM_PROMPT, systemPromptFor(COMMUNITIES.evansville)]) {
    assert.match(prompt, /something local to the senior's own town \(given in the user message\) when it fits naturally/);
    assert.match(prompt, /Only mention a local place or event if you are sure it is real; otherwise keep it general\./);
    assert.doesNotMatch(prompt, /something local to (Carmel|Evansville)/);
  }
});

test('over HTTP: the live API is sent the town of the senior on the page', async () => {
  const api = await fakeGemini();
  try {
    const app = makeApp({ live: true, baseUrl: api.baseUrl });
    api.setReply(() => geminiReply({ sparks: [1, 2, 3].map((n) => ({ text: `Starter ${n}?`, based_on: 'Interest', text_senior_language: `Frase ${n}` })) }));
    for (const [id, town] of [['s-rosa', 'Westfield'], ['s-harold', 'Carmel'], ['s-samira', 'Fishers']]) {
      const before = api.received.length;
      const res = await app.post(`/seniors/${id}/sparks`, { variant: '0' });
      assert.equal(res.status, 303, id);
      assert.equal(api.received.length, before + 1, `${id}: one request`);
      const { body } = api.received.at(-1);
      assert.match(userOf(body), new RegExp(`^Senior's town: ${town}, Indiana$`, 'm'), id);
      if (town !== 'Carmel') assert.doesNotMatch(userOf(body), /Carmel/, `${id}: the program's town is not passed off as theirs`);
      assert.match(systemOf(body), /the senior's own town \(given in the user message\)/);
    }
  } finally {
    await api.close();
  }
});

test('over HTTP, offline: Rosa in Westfield never sees a Carmel place; Hal in Carmel does', async () => {
  const app = makeApp();
  const seen = { 's-rosa': [], 's-harold': [] };
  for (const id of Object.keys(seen)) {
    for (let variant = 0; variant < 25; variant++) {
      const res = await app.post(`/seniors/${id}/sparks`, { variant: String(variant) });
      assert.equal(res.status, 303);
      seen[id].push(...app.store.latestSparkSet(id).sparks.map((s) => s.text));
    }
  }
  for (const text of seen['s-rosa']) assert.doesNotMatch(text, CARMEL_ONLY, text);
  assert.ok(seen['s-harold'].some((text) => CARMEL_ONLY.test(text)), 'Hal gets a Carmel touch in some variant');
  // The page shows what was saved, so Rosa's volunteer reads no Carmel place either.
  const page = await app.get('/seniors/s-rosa', 'volunteer:v-linda');
  const sparks = page.text.slice(page.text.indexOf('<ol class="sparks">'), page.text.indexOf('</ol>', page.text.indexOf('<ol class="sparks">')));
  assert.ok(sparks.length > 0);
  assert.doesNotMatch(sparks, CARMEL_ONLY);
});
