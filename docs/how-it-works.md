# How PorchLight works

## The 2-minute tour

The tour at `/tour` has 11 stops, each with a button that opens it. The first four tell Hal's
story with one click each:

1. **See it as Hal's son**
2. **Conversation sparks for Hal**
3. **Ethan's week: log the visit**
4. **Be Hal: ask for a call**
5. **Samira reads Arabic**
6. **Sparks in two languages**
7. **Every senior is a porch**
8. **The Needs attention list**
9. **Match Gene with a companion**
10. **Start the story over**
11. **Get help in Indiana, and the Accessibility menu**

Stops 7 to 10 are the coordinator's and need the coordinator sign-in.

## Porch lights (`src/views/porch.js`)

Every senior is drawn as PorchLight's own mark, so the logo is the status picture.

| Picture | Status |
|---|---|
| A lit doorway | Connected |
| A dim doorway | Check in soon |
| An empty, unlit doorway | Isolation risk |
| A dashed doorway with a plus | Needs a companion |

The four differ in shape, not only color, and the status word is always beside them. The Family
Dashboard and the coordinator's home open with a street of every senior's porch. A family member
sees one large porch for their own senior. A senior's own page always shows a lit porch and never
a risk label about them. When a logged call turns a light back on, the page says so.

## Accounts and who sees what

- **Passwords** are hashed with PBKDF2-SHA256 (40,000 iterations, a random salt per user).
- **Sessions** use a random token in an HttpOnly, SameSite=Lax cookie (Secure on https). Only the
  token's SHA-256 is stored, and a session lasts 8 hours.
- **Rate limits:** at most 5 wrong passwords per email and address in 15 minutes, and 5 new accounts
  per address in an hour.
- **Sign-up** is open to seniors, volunteers, and family members. New volunteers wait for a
  coordinator's approval. A family member enters the senior's family code, and a coordinator
  approves the link.
- **Access** is one table (`src/roles/access.js`), checked on the server before every request. A
  volunteer sees only their own week, seniors (first name, interests, languages, free times), and
  calls. A family member sees only their own senior's card, page, and weekly summary, never call
  notes. Signed out, you see only the public website, the tour, Get help, and `/about-ai`.
- **The coordinator's pages** are under `/admin`, hidden from search engines and not linked from
  the public site.

## Matching (`src/matching.js`)

A volunteer is suggested only if they have room, share at least one weekly time slot, offer the
senior's preferred contact method, live in the same county for in-person visits, are approved, and
share a language with the senior at conversational level or better. The one exception: if both
people turned on translate help, a pair with no shared language is allowed.

| Points | For |
|---|---|
| +3 | each shared interest |
| +2 | each shared time slot (up to 5) |
| +4 | a shared language |
| +1 | a volunteer with no seniors yet |

Ties go to the volunteer with fewer seniors. The match page shows each suggestion's points and why
every other volunteer was left out. A coordinator always makes the final choice.

## The isolation-risk flag (`src/risk.js`)

Only completed calls and visits count.

| Flag | Rule (default threshold: 7 days) |
|---|---|
| ⚠ Isolation risk | No completed contact for more than the threshold |
| ◷ Check in soon | Within 2 days of the threshold, or newly matched and waiting for the first call |
| ✚ Needs a companion | Not matched with a volunteer |
| ✓ Connected | Regular contact is happening |
| ↓ Contact dropping | Check-ins in the last 4 weeks fell to half or less of the 4 weeks before |

A flag is about PorchLight's own calls and visits. PorchLight cannot see time spent with family,
neighbors, or other programs, and the dashboard says so.

A senior **needs attention** if they're at isolation risk, need a companion, have contact
dropping, had a missed call in the last 14 days, asked for a call, or have a concern a volunteer
raised. One function decides this for Home, the
dashboard, and Needs attention, so the numbers always agree. A coordinator can change the threshold
(1 to 60 days). Each senior's card has a weekly chart with a table view of the same numbers.

## Ask for a call, concerns, and confirming a visit (`src/care/`)

- **Ask for a call.** A senior presses one button on their own page. Their companion's week and
  the coordinator's list show it until a call or visit is logged, or the senior takes it back. The
  button says it is not for emergencies.
- **Tell the coordinator.** A volunteer writes a short note about something that worried them.
  Only the coordinator reads it. It goes to the top of Needs attention until it is marked as
  followed up. The family and the senior never see it, and it is never sent to the AI.
- **A call nobody answered.** The volunteer is told to try again and then tell the coordinator.
  For two days the coordinator's next step is "Check on them today."
- **Confirming a visit.** For a week after a call is logged, the senior's page asks "Did Ethan
  visit on Saturday?" with Yes, No, and I'm not sure. A "no" goes quietly to the coordinator. The
  flags never depend on the answer.
- **Volunteers under 18** say so when they sign up, need a parent or guardian's yes, and are
  matched for phone and video calls only. When approving a volunteer, the coordinator records
  that orientation and a reference or background check were done.

## Conversation sparks (`src/sparks/`)

Talking to someone decades older can feel awkward. A spark is three short starters built from the
senior's interests and "about me" text, how long it's been since the last call, the season, and
local touches for the senior's own town.

