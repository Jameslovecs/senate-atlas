export const ANALYTICS_ORIGIN = "https://senate-context-ranran.jamesbonds520.chatgpt.site";
export const ANALYTICS_OPTOUT = "civic-analytics-disabled";
const allowedHosts = new Set(["jameslovecs.github.io", "senate-context-ranran.jamesbonds520.chatgpt.site"]);
const simplePages = new Set(["home", "learn", "people", "institutions", "events", "topics", "ask", "search", "glossary", "about", "photos", "directory", "committees", "saved", "compare", "briefing"]);
const detailPages = new Set(["learn", "profile", "house", "justice", "event", "topic", "question", "committee"]);

// Deliberately omit search strings, typed questions, notes, saved/compared IDs,
// and arbitrary URL parameters. The server also checks a published page list.
export function analyticsPage(view, params = {}) {
  const [section, id, extra] = String(view).split("/");
  if (id) return !extra && detailPages.has(section) && /^[A-Za-z0-9-]{1,100}$/.test(id) ? `/${section}/${id}` : null;
  if (!simplePages.has(section)) return null;
  if (section === "people" && /^[A-Z]{2}$/.test(params.state || "")) return `/people/${params.state}`;
  if (section === "institutions" && ["congress", "executive", "court"].includes(params.branch)) return `/institutions/${params.branch}`;
  if (section === "briefing" && /^[a-z0-9-]{1,100}$/.test(params.hearing || "")) return `/briefing/${params.hearing}`;
  return `/${section}`;
}

export function analyticsDisabled(storage, navigatorInfo = {}) {
  if (navigatorInfo.doNotTrack === "1" || navigatorInfo.globalPrivacyControl === true) return true;
  try { return storage?.getItem(ANALYTICS_OPTOUT) === "1"; } catch { return false; }
}

export function createPageViewTracker({ hostname, send, uuid, visible = () => true, disabled = () => false }) {
  let lastKey = "", pending = null;
  const flush = () => {
    if (!pending || !visible()) return;
    const event = pending; pending = null;
    if (!allowedHosts.has(hostname) || disabled()) return;
    const key = `${event.page}|${event.language}|${event.pagination}`;
    if (key === lastKey) return;
    lastKey = key;
    // A new receipt for each visible navigation/reload; no persistent user ID.
    try { Promise.resolve(send({ version: 1, eventId: uuid(), page: event.page, language: event.language })).catch(() => {}); } catch {}
  };
  return {
    track(view, params, lang) {
      const page = analyticsPage(view, params);
      if (!page) { pending = null; return; }
      pending = { page, language: lang === "zh" ? "zh" : "en", pagination: /^\d{1,3}$/.test(params?.page || "") ? params.page : "1" };
      flush();
    },
    flush,
  };
}

let browserTracker;
export function trackPageView(view, params, lang) {
  if (typeof window === "undefined") return;
  if (!browserTracker) {
    browserTracker = createPageViewTracker({
      hostname: location.hostname,
      uuid: () => crypto.randomUUID(),
      visible: () => document.visibilityState === "visible",
      disabled: () => { try { return analyticsDisabled(window.localStorage, navigator); } catch { return analyticsDisabled(null, navigator); } },
      send: (event) => fetch(`${ANALYTICS_ORIGIN}/api/analytics/view`, {
        method: "POST", mode: "cors", credentials: "omit", cache: "no-store",
        referrerPolicy: "no-referrer", keepalive: true,
        headers: { "Content-Type": "application/json" }, body: JSON.stringify(event),
      }),
    });
    document.addEventListener("visibilitychange", () => browserTracker.flush());
  }
  browserTracker.track(view, params, lang);
}
