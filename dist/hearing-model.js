import { route } from "./model.js?v=1a34205f9a9a";
import { outcomeMarkdown } from "./discovery-model.js?v=1a34205f9a9a";

export const hearingText = (value, lang = "en") =>
  value?.[lang] || value?.en || "";
export function selectHearing(hearings, params = {}) {
  if (params.hearing)
    return hearings.find((h) => h.id === params.hearing) || null;
  return (
    hearings.find((h) => h.committeeId === params.committee) ||
    hearings.find((h) => h.featured) ||
    hearings[0] ||
    null
  );
}
export function hearingPermalink(hearing, lang = "en") {
  return (
    "https://jameslovecs.github.io/senate-atlas/" +
    route("briefing", { hearing: hearing.id, lang })
  );
}
export function hearingShareText(hearing, lang = "en") {
  return (
    hearingText(hearing.shareText, lang) +
    "\n\n" +
    hearingPermalink(hearing, lang)
  );
}
export function xIntentUrl(hearing, lang = "en") {
  const url = new URL("https://x.com/intent/post");
  url.searchParams.set("text", hearingShareText(hearing, lang));
  return url.href;
}
export function hearingBriefMarkdown(hearing, lang = "en") {
  const zh = lang === "zh",
    text = (v) => hearingText(v, lang);
  const sourceLinks = (ids) =>
    (ids || [])
      .map((id) => hearing.sources.find((s) => s.id === id))
      .filter(Boolean)
      .map((s) => `  - [${text(s.title)}](${s.url})`)
      .join("\n");
  const lines = [
    `# ${text(hearing.title)}`,
    "",
    `${zh ? "听证日期" : "Hearing date"}: ${hearing.date} · ${zh ? (hearing.time || "").replace("listed time", "官方列出时间") : hearing.time || ""}`,
    `${zh ? "审核日期" : "Reviewed"}: ${hearing.reviewedAt}`,
    "",
    text(hearing.readerGuide?.whatHappened || hearing.summary),
    "",
    ...(hearing.outcome ? [outcomeMarkdown(hearing.outcome, lang), ""] : []),
  ];
  if (hearing.readerGuide) {
    for (const [key, en, cn] of [
      ["whyCare", "The issue", "讨论的议题"],
      ["whatChanged", "Outcome and status", "结果与进展"],
    ]) lines.push(`## ${text(hearing.readerGuide[key + "Title"]) || (zh ? cn : en)}`, text(hearing.readerGuide[key]), "");
    if (hearing.readerGuide.evidenceNote) lines.push(text(hearing.readerGuide.evidenceNote), "");
    lines.push(sourceLinks(hearing.readerGuide.sourceIds), "");
  }
  if (hearing.terms?.length) {
    lines.push(`## ${zh ? "这几个词是什么意思" : "A few terms, explained"}`, "");
    for (const term of hearing.terms) lines.push(`- **${text(term.term)}**: ${text(term.meaning)}`, sourceLinks(term.sourceIds), "");
  }
  lines.push(`## ${zh ? "三个重点" : "The main points"}`, "");
  for (const item of hearing.takeaways)
    lines.push(
      `### ${text(item.title)}`,
      text(item.body),
      sourceLinks(item.sourceIds),
      "",
    );
  lines.push(
    `## ${zh ? "为什么是这个委员会" : "Why this committee"}`,
    text(hearing.committeeContext.text),
    sourceLinks(hearing.committeeContext.sourceIds),
    "",
  );
  lines.push(`## ${zh ? "人物与职责" : "People and roles"}`, "");
  for (const p of hearing.participants)
    lines.push(
      `### ${p.name} — ${text(p.role)}`,
      ...(p.intro ? [text(p.intro), sourceLinks(p.introSourceIds)] : []),
      text(p.detail),
      sourceLinks(p.sourceIds),
      ...(p.memberId
        ? [
            `${zh ? "人物履历" : "Senator profile"}: https://jameslovecs.github.io/senate-atlas/${route("profile/" + p.memberId, { lang })}`,
          ]
        : []),
      "",
    );
  const node = (id) =>
    id === "committee"
      ? text(hearing.committeeName)
      : hearing.participants.find((p) => p.id === id)?.name ||
        text(hearing.organizations.find((o) => o.id === id)?.name) ||
        id;
  lines.push(`## ${zh ? "有来源的关系" : "Documented relationships"}`, "");
  for (const c of hearing.connections)
    lines.push(
      `- ${node(c.from)} — ${text(c.label)} — ${node(c.to)}`,
      sourceLinks(c.sourceIds),
    );
  lines.push("", `## ${zh ? "各方表述" : "Attributed positions"}`, "");
  for (const p of hearing.positions)
    lines.push(
      `### ${node(p.personId)}`,
      ...(p.takeaway ? [`**${text(p.takeaway)}**`] : []),
      text(p.stance),
      `*${text(p.caveat)}*`,
      sourceLinks(p.sourceIds),
      "",
    );
  lines.push(
    `## ${zh ? "延伸阅读问题 · 编辑分析" : "Questions for further reading · editorial analysis"}`,
    zh
      ? "以下问题由编辑整理，供查阅后续资料时参考，并非现场提问。"
      : "These editorial questions suggest what further records could clarify; they are not recorded hearing questions.",
    "",
  );
  for (const q of hearing.questions)
    lines.push(
      `- **${text(q.text)}** ${text(q.why)}`,
      sourceLinks(q.sourceIds),
      "",
    );
  lines.push(`## ${zh ? "来源与限制" : "Sources and limitations"}`, "");
  for (const s of hearing.sources)
    lines.push(
      `- [${text(s.title)}](${s.url})${s.publishedAt ? ` · ${s.publishedAt}` : ""}`,
    );
  lines.push(
    "",
    ...hearing.limitations.map((l) => "- " + text(l)),
    "",
    hearingPermalink(hearing, lang),
  );
  return lines.join("\n");
}

