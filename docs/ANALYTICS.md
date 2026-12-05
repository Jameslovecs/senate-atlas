# Private page-view dashboard

Public guide: https://jameslovecs.github.io/senate-atlas/

Owner dashboard: https://senate-context-ranran.jamesbonds520.chatgpt.site/admin?lang=zh

Sign in with the ChatGPT account that owns the Site. The server checks the platform-verified user identity and matches its email against the secret `ANALYTICS_OWNER_EMAIL`. Other signed-in accounts receive HTTP 403. Anonymous statistics requests receive HTTP 401; opening `/admin` redirects to the platform's sign-in page. Every dashboard asset and statistics response is protected server-side and marked private/no-store. The public guide remains open without sign-in.

## What counts

A page view is a visible page opening, reload or navigation to another article, person, state, language or results page. Saving a profile or another cosmetic rerender does not add a view. This is **not a unique visitor count**: the same reader can generate many views. Search terms, typed questions, comparison selections and arbitrary URL parameters never enter the analytics payload.

The dashboard shows total views since collection began, today's views, 7/30/90-day totals, a daily chart, the top 30 pages, language counts and a daily CSV download. Dates are UTC. No historical views are invented or backfilled. Dashboard visits and local previews do not count.

Counts are approximate. The client honors Do Not Track, Global Privacy Control and a browser opt-out on Sources & method. Ad blockers, network errors and hidden tabs can reduce counts. Known bots are ignored, but a public counter cannot guarantee that every submitted event is human. Repeat visits and the owner's own visits count. No advertising, fingerprinting, visitor cookies, cross-device identity, geolocation or unique-user estimate is added.

## Storage and privacy

`analytics_daily` stores only UTC day, an allowlisted public page ID, language, website, view count and first/last timestamps for that aggregate. It contains no raw IP, user agent, referrer, email, query text or visitor ID. Hosting providers necessarily process ordinary network requests and may retain access logs outside this application.

`analytics_receipts` contains a random UUID per page-view request and its receipt time. It is not persisted in a visitor's browser and cannot join multiple visits to a person. An atomic D1 batch updates the counter only when a receipt has not already been accepted. Receipts older than 48 hours are removed when another view arrives; aggregate counts remain. The endpoint accepts only the two configured website origins, a small JSON body and an existing page ID. Its public write path never exposes a read API or allows counter deletion.

## Hosting and ownership

GitHub Pages still serves the public guide. Its small local `analytics.js` module sends a page-view POST to the existing Sites origin with credentials omitted and no referrer. No third-party analytics account or paid service was enabled.

The existing Sites mirror now hosts a Worker and D1 database. Ordinary mirror URLs redirect to the GitHub Pages guide, preserving deep-link fragments. `/api/analytics/view` collects counts; `/admin` and `/api/analytics/summary` are owner-only. The Sites manifest declares the `DB` binding. Sites provisions the database and applies the committed Drizzle migrations during publication. The owner email lives only in the hosted secret, not the repository, browser bundle or database.

Changing the owner requires changing `ANALYTICS_OWNER_EMAIL` through Sites environment-variable tools and redeploying. Never put that value or an authentication token in public source. The application relies on Sites stripping user-supplied identity headers and injecting verified ones; do not host this Worker directly on an untrusted proxy without an equivalent authentication boundary.

## Development and deployment

The static build and runtime have no npm dependencies. Node.js 22.13+ supports the SQLite tests. Optional development dependencies are only for regenerating schema migrations:

```sh
npm ci
npm run db:generate
npm run build
npm run check
node scripts/verify-build.mjs
```

Edit `db/schema.ts`, generate a new migration, and keep applied SQL and Drizzle metadata immutable. Do not create tables in a request handler. The build embeds dashboard assets and a public-page allowlist into the Worker; migrations are packaged under `dist/.openai/drizzle/`. Publish the Sites Worker first, then push to GitHub Pages. GitHub Pages does not execute the Worker.

For dashboard layout checks, `node scripts/preview-analytics.mjs` starts a loopback-only preview on port 8766 with a synthetic identity and clearly labeled sample data in an in-memory database. It never connects to production. `npm run dev` serves the ordinary guide on port 8765; local visits are automatically excluded.

Forks must change the allowed public host/origin, dashboard URL, page links and hosted owner secret together, or disable the counter. A fork should not send views to this project's analytics.

Implementation references: [D1 transaction batches](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch), [Drizzle migration generation](https://orm.drizzle.team/docs/kit-overview). The operative Sites deployment and identity contracts are documented in the installed Sites skill.
