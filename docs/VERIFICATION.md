# Launch verification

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
- Brief exports containing the selected members, notes, original source dates, and caveats.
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
