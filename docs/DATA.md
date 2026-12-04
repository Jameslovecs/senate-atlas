# Data provenance and updates

## Sources

| Data                                                                   | Source                                         | Snapshot / edition                       |
| ---------------------------------------------------------------------- | ---------------------------------------------- | ---------------------------------------- |
| Current member names, parties, states, classes, websites, Bioguide IDs | Senate member XML                              | 2026-12-03                               |
| Committee membership and chair/ranking labels                          | Senate committee assignment table              | 2026-12-03                               |
| Education, career and election history                                 | GPO Congressional Directory                    | 2026-02-20 edition                       |
| Profile summaries and tags                                             | Editorial paraphrases of the matched biography | Reviewed for this release                |
| Policy evidence                                                        | Dated senator/committee press releases         | Original dates shown per record          |
| Portraits                                                              | unitedstates/images, keyed by Bioguide ID      | Downloaded 2026-12-03; may be historical |

Every policy record contains a source URL, title, publication date, English/Chinese paraphrase, and a caveat separating the public statement from independently verified outcomes. Source types are explicit. Policy records in this release are official statements, not a vote database.

## Reviewed files

- `data/senators.json`: the source snapshot and extracted biographies. `id` is the Bioguide ID.
- `data/profile-summaries.json`: keyed by member ID, with English/Chinese summaries, factual background tags, and the exact `sourceName`. The build fails if a summary's identity no longer matches.
- `data/policy-evidence.json`: curated, dated policy records. Coverage is intentionally partial.
- `data/committee-context.json`: sourced context for selected committees. Unreviewed jurisdictions link directly to official materials rather than generating explanations.
- `data/source-manifest.json`: source hashes from the launch collection, where available.

The build joins these into `dist/data.json`, along with coverage counts and known gaps. The public dataset omits office addresses, phone numbers, and internal extraction state.

## Refresh the roster safely

Requirements: Python 3.10+. The refresh script uses the standard library and needs no API key.

```sh
python3 scripts/refresh-data.py
```

This writes **only** `data/candidate/senators.json` and `data/candidate/report.json`, a gitignored review area. It never silently overwrites the reviewed files. The report lists new/removed members, identity changes, unmatched biographies/committees, and source hashes.

Review the candidate against the linked official pages. Only after reviewing it, replace the snapshot and update affected summaries, portraits, sources, policy records, and tests. Then run:

```sh
npm run check
npm run build
node scripts/verify-build.mjs
```

The 100-record/50-state checks deliberately fail if the roster changes shape, such as a vacancy. Review and update the expected model rather than bypassing the check. The current UI describes a full 100-seat snapshot.

## Identity rules

1. Match by Bioguide ID **and** verify the name. Never transfer biography text using only a surname.
2. When a senator leaves, do not attach that senator's portrait, education, or policies to a successor.
3. Preserve clear missing-data messages until a primary-source match is reviewed.
4. Committee parsing is bounded to each member's block. A previous parser defect that assigned an entire page of committees to each person is covered by regression checks.
5. Unlisted committee roles are “Member”; chair/ranking roles require a label in the official table.

## Adding a policy record

Use an official senator, committee, Congress.gov, or other first-party source. Confirm the actual date and member identity. Prefer narrow, factual wording: “proposed,” “called for,” or “stated,” rather than assigning a broad ideology.

Required fields:

```json
{
  "id": "stable-unique-record-id",
  "senatorId": "W000817",
  "topic": { "en": "Topic", "zh": "议题" },
  "stance": {
    "en": "What was supported or proposed",
    "zh": "支持或提议了什么"
  },
  "evidence": { "en": "What the source supports", "zh": "来源能支持的内容" },
  "sourceTitle": "Official source title",
  "sourceUrl": "https://www.senate.gov/",
  "publishedAt": "2026-01-01",
  "sourceType": "Official statement",
  "caveat": { "en": "Limits of this evidence", "zh": "该证据的限制" }
}
```

This is a schema example, not a factual policy record. Add the record only after reviewing a real source. The current source validation test allows `*.senate.gov` sources; extend it explicitly and review provenance when adding another primary-source domain. Update coverage expectations in tests when intentionally expanding the collection.

## Limitations

- No live speech transcription, voting feed, or inferred questions.
- No automatic ideology score, financial-interest score, or hidden-motive inference.
- A committee assignment is not a policy position.
- A proposal is not necessarily enacted law.
- An English biography can be older than the membership snapshot.
- Chinese summaries are editorial translations, not official government translations.

## House, courts, administration, and beginner guide

The December 4, 2026 expansion adds four reviewed collections described in [CIVICS.md](CIVICS.md). The House Clerk source was published November 30 and retrieved December 4: 433 occupied voting seats, two vacancies, and six nonvoting members. Of 439 identities, 429 have matched historical biographies. Kevin Hern appears only as a predecessor in House XML; current OK-01 member Mark Tedford is preserved. No predecessor biography is substituted.

Government profiles and all 15 department leaders were verified from official pages on December 4. The judiciary data contains appointment history, not ideological predictions. Learning scenarios are explicitly hypothetical. Event explainers carry historical dates and do not imply current status for every later rule or case.
