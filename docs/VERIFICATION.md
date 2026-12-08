# Product verification

## Private analytics — December 4, 2026

- All 51 automated tests pass. New tests cover private-field stripping, page/reload counting, duplicate suppression, privacy signals, opt-out, hidden tabs and excluded local previews.
- SQLite integration tests apply the generated migration and exercise the production queries: atomic receipt deduplication, daily UTC aggregation, historical totals and receipt expiry.
- Every read endpoint and dashboard asset rejects anonymous or non-owner identities. Missing owner configuration fails closed. Public collection accepts only configured origins, small valid payloads and published page IDs.
- Local browser: verified 7/30/90-day filters, both languages, phone layout at 390 × 844, and daily CSV export with seven data rows. Synthetic preview data is clearly labeled and never sent to production.
- Browser opt-out remained active after reload, and the public guide still rendered correctly. No browser errors or horizontal overflow occurred in the checked flows.

## U.S. map and state delegations — December 4, 2026

- All 45 tests pass. New checks cover every state in both languages, two senators per state, numeric House district order across pages, explicit vacancies, D.C./territory voting roles, and safe map geometry with pinned source provenance.
- Browser: clicked California, opened House page two, and verified districts 25–48 while both senators remained available. Opened Nancy Pelosi and Alex Padilla profiles and followed their new delegation links back to California.
- Browser: switched to Alaska using the dropdown; verified two senators and one statewide House seat. Selected Rhode Island using its large text shortcut and Hawaii by keyboard. Choosing a state cleared the previous party filter and opened the full delegation.
- Browser: Florida showed FL-20 as vacant; D.C. showed no senators and Eleanor Holmes Norton with the final-House-vote limitation. English/Chinese switching retained the selected region.
- Responsive checks at 390 × 844 and 320 × 740 found no page-level horizontal overflow. Browser error/warning logs were empty during these flows. Map selection and the native state dropdown both work without a map service or API key.
- The map contains state outlines, not congressional district boundaries. Membership reflects the roster dates displayed on the page; a state choice does not determine a visitor's residential district.

## Automated checks

Run `npm run check` and `node scripts/verify-build.mjs` after `npm run build`.

Checks cover:

- 100 distinct member IDs and the 50-state snapshot structure.
- Missing biography/committee cases without predecessor substitution.
- Complete English/Chinese interface keys and summary coverage.
- Case-insensitive and accent-insensitive search; Chinese-summary search.
- Combined state, party, saved-profile, committee, and keyword filters.
- Banking Committee membership boundaries (regression for an extraction defect).
- Comparison limits and invalid browser-storage values.
- Share-route encoding and unsafe external URL rejection.
- Policy identities, dates, primary-source hosts, and bilingual caveats.
- Selected-event briefing exports in both languages, including all source links and limitations.
- Valid hearing identities, source references, relationship endpoints, participant identities, and translations.
- Invalid hearing IDs, committee deep links, and explicit event selection.
- X intent links preserving the selected event and language within normal post length.
- No free-form input in the hearing selection flow.
- Built asset existence, portrait paths, policy counts, and CSP metadata.

## Browser checks performed during launch

- Desktop home and profile layouts.
- Search for Warren, then Tim Scott; open a two-person comparison with four policy records.
- Save a profile and verify it remains saved after reload.
- Switch to Chinese, verify the translated summary and document language, and reload.
- Build a Banking Committee brief with two selected members, a bilingual topic, and notes; download and inspect the resulting Markdown file.
- Mobile home and profile at 390 × 844; no page-level horizontal overflow.
- Chinese search for “沃伦”.
- Browser error-log check after the core flows.

## Manual release checklist

- Verify English is the default on a fresh origin; `?lang=zh` switches to Chinese.
- Verify shared directory, profile, committee, and comparison links.
- Test the “With policy records” filter and a zero-result search.
- Verify the mobile comparison view scrolls inside its comparison area.
- Open browser print preview from a brief and confirm only the brief is printed.
- Open the deployed HTTPS link without cookies and check that no login is required.
- Confirm the public GitHub repository contains setup docs and no credentials.

The application does not include a headless browser dependency. The launch's browser checks were performed through the available interactive browser tooling. Standard desktop browser printing is provided; PDF output follows the user's browser/printer settings.

### Additional release checks

The policy-coverage filter returned six senators. Massachusetts returned two; combining it with the Republican filter returned the designed empty state; clearing filters restored 100 results. The live refresh script produced a review candidate with the same 100 identities and no committee differences.

The embedded test browser opened a blocking system print flow; it was dismissed without printing. Its native PDF preview could not be inspected through the available app controls. Markdown export was fully downloaded and inspected; printer/PDF layout remains a manual browser-specific check.

## Hearing-library release — December 3, 2026

- 18 automated tests passed, plus JavaScript syntax and build-asset validation.
- Selected each of four hearing events through the UI.
- Opened the people map, selected Warren and Banks, and verified event details plus linked directory biographies.
- Switched to Chinese while retaining the selected person and hearing.
- Downloaded and inspected the Chinese Huang hearing Markdown briefing.
- Tested at 390 × 844. The event picker scrolls within its own area; the page has no horizontal overflow.
- Verified the sourcebook and official testimony links are present for the Commerce event.
- Browser console contained no errors during these flows.
- Native print/PDF output remains a manual browser-specific check; the complete brief has dedicated print styles.

