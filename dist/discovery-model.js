import { normalize, parseHash, route, safeUrl, validateStoredIds } from "./model.js?v=2cba48fd759a";

export const questionLimit = 500;
export const localText = (value, lang = "en") => typeof value === "string" ? value : value?.[lang] || value?.en || "";
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const isDate = (value) => datePattern.test(value || "") && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const compact = (value) => normalize(String(value || "").normalize("NFKC")).replace(/[^\p{L}\p{N}]/gu, "");
const stopWords = new Set("a an the is are was were be been does do did can could will would should what which why who how when where to of in for from with and or at on about please tell me it this that there they their has have had i you we my our us s t".split(" "));

function concepts(value) {
  let text = normalize(String(value || "").normalize("NFKC"));
  const synonyms = [
    [/英伟达|黄仁勋|jensen\s+huang|\bnvidia\b/gu, " nvidia "],
    [/听证会|听证|\bhearings?\b/gu, " hearing "],
    [/下一场|下次|下一次|下一步|后续|\bfollow[ -]?up\b|\bnext\b/gu, " next "],
    [/结果|结论|\boutcomes?\b|\bresults?\b/gu, " outcome "],
    [/稳定币|\bstablecoins?\b/gu, " stablecoin "],
    [/最高法院|\bsupreme court\b/gu, " supremecourt "],
    [/众议院|\bhouse(?: of representatives)?\b/gu, " house "],
    [/参议院|\bsenate\b/gu, " senate "],
    [/总统|\bpresident(?:ial)?\b/gu, " president "],
    [/国会|\bcongress(?:ional)?\b/gu, " congress "],
    [/芯片|\bchips?\b/gu, " chip "],
    [/出口|\bexports?\b/gu, " export "],
    [/违法|有罪|\bguilty\b|\billegal\b/gu, " violation "],
    [/弹劾|\bimpeach(?:ment|ed)?\b/gu, " impeachment "],
    [/否决|\bveto(?:es|ed)?\b/gu, " veto "],
    [/可以|能够|是否|是不是|为什么|怎么|什么|请问|我想知道|一下|的|了|吗|呢/gu, " "],
  ];
  for (const [pattern, replacement] of synonyms) text = text.replace(pattern, replacement);
  const terms = text.match(/[a-z0-9]+|[\u3400-\u9fff]+/gu) || [];
  return new Set(terms.flatMap((term) => {
    if (/^[a-z0-9]+$/.test(term)) return term.length > 1 && !stopWords.has(term) ? [term] : [];
    return term.length < 2 ? [] : Array.from({ length: term.length - 1 }, (_, i) => term.slice(i, i + 2));
  }));
}

const dice = (a, b) => a.size && b.size ? 2 * [...a].filter((x) => b.has(x)).length / (a.size + b.size) : 0;
const allVariants = (q) => [q.question.en, q.question.zh, ...(q.aliases.en || []), ...(q.aliases.zh || [])];
const inContext = (q, context) => (!context.hearing || !q.hearingId || q.hearingId === context.hearing) && (!context.topic || !q.topicId || q.topicId === context.topic);

