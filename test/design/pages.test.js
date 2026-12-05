// Two pages anyone can open, and one list they share:
//   - /roadmap: what comes next, linked from the footer and the end of the tour
//   - /about-ai: the two small jobs AI does, with the exact lines that are sent
//   - /safety and /about-ai print the same "what is sent" list, from one place
// Plus the account page: only seniors and volunteers are asked which languages
// they speak. The real app on a temporary data file.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from '../helpers/server.js';
import { EN } from '../../src/i18n/index.js';
import { SITE_PAGES } from '../../src/views/site/index.js';
import { SITE_RULES, EVERYONE } from '../../src/views/site/access.js';
import { SPARK_FIELDS_SENT } from '../../src/views/pages/home.js';
import { buildUserMessage } from '../../src/sparks/live.js';
import { can } from '../../src/roles/access.js';

let app;
before(async () => { app = await startApp({ prefix: 'porchlight-pages-test-' }); });
after(() => app.close());

const VIEWERS = [null, 'senior:s-harold', 'volunteer:v-ethan', 'family:s-harold', 'admin'];
const page = async (p, who) => {
  const res = await app.get(p, who ? { as: who } : {});
  assert.equal(res.status, 200, `${p} as ${who || 'a visitor'}`);
  return res.text();
};
const mainOf = (body) => body.slice(body.indexOf('<main'), body.indexOf('</main>'));
const words = (markup) => markup.replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
// A catalog key left on screen ("site.roadmap.title") means the words are missing.
const RAW_KEY = /\b(?:core|site|auth|lang|translate)\.[a-z][A-Za-z0-9]*(?:\.[A-Za-z0-9]+)+\b/;
// The first list of what is sent, as the lines a reader sees.
const sentList = (main, headingId) => {
  const from = main.indexOf(`id="${headingId}"`);
  assert.ok(from >= 0, `a section with id ${headingId}`);
  const list = main.slice(main.indexOf('<ul class="plain-list">', from), main.indexOf('</ul>', main.indexOf('<ul class="plain-list">', from)));
  return [...list.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => words(m[1]).trim());
};

