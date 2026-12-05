# PorchLight market research

This is the research behind PorchLight: how we chose the problem, the data, what already exists, and
the gap we're trying to fill. Part 2 of the submission, the [project narrative](part2_narrative.md), summarizes it.

- **Secondary research (sections 2 and 3)** comes from public sources. Each number below was checked
  against the source page on **November 3, 2026**, and the exact wording is quoted so anyone can check
  it. If a number couldn't be confirmed on a page we could open, we left it out.
- **Section 1** is how we chose the problem, and **section 4** is how we chose the languages.

---

## 1. How we chose this problem

1. **Where the idea came from.** We noticed that our own grandparents were often isolated.
2. **Checking that the problem is real and local.** We looked for Indiana data first, then
   Hamilton County data. We found that the senior population is growing fast statewide, and that
   Hamilton and Boone counties' senior populations are expected to more than double. Research
   studies show isolation is a real health risk, and more than a third of older adults (55+) in
   Central Indiana live alone (section 2).
3. **Checking what already exists.** Hamilton County already has an Area Agency on Aging (CICOA), a
   senior center in Carmel (PrimeLife Enrichment), and a volunteer friendly-visitor program
   (Shepherd's Center of Hamilton County). We didn't want to build something that already exists, so
   we looked for what those programs' public pages don't describe (section 3).
4. **Choosing the gap.** Two things stood out. Families often can't see whether contact is actually
   happening, and volunteers, especially teenagers, don't always know what to say. That's where
   PorchLight focuses.
5. **Choosing Indiana, starting in Carmel.** The data shows the problem is statewide, so we designed
   PorchLight so any Indiana town can use it. Carmel, where our school is, is the first community
   and the setting for our demo data.

---

## 2. The data: Indiana, with Hamilton County as the case study

### Indiana

| # | Finding | Exact wording in the source | Source |
|---|---|---|---|
| D1 | Indiana's 65+ population grew 40% from 2010 to 2023. | "Indiana has already seen a 40% increase in the size of its senior citizen population between 2010 and 2023." | [S1] |
| D2 | By 2040, one in five Hoosiers will be 65 or older. | "By 2040, in fact, one out of every five Hoosiers will be a senior." | [S1] |
| D3 | By 2029, Indiana will have more than 500,000 more seniors than two decades earlier. | "...the ranks of Hoosier seniors will have grown by more than 500,000 residents over the previous two decades..." | [S1] |
| D4 | In 2025, 1,284,435 Hoosiers were 65 or older (18.4% of the state). | Population Estimates by Age, 2025: "Seniors (65 and older) 1,284,435 18.4%" | [S2] |
| D5 | Indiana scores 49 on America's Health Rankings' 1-100 "Risk of Social Isolation - Age 65+" index, ranking 27th. Higher values mean greater risk. | "Indiana Value: 49"; "Indiana Rank: 27"; "normalized values are 1 to 100, with a higher value indicating greater risk" (ACS data, 2020-2024) | [S3] |
| D6 | AHR reports 39.9% for Indiana on its "Living Alone" measure (U.S.: 37.3%). | "Living Alone: Percentage of adults age 65 and older who live alone"; "Indiana 30 39.9%"; "United States 37.3%" (ACS 1-Year Dataset, 2020-2024) | [S4] |

**Note on D6:** AHR's own label says "adults age 65 and older who live alone," but the numbers are
much closer to the share of *households* headed by someone 65+ who lives alone (compare the Central
Indiana figure "two out of five older adult households," D9). Use D6 only with AHR's exact label, or
use D8 or D9 instead. The narrative uses D8.

### Central Indiana (the region that includes Hamilton County)

From *State of Aging in Central Indiana* (December 2023, The Polis Center at IU Indianapolis and
partners, for the Central Indiana Senior Fund). In this report, "older adults" means **age 55 and
older**.

| # | Finding | Exact wording in the source | Source |
|---|---|---|---|
| D7 | Older adults (55+) are growing more than four times faster than the younger population. | "The older adult population in Central Indiana is increasing at over four times the rate of the younger population." | [S5], p. iii |
| D8 | More than a third of older adults (55+) live alone. | "More than one-third of older adults in Central Indiana live alone." | [S5], p. iii |
| D9 | Two in five older-adult (55+) households are one person living alone. | "Two out of five older adult households in Central Indiana consist of someone living alone." | [S5], p. viii |
| D10 | One in three older adults (55+) report loneliness or isolation. | "One in three older adults in Central Indiana report feelings of loneliness or social isolation." | [S5], p. viii |
| D11 | Only 14% of older adults (55+) have used a senior center. | "...while 14 percent report having used a senior center in their community." | [S5], p. viii |

### Hamilton County and Carmel (our first community)

| # | Finding | Exact wording in the source | Source |
|---|---|---|---|
| D12 | Hamilton County's 65+ population is projected to more than double from 2020 to 2050. The article names Hamilton and Boone as the examples of the strongest growth in the state. | "...suburban counties in the Indianapolis metropolitan area will show the strongest growth, with both Hamilton and Boone counties projected to see the size of their senior populations more than double between 2020 and 2050." | [S1] |
| D13 | In 2025, 62,030 Hamilton County residents were 65 or older (16.0% of the county, 4th most in Indiana). | Population Estimates by Age, 2025: "Seniors (65 and older) 62,030 4 16.0%" (columns: number, rank in state, percent of county) | [S6] |
| D14 | Carmel is Hamilton County's largest city. | "Largest City: Carmel (2025 population: 105,634)" | [S6] |
| D15 | CICOA Aging & In-Home Solutions is the Area Agency on Aging for Hamilton County. | "CICOA Aging & In-Home Solutions ... Covers Marion, Boone, Hamilton, Hancock, Shelby, Johnson, Morgan and Hendricks counties" | [S7] |

What this means: Hamilton County's share of seniors (16.0%) is lower than the state's (18.4%) today,
but it's growing faster than almost anywhere in Indiana. Programs that work today will be asked to
serve many more people.

**Living alone in Hamilton County.** The Census Bureau's American Community Survey (2020-2024 5-year
estimates, table B09020, Hamilton County, Indiana) counts 50,673 residents 65 and over (±89). Of
them, 2,542 men (±364) and 8,448 women (±659) are householders living alone. Adding those two rows
ourselves gives about 11,000 people, a little over one in five. (The sum and the share are our
arithmetic, not a Census-published figure. Source: data.census.gov, table ACSDT5Y2024.B09020,
checked December 1, 2026.)