// Retrieval selects reviewed answers. It never generates a claim or treats a
// weak keyword match as an answer to a different question.
export function resolveQuestion(catalog, query, context = {}, selectedId = "") {
  const questions = catalog.questions || [];
  if (selectedId) {
    const answer = questions.find((q) => q.id === selectedId);
    return answer ? { status: "answer", answer, matches: [] } : { status: "missing", matches: [] };
  }
  const input = String(query || "").trim();
  if (!input) return { status: "empty", matches: [] };
  if (input.length > questionLimit) return { status: "too-long", matches: [] };
  const candidates = questions.filter((q) => inContext(q, context));
  const exact = candidates.filter((q) => allVariants(q).some((v) => compact(v) === compact(input)));
  if (exact.length === 1) return { status: "answer", answer: exact[0], matches: [] };
  const terms = concepts(input);
  const ranking = candidates.map((q) => {
    const similarity = Math.max(...allVariants(q).map((v) => dice(terms, concepts(v))));
    const keywords = [...q.keywords.en, ...q.keywords.zh];
    const keywordMatches = keywords.filter((k) => compact(k).length > 1 && compact(input).includes(compact(k))).length;
    const scope = (context.hearing && q.hearingId === context.hearing) || (context.topic && q.topicId === context.topic);
    const score = similarity + Math.min(keywordMatches * .035, .105) + (scope ? .035 : 0);
    return { question: q, score, similarity };
  }).filter((r) => r.similarity >= .3).sort((a, b) => b.score - a.score || a.question.id.localeCompare(b.question.id));
  const best = ranking[0], second = ranking[1];
  // A near match must not quietly answer a question about a different year,
  // hearing date or vote count. The reader can still choose dated related items.
  const requestedNumbers = input.match(/\d+/g) || [];
  const numbersMatch = best && requestedNumbers.every((number) => (allVariants(best.question).join(" ").match(/\d+/g) || []).includes(number));
  if (best && numbersMatch && terms.size >= 2 && best.similarity >= .84 && best.score - (second?.score || 0) >= .16)
    return { status: "answer", answer: best.question, matches: ranking.slice(1, 4).map((r) => r.question) };
  return { status: ranking.length ? "related" : "uncovered", matches: ranking.slice(0, 4).map((r) => r.question) };
}

export function suggestedQuestions(catalog, context = {}) {
  const all = catalog.questions || [];
  if (!context.hearing && !context.topic) {
    const featured = ["congressional-hearing-purpose", "nvidia-hearing-result", "after-a-hearing", "house-senate-difference", "executive-order-limits", "genius-act-law-date"];
    return [...featured.map((id) => all.find((q) => q.id === id)).filter(Boolean), ...all.filter((q) => !featured.includes(q.id))].slice(0, 6);
  }
  const relevant = all.filter((q) => context.hearing ? q.hearingId === context.hearing : context.topic ? q.topicId === context.topic : true);
  return (relevant.length ? relevant : all).slice(0, 6);
}

export function cleanFollowState(value, topics) {
  const known = new Set(topics.map((t) => t.id));
  const ids = validateStoredIds(value?.ids, known);
  const seen = Object.fromEntries(Object.entries(value?.seen && typeof value.seen === "object" && !Array.isArray(value.seen) ? value.seen : {}).filter(([id, date]) => known.has(id) && isDate(date)));
  return { ids, seen };
}
export const topicHasUpdate = (topic, state) => state.ids.includes(topic.id) && !!state.seen[topic.id] && topic.updatedAt > state.seen[topic.id];
export function toggleFollow(state, topic) {
  const following = state.ids.includes(topic.id);
  const seen = { ...state.seen };
  if (!following && !seen[topic.id]) seen[topic.id] = topic.updatedAt;
  return { ids: following ? state.ids.filter((id) => id !== topic.id) : [...state.ids, topic.id], seen };
}
export function markTopicRead(state, topic) { return { ...state, seen: { ...state.seen, [topic.id]: topic.updatedAt } }; }

export function cleanNotebook(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  return value.filter((q) => q && typeof q.id === "string" && /^[a-zA-Z0-9-]{1,60}$/.test(q.id) && typeof q.text === "string" && q.text.trim() && q.text.length <= questionLimit && isDate(q.savedAt))
    .filter((q) => { if (seen.has(compact(q.text))) return false; seen.add(compact(q.text)); return true; }).slice(0, 20)
    .map((q) => ({ id: q.id, text: q.text, savedAt: q.savedAt }));
}
export function addNotebookQuestion(notes, text, savedAt, id) {
  return cleanNotebook([{ id, text: String(text || "").trim(), savedAt }, ...notes]);
}