test('/roadmap and /about-ai open for everyone, with one h1 and no catalog keys left on screen', async () => {
  for (const p of ['/roadmap', '/about-ai']) {
    for (const who of VIEWERS) {
      for (const cookie of ['', 'textsize=xlarge']) {
        const res = await app.get(p, { ...(who ? { as: who } : {}), ...(cookie ? { cookie } : {}) });
        assert.equal(res.status, 200, `${p} as ${who || 'a visitor'}`);
        const body = await res.text();
        assert.equal((body.match(/<h1[\s>]/g) || []).length, 1, `${p} as ${who || 'a visitor'} has exactly one h1`);
        const text = words(mainOf(body));
        assert.doesNotMatch(text, RAW_KEY, `${p} shows a catalog key`);
        assert.doesNotMatch(text, /\{[a-zA-Z]+\}|undefined|\[object Object\]|NaN/, `${p} has an unfilled blank`);
        // Headings go down one level at a time, and every section is named by its heading.
        const levels = [...mainOf(body).matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
        assert.equal(levels[0], 1, p);
        for (let i = 1; i < levels.length; i++) assert.ok(levels[i] <= levels[i - 1] + 1, `${p}: h${levels[i - 1]} is followed by h${levels[i]}`);
        for (const [, id] of mainOf(body).matchAll(/<section[^>]* aria-labelledby="([\w-]+)"/g)) assert.ok(body.includes(` id="${id}"`), `${p}: #${id} exists`);
      }
    }
  }
});

test('/roadmap is a public page like the others: in the site list, the access table, and the footer', async () => {
  assert.ok(SITE_PAGES['/roadmap'], '/roadmap is one of the site pages');
  assert.equal(SITE_PAGES['/roadmap'][0], 'site.roadmap.title');
  assert.deepEqual(SITE_RULES.find((r) => r.path === '/roadmap'), { method: 'GET', path: '/roadmap', roles: EVERYONE, note: 'public website' });
  for (const viewer of [null, { kind: 'senior', id: 's-harold' }, { kind: 'volunteer', id: 'v-ethan' }, { kind: 'family', id: 's-harold' }]) {
    assert.equal(can(viewer, 'GET', '/roadmap', { store: app.store }), true);
    assert.equal(can(viewer, 'POST', '/roadmap', { store: app.store, body: {} }), false, 'there is nothing to post');
  }
  // Every page's footer links to it, signed in or not.
  for (const [p, who] of [['/', null], ['/safety', null], ['/tour', null], ['/admin', 'admin'], ['/dashboard', 'family:s-harold'], ['/seniors/s-harold', 'senior:s-harold']]) {
    const body = await page(p, who);
    const footer = body.slice(body.indexOf('<footer class="site-footer">'), body.indexOf('</footer>'));
    assert.match(footer, /<li><a href="\/roadmap">What comes next<\/a><\/li>/, p);
  }
  const body = await page('/roadmap');
  assert.match(body, /<title>What comes next · PorchLight<\/title>/);
  const main = mainOf(body);
  assert.match(main, /<h1>What comes next<\/h1>/);
  assert.match(main, /PorchLight is a working prototype\. No real program, senior, or family uses it yet\./);
  // Its parts, in order.
  const headings = [...main.matchAll(/<h2 id="([\w-]+)">([^<]+)<\/h2>/g)].map((m) => m[2]);
  for (const heading of ['Before any real name goes in', 'A first pilot', 'How we would know it works', 'What we would build next, in order', 'AI: today, next, and never', 'Situations we planned for']) {
    assert.ok(headings.includes(heading), heading);
  }
  // Honest about what is built, what is planned, and what was decided against.
  for (const stage of ['Built today', 'Planned', 'Decided against']) assert.match(main, new RegExp(`<h3>${stage}</h3>`));
  assert.match(words(main), /Never: AI does not decide who is matched, who is flagged, or who can see what, and it does not listen to calls\./);
  assert.match(words(main), /A security review by a professional\. Students built this, and it has not had one\./);
  // The pictures are decoration.
  assert.doesNotMatch(main, /<svg(?![^>]*aria-hidden="true")/);
  // Every site.roadmap.* string in the catalog is on the page: nothing was written and then left out.
  const text = words(main).replace(/\s+/g, ' ');
  for (const [key, value] of Object.entries(EN).filter(([k]) => k.startsWith('site.roadmap.'))) {
    assert.ok(text.includes(value.replace(/\s+/g, ' ')), `${key} is shown`);
  }
});

test('/about-ai: two small jobs, the mode right now, and the exact lines that are sent', async () => {
  const body = await page('/about-ai');
  const main = mainOf(body);
  assert.match(main, /<h1>How the AI works<\/h1>/);
  assert.match(words(main), /two small jobs/);
  const headings = [...main.matchAll(/<h2 id="([\w-]+)">/g)].map((m) => m[1]);
  assert.deepEqual(headings, ['mode-heading', 'what-heading', 'translate-heading', 'fallback-heading', 'never-heading', 'future-heading']);
  // This app runs offline, and the page says so (the footer badge agrees).
  assert.match(main, /<section class="panel mode-panel-mock" aria-labelledby="mode-heading">/);
  assert.match(body, /<a class="mode-badge mode-mock" href="\/about-ai">AI: Offline mode<\/a>/);

  // The example is the real request for a made-up senior, in English, and can be reached by keyboard to scroll.
  const example = /<pre class="ai-example" lang="en" dir="ltr" tabindex="0" aria-label="([^"]+)">([\s\S]*?)<\/pre>/.exec(main);
  assert.ok(example, 'the example box');
  assert.ok(example[1].trim());
  const lines = words(example[2]).split('\n');
  assert.deepEqual(lines.map((l) => l.split(':')[0]), ['Today', "Senior's preferred name", "Senior's town", 'Interests', 'About them', 'Last contact with a PorchLight volunteer', 'Upcoming contact type']);
  // Built by the same function the live request uses, so the page cannot drift from the code.
  const rebuilt = buildUserMessage({
    name: 'Hal', town: 'Carmel', interests: ['basketball', 'history', 'veterans', 'cars', 'games'],
    aboutMe: 'Army veteran who ran a hardware store on Main Street for 35 years. Lifelong Indiana basketball fan. Widowed in 2024 and misses having someone to talk sports with.',
    daysSince: 12, lastContactType: 'visit', contactMethod: 'visit', season: 'fall', now: new Date('2026-11-29T17:00:00Z'),
  });
  // The first line is today's date, so it changes; every other line is fixed.
  assert.match(lines[0], /^Today: \w+, \w+ \d+, \d{4} \((winter|spring|summer|fall)\)$/);
  assert.equal(lines.slice(1).join('\n'), rebuilt.split('\n').slice(1).join('\n'));
  // Nobody from the demo data is used as the example beyond a first name: no family, no notes.
  for (const s of app.store.seniors) if (s.caregiver?.name) assert.ok(!example[2].includes(s.caregiver.name));
  for (const c of app.store.contacts.filter((x) => x.notes)) assert.ok(!main.includes(c.notes), 'a call note is on /about-ai');
});