### Why isolation matters for health

| # | Finding | Exact wording in the source | Source |
|---|---|---|---|
| H1 | Lacking social connection is as dangerous as smoking up to 15 cigarettes a day. | "The mortality impact of being socially disconnected is similar to that caused by smoking up to 15 cigarettes a day" (p. 4); "Lacking social connection is as dangerous as smoking up to 15 cigarettes a day." (Figure 4) | [S8] |
| H2 | About half of U.S. adults reported loneliness in recent years. | "In recent years, about one-in-two adults in America reported experiencing loneliness." (p. 4) | [S8] |
| H3 | Poor social connection is linked to a 29% higher risk of heart disease and a 32% higher risk of stroke. | "...including a 29% increased risk of heart disease and a 32% increased risk of stroke." (p. 8) | [S8] |
| H4 | In older adults, chronic loneliness and isolation can raise dementia risk by about 50%. | "Chronic loneliness and social isolation can increase the risk of developing dementia by approximately 50% in older adults..." (p. 28) | [S8] |
| H5 | National Academies (2020), via CDC: more than a third of adults 45+ feel lonely; among older adults, isolation brings a 50% higher dementia risk. | "...more than one-third of adults in the U.S., aged 45 and older, feel lonely..."; "Among older adults, there's a 50% increase in risk for dementia..."; "...associated with a 29% increased risk of heart disease and a 32% increased risk of stroke." | [S9] |
| H6 | Nearly a quarter of older adults experience social isolation. | "Nearly a quarter of older adults experience social isolation." | [S10] |
| H7 | AARP (2025): 40% of U.S. adults 45+ are lonely, up from 35% in 2018 and 2010; 35% of people 60+ are lonely. | "...40% of U.S. adults age 45 and older are lonely, an increase from 35% in 2018 and 2010."; "...compared to 35% of people age 60 and older." | [S11] |

