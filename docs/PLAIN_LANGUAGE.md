# Plain-language editing and photographs

This revision responds to readers who could not tell what the hearing page was for or who the participants were. It preserves the bilingual product and its source links.

## Writing for a reader starting from zero

- Start with the actor and action: who asked, proposed, signed, or decided what.
- Explain an unfamiliar term at first use or in the adjacent expandable glossary.
- Replace abstract wording with an observable example. “Interoperable ecosystems” becomes “products from different companies need to work together.”
- Separate a participant's claim from an established fact. An allegation, company statement, proposed bill, and enacted law must remain distinct after simplification.
- Preserve important conditions: appointment votes, veto exceptions, legal authority, hearing dates, and written versus spoken testimony.
- Give readers a useful short answer first. Put full statements and additional research questions behind explicit disclosure labels.
- Chinese prose is edited for comprehension, rather than translated word for word. Original Congressional Directory excerpts remain labeled English originals.

## Hearing schema

Each hearing includes `readerGuide` (`whatHappened`, `whyCare`, `whatChanged`, `sourceIds`), adjacent `terms` (`term`, `meaning`, `sourceIds`), participant `intro` and `introSourceIds`, and a one-sentence position `takeaway`. All prose is bilingual. Validation rejects absent translations or unresolved source references. Downloaded briefs include the same explanations and source links.

The participant cards also show the senator's party/state and an excerpt from the already reviewed biography. Neither is used to infer policy positions. Current directory details and historical hearing roles remain distinguishable.

## Photo workflow

`data/media.json` and `data/cabinet-portraits.json` map local files to an exact person ID or a `congress`, `executive`, or `court` place key. It contains original source/image URLs, photographer or agency credit, license and license URL, bilingual alt text/caption, and a review date. `missing` documents unavailable photographs. `scripts/build.mjs` attaches photos to matching records, validates identities and files, and copies the assets into `dist/`.

`src/media.js` provides shared image rendering, explicit missing-photo fallbacks, and the `#photos` credit page. The original image files retain their licenses; the code license does not cover them. Portraits can be historical. Place photographs are reference views, not evidence of what happened at a particular hearing.

The home and institution pages use real building photographs. Person cards and detail pages use portraits. Mobile hearing pages keep the introduction compact and show the main witness beside the selected hearing's title.

## Returning visitors

The build adds a deterministic content version to every stylesheet and JavaScript module URL, including module imports. This prevents a newly deployed page from reusing a previous release's cached UI. The dataset request revalidates its cached response. Asset verification rejects missing or mixed bundle versions.


## Reporting style revision — December 4, 2026

The [three-site benchmark study](EDITORIAL_BENCHMARKS.md) uses Ballotpedia, AP, and BBC News 中文 as complementary examples. We studied their organization and sentence construction, not their political judgments. Their text was not copied into the product. The [audit](COPY_AUDIT.md) records the original proposals; these are the changes actually applied:

- The homepage identifies the site's institutions, people and records. The roughly 30-minute estimate belongs to the six-lesson curriculum, not a promise to master American politics.
- All 15 department cards show a verified portrait, Chinese and official English names, and the office. Responsibilities and a named example appear on expansion, with identity and image sources. The exact leader name must match the portrait registry at build time.
- All four hearing leads name speakers and recorded actions. Each has its own issue and outcome headings. Repeated “Watch for / 可以继续关注” introductions were removed. Written-testimony qualifications remain; generic repetitions sit inside expanded accounts while material accusations retain nearby attribution.
- The stablecoin hearing links to the later GENIUS Act article. A February 2025 proposal and July 2025 enactment remain separate events with distinct sources.
- The two historical-event introductions state the dated vote or ruling before explaining its significance. Selected course passages name who introduces bills or proposes funding.
- The court panel labels nomination and confirmation as the appointment process. It explicitly says that appointment does not let the president direct judicial decisions.

Original examples of the applied editing:

| Before | After |
| --- | --- |
| “Make sense of American politics.” / “30分钟，看懂美国政治。” | “How the U.S. government works.” / “美国政府是怎样运作的” |
| “Why should I care?” / “这和我有什么关系？” | “Who can buy or use advanced chips” / “芯片卖给谁，使用又该怎么管” |
| “Authority also needs resources and scrutiny” / “有权执行，也要有经费并接受检查” | “The president requests funding; Congress considers appropriations” / “总统提出预算，国会审议拨款” |

The copy review covers the main entry pages, all department descriptions, four hearing briefs, two historical explainers and selected course passages. Original Congressional Directory excerpts remain English; this revision does not claim a fresh sentence-by-sentence review of every congressional biography.
