# Architecture

Senate Atlas is a dependency-free static application. Node builds the site; the browser runs native JavaScript modules. There is no server-side application or database.

## Why static

The launch task is public-source research, filtering, comparison, and briefing export. A reviewed JSON snapshot supports those tasks without API latency, paid AI calls, user accounts, or secrets. Static files can be hosted on GitHub Pages and moved to another host without migration work.

## Application layers

- `src/model.js`: pure filtering, normalization, share-route handling, saved-ID validation, URL safety, and Markdown export.
- `src/i18n.js`: matched English/Chinese interface dictionaries, state and committee names, and glossary content.
- `src/app.js`: hash-based views, UI event handlers, local storage, profile rendering, and browser download/print actions.
- `src/style.css`: responsive layouts, reduced-motion behavior, focus indicators, and briefing print styles.
- `scripts/build.mjs`: validates identities, joins reviewed datasets, copies assets, and generates `dist/data.json`.

## URLs

The app uses hash routes so deep links work on a GitHub Pages project subpath without server rewrites:

- `#directory?lang=en&q=Warren`
- `#profile/W000817?lang=zh`
- `#committee/SSBK?lang=en`
- `#compare?ids=W000817,S001184&lang=en`
- `#briefing?committee=SSBK&lang=en`

Directory filters are encoded in the URL. Personal notes and saved-profile state are not included in shared URLs.

## Persistence

Browser local storage contains only language, bookmarked IDs, and comparison IDs. Unknown/stale IDs and malformed storage are ignored. Briefing topic and notes remain in application memory and are lost on a full reload unless the user downloads them. No background network requests transmit those notes.

## Security controls

All data rendered as HTML is escaped. External links are restricted to HTTP(S) and use `noopener noreferrer`. User-supplied briefing fields are escaped in the page and exported as plain Markdown. A Content Security Policy restricts scripts, connections, and assets to the same origin; no inline scripts or external analytics are used.

The repository needs no secrets. `.env`, private-key patterns, local dependency folders, and raw/candidate datasets are ignored. GitHub Actions uses the built-in ephemeral token with scoped job permissions. Third-party workflow actions are pinned to commit SHAs.

## Intentional boundaries

This is a public information tool, not a predictive model. More policy records, reviewed data refreshes, and additional translated source excerpts can be added incrementally. A live hearing/transcript feature would need a separate product and data-quality design; it is not simulated here.