### Illustrative projection (not a measurement)

PorchLight has no users yet, so we can't report impact. To show scale only: Hamilton County had
62,030 residents 65+ in 2025 (D13). If programs using PorchLight reached **1%** of them, that would
be **about 620 seniors** getting regular calls that their families could see. This is simple
arithmetic (62,030 x 0.01), not a forecast.

---

## 3. What already exists, and the gap

These programs already do the most important part: real people reaching out to older adults. PorchLight
is **not** meant to replace them. It's designed as a tool a program like these could use. We have
**no partnership** with any of them. Descriptions come from each program's own public website,
checked November 3, 2026.

| Program | Who it serves | What it does (from its own site) | Source |
|---|---|---|---|
| **CICOA Aging & In-Home Solutions** | Older adults, people with disabilities, and caregivers in Marion, Boone, Hamilton, Hancock, Shelby, Johnson, Morgan, and Hendricks counties | Central Indiana's Area Agency on Aging. Its Aging & Disability Resource Center ((317) 803-6131 or (800) 432-2422) connects people with options counselors. Office hours are Monday to Friday, 8 a.m. to 5 p.m. Eastern. Services include home-delivered meals, transportation, caregiver support, and care management. | [S7], [S12], [S13] |
| **Shepherd's Center of Hamilton County** (Noblesville) | Adults 55+ in Hamilton County, free of charge | "Community Caring connects volunteers with home-bound, isolated, and/or financially fragile seniors 55+," including "friendly visitation." Its "Together Today" program works on "Preventing isolation and creating community for adults aged 55+." | [S14], [S15] |
| **PrimeLife Enrichment** (Carmel) | Calls itself the "Senior Center for Hamilton County" | A senior center on Third Avenue SW in Carmel with activities, fitness classes, aquatics, and transportation. Open Monday to Friday, 8 a.m. to 3 p.m. | [S16] |
| **AARP Community Connections: "Friendly Voice"** | Anyone who asks (national) | "Request a phone call from an AARP volunteer, or call us directly. Monday to Friday from 9AM to 5PM." | [S17] |
| **Indiana 211** (Indiana FSSA) | Any Hoosier | "a free information and referral service that connects Hoosiers with help." Dial 2-1-1 or 866-211-9966 (available 24/7). | [S18] |
| **Eldercare Locator** (U.S. Administration for Community Living) | Older adults and families nationwide | Connects people to local services for older adults: 1-800-677-1116. | [S19] |

### Calling programs and software that already exist

We went back on December 1, 2026 and looked harder, because "doesn't this already exist?" is a fair
question. It does, in parts. Everything below is quoted from the page named.

| What | What it does, in its own words | Source |
|---|---|---|
| **Shepherd's Center of Hamilton County, "Senior Phone Pal"** (a past volunteer listing, now closed, no date shown) | "You will have a set list of questions to discuss and be able to connect with them to help prevent isolation." "this opportunity is for those 18 years old and above." | volunteercentralindiana.org/opportunity/a335x000000fQi4AAE |
| **CICOA** (article dated May 13, 2020) | "At CICOA, we have volunteers calling about 200 seniors every week." The figure is from 2020; the page doesn't say it is current. | cicoa.org/cicoa-seeks-volunteers-in-the-fight-against-social-isolation/ |
| **Meals on Wheels of Central Indiana and Anthem, Friendly Visitor pilot** (July 2, 2026) | "MOWCI volunteers connect with Anthem members through regular phone calls and in-person visits." Highlights include "Tools to measure and track changes in social connection over time." | weeklyview.net/2026/07/02/friendly-visitor-program-pilot-program-begins/ |
| **IU Health Congregational Care Network** (July 8, 2025) | "Connectors provide weekly telephone-based companionship for 12 weeks." "the proportion of patients with one or more emergency department visits declined from nearly 25 percent to less than 17 percent." | regenstrief.org/article/health-system-and-congregation-partnership-reduces-loneliness/ |
| **Mon Ami** (software sold to aging agencies) | "Friendly calling phone system", "Volunteer matching system". A Kentucky agency's guide to it describes "The Friendly Calling Pairs Dashboard... real-time updates showing whether or not they are making calls at the expected frequency", with an On Schedule column of "Yes", "Partial", or "No" from calls in "the previous 7 days". | monami.io/products/integrated-volunteer-services; kipda.org (Mon Ami KY Telephone Reassurance Quick Reference, 2024) |
| **Joy Calls** (an AI that phones the senior) | "Daily or weekly check-in calls to make sure your loved one is OK." "Daily summaries & alerts so you always know they're okay." "Joy is an AI companion for seniors designed to sound and feel human." | joycalls.ai |

