# Hearing editorial workflow

The third tab is a curated event library. Users select a hearing, then read the brief, explore participants and documented relationships, or inspect sources. No prompt, topic, or notes are required.

The initial four records cover:

| Date | Hearing | Committee |
| --- | --- | --- |
| 2026-12-03 | Protecting America’s AI Advantage: Oversight of U.S. Export Controls | Banking |
| 2026-02-26 | Update from the Prudential Regulators: Rightsizing Regulation to Promote American Opportunity | Banking |
| 2025-05-08 | Winning the AI Race: Strengthening U.S. Capabilities in Computing and Innovation | Commerce |
| 2025-02-26 | Exploring Bipartisan Legislative Frameworks for Digital Assets | Banking, Digital Assets Subcommittee |

## Record design

`data/hearings.json` is the reviewed application dataset. It has bilingual titles, summary, takeaways, participant roles, organization names, relationship labels, attributed positions, preparation questions, limitations, and source titles. Source URLs and person IDs are language independent.

Each substantive item contains `sourceIds`, resolving to the same event's `sources` array. Sources must be HTTPS official Senate or GovInfo records. `src/hearing-model.js` checks missing citations, broken graph endpoints, duplicate IDs, missing translations, and incorrect senator identity mappings during every build. Participant IDs connected to the directory use the original Bioguide ID.

`date` is the hearing date; `reviewedAt` is the editorial review date. `publishedAt` is included only when the source supplies a publication date. The Huang event's 10:00 AM is the time shown on the official listing, which does not explicitly label a time zone. It is not a measured session start.

Research notes are retained under `docs/research/` for provenance; the app only consumes the normalized reviewed dataset.

## Add or update an event

1. Find the official hearing page. Verify its title, date, committee/subcommittee, listed witnesses, and linked testimony.
2. Review the primary materials before writing summaries. A news headline alone does not establish testimony or attendance.
3. Add participants only for evidenced roles. A prepared testimony salutation can support a chair/ranking role, but not actual attendance or spoken comments. A current committee roster cannot establish historic attendance.
4. Attribute testimony and office statements to the speaker. Claims and allegations remain claims and allegations. A proposed bill is not automatically current law.
5. Add each relationship with its own source references. Use formal roles or documented public actions; do not infer friendships, political alliances, hidden motives, or conflicts of interest.
6. Write and review the English and Chinese versions. Keep editorial preparation questions clearly separate from reported testimony. These are research prompts, not predictions.
7. Include limitations such as unreviewed full-session video, missing attendance data, and source inconsistencies. Gould's 2026 testimony contains a conflicting 2025 release-year line; the hearing date follows the official event page.
8. Run `npm run check`, `npm run build`, and `node scripts/verify-build.mjs`. Review the event, sources, export, and people map in both languages before pushing.

Update the test fixture count and release metadata when intentionally adding events. Do not silently backdate reviews or label an old record “today.” The app calls the featured record “Latest briefing” and shows its date. It is not an automatically refreshed news feed.

## Sharing and social accounts

Each event has a canonical public URL and bilingual suggested X text. “Share on X” opens an editable post in the visitor's X account; it never submits a post. No X token, paid API, or account connection is built into the website.

An owner publishing a launch announcement is a separate account action. Record a real published post URL only after the platform confirms publication. A prepared link or draft is not a published post.
