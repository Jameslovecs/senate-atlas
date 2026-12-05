# Architecture

Civic Atlas serves its guide as a static application. Node builds the site; the browser runs native JavaScript modules. The public guide remains static. A separate Worker on the existing Sites origin records aggregate page views in D1 and serves an owner-only dashboard.

## Why static

The launch task is public-source research, filtering, comparison, and briefing export. A reviewed JSON snapshot supports those tasks without API latency, paid AI calls, user accounts, or secrets. Static files can be hosted on GitHub Pages and moved to another host without migration work.

The topic and question expansion keeps this architecture. `src/discovery-model.js` implements bounded answer retrieval, follow-state validation, a local question notebook, content validation and exports. `src/discovery.js` renders topic trackers, questions and hearing outcomes; `src/discovery.css` supplies their responsive layouts. `data/questions.json`, `data/topics.json` and `data/hearing-outcomes.json` are validated at build time and included in schema version 5 of `dist/data.json`. See [DISCOVERY.md](DISCOVERY.md) for the editorial update process and deliberately limited Q&A behavior.

## Application layers

- `src/model.js`: pure filtering, normalization, share-route handling, saved-ID validation, URL safety, and Markdown export.
- `src/hearing-model.js`: selected-event resolution, bilingual briefing export, canonical event links, X intent links, and evidence/identity validation.
- `src/hearings.js`: event library, participant dossiers, documented relationship map, sourcebook, bilingual labels, and printable brief.
- `src/i18n.js`: matched English/Chinese interface dictionaries, state and committee names, and glossary content.
- `src/app.js`: hash-based views, UI event handlers, local storage, profile rendering, and browser download/print actions.
- `src/style.css`: responsive layouts, reduced-motion behavior, focus indicators, and briefing print styles.
- `scripts/build.mjs`: validates identities, joins reviewed datasets, copies assets, and generates `dist/data.json`.

## Civics extension

`src/civics-model.js` provides combined chamber filters, a bilingual search index, progress validation, guide export, and data validation. `src/civics.js` renders the home, lessons, institutions, House/justice profiles, events, glossary, and search. `src/civics.css` extends the original directory style.

Schema version 3 retains the original `members` array for the 100-member Senate snapshot, and adds `house`, `government`, `learning`, and `events`. This preserves existing hearing and comparison identities. House routes use `#house/ID`; senators retain `#profile/ID`. Global index IDs include the collection type.

## URLs

Schema version 6 adds `usMap`: 50 locally bundled SVG state paths, pinned source hashes, map geometry edition and license. `src/state-map-model.js` validates this asset and groups the existing rosters by state; `src/state-map.js` renders accessible state links and the selected delegation. Each state view keeps senators above House members, paginates House members separately in numeric district order, and lists vacancies outside the occupied-member count. Map selection clears other filters; optional filtering inside a delegation still composes normally. D.C. and the territories have separate controls and no Senate seats. No geolocation, third-party map script or new runtime request is used.

The app uses hash routes so deep links work on a GitHub Pages project subpath without server rewrites:

- `#home?lang=zh` (new default route is `home`)
- `#learn/branches?lang=en`
- `#institutions?branch=executive&department=treasury&lang=zh`
- `#people?chamber=house&state=CA&district=11&lang=en`
- `#people?state=CA&lang=zh` (full state delegation; shareable map selection)
- `#house/P000197?lang=zh`
- `#justice/roberts?lang=en`
- `#event/loper-bright-2024?lang=zh`
- `#glossary?term=veto&lang=en`
- `#search?q=Treasury&lang=en`
- `#directory?lang=en&q=Warren`
- `#profile/W000817?lang=zh`
- `#committee/SSBK?lang=en`
- `#compare?ids=W000817,S001184&lang=en`
- `#briefing?hearing=huang-ai-exports-2026-12-03&lang=en`
- `#briefing?hearing=huang-ai-exports-2026-12-03&lang=zh&section=people&person=W000817`
- `#briefing?committee=SSCM&lang=en` (selects the first reviewed event for that committee)

Directory filters and hearing/person selections are encoded in the URL. Saved-profile state is not included in shared URLs. Unknown hearing IDs show an explicit missing-event state. An uncovered committee shows an explanatory notice and the available event library.

## Persistence

Browser local storage contains language, bookmarked senator IDs, comparison IDs, and completed lesson IDs. Unknown/stale IDs and malformed storage are ignored. Hearings require no free-form topic or notes. Downloads are generated locally from reviewed public records.

## Security controls

All data rendered as HTML is escaped. External links are restricted to HTTP(S) and use `noopener noreferrer`. Hearing sources and relationships are validated at build time; every substantive item must resolve to official HTTPS sources. X sharing opens an encoded, editable intent URL and does not automatically publish. A Content Security Policy restricts scripts and assets to the same origin. Connections additionally allow only the existing Sites origin for aggregate page counts. No external analytics vendor or inline script is used. The dashboard authorizes every response through the platform-verified owner identity. See [ANALYTICS.md](ANALYTICS.md).

The repository needs no secrets. `.env`, private-key patterns, local dependency folders, and raw/candidate datasets are ignored. GitHub Actions uses the built-in ephemeral token with scoped job permissions. Third-party workflow actions are pinned to commit SHAs.

## Intentional boundaries

This is a public information tool, not a predictive model. More policy records, reviewed data refreshes, and additional translated source excerpts can be added incrementally. The hearing library is manually curated and dated. There is no live transcript, inferred attendance, streaming news ingestion, automated X posting, or hidden prediction of questions.
