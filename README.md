# Senate Atlas

**Know who's asking.** A free, bilingual guide to the people behind U.S. Senate hearings.

**Live product:** https://jameslovecs.github.io/senate-atlas/  
**中文入口:** https://jameslovecs.github.io/senate-atlas/#directory?lang=zh

Search all 100 senators, understand their backgrounds, explore committee assignments, compare profiles, and select real hearings, explore people and relationships, and download source-linked briefings. No account, API key, or paid service is required.

## What works

- **English and Chinese:** full interface translation, bilingual editorial summaries, and bilingual policy records. Official biography excerpts remain in their original English.
- **Directory:** search names, schools, professional backgrounds, and Chinese summaries. Filter by state, party, committee, or reviewed policy coverage; sort by name or state.
- **Profiles:** education, career, military service where supplied, election history, committee roles, official sources, and policy evidence where reviewed.
- **Comparison:** compare two or three senators. Comparison URLs are shareable.
- **Bookmarks:** saved profiles persist in your browser without creating an account.
- **Committee browser:** explore 27 committee/group records from the official assignment table, including the Banking Committee's sourced jurisdiction explanation.
- **Hearing library:** choose one of four verified events, including the December 3, 2026 Jensen Huang hearing. Read the one-minute brief, attributed positions, and clearly labeled editorial preparation questions. No prompt or topic input required.
- **People and relationships:** inspect 23 event/person roles, sourced committee and company connections, and linked senator profiles. Historical leadership roles do not imply attendance.
- **Export and sharing:** download the complete selected-event briefing in English or Chinese, print through your browser, copy a permanent event link, or open an editable X post.
- **Transparency:** dates, sources, known missing information, a congressional glossary, and a downloadable JSON dataset.

## Try the core flow

1. Open [the directory](https://jameslovecs.github.io/senate-atlas/).
2. Search **Warren** and open her profile. Read the dated policy records and follow a primary source.
3. Save her profile; add her and **Tim Scott** to a comparison.
4. Open **Hearings** and choose **Jensen Huang & AI chip exports**. Read why Banking covers export controls.
5. Choose **People & relationships**, then select a senator to read their event role and background.
6. Download the briefing or open **Share on X**. Switch to **中文** for Chinese briefings and exports.
7. Select another real hearing to compare its participants and policy context.

## Run locally

Requirements: **Node.js 22 or newer**. There are no npm dependencies to install.

```sh
git clone https://github.com/Jameslovecs/senate-atlas.git
cd senate-atlas
npm run build
npm run dev
```

Open the printed address, normally `http://localhost:8765`. Set `PORT=9000 npm run dev` to use a different port. The local server binds only to loopback.

After changing source or data, run `npm run build` and reload the browser. The local server serves `dist/`; it does not rebuild automatically.

```sh
npm run check                  # JavaScript syntax + meaningful data/product tests
npm run build                  # Generate deployable static assets
node scripts/verify-build.mjs  # Validate the built asset set and portrait references
```

## Free deployment

The public site uses **GitHub Pages**, with its HTTPS subdomain. The repository's GitHub Actions workflow tests and builds on pull requests, and deploys successful pushes to `main`.

For your own fork:

1. Make the repository public on GitHub.
2. Enable **Settings → Pages → Build and deployment → GitHub Actions**.
3. Push to `main` or run **Test and deploy** from Actions.
4. Update the product/source URLs in `src/index.html`, `src/app.js`, `src/model.js`, and `src/hearing-model.js` if publishing under another owner or repository name.

Actions use the built-in short-lived `GITHUB_TOKEN`; you do not need to add a personal token or any repository secrets. Workflow dependencies are pinned to commit SHAs. The website is also compatible with any static host by uploading `dist/`.

The retained `.openai/hosting.json` is optional metadata for the original Sites mirror. It is not a credential and is not required by GitHub Pages.

## Data and maintenance

This release uses a **December 3, 2026 directory snapshot** and the **February 20, 2026 Congressional Directory** biography edition. It contains 100 member records, 99 matched biographies, 12 reviewed policy records covering six senators, and four bilingual hearing briefings with 23 source records.

This is a reviewed snapshot, **not an automatically updating political intelligence feed**. A policy statement's original date is shown; its current legislative status is not implied. An office's statement is not independent proof of its claims.

- Darline Graham: no matching verified biography in the supplied edition; no predecessor biography or portrait is substituted.
- Kevin Hern: no verified committee assignment in the collected table. The biography contains prior House service and does not assert a Senate transition date.
- Other senators' missing policy records mean **not yet covered**, not neutral or inactive.
- Some portraits are historical. Source biographies may contain PDF extraction artifacts.

For adding hearing events, see [hearing editorial workflow](docs/HEARINGS.md). X sharing requires the visitor to review and publish their own post; the website has no social-account credentials.

See [data maintenance](docs/DATA.md), [architecture](docs/ARCHITECTURE.md), [deployment](docs/DEPLOYMENT.md), and [verification](docs/VERIFICATION.md).

## Project layout

```text
src/                 Application, styles, translations, pure product logic
public/              Portraits, icons, social card, web manifest
data/                Reviewed roster, bilingual summaries, policy evidence
scripts/             Dependency-free build/server; review-only data refresh
tests/               Identity, filtering, i18n, share-link, and export checks
docs/                Setup, data, deployment, and validation notes
dist/                Built static site
.github/workflows/   Continuous checks and GitHub Pages deployment
```

## Privacy and cost

The app has no analytics scripts, advertising, external AI calls, backend database, or login. It stores bookmarks, comparison selections, and language preference in browser local storage. Hosting providers may keep standard request logs.

No paid services were enabled for this release. A custom domain is optional and is not required to use or host the product.

## Contribute or correct a record

Open an [issue](https://github.com/Jameslovecs/senate-atlas/issues) with the affected profile, the specific correction, a primary-source URL, and the source date. For code/data contributions, see [CONTRIBUTING.md](CONTRIBUTING.md).

MIT for original code and editorial work; see [NOTICE.md](NOTICE.md) for source and portrait attribution. This project is not affiliated with the U.S. Senate.
