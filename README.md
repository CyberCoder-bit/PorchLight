# PorchLight

**Every older neighbor is a porch light. PorchLight shows a family and a coordinator whether a
volunteer's calls and visits are really happening, pairs people across languages, and gives the
volunteer something to talk about.**

A student prototype for the Nextech CSforGood 2026 competition, by Jason Xu and William Geng of
Carmel High School.

- **Try it online:** https://porchlight.world168158.workers.dev
- **Video:** link coming soon

![The Family Dashboard: a street of porch lights. Ten are on, Hal's is dark, and Gene is waiting for a companion](docs/screenshots/dashboard.png)

## How it works

PorchLight pairs older adults with volunteer companions (high school students, retirees,
neighbors) for regular calls and visits. Every senior is shown as a porch: the light is on when
calls are happening, burns low when one is due, and goes dark when too many days pass.

1. **Match.** A coordinator pairs each senior with a volunteer who shares their interests, free
   time, and a language. Each suggestion shows its points and why others were left out.
2. **Spark.** Before each call, the volunteer gets three conversation starters based on the
   senior's interests and how long it's been since the last call.
3. **Connect.** Calls and visits are scheduled and logged. A missed call records a reason, and the
   senior can confirm that a visit really happened.
4. **Watch.** A street of porch lights counts the calls that happened and flags a senior when
   contact stops or drops by half, before isolation becomes a crisis.

Seniors, volunteers, and family members each sign up for their own account and see only their own
pages. A coordinator approves new volunteers and family links.

## Features

- **Porch lights:** one picture of how everyone is doing, for the coordinator and for each family.
- **Matching** by interests, free time, and a shared language; in-person visits need the same
  county, and volunteers under 18 make phone and video calls only.
- **Conversation sparks:** built-in ideas work offline, in the senior's language too. With a free
  Gemini API key, Gemini writes them (on Cloudflare, Workers AI is the backup).
- **Ask for a call:** a senior can ask between visits, and their companion and the coordinator
  see it.
- **Tell the coordinator:** a volunteer who is worried after a call writes a note only the
  coordinator reads.
- **My week** for volunteers: upcoming calls, one-click logging, and "Did these calls happen?"
- **Needs attention** for coordinators: who needs help, why, and one suggested next step.
- **8 languages:** English, Spanish, Simplified Chinese, Burmese, Haitian Creole, German, Arabic
  (right to left), and Vietnamese. Messages between a pair appear in each reader's language.
- **Accessibility menu:** larger text, high contrast, and dark mode on every page.
- **Indiana:** 66 towns, one time zone per copy, and "Get help in Indiana" with official sources.
- **Public website** with pages for seniors, volunteers, and families, plus safety and what comes
  next.

## Try the demo

Open the 2-minute tour at `/tour`: Hal's story in four stops, one click each. On **Sign in**, the
buttons under **Try a demo account** sign you in as Hal (a senior), Samira (a senior who reads
Arabic), Ethan (a volunteer), Jordan (a volunteer who uses translation), or Mike (Hal's son). The
coordinator signs in as `admin@porchlight.example` with the shared demo password
`PorchLight-demo-2026`. Everyone in the demo is fictional.

To run it yourself or deploy it, see [docs/setup.md](docs/setup.md).

## Screenshots

| | |
|---|---|
| ![Public home page](docs/screenshots/home.png) | ![A senior's own page](docs/screenshots/senior-home.png) |
| Home | A senior's own page |
| ![Needs attention: Hal, with his reason and the next step](docs/screenshots/attention.png) | ![A conversation spark in Arabic and English](docs/screenshots/spark-card.png) |
| Needs attention | A spark in two languages |

## Built with

- Node.js with no required dependencies, and server-rendered HTML that works without JavaScript.
  The same code runs on Cloudflare Workers.
- One table of access rules, checked on the server before every request, and passwords hashed with
  PBKDF2.
- 395 automated tests, all passing. We also tested it by hand on desktop computers and phones, and
  Lighthouse accessibility scored 100 on the pages we measured.

## Limitations

- It's a prototype: no real program uses it yet.
- The translations are machine-made and haven't been checked by native speakers.
- No email is sent; alerts are on-screen only.
- A real program would run its own background checks; PorchLight only records that they were done.

## More

- [How it works in detail](docs/how-it-works.md): accounts, matching, the risk flag, sparks,
  translation, and design choices
- [What comes next](docs/roadmap.md) and [the situations we planned for](docs/scenarios.md)
- [Setup](docs/setup.md): run, test, deploy, and configure
- [Research](docs/research.md), [architecture diagrams](docs/architecture-diagram.md), and
  [brand](docs/brand.md)

## Credits

Jason Xu and William Geng, Carmel High School