test('/safety and /about-ai print the same list of what is sent', async () => {
  const safety = sentList(mainOf(await page('/safety')), 'ai-heading');
  const about = sentList(mainOf(await page('/about-ai')), 'what-heading');
  assert.deepEqual(safety, about);
  // One line for each field, in the order the request is written.
  assert.deepEqual(SPARK_FIELDS_SENT, ['name', 'town', 'interests', 'aboutMe', 'days', 'type', 'date', 'language']);
  assert.deepEqual(about, SPARK_FIELDS_SENT.map((f) => EN[`core.about.sent.${f}`]));
  assert.equal(new Set(about).size, SPARK_FIELDS_SENT.length, 'no line twice');
  for (const line of about) assert.ok(line && !RAW_KEY.test(line), line);
  // The list covers everything the request really carries.
  assert.match(about.join('\n'), /first name/);
  assert.match(about.join('\n'), /town/i);
  assert.match(about.join('\n'), /phone numbers and email addresses removed/);
  // And both pages say what is never sent, right beside it.
  assert.match(words(mainOf(await page('/safety'))), /Never sent to AI: family contact details and call notes\./);
  assert.match(mainOf(await page('/about-ai')), /<h2 id="never-heading">/);
  // The same for a signed-in reader.
  assert.deepEqual(sentList(mainOf(await page('/safety', 'family:s-harold')), 'ai-heading'), sentList(mainOf(await page('/about-ai', 'family:s-harold')), 'what-heading'));
});

test('the account page asks seniors and volunteers which languages they speak, and nobody else', async () => {
  const account = async (who) => {
    const main = mainOf(await page('/account', who));
    assert.match(main, /<form method="post" action="\/account"/, who);
    return main;
  };
  // Seniors and volunteers are paired by language, so they are asked.
  for (const who of ['senior:s-harold', 'volunteer:v-ethan']) {
    const main = await account(who);
    assert.match(main, /<legend>Languages spoken<\/legend>/, who);
    assert.match(main, /name="translateHelp"/, who);
  }
  // A family member and the coordinator are not: no question, and no line about it.
  for (const who of ['family:s-harold', 'admin']) {
    const main = await account(who);
    assert.doesNotMatch(main, /Languages spoken/, who);
    assert.doesNotMatch(main, /name="translateHelp"|name="lang\d|name="languages/, who);
    // The language the pages are shown in is still theirs to choose.
    assert.match(main, /name="uiLanguage"/, who);
    // Saving the short form works.
    const res = await app.post('/account', { name: who === 'admin' ? 'Casey Reed' : 'Mike Whitaker', uiLanguage: 'en' }, { as: who });
    assert.equal(res.status, 303, who);
  }
});