The initial-load URL-change regression is covered by a controlled pending-fetch test. Hash changes wait for the dataset; the final initial render uses the latest URL.

## Civic Atlas expansion — December 4, 2026

- 26 automated tests pass, including new House/government/learning/event evidence validation.
- All 439 House profiles and every new route render in both languages without missing values.
- House tests distinguish 433 occupied voting seats, two vacancies, and six nonvoting members. A regression prevents Kevin Hern's predecessor record from replacing Mark Tedford in OK-01.
- Combined chamber, state, party, district, Chinese-name, and nonvoting filters are covered.
- Cross-site search returns department deep links and distinct collection identities.
- Quiz answer validation, corrupt local storage, progress restoration, full-guide export, and unsafe-query escaping are covered.
- Browser: wrong-answer feedback, correct-answer completion, automatic next lesson, and progress retained after reload.
- Browser: downloaded the English guide; searched CA-11, opened Nancy Pelosi's House profile, and switched to Chinese.
- Browser: selected an appointment scenario; opened executive departments; searched for 财政部 and followed the result to an expanded Treasury panel; verified all nine Court profiles in the explorer.
- Browser: desktop homepage and 390 × 844 Chinese layouts; no page-level horizontal overflow or browser errors in the checked flow.

The site remains free and has no runtime dependencies. Print/PDF output remains browser-specific; Markdown exports are the verified downloadable format. New House policy-evidence coverage is intentionally incomplete, and current-event updates remain editorial rather than automatic.


## Photos and plain-language revision — December 4, 2026

- 30 automated tests pass. New checks validate every photo's exact person/place identity, original source, license, local JPEG file, and bilingual credits; unsafe paths and mismatched identities are rejected.
- Built output contains 441 added photographs: 426 House members, nine justices, President/VP, Jensen Huang, and three government buildings. All 441 image files passed asset checks.
- Hearing exports include all reader-guide explanations, definitions, participant introductions, position summaries, source links, and limitations in both languages.
- Browser: desktop Chinese homepage and building images; 390 × 844 hearing reading, expandable terms/statements, optional questions initially collapsed, and explicit participant-background navigation. No page-level horizontal overflow in checked mobile screens.
- Browser: downloaded and inspected the Chinese Huang brief; switched language while retaining the selected hearing.
- Browser: searched Pelosi, opened her profile and photo-credit page; viewed the Court portrait collection and Roberts profile; verified President/VP photographs and Chinese executive-department content.
- Browser console: no errors during the checked local flows.
- Public release: GitHub Actions passed all 30 tests. Anonymous HTTPS requests returned 200 for the page, dataset, new modules/styles, and representative House, Court, witness, and all three venue photographs. Their bytes matched the tested local build. The live hearing page also rendered the updated Chinese copy and photographs in the browser.

Thirteen House members and twelve other hearing witnesses still have no reviewed photo. The UI shows labeled initials rather than substituting another person. Native print/PDF output retains the earlier browser-specific verification limitation; Markdown download is verified.


## December 4, 2026 — department portraits and reporting style

- Added 15 official department-leader portraits (789 KB total). Exact names match the current government roster. Every asset has an original image URL, identity source, credit, public-domain terms and bilingual caption. All 15 files were visually inspected.
- All 31 automated tests passed, including a new check that rejects a predecessor's portrait even when the office ID is unchanged. The complete 456-image collection passed local JPEG/source checks; the static build verified all 15 department mappings.
- Browser at 1280px: opened all 15 department cards and confirmed 15 of 15 portraits loaded. Portraits remain visible in collapsed summaries.
- Browser at 390px: checked long English department names, Chinese cards, homepage, hearing brief and historical-event article. No horizontal overflow was observed. Bessent's Chinese alias search returned Treasury; the result opened the correct card. Language switching retained the department selection. The card's credit link opened the matching photograph with its source and license.
- Browser: downloaded the Chinese Huang brief and inspected the saved Markdown for edited headings, the lead, evidence notes and official links. Followed the stablecoin hearing's later-event link to the GENIUS Act article. Checked the court appointment explanation and an English AI-hearing lead. No console errors were recorded during these flows.
- The final copy review updated hearing review dates to December 4 and balanced mobile hearing-title wrapping. Full video/transcript review remains outside the coverage of these sourced briefs, as disclosed on site.

## News channel — December 8, 2026

- 54 JavaScript tests and one Python feed-parser test passed, including bilingual brief provenance/routes, filtering, date ordering, corrupt saved preferences, escaping, allowed publisher domains, duplicate removal and rejection of future feed timestamps.
- Eight dated bilingual official-source briefs and 20 NPR/PBS source headlines seeded the release. The House funding source also returned HTTP 200 with the expected committee title.
- Browser: desktop feed and sidebar; save a brief, open Saved and reload; economy/immigration categories; English/Chinese switching; expanded next-step details.
- Browser: 390 × 844 collapsed/expanded category menu, Chinese story layout and existing state map; document width remained 390 pixels with no horizontal overflow. No console errors in checked flows.
- Automatic headline refresh runs in the GitHub deployment workflow every two hours; the first release exercises this same fetch/check/build path. Future scheduler execution depends on GitHub Actions availability. Chinese briefs and directory facts remain editorially maintained.