export function validateHearings(hearings, members, committeeIds) {
  const ids = new Set();
  const bilingual = (value, field) => {
    if (!value?.en?.trim() || !value?.zh?.trim())
      throw Error("Missing translation: " + field);
  };
  for (const h of hearings) {
    if (!/^[a-z0-9-]+$/.test(h.id) || ids.has(h.id))
      throw Error("Invalid hearing identity: " + h.id);
    ids.add(h.id);
    if (!committeeIds.has(h.committeeId))
      throw Error("Unknown hearing committee: " + h.id);
    for (const date of [h.date, h.reviewedAt])
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date))
        throw Error("Invalid hearing date");
    for (const field of [
      "title",
      "shortTitle",
      "summary",
      "committeeName",
      "shareText",
    ])
      bilingual(h[field], field);
    const sources = new Set(h.sources.map((s) => s.id));
    if (sources.size !== h.sources.length || sources.size < 1)
      throw Error("Invalid sources: " + h.id);
    for (const s of h.sources) {
      const u = new URL(s.url);
      if (
        u.protocol !== "https:" ||
        !/(^|\.)(senate|govinfo|federalreserve|nist)\.gov$/.test(u.hostname)
      )
        throw Error(
          "Hearing source must be an official HTTPS record: " + s.url,
        );
      bilingual(s.title, "source title");
    }
    const refs = (item) => {
      if (
        !item.sourceIds?.length ||
        item.sourceIds.some((id) => !sources.has(id))
      )
        throw Error("Missing source reference: " + h.id);
    };
    for (const field of ["whatHappened", "whyCare", "whatChanged", "whyCareTitle", "whatChangedTitle", "evidenceNote"])
      bilingual(h.readerGuide?.[field], "reader guide " + field);
    refs(h.readerGuide);
    if (!h.terms?.length) throw Error("Missing hearing term explanations");
    for (const term of h.terms) {
      bilingual(term.term, "term");
      bilingual(term.meaning, "term meaning");
      refs(term);
    }
    if (!h.sources.some((s) => s.type === "hearing"))
      throw Error("Missing official hearing page");
    if (!h.participants.some((p) => p.kind === "witness"))
      throw Error("Missing listed witness");
    const nodes = new Set(["committee", ...h.organizations.map((o) => o.id)]);
    for (const org of h.organizations) bilingual(org.name, "organization");
    for (const p of h.participants) {
      if (nodes.has(p.id)) throw Error("Duplicate person");
      nodes.add(p.id);
      if (
        p.memberId &&
        !members.some((m) => m.id === p.memberId && m.name === p.name)
      )
        throw Error("Person identity mismatch: " + p.name);
      for (const field of ["role", "detail", "intro"]) bilingual(p[field], field);
      refs(p);
      refs({ sourceIds: p.introSourceIds });
    }
    refs({ sourceIds: h.summarySourceIds });
    for (const c of h.connections) {
      if (!nodes.has(c.from) || !nodes.has(c.to))
        throw Error("Unknown relationship endpoint");
      bilingual(c.label, "relationship");
      refs(c);
    }
    for (const t of h.takeaways) {
      bilingual(t.title, "takeaway title");
      bilingual(t.body, "takeaway body");
      refs(t);
    }
    for (const p of h.positions) {
      if (!h.participants.some((person) => person.id === p.personId))
        throw Error("Unknown position speaker");
      bilingual(p.stance, "stance");
      bilingual(p.takeaway, "plain-language position");
      bilingual(p.caveat, "caveat");
      refs(p);
    }
    for (const q of h.questions) {
      bilingual(q.text, "question");
      bilingual(q.why, "question context");
      refs(q);
    }
    bilingual(h.committeeContext.text, "committee context");
    refs(h.committeeContext);
    if (!h.limitations.length) throw Error("Missing limitations");
    h.limitations.forEach((l) => bilingual(l, "limitation"));
  }
  return true;
}
