# Civic Atlas · 美国政治指南

**Make sense of American politics.** A free, bilingual guide connecting institutions, people, and the news. Formerly Senate Atlas; existing profile and hearing links still work.

**Live product:** https://jameslovecs.github.io/senate-atlas/  
**Chinese entry:** https://jameslovecs.github.io/senate-atlas/#home?lang=zh

## What works

- **Private traffic dashboard:** the owner can see page-view totals, daily trends, popular pages, language breakdowns and CSV exports after ChatGPT sign-in. Counts begin when analytics is enabled; they are not unique visitors. The public guide shows no counter. See [analytics setup and privacy](docs/ANALYTICS.md).

- **Ask the guide:** type a question in English or Chinese, or pick one of 33 reviewed questions. Answers include primary sources, a review date, related reading and follow-up questions. Ambiguous searches offer choices; questions outside the library are explicitly left unanswered. Save a question for later research in a browser-only notebook.
- **Topic trackers:** AI chip exports, stablecoin rules, and federal agencies' powers. Each combines a dated timeline, attributed positions, selected English/Chinese media coverage, and clearly labeled confirmed actions, announced dates, possible paths and unknowns. Follow topics locally, see editorial updates since your last visit, and download a sourced topic brief.
- **Hearing results up front:** all four hearing pages now show the recorded outcome, whether a decision was made, known follow-up dates and the limits of what is verified. Results and next steps are also included in the downloadable hearing brief.
- **30-minute starter guide:** six five-minute lessons, knowledge checks with explanations, browser-saved progress, and a downloadable full guide in English or Chinese.
- **Three-branch explorer:** Congress, the presidency, and federal courts, with six interactive decision scenarios covering legislation, executive orders, litigation, shutdowns, appointments, and impeachment.
- **Congress directory:** 100 senators and 439 current House members. Search names, Chinese summaries, state/territory, party, chamber, voting role, and House district. The House snapshot distinguishes 433 occupied voting seats, two vacancies, and six additional nonvoting members.
- **Congress by state:** click any of the 50 states on the U.S. map to see its senators followed by House members in district order. Alaska and Hawaii have insets; small states have large text shortcuts. A bilingual dropdown also covers D.C. and the five territories, with their distinct voting roles explained. State views are shareable and show vacant districts explicitly.
- **People and institutions:** nine Supreme Court justices, President and Vice President, and 15 executive departments with portraits of all 15 verified current leaders, bilingual names and titles, responsibilities, concrete examples, and official sources.
- **Real photographs:** 426 House portraits, all nine justices, President/VP, Jensen Huang, and three building exteriors, alongside the existing Senate portraits. Every new photograph has a public source and license credit. Images load locally without third-party tracking.
- **Event context:** four hearing briefings and two historical worked examples: the GENIUS Act's enactment and the Loper Bright decision. Every event has an explicit date and primary sources.
- **Hearing room:** select an actual hearing and immediately read what happened, why it matters, and what changed. Participant cards show portraits, short backgrounds, plain-language positions, and obvious biography links. Expand term definitions, source statements, and optional follow-up questions; download the same material as Markdown, print, or share a permalink. No prompt input is required.
- **Site search and glossary:** bilingual search across people, departments, lessons, events, and 12 glossary terms. Most names retain their official English spelling; selected Chinese aliases are supported.
- **Existing Senate tools:** compare two or three senators, save profiles, browse committees, and read dated policy evidence where reviewed.

English is the default for a new browser. The language switch and `lang=zh` links select Chinese; the choice persists locally. Navigation, summaries, government guides, lessons, and event explanations are bilingual. Historical Congressional Directory excerpts remain clearly labeled English originals.

## Try it

