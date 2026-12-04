# Civics editorial and data workflow

## Purpose

The guide helps beginners distinguish who acted, what procedural stage was reached, and what changed. The 30-minute path gives a framework; people and events connect that framework to verifiable records. The reference site's useful pattern was beginner navigation and clear topic categories. No reference-site content, branding, or assets were copied.

## Reviewed collections

- `data/house-members.json`: House Clerk XML identities and committees, official House directory websites, historical Congressional Directory excerpts, separate vacancies, nonvoting roles, source hashes, and publication/retrieval dates.
- `data/government.json`: nine justices; President and Vice President; 15 executive departments, current leaders, missions, examples, and official sources. Department names follow 5 U.S.C. § 101. Defense's authorized secondary “War” title does not add a sixteenth department.
- `data/learning-guide.json`: six lessons, three-option quizzes, six teaching scenarios, 12 terms, and source IDs. Each lesson is an estimated five-minute read including its knowledge check.
- `data/politics-events.json`: dated historical explainers. Distinguish a holding or enacted law from later litigation, implementation, or regulatory status.

All editorial text uses `{ "en": "...", "zh": "..." }`. Source records have stable IDs, bilingual titles, and HTTPS URLs. `sourceIds` must resolve within their collection. Citations appear beside sections or in expandable source panels, not behind a paid account.

## House refresh

```sh
python3 scripts/refresh-house.py --retrieved YYYY-MM-DD
```

The default writes `data/candidate/house-members.json` and a report. Candidate files are ignored by Git. Review the diff, then replace `data/house-members.json` deliberately.

The parser reads `member-info`, never predecessor information. District `0` means an at-large or territorial seat; `voting` distinguishes the role. House and Senate identities remain separate even when a person changes chambers. Historical biographies require normalized full-name matching, not just a surname. Missing identities get a current-role summary and official links.

For a new biography edition, use `--directory-text` with text extracted from the specified official Congressional Directory PDF. Run `python3 scripts/refresh-house.py --help` for arguments. Extraction artifacts may remain; the source link and edition are displayed.

## Adding a lesson or scenario

1. Verify the rule using official constitutional, congressional, judicial, or executive sources.
2. Describe the institution and procedural stage. Label hypothetical examples explicitly.
3. Add matched Chinese and English explanations and a misconception correction.
4. Make exactly one of three quiz options correct and explain why.
5. Reference stable source IDs. If expanding the six-lesson curriculum, update the total time and related validation/UI together.

Quizzes are learning aids. Completion is stored locally after a correct answer; visitors can retry, reload, and reset progress. Answers are not sent anywhere.

## Adding an event

Use a specific dated event and primary sources. Distinguish a proposal, hearing, vote, law, order, judicial ruling, and later implementation. Include a narrow “what this does not mean” explanation. Do not call a historical example current news or infer that one hearing caused a later law.

Hearing events continue to use [HEARINGS.md](HEARINGS.md). New current events require editorial review; the product does not promise automatic daily updates.

## Current boundaries

- House policy positions are not yet individually reviewed.
- Current Senate policy coverage is 12 records covering six senators.
- Full Congressional Directory excerpts are English originals; short summaries and teaching content are bilingual.
- State/local institutions, lower-court judge directories, election forecasting, lobbying advice, and personalized legal advice are outside this release.
- Some common Chinese name aliases are indexed; not every person has a Chinese transliteration.
- Department examples illustrate responsibilities; they do not decide eligibility for a government service.

Run `npm run check`, `npm run build`, and `node scripts/verify-build.mjs` before publishing. Regression tests distinguish vacancies, nonvoting roles, predecessor identities, bilingual routes, quiz state, source links, and HTML escaping.