export const stepLabels = {
  confirmed: { en: "Confirmed action", zh: "已确认的行动" },
  scheduled: { en: "Announced date", zh: "已公布的日期" },
  possible: { en: "Possible path · analysis", zh: "可能走向 · 编辑分析" },
  unknown: { en: "Not established in reviewed sources", zh: "已核对资料尚无法确认" },
};

export function outcomeMarkdown(outcome, lang) {
  if (!outcome) return "";
  const w = (en, zh) => lang === "zh" ? zh : en, l = (v) => localText(v, lang);
  return [`## ${w("Result and next steps", "听证结果与下一步")}`, `${w("Reviewed", "核对日期")}: ${outcome.reviewedAt}`, "", l(outcome.result), l(outcome.decisionStatus), l(outcome.followUpStatus), "",
    ...outcome.nextSteps.flatMap((s) => [`### ${l(stepLabels[s.kind])}: ${l(s.title)}`, s.date || "", l(s.body), ...s.sourceIds.map((id) => outcome.sources.find((r) => r.id === id)).map((r) => `- [${l(r.title)}](${r.url})`), ""]),
    ...outcome.sources.map((r) => `- [${l(r.title)}](${r.url})`)].join("\n");
}

export function topicMarkdown(topic, reviewedAt, lang = "en") {
  const w = (en, zh) => lang === "zh" ? zh : en, l = (v) => localText(v, lang);
  const refs = (ids) => ids.map((id) => topic.sources.find((s) => s.id === id)).map((s) => `- [${l(s.title)}](${s.url})`);
  return [`# ${l(topic.title)}`, `${w("Reviewed", "核对日期")}: ${reviewedAt}`, `${w("Latest recorded development", "最近记录的进展")}: ${topic.updatedAt}`, "", l(topic.summary), "", l(topic.latest), "",
    `## ${w("Timeline", "事件时间线")}`, ...topic.timeline.flatMap((t) => [`### ${t.date} · ${l(t.title)}`, l(t.body), ...refs(t.sourceIds), ""]),
    `## ${w("Positions", "各方主张")}`, ...topic.perspectives.flatMap((p) => [`### ${l(p.actor)}`, l(p.position), ...refs(p.sourceIds), ""]),
    `## ${w("Media coverage", "媒体报道")}`, ...topic.coverage.flatMap((c) => [`### ${c.publisher} · ${c.publishedAt || ""}`, `[${l(c.title)}](${c.url})`, l(c.focus), ""]),
    `## ${w("Next steps and possible paths", "下一步与可能走向")}`, ...topic.outlook.flatMap((s) => [`### ${l(stepLabels[s.kind])} · ${l(s.title)}`, s.date || "", l(s.body), ...refs(s.sourceIds), ""]),
    ...(topic.limitations || []).map(l), "", "https://jameslovecs.github.io/senate-atlas/" + route("topic/" + topic.id, { lang })].join("\n");
}