1. Open **Start here**, read lesson one, answer the quiz, and mark it complete. Reload to check your progress.
2. Open **Three branches**, choose a branch, then choose a scenario such as a Supreme Court appointment.
3. Open **People** and click California on the map: its two senators appear first, followed by its 52 House members across three pages. Choose another state with the map or dropdown, or search `CA-11`, `Pelosi`, or `佩洛西`. Open a profile and use its delegation link to return to that state.
4. Search the site for `Treasury` or `财政部` and open the department result.
5. Open **Topics & events**, follow a topic, then open **My reading list**. Reload to verify that it remains saved. **Hearings & cases** still contains all existing event briefings.
6. Open **Ask** and try `英伟达听证会有什么结果？` or `What was the result of the NVIDIA hearing?`. Try an unrelated question to see the honest no-answer state, then save it and find it in **My reading list**.
7. Open the NVIDIA hearing and check the results panel: December 10 is a requested preservation-confirmation deadline, not another hearing or a deadline to produce all documents.
8. Switch to Chinese and share a topic or reviewed-answer link. No registration is required. Typed questions are not put into share URLs.

## Run locally

Requirements: **Node.js 22.13 or newer**. The guide and ordinary build need no npm dependencies. Optional development dependencies generate database migrations.

```sh
git clone https://github.com/Jameslovecs/senate-atlas.git
cd senate-atlas
npm run build
npm run dev
```

Open the printed URL, normally `http://localhost:8765`. The server binds only to loopback. To use another port: `PORT=9000 npm run dev`.

After editing source or data, rebuild and reload; the development server serves `dist/` without hot reload.

```sh
npm run check
npm run build
node scripts/verify-build.mjs
```

## Free deployment and ownership

The public repository is owned by **Jameslovecs**. GitHub Actions runs validation and deploys successful pushes to `main` to **GitHub Pages**, using the free HTTPS subdomain.

To deploy a fork:

1. Make the repository public.
2. Set **Settings → Pages → Build and deployment → GitHub Actions**.
3. Update canonical links, issue links, and export attribution for your owner/repository. Search `Jameslovecs`, `jameslovecs`, and `senate-atlas` in `src/`, `public/`, and docs.
4. Push to `main` or run **Test and deploy** in Actions.

No personal access token or repository secret is required. Workflow actions are pinned to commit SHAs. The site also works on any static host by uploading `dist/`. `.openai/hosting.json` configures the existing Sites Worker and its D1 analytics database. The public guide remains on GitHub Pages. Analytics setup and its owner-only dashboard are described in [ANALYTICS.md](docs/ANALYTICS.md).

## Coverage and maintenance

Reviewed **December 4, 2026**:

| Collection | Coverage | Source date |
| --- | --- | --- |
| Senate | 100 profiles; 99 matched biographies | Roster retrieved December 3, 2026 |
| House | 439 profiles; 429 matched biographies | Clerk published November 30; retrieved December 4, 2026 |
| Biographies | Historical official English excerpts | Congressional Directory, February 20, 2026 |
| Government | 9 justices, President/VP, 15 departments | Official pages checked December 4, 2026 |
| Learning | 6 lessons, 6 scenarios, 12 terms | Reviewed December 4, 2026 |
| Events | 4 hearings; 2 historical explainers | Individual event dates displayed |
| Questions | 33 reviewed answers in both languages | Reviewed December 4, 2026 |
| Topic tracking | 3 topics, 6 media links, 4 hearing-outcome records | Selected developments and review dates are displayed separately |
| Policy evidence | 12 records covering 6 senators | Original publication dates displayed |

This is a reviewed snapshot, not an automatic political intelligence or live news feed. House policy positions have **not** been individually reviewed. Party affiliation, a committee assignment, and a justice's appointing president do not substitute for policy evidence. Missing coverage does not imply neutrality.

The question tool is local retrieval, **not an open-ended generative AI service**. No model key, paid service, server-side question collection, automated news ingestion, cross-device synchronization or notification service is enabled. Saved questions are private browser notes; they are not editorial submissions or a promise of an answer. Future content updates require source checking and a new deployment. See [topic and Q&A maintenance](docs/DISCOVERY.md).

Ten House members lack a matched full biography. Darline Graham's Senate biography remains unverified. Missing committee assignments are explicitly labeled. Historical biographies and portraits do not establish a current office.