What this tells us:

- **Matching, calling, and a staff dashboard of who is on schedule already exist.** Mon Ami sells
  that to agencies. We would not claim it as new.
- **A fixed list of questions already exists** for phone pals. Ours change with the person, the
  days since the last call, and the season, and come in two languages.
- **Family dashboards exist where an AI makes the call.** In PorchLight a person calls, and AI only
  helps them get ready.
- **What we could not find anywhere:** a view for the senior's *family* of whether a *volunteer's*
  calls happened; a slow-fade flag (4 weeks against the 4 before); a senior confirming a visit;
  and a program that pairs two people with no shared language and gives them starters in both.
- **The local program we found required volunteers to be 18.** So in PorchLight, volunteers under 18
  make phone and video calls only, with a parent or guardian's yes.

**The gap PorchLight targets.** These programs connect volunteers and services with older adults.
None of their public pages describe either of these:

1. **A way for family to see whether contact is actually happening.** A grown child in another state
   usually finds out that calls stopped only when something goes wrong. PorchLight counts only
   completed calls and visits, and it flags "Isolation risk" and "Contact dropping" early.
2. **Help for the volunteer that changes with the person.** A teenager calling an 88-year-old can run
   out of things to say after "How are you?" A set list of questions exists; PorchLight's Conversation
   Sparks give three starters based on the senior's interests and how long it's been since the last
   call, in the senior's language too.
3. **A way to pair two people who share no language.** Language is a rule of matching, messages show
   in each reader's own language, and starters come in both.

Being fair about it: a website not mentioning a feature doesn't prove the program lacks it. Staff may
track calls internally or coach volunteers in training.

**Also note:** the State of Aging report found that only 14% of older adults (55+) in Central Indiana have
used a senior center (D11). Many isolated seniors don't come to programs, so programs have to reach
out to them. That outreach (calls and visits) is the part PorchLight helps keep going.

---

## 4. Languages: which ones PorchLight speaks (v2)

PorchLight v2 lets people use the app in their own language and pairs a senior with a companion
who speaks a language they share. This section shows where the language list came from. All
numbers were checked on **November 4, 2026**. "LEP" below means people who told the Census they
speak English less than "very well". They are the people most likely to need the app in another
language.

### What the Census says about Indiana