export function validateDiscovery(data) {
  const fail = (message) => { throw Error("Discovery data: " + message); };
  const bilingual = (v, label) => { if (!v?.en?.trim() || !v?.zh?.trim()) fail("missing bilingual " + label); };
  const date = (v) => { if (!isDate(v)) fail("invalid date: " + v); };
  const unique = (rows, key = "id") => { if (!Array.isArray(rows) || new Set(rows.map((r) => r[key])).size !== rows.length || rows.some((r) => !/^[a-z0-9-]+$/.test(r[key]))) fail("duplicate or invalid IDs"); };
  const sources = (rows) => { unique(rows); for (const r of rows) { bilingual(r.title, r.id); if (!r.url?.startsWith("https://") || safeUrl(r.url) === "#") fail("unsafe source URL"); if (r.publishedAt) date(r.publishedAt); } };
  const refs = (row, records) => { if (!row.sourceIds?.length || row.sourceIds.some((id) => !records.some((r) => r.id === id))) fail("unresolved evidence"); };
  const steps = (rows, records) => { if (!rows?.length) fail("missing next steps"); for (const s of rows) { if (!stepLabels[s.kind]) fail("unlabeled outlook"); bilingual(s.title, "step title"); bilingual(s.body, "step body"); refs(s, records); if (s.date) date(s.date); if (s.kind === "scheduled" && !s.date) fail("scheduled action requires date"); } };
  const { topics, questions } = data;
  date(topics.reviewedAt); date(questions.reviewedAt); unique(topics.topics); unique(questions.questions);
  for (const topic of topics.topics) {
    if (!["developing", "background"].includes(topic.status)) fail("invalid topic status");
    date(topic.updatedAt); if (topic.updatedAt > topics.reviewedAt) fail("future latest development");
    for (const f of ["title", "summary", "latest"]) bilingual(topic[f], f);
    sources(topic.sources); unique(topic.timeline);
    for (const t of topic.timeline) { date(t.date); if (t.date > topics.reviewedAt) fail("future event in completed timeline"); bilingual(t.title, "timeline title"); bilingual(t.body, "timeline body"); refs(t, topic.sources); }
    for (const p of topic.perspectives) { bilingual(p.actor, "actor"); bilingual(p.position, "position"); refs(p, topic.sources); }
    for (const c of topic.coverage) { if (!c.publisher || !["reporting", "analysis"].includes(c.type) || !c.url.startsWith("https://") || safeUrl(c.url) === "#") fail("invalid media coverage"); bilingual(c.title, "media title"); bilingual(c.focus, "media focus"); if (c.publishedAt) date(c.publishedAt); }
    for (const id of topic.hearingIds) if (!data.hearings.some((h) => h.id === id)) fail("topic hearing link");
    for (const id of topic.eventIds) if (!data.events.events.some((e) => e.id === id)) fail("topic event link");
    topic.questions.forEach((q) => bilingual(q, "topic question"));
    (topic.limitations || []).forEach((q) => bilingual(q, "topic limitation"));
    steps(topic.outlook, topic.sources);
  }
  for (const q of questions.questions) {
    bilingual(q.question, "question"); bilingual(q.answer, "answer"); sources(q.sources); refs(q, q.sources);
    for (const lang of ["en", "zh"]) for (const key of ["aliases", "keywords"]) if (!Array.isArray(q[key]?.[lang]) || !q[key][lang].length || q[key][lang].some((s) => typeof s !== "string" || !s.trim())) fail("missing retrieval vocabulary");
    if (q.topicId && !topics.topics.some((t) => t.id === q.topicId)) fail("question topic link");
    if (q.hearingId && !data.hearings.some((h) => h.id === q.hearingId)) fail("question hearing link");
    for (const id of q.followUpIds) if (!questions.questions.some((item) => item.id === id)) fail("question follow-up link");
    for (const link of q.related) { bilingual(link.label, "related label"); const { path, params } = parseHash(link.path); if (!/^(learn\/[a-z0-9-]+|institutions|briefing|event\/[a-z0-9-]+|glossary|topic\/[a-z0-9-]+|people|search|events|topics)$/.test(path)) fail("unsafe related route"); if (path === "briefing" && params.hearing && !data.hearings.some((h) => h.id === params.hearing)) fail("related hearing link"); const [section, id] = path.split("/"); if (section === "learn" && !data.learning.lessons.some((r) => r.id === id)) fail("related lesson link"); if (section === "event" && !data.events.events.some((r) => r.id === id)) fail("related event link"); if (section === "topic" && !topics.topics.some((r) => r.id === id)) fail("related topic link"); }
  }
  for (const h of data.hearings) {
    const o = h.outcome; if (!o || o.hearingId !== h.id) fail("missing hearing outcome"); date(o.reviewedAt); sources(o.sources);
    for (const field of ["result", "decisionStatus", "followUpStatus"]) bilingual(o[field], field);
    steps(o.nextSteps, o.sources);
  }
  return true;
}
