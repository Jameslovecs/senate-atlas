# News desk and automatic headlines

The homepage combines a forum-style topic sidebar, dated bilingual briefings, and external source headlines. It is not a discussion forum: there are no fabricated users, comments or engagement counts. Saved stories are stored in this browser only, as IDs; a headline that leaves the current feed will no longer appear in the saved list.

## Publishing without AI

Edit `data/news.json` for reviewed bilingual briefs. Each entry needs an ID, category, date, English and Chinese title/summary/status/next step, original source link and an existing learning-guide route. Describe proposals, allegations, agreements, hearings, votes and enactments as distinct states. A primary source may express its author's position; attribution is essential. Dates refer to the underlying source or event, not an invented update time.

`python3 scripts/refresh-news.py` fetches NPR Politics and PBS NewsHour Politics RSS feeds. It publishes only original titles, links, publishers and timestamps, not full article bodies or AI summaries. A separate CPU translation step uses the pinned Qwen3-4B-Instruct-2507 Q4_K_M model to translate titles. The UI labels this wording as the publisher's, including any commentary. Automated RSS inclusion is not independent editorial verification or a claim to comprehensive/balanced coverage. Chinese briefs are separately reviewed; Chinese mode shows automatically translated headlines. English originals are available in a collapsed disclosure; English mode shows the original. A held translation displays a Chinese status instead of falling back to English.

GitHub Actions runs the refresh, checks, build and Pages deployment on main-branch pushes, manual **Run workflow**, and a schedule at minute 17 of every second hour (UTC). It needs no interactive AI agent or secret/API key; translation runs locally on the Actions runner. GitHub may delay scheduled runs and may disable scheduled workflows after prolonged inactivity in public repositories; the interface shows the actual fetch time and a warning after 12 hours. The schedule refreshes source headlines, not Chinese briefs, biographies or event analysis.

The fetcher validates HTTPS publisher domains, dates and payload limits, removes duplicate URLs per source, excludes future items and items over 14 days old, and keeps up to 10 items per source. For a failed source, it retains that source's last published snapshot (falling back to the committed snapshot) and marks the failure. The site never advances the successful-fetch timestamp of a failed source. A build or deploy failure leaves the prior public site intact. Use the repository's Actions page to inspect failures; no paid notification service is configured.

The scheduled build does not commit external feed changes back to Git. Its resulting `news-wire.json` is published alongside the site, providing last-good data for the next build. Reviewed briefs remain versioned in Git and deploy through the ordinary workflow. To disable automatic refresh, remove `schedule` from `.github/workflows/pages.yml`; manual and push deployment continue.

## Validation

Run `npm run check`, `python3 -m unittest discover -s tests -p 'test_*.py'`, `npm run build`, and `node scripts/verify-build.mjs`. Browser checks cover sidebar navigation, category/edition filtering, source links, pagination, expanded next steps, save/reload, language switching, mobile menus and existing map routes.


## Unattended translation and release evaluations

No hosted inference account, API key or paid translation service is used. `scripts/translation-requirements.txt` pins the runtime; `scripts/translate-news.py` pins the GGUF revision and the model is cached on GitHub Actions. The source model is [Qwen3-4B-Instruct-2507](https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507) (Apache-2.0); the selected [GGUF quantization](https://huggingface.co/bartowski/Qwen_Qwen3-4B-Instruct-2507-GGUF) runs through llama-cpp-python. Model weights are never shipped to website visitors.

Every refresh runs six fixed generation evaluations, covering veto overrides, proposal versus law, allegations and denials, future court hearings, numeric votes, and closing an investigation without finding a crime. Each actual headline additionally passes deterministic checks for Chinese text, completeness signals, numbers, institutions, allegations, veto/proposal terminology, uncertainty and suspicious output. Cache entries are keyed to the exact source-title hash, model revision and evaluation-policy version. The committed `data/headline-translations.json`, when present, stores reviewed corrections keyed to exact English title hashes; changed titles cannot reuse them.

`python scripts/eval-news.py` checks fresh sources, duplicate IDs, future/expired stories and translation-source matching. A model exception, failed fixed evaluation, too many held translations, or failed feed evaluation blocks the deployment. The prior deployed website stays live and its existing stale-data warning appears after 12 hours. A small number of individual failed translations are held with a Chinese status, while their originals remain available on demand. They are retried on the next refresh. GitHub retains `news-quality-report` artifacts for 14 days, and its job summary links the evaluation outcome. GitHub failure emails depend on the owner's existing Actions notification settings; this change does not configure email delivery or independent uptime monitoring.

These checks reduce review work but do not certify semantic accuracy. They cannot prove political neutrality, detect every name error, or replace periodic editorial sampling. Any model, prompt or terminology change should bump the evaluation version and extend the fixed cases with observed failures. Chinese briefs still need separate editorial maintenance.

Local command sequence: install the requirements in a virtual environment, run `python scripts/refresh-news.py`, `python scripts/translate-news.py`, `python scripts/eval-news.py`, then the standard checks/build. `artifacts/` and the local virtual environment are ignored by Git. CPU inference can take several minutes; the GitHub workflow has a 35-minute limit.
