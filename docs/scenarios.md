# Situations we planned for

A companion program meets all of these sooner or later. **Built** means it works in the app today.
**Planned** means it is on the [roadmap](roadmap.md). **Decided against** means we chose not to.

## People and safety

| Situation | Status | What happens |
|---|---|---|
| A volunteer goes quiet | Built | Only finished calls count. "Isolation risk" after 7 days (adjustable), and "Contact dropping" when 4 weeks have half the calls of the 4 before. A visit nobody marked becomes a question for the volunteer. |
| A volunteer cancels twice in two weeks | Built | Needs attention suggests finding a new companion, and a page shows the pair's history before the match ends. |
| A senior wants a call between visits | Built | "Ask for a call" on the senior's own page. Their companion and the coordinator see it until a call is logged. It says it is not for emergencies. |
| A volunteer is worried after a call | Built | "Tell the coordinator": a short note that only the coordinator reads. It goes to the top of Needs attention until it is followed up. |
| A senior does not answer | Built | The volunteer is told to try again and then tell the coordinator. For two days the coordinator's next step is "Check on them today", above everyone except a volunteer's concern. |
| A visit is logged that did not happen | Built | The senior is asked "Did Ethan visit on Saturday?" A "no" goes quietly to the coordinator. The flags never depend on the answer, so a senior who never signs in is not counted against anyone. |
| A volunteer under 18 | Built | Sign-up asks. Under 18 needs a parent or guardian's yes, is matched for phone and video calls only, and cannot schedule or log a visit. The yes is a box the volunteer ticks; a real program would collect a signed form. |
| Screening and training | Built in part | New volunteers can open nothing until a coordinator approves them, and the coordinator records that orientation and a reference or background check were done. PorchLight does not run the check. Training inside the app is planned. |
| An emergency, or suspected abuse | Built in part | Get help lists 911 first, then Indiana's Adult Protective Services hotline, 988, and local help, each with its official source. PorchLight is not an emergency service and says so. |
| A senior in the hospital, moved, or passed away | Planned | Pausing and closing a record. Today a coordinator can only end the match. |
| A volunteer who needs a break | Planned | Saying so early, and a named stand-in. |
| A senior wants a different volunteer, or wants to stop | Planned | Today they tell the coordinator, who ends the match and finds a new companion. A button on the senior's page is planned. |
| Matching preferences ("I'd rather have a woman") | Planned | The score uses interests, times, and language. A preference field for the coordinator is planned. |
| A standing weekly call | Planned | Each call is scheduled one at a time today. |
| A complaint about a volunteer or a senior | Planned | Today it goes through "Tell the coordinator" or outside the app. |

## Reaching everyone

| Situation | Status | What happens |
|---|---|---|
| No shared language | Built | Language is a rule of matching, with levels. A pair may be matched without one only if both turned on translate help. Messages show in each reader's language, sparks come in both, and there is a phrase card. |
| Low vision, a keyboard, or an old browser | Built | Text size, high contrast, and dark mode on every page, with no JavaScript needed. |
| A senior signed up by a helper | Built | The helper confirms the senior said yes, and their own family link waits for approval. |
| A senior with no email or internet | Built in part | A coordinator adds them, and they get a family code like everyone else. A phone check-in is planned. |
| A family member far away | Built in part | A family code, a coordinator's approval, then counts and dates, never call notes. They have to sign in to see it; email and text alerts are first on the roadmap. |
| A second town or time zone | Built in part | 66 towns, and visits need the same county. One deployment serves one time zone. |
| Phone numbers and an emergency contact | Planned | PorchLight stores none, and hides any typed into a name. A launch keeps them where only the coordinator sees them. Until then the program gives a volunteer the number when it introduces the pair. |

## Running it

| Situation | Status | What happens |
|---|---|---|
| The AI is busy, wrong, or off | Built | A second model, then a backup, then built-in starters, and the page says which. Suggestions are labeled, and a person reads them first. |
| A stranger signs up | Built | Volunteers and family wait for approval and can open nothing. Sign-in and sign-up are rate limited. |
| Someone opens a page that is not theirs | Built | One table of rules, checked on the server before every request. They get a friendly page with their own links. |
| A forgotten password | Planned | Needs email. |
| A second coordinator, or one who is away | Planned | One coordinator account today. |
| A small program with no IT person | Planned | Setting it up takes a command line today. A hosted PorchLight that a program just signs in to is the last step on the roadmap. |
| Reports for funders and schools | Planned | Calls completed, and service hours for students. |
| Proving it helps | Planned | The pilot's measures are in the [roadmap](roadmap.md). Today PorchLight counts calls, not loneliness. |

## Decided against

| Idea | Why not |
|---|---|
| AI that listens to calls | PorchLight knows that a call happened, never what was said. A worried volunteer tells the coordinator. |
| AI that matches people or raises flags | Every score and flag is a rule a person can read and explain to a family. |
| An AI that calls the senior | A person calls. AI only helps them get ready. |
| Showing call notes to family | Families see how often, not what was said. |