| | Offline (default) | LIVE |
|---|---|---|
| Needs a key? | No | Yes: `GEMINI_API_KEY` (free) |
| How | A hand-written template bank, picked by a seeded random generator | Gemini writes them |
| Repeatable? | Yes; **Show different sparks** moves to the next set | No |
| If it fails | n/a | Falls back to offline sparks and says why |

- When a senior's main language isn't the volunteer's, each spark also comes in the senior's
  language, in both modes. It can be opened as a large card to hold up or read aloud.
- Above the sparks, **Pick up where you left off** shows the volunteer's own note from the last
  call and their reminder for the next one. Notes are never sent to the AI.
- Every set is labeled "Suggestions only" with its source.

**What is sent to the AI** (the same list is on `/about-ai` and `/safety`): the senior's preferred
first name, their town, their interests, their "about me" text with phone numbers and emails
removed, days since the last contact, whether that was a call or a visit and which comes next,
today's date and season, and the name of their main language when it isn't English. `/about-ai`
shows the exact lines for a made-up senior. Family contacts, call notes, missed-call reasons, and
concerns are never sent. AI is never used for matching, risk flags, or access.

## Messages and translation (`src/translate/`)

A matched pair can write to each other, and each message shows in the reader's language with
"Show original". There's also a phrase card and a conversation helper.

| | Offline (default) | LIVE |
|---|---|---|
| Translated | The ready-made demo messages and the phrase card | Any message a person writes |
| Sent to the AI | Nothing | Only the text and the two language names |
| Before sending | One notice: nothing leaves PorchLight (none at all for a pair who share a language) | One notice: the text will be sent to Gemini |
| Limits | None | 30 per account and 300 in total per day, cached |

Every translated message is labeled as a machine translation that may contain mistakes.

## Languages (`src/i18n/`)

- **Interface:** English, Spanish, Simplified Chinese, Burmese, Haitian Creole, German, Arabic
  (right to left), and Vietnamese, chosen from Census data ([research](research.md), section 4).
  The choice is saved on your account, or comes from a cookie, then your browser, then English.
- All languages besides English are machine-translated and need a native speaker's review.
- **Spoken languages** are a longer list used for matching, including Hakha Chin and Pennsylvania
  Dutch, which have no interface because we can't check a translation.

## Towns and time zones

- `src/towns/index.js` lists 66 towns in 52 of Indiana's 92 counties. Every list can be filtered by
  town. Phone and video calls work statewide; in-person visits need the same county.
- Indiana has two time zones (12 counties use Central time), so each deployment serves one time
  zone and every date goes through one clock (`src/tz.js`).
- Daylight-saving days are handled: a time that doesn't exist is rejected, and a time that happens
  twice uses the first one.

## Accessibility

- An **Accessibility** menu on every page: text size (A, A+, A++), standard or high contrast, and
  light, dark, or device theme. It works without JavaScript.
- Text contrast meets WCAG AAA (7:1) in every theme. Status always uses an icon and words, never
  color alone.
- Full keyboard support, a skip link, a visible focus ring, labeled inputs, error summaries that
  take focus, 44px targets, and no sideways scrolling at 375px with A++ text.
- On phones, the navigation sits behind a **Menu** button.
- Lighthouse accessibility scored 100 on the pages we measured.

## Tech choices

| Layer | Choice |
|---|---|
| Server | A small router on Web-standard Request/Response, run by Node's `http` module or Cloudflare Workers |
| Pages | Server-rendered HTML and plain CSS, with the Atkinson Hyperlegible Next font |
| Data | One JSON document: a file locally, a Durable Object on Cloudflare |
| Chart | Inline SVG drawn on the server |
| AI (optional) | Gemini, Google's AI model, through the Gemini API (plain `fetch`, no package), with Cloudflare Workers AI (Gemma 4) as the backup on Cloudflare; for sparks and translation only |
| Tests | Node's built-in test runner |

- **No required dependencies,** so `npm start` works on a locked-down school network.
- **Server-rendered HTML,** because seniors are the main users: real forms and labels work with
  screen readers, zoom, keyboards, and old browsers, even if JavaScript fails.
- **A JSON file instead of a database,** the simplest reliable option for a prototype. Writes go to
  a temp file and are renamed, so a crash can't corrupt it.
- **Modules that register their own routes,** so features don't edit the same files.

## Limitations

- No real program, senior, or family has used PorchLight yet.
- The demo accounts are open on purpose; a real launch would remove them.
- No email is sent (no password reset or email alerts); notifications are on-screen only.
- Translations are machine-made and haven't been checked by native speakers.
- PorchLight stores no phone numbers or addresses. The program gives a volunteer the number.
- A record can't be paused or closed yet, so a senior in the hospital would be flagged.
- The free Gemini tier is sometimes busy. PorchLight then tries the next model and, on Cloudflare,
  the Workers AI backup; if none answers in time, it uses the offline ideas and says so.
- One time zone per deployment, and the town list covers 52 of 92 counties so far. A few towns
  (Zionsville, Greenwood, Plainfield, West Lafayette, Mishawaka, Elkhart, Gary, Hammond, Portage,
  Michigan City, Newburgh) haven't been checked against an official page yet.
- PorchLight records that a volunteer was screened; it does not run the check.
- "Same county" is a rough stand-in for distance.

## Future work

The launch plan, a first pilot, and what we would build next and why are in
[roadmap.md](roadmap.md). Every situation we thought about is in [scenarios.md](scenarios.md).