Source: U.S. Census Bureau, American Community Survey (ACS) 2024 1-year estimates, table
B16001 ("Language Spoken at Home by Ability to Speak English for the Population 5 Years and
Over") and the shorter table C16001, for Indiana [L1] [L2]. We read the numbers through Census
Reporter's copy of the same tables, which is easier to read than the Census data site [L3]. Each
figure has a margin of error, shown as ±.

- Indiana has 6,520,741 people age 5 and over. 5,788,880 of them speak only English at home.
- Spanish is far ahead of every other language: 381,198 speakers, 161,812 of them LEP (±8,349).

The next languages, ranked by the number of LEP speakers (table B16001):

| Language (Census group) | Speakers | LEP | LEP margin |
|---|---:|---:|---:|
| Chinese (incl. Mandarin, Cantonese) | 25,119 | 13,715 | ±3,265 |
| "Other languages of Asia" (the group that holds Burmese and Chin) | 23,308 | 12,558 | ±2,855 |
| Yiddish, Pennsylvania Dutch, or other West Germanic | 37,403 | 11,746 | ±3,506 |
| Haitian | 16,124 | 11,004 | ±4,019 |
| German | 40,333 | 8,057 | ±2,459 |
| Yoruba, Twi, Igbo, or other languages of Western Africa | 24,763 | 6,255 | ±2,770 |
| Punjabi | 12,173 | 4,609 | ±1,911 |
| Korean | 9,203 | 4,458 | ±1,313 |
| Arabic | 13,224 | 4,402 | ±1,795 |
| Vietnamese | 6,847 | 4,228 | ±1,421 |
| French (incl. Cajun) | 10,588 | 3,674 | ±1,542 |
| Tagalog (incl. Filipino) | 10,949 | 3,104 | ±1,266 |
| Hindi | 12,943 | 3,086 | ±1,578 |

Other figures from B16001: Telugu 7,561 speakers (±2,652) and Japanese 7,448 (±2,995).

For older adults, table B16007 (same survey) counts 1,218,401 Hoosiers age 65 and over. 1,154,667
of them speak only English. 27,810 speak Spanish, 21,651 speak "other Indo-European languages",
10,487 speak "Asian and Pacific Island languages", and 3,786 speak other languages [L4]. That
table only has these four broad groups, so it can't rank single languages for seniors.

### What the Census can't show: Burmese and Chin in Indianapolis

The ACS doesn't list Burmese or any Chin language by name. They are inside "Other languages of
Asia" (23,308 speakers in Indiana). Local sources fill the gap:

- The *Encyclopedia of Indianapolis* says "Indiana is home to the greatest number of Burmese
  refugees in the United States", that "by 2020, Exodus had placed almost 20,000 Burmese in
  Indianapolis", that "the Chin make up 75 percent" of them, and that "most are in Perry Township
  and Southport" [L5].
- *Indianapolis Monthly* (December 12, 2020) says "almost 20,000 Chin live on the south side" [L6].
- *Chinland Guardian* (January 30, 2013) reported that the Burmese American Community Institute
  (BACI), "founded in 2011", opened a center at the Perry Township Government Center, and that
  Indianapolis was then "home to approximately 9,000 Chin refugees" [L7].

These counts come from refugee placements and reporting, not from the Census, and we couldn't
confirm a current total. We also couldn't confirm how many of these Hoosiers speak Hakha Chin
in particular, as opposed to other Chin languages such as Falam, Tedim, or Zomi.

### Pennsylvania Dutch (the Amish)

The Census puts Pennsylvania Dutch in one group with Yiddish and other West Germanic languages
(37,403 speakers in Indiana). The Young Center for Anabaptist and Pietist Studies estimates
29,180 Amish in the Elkhart/LaGrange Counties settlement and 10,855 in the Adams County
settlement in 2024 [L8]. We couldn't confirm how many of them speak Pennsylvania Dutch at home.

### The 8 interface languages we chose

English and Spanish had to be on the list, and so did one right-to-left language. Our first draft
list was English, Spanish, Arabic, Burmese, Simplified Chinese, Vietnamese, French, and German. The
data agreed with seven of them and changed one.

| Code | Language | Why |
|---|---|---|
| `en` | English | Most Hoosiers speak it. It's the default. |
| `es` | Español (Spanish) | The largest by far: 161,812 LEP speakers. |
| `zh-Hans` | 中文（简体）(Simplified Chinese) | Largest LEP group after Spanish: 13,715. |
| `my` | မြန်မာ (Burmese) | Census group 12,558 LEP, and about 20,000 Burmese refugees in Indianapolis [L5]. Burmese is Myanmar's official language. We couldn't confirm how many Chin Hoosiers read it. |
| `ht` | Kreyòl ayisyen (Haitian Creole) | 11,004 LEP, ahead of French (3,674). This replaces French from the draft. |
| `de` | Deutsch (German) | 40,333 speakers and 8,057 LEP, plus the West Germanic group above. |
| `ar` | العربية (Arabic) | Our right-to-left language. 4,402 LEP (±1,795). |
| `vi` | Tiếng Việt (Vietnamese) | 4,228 LEP (±1,421). |

Vietnamese, Korean (4,458), Punjabi (4,609), and French (3,674) are close together, and their
margins of error overlap, so the data can't tell them apart. We kept Vietnamese from the draft
list. Korean, Punjabi, French, Hindi, Telugu, Tagalog, and the others are on the spoken-language
list, so they still count for matching.

Hakha Chin is on the spoken-language list only. Google Translate added
Hakha Chin in June 2024 [L9]. Machine translation for it is new, and we have no Chin speaker to
check a translated interface. We won't ship a Hakha Chin interface we can't check. A senior can
still list Hakha Chin as a language they speak, so they can be paired with a companion who speaks
it. Pennsylvania Dutch is spoken-only for the same reason.

Every interface language other than English is machine-translated. Each catalog file says so at
the top and needs a native speaker to check it before real use.

---

## Sources

All checked November 3, 2026.

- **[S1]** Kinghorn, M. "Projections show significant growth for Indiana's elderly population."
  *InContext*, Indiana Business Research Center, IU Kelley School of Business, Nov.-Dec. 2024.
  https://www.incontext.indiana.edu/2024/nov-dec/article1.asp
- **[S2]** STATS Indiana (Indiana Business Research Center), Indiana profile, "Population Estimates
  by Age, 2025" (sources: U.S. Census Bureau; Indiana Business Research Center).
  https://www.stats.indiana.edu/profiles/profiles.asp?scope_choice=a&county_changer=18000
- **[S3]** America's Health Rankings (United Health Foundation), 2026 Senior Report, "Risk of Social
  Isolation - Age 65+," Indiana. https://www.americashealthrankings.org/explore/measures/isolationrisk_sr_b/IN
- **[S4]** America's Health Rankings, 2026 Senior Report, "Risk of Social Isolation - Age 65+: Living
  Alone," Indiana. https://www.americashealthrankings.org/explore/measures/isolationrisk_sr_b/live_alone_b/IN
- **[S5]** The Polis Center at IU Indianapolis and partners, for the Central Indiana Senior Fund.
  *State of Aging in Central Indiana*, December 2023 (key findings).
  https://ipbs.org/projects/assets/2023-state-of-aging-report-COMPLIANT.pdf
- **[S6]** STATS Indiana, Hamilton County profile, "Population Estimates by Age, 2025."
  https://www.stats.indiana.edu/profiles/profiles.asp?scope_choice=a&county_changer=18057
- **[S7]** Indiana Family and Social Services Administration, "Area Agencies on Aging" (Planning and
  Service Area 8). https://www.in.gov/fssa/ddars/bba/area-agencies-on-aging/
- **[S8]** Office of the U.S. Surgeon General. *Our Epidemic of Loneliness and Isolation: The U.S.
  Surgeon General's Advisory on the Healing Effects of Social Connection and Community*, 2023.
  https://www.hhs.gov/sites/default/files/surgeon-general-social-connection-advisory.pdf
  (the hhs.gov file would not open for us on the day we checked, so the quotes were checked against
  the Internet Archive's copy of that same file:
  https://web.archive.org/web/20250101013549/https://www.hhs.gov/sites/default/files/surgeon-general-social-connection-advisory.pdf.
  Page numbers are PDF pages.)
- **[S9]** CDC. "Loneliness Puts Older Adults at Risk for Serious Medical Problems" (*Aging and
  Health Matters* podcast transcript on the 2020 National Academies report *Social Isolation and
  Loneliness in Older Adults*), May 2020.
  https://tools.cdc.gov/podcasts/media/pdf/316995_Loneliness_Risks_for_Older_Adults.pdf
- **[S10]** CDC. "Information for Health Care Providers," *Still Going Strong*.
  https://www.cdc.gov/still-going-strong/hcp/info/index.html
- **[S11]** AARP. "New AARP Research: Loneliness is on the Rise, Affecting 4 in 10 Older Adults,"
  December 3, 2025.
  https://www.aarp.org/press/releases/2025-12-3-new-aarp-research-loneliness-is-on-the-rise-affecting-4-in-10-older-adults/
- **[S12]** CICOA Aging & In-Home Solutions, home page and Senior Meals & Nutrition page.
  https://cicoa.org/ and https://cicoa.org/services/senior-meals-nutrition/
- **[S13]** CICOA, "Contact Us." https://cicoa.org/about/contact-us/
- **[S14]** Shepherd's Center of Hamilton County, home page. https://shepherdscenterofhamiltoncounty.org/
- **[S15]** Shepherd's Center of Hamilton County, "Community Caring."
  https://shepherdscenterofhamiltoncounty.org/community-caring/
- **[S16]** PrimeLife Enrichment, "Senior Center for Hamilton County," home page and "Contact Us and
  Hours" (1078 Third Avenue SW, Carmel). https://primelifeenrichment.org/ and
  https://primelifeenrichment.org/contact-us-and-hours/
- **[S17]** AARP Community Connections. https://aarpcommunityconnections.org/
- **[S18]** Indiana FSSA, "Indiana 211." https://www.in.gov/fssa/indiana-211/
- **[S19]** U.S. Administration for Community Living, Eldercare Locator. https://eldercare.acl.gov/
- **[S20]** State of Indiana, "Indiana Time Zone Information" (12 counties on Central time; daylight
  saving time rules). https://faqs.in.gov/hc/en-us/articles/115005225448-Indiana-Time-Zone-Information

### Languages (section 4), checked November 4, 2026

- **[L1]** U.S. Census Bureau, American Community Survey 2024 1-year estimates, table B16001,
  "Language Spoken at Home by Ability to Speak English for the Population 5 Years and Over",
  Indiana. https://data.census.gov/table/ACSDT1Y2024.B16001?g=040XX00US18
- **[L2]** U.S. Census Bureau, ACS 2024 1-year, table C16001, "Language Spoken at Home for the
  Population 5 Years and Over", Indiana. https://data.census.gov/table/ACSDT1Y2024.C16001?g=040XX00US18
- **[L3]** Census Reporter, the same tables (release "ACS 2024 1-year"), which is where we read the
  numbers. https://censusreporter.org/data/table/?table=B16001&geo_ids=04000US18 (API:
  https://api.censusreporter.org/1.0/data/show/latest?table_ids=B16001,C16001&geo_ids=04000US18)
- **[L4]** U.S. Census Bureau, ACS 2024 1-year, table B16007, "Age by Language Spoken at Home for the
  Population 5 Years and Over", Indiana. https://censusreporter.org/data/table/?table=B16007&geo_ids=04000US18
- **[L5]** Martinez-Legrand, N., and Verderame, J. A. "Burmese." *Encyclopedia of Indianapolis*,
  2021 (revised July 2021). https://indyencyclopedia.org/burmese/
- **[L6]** Salaz, S., and Raymer, S. "Welcome to Chindianapolis." *Indianapolis Monthly*, December 12,
  2020. https://www.indianapolismonthly.com/arts-and-culture/welcome-to-chindianapolis/
- **[L7]** "BACI celebrates opening of new center in Indianapolis." *Chinland Guardian*, January 30,
  2013. https://www.chinlandguardian.com/?p=3687
- **[L8]** Young Center for Anabaptist and Pietist Studies, Elizabethtown College, "Twelve Largest
  Settlements, 2024." https://groups.etown.edu/amishstudies/twelve-largest-settlements-2024/
- **[L9]** Google Translate Help, "What's new in Google Translate: More than 100 new languages" (Hakha
  Chin is on the list, June 2024). https://support.google.com/translate/answer/15139004

### Checked and left out

- **A Census count for Burmese or Chin.** The ACS puts both inside "Other languages of Asia", so the
  Burmese and Chin numbers in section 4 come from local sources, not the Census.
- **A count of Indiana's Area Agencies on Aging.** The FSSA page lists 16 planning and service areas,
  and one agency (LifeStream Services) serves two of them. To avoid the 15-or-16 confusion, we don't
  state a count.
- **CICOA's volunteer program details.** The volunteer page would not load on the day we checked, so
  we describe only the services shown on the pages we could read. Asking CICOA directly is on our list.
- **AmeriCorps Seniors Senior Companion Program.** We couldn't open its page on the day we checked,
  so it isn't listed.
