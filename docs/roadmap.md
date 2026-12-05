# What comes next

PorchLight is a working prototype. No real program, senior, or family uses it yet. This is our
plan for changing that. The same plan, shorter, is in the app at `/roadmap`.

## How it would be published

PorchLight is a tool for a volunteer program that already exists. It does not run a program
itself.

- **For a pilot:** one copy for one program, set up by us on the program's own Cloudflare account,
  so the program owns its data.
- **Later:** one hosted PorchLight that many programs sign in to. That needs a real database, more
  than one coordinator, and a time zone for each senior (see the order below).

## Before any real name goes in

| What | Why |
|---|---|
| A partner program runs it | The program screens its volunteers, owns the data, and answers to its seniors. We keep the software working. |
| The demo comes out | No demo accounts or one-click sign-ins, a real coordinator account, and password reset by email. |
| A real database | Today the data is one JSON document. A launch needs a database (Cloudflare D1 or Postgres) with a daily backup, an export, and a way to delete one person's record. |
| A privacy notice and consent | A plain page, and a yes from the senior, the volunteer, a parent for any volunteer under 18, and each family member. |
| AI off, or on a paid plan | On Gemini's free tier, Google may use what is sent to improve its products. A pilot runs with AI off (the built-in starters need no AI), or on a paid plan that does not. |
| A security review | Students built this. An adult professional should review it before real names go in. |
| A name check | Several unrelated groups are called Porchlight ([brand.md](brand.md)). A launch needs a trademark search and maybe a new name. |

## What we have not done yet

- **Asked a program.** Our research is from public pages. The first step is one conversation with a
  local volunteer coordinator (Shepherd's Center of Hamilton County is the natural first ask) and
  our school's service-club sponsor: would the family view help, how do you screen volunteers, and
  what would stop you from trying this?
- **Tried it with real people.** One grandparent, two classmates who volunteer, one adult child.
- **Decided who keeps it running.** The code is open (MIT) and documented so that a partner's own
  developer, or the next students, could take it over. That needs a name before a launch.

## A first pilot

- **Who:** ten seniors and ten volunteers, with one coordinator from the partner program.
- **How long:** eight weeks.
- **What:** phone calls only. Student volunteers come from one school service club with an adult
  sponsor, and each has a parent's permission.
- **AI:** off. Nothing about a senior leaves the program's own account.

### How we would know it works

1. The share of scheduled calls that really happened.
2. Days between a flag going up and a coordinator acting on it.
3. Days from signing up to the first call.
4. Volunteers still calling in week 8.
5. Three short questions about loneliness, asked of each senior at the start and at the end.
6. Whether the coordinator wants to keep using it.

## What it would cost

Checked on each company's own pricing page on December 1, 2026. Prices change, so check again.

| Line | Today | Source |
|---|---|---|
| Hosting | Cloudflare Workers free plan: 100,000 requests a day. The paid plan has "a minimum charge of $5 USD per month." | developers.cloudflare.com/workers/platform/pricing/ |
| AI, built-in starters | $0. No AI is used. | |
| AI, Gemini free tier | $0, but Google's terms say it "uses the content you submit... to provide, improve, and develop Google products" and "Do not submit sensitive, confidential, or personal information to the Unpaid Services." Not for real seniors. | aistudio.google.com/docs/terms |
| AI, Gemini paid tier | The newest Flash-Lite model lists $0.30 per million input tokens and $2.50 per million output tokens, and "Used to improve our products: No." A set of sparks is a few hundred tokens each way, so a thousand of them is well under a dollar. | aistudio.google.com/docs/pricing |
| AI backup | Cloudflare Workers AI: "10,000 Neurons per day at no charge." | developers.cloudflare.com/workers-ai/platform/pricing/ |
| People | Background checks for adult volunteers (the partner's own process and price), and a coordinator's hours. This is the real cost. | ask the partner |

One more thing we found in Google's terms: "You must be 18 years of age or older to use the APIs."
So in a real launch the program, not a student, holds the AI account.

## What we would build next, in order

| # | What | Why it is in this place |
|---|---|---|
| 1 | Alerts that leave the screen: an email or text to the coordinator each morning, and to a family when a flag changes | Today a flag waits until someone signs in. A flag nobody sees helps nobody. |
| 2 | A native speaker checks each language, Spanish first | Spanish has the most Indiana speakers who need it. Until then, every translated page says a machine made it. |
| 3 | A phone check-in: "Did your volunteer visit this week? Press 1 for yes." | Seniors can already confirm a visit on their own page. This reaches the ones who will never sign in. |
| 4 | Pauses, breaks, and stand-ins | A senior in the hospital should not look like a senior nobody called. A volunteer whose season is starting should be able to say so before the visits fade. |
| 5 | Training inside PorchLight | A ten-minute orientation and a short quiz. Today the coordinator only records that training was done. |
| 6 | One PorchLight for many programs | More than one coordinator, and a time zone for each senior, so one copy serves all 92 counties. |

## AI: today, next, and never

- **Today.** AI suggests conversation starters and translates a message when someone asks. Every
  result is labeled, and built-in starters take over when the AI is busy.
- **Next, as models improve.**
  - *Smaller languages.* Hakha Chin is on our spoken-language list, but we have not built the
    screens in it, because nobody on our team can check a machine translation of it. When models
    handle it well and a native speaker has checked a test set, it is the first thing we would
    switch on.
  - *Voice.* Newer models can listen and speak. A senior with only a landline could be asked "Did
    your volunteer visit this week?" in their own language.
  - *Privacy.* Our backup is already an open model. As small models improve, starters could be
    written on the program's own computer, so nothing about a senior goes to another company.
- **Changing models is one setting.** Every AI answer has to fit the same form or it is thrown
  away, so matching, flags, and access never depend on which model is used. Before a launch we
  would pin one model version and try each new one on a set of sample seniors before switching.
- **Never.** AI does not decide who is matched, who is flagged, or who can see what, and it does
  not listen to calls. A family has to be able to ask why, and a person has to be able to answer.

Every situation we thought about, and where it stands, is in [scenarios.md](scenarios.md).
