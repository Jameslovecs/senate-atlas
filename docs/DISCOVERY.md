# Topics, questions and hearing outcomes

The December 4, 2026 expansion adds a free, static route from a reader's question to a sourced answer and a wider topic history. Existing event and profile links remain valid.

## Routes and behavior

- `#topics`: selected topic trackers, with follow buttons.
- `#topics?following=1`: followed topics and the reader's saved-question notebook.
- `#topic/ai-chip-exports`: a topic history, attributed positions, selected media reading, and outlook.
- `#ask`: a question field and a library of reviewed answers. Optional `topic` or `hearing` parameters narrow retrieval.
- `#ask?question=nvidia-hearing-result`: a shareable reviewed answer. User-entered question text is never automatically placed in the URL.
- Existing `#events` and `#briefing?hearing=...` routes remain available from the topic navigation, home page, and related reading.

All routes accept `lang=en` or `lang=zh`. Search includes topics and reviewed questions alongside the existing collections.

## Content files

- `data/questions.json`: original bilingual questions and answers, natural-language aliases, distinctive keywords, primary-source records, related routes and follow-up question IDs.
- `data/topics.json`: an editorial selection of topics. Each has a review date, date of the latest selected development, dated past events, attributed positions, media links and labeled outlook entries. The latest selected development is not a claim that all later developments have been exhaustively searched.
- `data/hearing-outcomes.json`: one record per hearing. Build attaches it as `hearing.outcome`, so the page and Markdown export use the same content.

Every factual timeline item, attributed position and outlook entry resolves to its own local source registry. A `scheduled` next step requires an exact date supported by the source. A future date must not appear as a completed timeline event. `possible` means conditional editorial analysis, not a probability estimate or an official plan. `unknown` describes the limits of sources reviewed, rather than claiming no announcement exists anywhere.

The initial research and source-access limits are in `docs/research/topic-tracking-20261204.md` and `docs/research/hearing-outcomes-20261204.md`. Media cards use short original descriptive labels and summaries; they do not reproduce articles or imply an exhaustive balance of coverage.

## Updating content

1. Inspect the linked primary record and follow-up announcements. For a decision, distinguish testimony, a proposal, a vote, enactment, a published final rule, and its effective date.
2. Draft each language directly for a reader unfamiliar with U.S. government. Explain who acted, what changed and what the action does not establish. Attribute disputed statements to their speaker.
3. Update the relevant data records together. If a deadline passes, investigate and revise its status; do not automatically mark the requested action completed. Keep historical hearing dates unchanged.
4. Bump a topic's `updatedAt` only when its selected developments change. Advance `reviewedAt` only after reviewing the relevant material. This allows a followed topic to show an unread update on a later visit.
5. Run `npm run check`, `npm run build`, and `node scripts/verify-build.mjs`; test the affected browser flow before publishing.

Do not use a party affiliation to invent a policy stance. Do not interpret a document-preservation request as proof of wrongdoing or as an order to produce every document by the same date. Do not describe an already-held related hearing as a future continuation.

## Retrieval and local storage

`src/discovery-model.js` performs conservative matching against the reviewed library. Exact normalized questions and aliases return their existing answer. Semantic token overlap can return a confident match; weaker or ambiguous matches show questions for the reader to choose. It never generates new prose or silently fetches news. Review the matched heading before using the answer. Language coverage and alternate phrasings can be expanded without adding a runtime service.

`atlas:topics` stores known followed topic IDs and last-read update dates. `atlas:questions` stores up to 20 explicitly saved questions, each at most 500 characters. State is validated when loaded; duplicates and invalid records are discarded. Unsaved questions live only in page memory. The notebook supports revisit, deletion and a local Markdown download.

These lists do not sync, send notifications or submit questions to editors. Clearing browser storage clears the lists. The UI reports storage-write failures. No visitor cookies, external model calls or secrets are added. The guide requests its public `data.json`; the later analytics feature also sends aggregate page-view events to the existing Sites backend. Those events never include typed questions, search text or saved interests. Clicking an external source opens that publisher’s website. See [ANALYTICS.md](ANALYTICS.md).

## Tests

The discovery tests check source resolution and dates, every answer and alias in both languages, ambiguity and unrelated queries, scoped matching, malformed storage, follow/unfollow and update markers, notebook bounds and deduplication, safe HTML rendering, search routes and sourced exports. Browser checks cover submitted questions, language switching, following and notebook persistence, deep links, downloads, and mobile layouts.

No paid or open-ended AI service is enabled. Adding one later would require a separately designed server-side integration, cost controls, privacy disclosures and user authorization before enabling paid usage.
