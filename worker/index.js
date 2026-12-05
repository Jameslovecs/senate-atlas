const ORIGIN = "https://senate-context-ranran.jamesbonds520.chatgpt.site";
const PUBLIC_SITE = "https://jameslovecs.github.io/senate-atlas/";
const allowedOrigins = new Map([["https://jameslovecs.github.io", "github-pages"], [ORIGIN, "sites"]]);
const privateHeaders = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow", "Vary": "Cookie" };
const json = (body, status = 200, extra = {}) => new Response(JSON.stringify(body), { status, headers: { ...privateHeaders, "Content-Type": "application/json; charset=utf-8", ...extra } });

export function ownerAuthorized(request, env) {
  const id = request.headers.get("oai-authenticated-user-id");
  const email = request.headers.get("oai-authenticated-user-email");
  return !!(id && email && env.ANALYTICS_OWNER_EMAIL && email.toLowerCase() === env.ANALYTICS_OWNER_EMAIL.trim().toLowerCase());
}

export async function recordView(db, event, site, now = new Date()) {
  const timestamp = now.toISOString(), day = timestamp.slice(0, 10), seconds = Math.floor(now.getTime() / 1000);
  // D1 batch is a single transaction. A retry with the same receipt cannot
  // increase a counter twice; a failed batch commits neither statement.
  await db.batch([
    db.prepare(`INSERT INTO analytics_daily (day, page, language, site, views, first_seen, last_seen)
      SELECT ?, ?, ?, ?, 1, ?, ? WHERE NOT EXISTS (SELECT 1 FROM analytics_receipts WHERE id = ?)
      ON CONFLICT(day, page, language, site) DO UPDATE SET views = analytics_daily.views + 1, last_seen = excluded.last_seen`)
      .bind(day, event.page, event.language, site, timestamp, timestamp, event.eventId),
    db.prepare("INSERT INTO analytics_receipts (id, received_at) VALUES (?, ?) ON CONFLICT(id) DO NOTHING").bind(event.eventId, seconds),
    db.prepare("DELETE FROM analytics_receipts WHERE received_at < ?").bind(seconds - 172800),
  ]);
}

export async function readSummary(db, days, pages, now = new Date()) {
  const today = now.toISOString().slice(0, 10), since = new Date(now.getTime() - (days - 1) * 86400000).toISOString().slice(0, 10);
  const results = await db.batch([
    db.prepare("SELECT COALESCE(SUM(views), 0) AS total, MIN(first_seen) AS startedAt, MAX(last_seen) AS lastViewAt FROM analytics_daily"),
    db.prepare("SELECT day, SUM(views) AS views FROM analytics_daily WHERE day >= ? GROUP BY day ORDER BY day").bind(since),
    db.prepare("SELECT page, SUM(views) AS views FROM analytics_daily WHERE day >= ? GROUP BY page ORDER BY views DESC, page LIMIT 30").bind(since),
    db.prepare("SELECT language, SUM(views) AS views FROM analytics_daily WHERE day >= ? GROUP BY language ORDER BY views DESC").bind(since),
    db.prepare("SELECT site, SUM(views) AS views FROM analytics_daily WHERE day >= ? GROUP BY site ORDER BY views DESC").bind(since),
  ]);
  const byDay = new Map(results[1].results.map((r) => [r.day, Number(r.views)]));
  const daily = Array.from({ length: days }, (_, i) => { const day = new Date(Date.parse(since + "T00:00:00Z") + i * 86400000).toISOString().slice(0, 10); return { day, views: byDay.get(day) || 0 }; });
  return { ...results[0].results[0], today: byDay.get(today) || 0, period: daily.reduce((n, r) => n + r.views, 0), days, since, timezone: "UTC", generatedAt: now.toISOString(), daily,
    pages: results[2].results.map((p) => ({ ...p, ...pages[p.page] })), languages: results[3].results, sites: results[4].results };
}