All 15 executive department heads have verified official portraits. Thirteen House portraits and twelve other hearing-witness portraits are unavailable in the reviewed photo set. The site uses labeled initials in those cases. The 456 added images occupy about 28 MB in the repository; pages load only the pictures they use, with lazy loading below the fold. See [photo sources](https://jameslovecs.github.io/senate-atlas/#photos) and [image license notices](NOTICE.md).

Validate the photo registry with `python3 scripts/refresh-media.py --check`. The registry lists exact approved source images; follow the script's help to restore missing local files. Do not replace a missing portrait with a predecessor's photograph.

Refreshes write review candidates, never silently replace published data:

```sh
python3 scripts/refresh-data.py
python3 scripts/refresh-house.py --retrieved YYYY-MM-DD
```

Python 3.10+ is required for refresh scripts. House refresh accepts optional extracted Congressional Directory text; without it, reviewed biographies are preserved only for unchanged identities. See [data maintenance](docs/DATA.md) and [the civics editorial workflow](docs/CIVICS.md).

The state map is bundled locally and requires no map service, API key or paid tier. Its generalized 2017 Census state boundaries do not describe congressional districts. Current members still come from the dated Senate and House rosters. To reproduce the pinned geometry, run `node scripts/refresh-us-map.mjs 2026-12-04`; see [map sources and reproduction](docs/research/us-map-sources.md). Builds reject missing or duplicate states and malformed geometry.

## Project layout

```text
src/                 Native JS modules, rendering, styles, translations
public/              Credited people/place photographs, Senate portraits, icons
data/                Reviewed snapshots and sourced bilingual content
scripts/             Dependency-free build/server and review-only refresh
tests/              Product, evidence, identity, export, and regression tests
docs/                Setup, data, editorial, deployment, verification notes
dist/                Built static site
.github/workflows/   Validation and GitHub Pages deployment
```

See [architecture](docs/ARCHITECTURE.md), [deployment](docs/DEPLOYMENT.md), [hearing workflow](docs/HEARINGS.md), and [verification](docs/VERIFICATION.md).

## Privacy and cost

Readers need no account or paid service. A small local script sends aggregate page-view events to the project’s existing Sites backend; only the owner can read the statistics. No advertising, external AI call, visitor fingerprint or persistent visitor identifier is used. Language, learning progress, saved senators, and comparisons stay in browser local storage. The counter omits IP addresses, search text and typed questions; hosting providers may retain ordinary request logs. Readers can disable counting on Sources & method. The site holds no X credentials and never publishes automatically; its sharing control opens an editable X composer.

No paid services were enabled. A purchased domain is optional.

## Corrections

Open an [issue](https://github.com/Jameslovecs/senate-atlas/issues) with the affected page, the exact fact, a primary source, and its date. See [CONTRIBUTING.md](CONTRIBUTING.md) and [NOTICE.md](NOTICE.md). Original code and editorial work are MIT licensed. This independent project is not affiliated with the U.S. government or a political party.

## Editorial approach

The December 4 revision studied six examples from three complementary publications: Ballotpedia for profile structure, AP for action-led reporting, and BBC News 中文 for clear explanations and attribution. The result is original English and Chinese copy, with factual claims still sourced to official records. See [the benchmark study](docs/EDITORIAL_BENCHMARKS.md), [the copy audit](docs/COPY_AUDIT.md), and [the applied writing rules](docs/PLAIN_LANGUAGE.md).

To update a department head, review `data/government.json` and the matching portrait in `data/cabinet-portraits.json` together. Builds reject a photo whose recorded name differs from the current leader. Photo restoration and checks cover both image registries: `python3 scripts/refresh-media.py --check` (or `--download` to restore missing files).

## News channel

The homepage now has a permanent topic sidebar, reviewed bilingual briefs, source headlines, category/edition filters and a local reading list. GitHub Actions refreshes NPR/PBS headlines every two hours and deploys automatically; reviewed Chinese/English briefs remain an editorial task. See [news publishing and operations](docs/NEWS.md) for how to update without AI, check failures, and disable the schedule. No new paid service or API credential is required.
