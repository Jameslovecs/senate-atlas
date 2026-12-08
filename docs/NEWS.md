# News desk and automatic headlines

The homepage combines a forum-style topic sidebar, dated bilingual briefings, and external source headlines. It is not a discussion forum: there are no fabricated users, comments or engagement counts. Saved stories are stored in this browser only, as IDs; a headline that leaves the current feed will no longer appear in the saved list.

## Publishing without AI

Edit `data/news.json` for reviewed bilingual briefs. Each entry needs an ID, category, date, English and Chinese title/summary/status/next step, original source link and an existing learning-guide route. Describe proposals, allegations, agreements, hearings, votes and enactments as distinct states. A primary source may express its author's position; attribution is essential. Dates refer to the underlying source or event, not an invented update time.

`python3 scripts/refresh-news.py` fetches NPR Politics and PBS NewsHour Politics RSS feeds. It publishes only original titles, links, publishers and timestamps, not full article bodies or AI summaries. The UI labels this wording as the publisher's, including any commentary. Automated RSS inclusion is not independent editorial verification or a claim to comprehensive/balanced coverage. Chinese briefs are separately reviewed; external headlines remain in English in both UI languages.

GitHub Actions runs the refresh, checks, build and Pages deployment on main-branch pushes, manual **Run workflow**, and a schedule at minute 17 of every second hour (UTC). It needs no AI or secret/API key. GitHub may delay scheduled runs and may disable scheduled workflows after prolonged inactivity in public repositories; the interface shows the actual fetch time and a warning after 12 hours. The schedule refreshes source headlines, not Chinese briefs, biographies or event analysis.

The fetcher validates HTTPS publisher domains, dates and payload limits, removes duplicate URLs per source, excludes future items and items over 14 days old, and keeps up to 10 items per source. For a failed source, it retains that source's last published snapshot (falling back to the committed snapshot) and marks the failure. The site never advances the successful-fetch timestamp of a failed source. A build or deploy failure leaves the prior public site intact. Use the repository's Actions page to inspect failures; no paid notification service is configured.

The scheduled build does not commit external feed changes back to Git. Its resulting `news-wire.json` is published alongside the site, providing last-good data for the next build. Reviewed briefs remain versioned in Git and deploy through the ordinary workflow. To disable automatic refresh, remove `schedule` from `.github/workflows/pages.yml`; manual and push deployment continue.

## Validation

Run `npm run check`, `python3 -m unittest discover -s tests -p 'test_*.py'`, `npm run build`, and `node scripts/verify-build.mjs`. Browser checks cover sidebar navigation, category/edition filtering, source links, pagination, expanded next steps, save/reload, language switching, mobile menus and existing map routes.