export function createAnalyticsWorker({ pages = {}, assets = {} } = {}) {
  return { async fetch(request, env) {
    const url = new URL(request.url), path = url.pathname;
    if (path === "/api/analytics/view") {
      const origin = request.headers.get("Origin"), site = allowedOrigins.get(origin);
      if (!site) return json({ error: "Origin not allowed" }, 403);
      const cors = { "Access-Control-Allow-Origin": origin, "Vary": "Origin", "Cache-Control": "no-store" };
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...cors, "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400" } });
      if (request.method !== "POST") return json({ error: "POST required" }, 405, cors);
      if (request.headers.get("DNT") === "1" || request.headers.get("Sec-GPC") === "1" || /bot|crawler|spider|headless/i.test(request.headers.get("User-Agent") || "")) return new Response(null, { status: 204, headers: cors });
      if (!request.headers.get("Content-Type")?.startsWith("application/json")) return json({ error: "JSON required" }, 415, cors);
      if (Number(request.headers.get("Content-Length")) > 512) return json({ error: "Payload too large" }, 413, cors);
      let body;
      try { const raw = await request.text(); if (raw.length > 512) return json({ error: "Payload too large" }, 413, cors); body = JSON.parse(raw); } catch { return json({ error: "Invalid JSON" }, 400, cors); }
      if (!body || body.version !== 1 || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(body.eventId || "") || !Object.hasOwn(pages, body.page || "") || !["en", "zh"].includes(body.language) || Object.keys(body).some((k) => !["version", "eventId", "page", "language"].includes(k))) return json({ error: "Invalid page view" }, 400, cors);
      if (!env.DB) return json({ error: "Counter unavailable" }, 503, cors);
      try { await recordView(env.DB, body, site); return new Response(null, { status: 204, headers: cors }); }
      catch { return json({ error: "Counter unavailable" }, 503, cors); }
    }
    if (path === "/admin" || path.startsWith("/admin/") || path === "/api/analytics/summary") {
      if (!["GET", "HEAD"].includes(request.method)) return json({ error: "GET required" }, 405);
      if (!env.ANALYTICS_OWNER_EMAIL) return json({ error: "Dashboard is not configured" }, 503);
      if (!ownerAuthorized(request, env)) {
        if (!request.headers.get("oai-authenticated-user-id") && path === "/admin") return new Response(null, { status: 302, headers: { ...privateHeaders, "Location": "/signin-with-chatgpt?return_to=" + encodeURIComponent("/admin?lang=" + (url.searchParams.get("lang") === "zh" ? "zh" : "en")) } });
        return json({ error: "Only the site owner can view analytics." }, request.headers.get("oai-authenticated-user-id") ? 403 : 401);
      }
      if (path === "/api/analytics/summary") {
        const days = Number(url.searchParams.get("days") || 30);
        if (![7, 30, 90].includes(days)) return json({ error: "Choose 7, 30 or 90 days" }, 400);
        try { return json(await readSummary(env.DB, days, pages)); } catch { return json({ error: "Statistics are temporarily unavailable." }, 503); }
      }
      const asset = assets[path];
      if (!asset) return json({ error: "Not found" }, 404);
      return new Response(request.method === "HEAD" ? null : asset.body, { headers: { ...privateHeaders, "Content-Type": asset.type,
        "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'" } });
    }
    // Keep the existing mirror's public deep links working on GitHub Pages.
    // No visitor cookies, identity headers or private data are proxied upstream.
    if (["GET", "HEAD"].includes(request.method) && !path.startsWith("/api/")) return new Response(null, { status: 302, headers: { "Location": PUBLIC_SITE + (path === "/" ? "" : path.slice(1)) + url.search, "Cache-Control": "no-store" } });
    return json({ error: "Not found" }, 404);
  } };
}

export default createAnalyticsWorker({ pages: /* build:pages */ {}, assets: /* build:assets */ {} });
