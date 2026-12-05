import { hearingOutcomePanel } from "./discovery.js?v=09cdcb9c11d0";
import { hearingText, selectHearing, xIntentUrl } from "./hearing-model.js?v=09cdcb9c11d0";
import { route } from "./model.js?v=09cdcb9c11d0";
import { personPhoto, placePhoto, portraitCredit } from "./media.js?v=09cdcb9c11d0";

export const hearingMessages = {
  en: {
    eyebrow: "CONGRESSIONAL HEARINGS",
    title: "Congressional hearing briefs",
    intro:
      "Browse the issues, attributed positions and recorded outcomes of each hearing. Each brief brings together biographies, written testimony and the official webcast.",
    library: "Choose a hearing",
    libraryNote:
      "Four hearings with linked official records. Each brief shows its review date.",
    latest: "Latest briefing",
    archive: "Earlier hearing",
    date: "Hearing date",
    reviewed: "Reviewed",
    brief: "The briefing",
    people: "People & relationships",
    sourcebook: "Sources",
    minute: "The main points",
    why: "Why this committee?",
    positions: "Positions and speaker backgrounds",
    prep: "Questions for further reporting",
    analysis: "Editorial analysis",
    prepNote:
      "Optional questions to guide your own reading. We wrote these; they are not quotes from the hearing.",
    actors: "People to know",
    fullProfile: "Explore senator profile",
    role: "Role at this event",
    background: "Before this hearing",
    map: "Follow the relationships",
    mapIntro:
      "Select a person for their role, biography and actions documented in the cited records.",
    oversight: "Convening committee",
    lawmakers: "Lawmakers",
    witnesses: "Listed witnesses",
    organizations: "Organizations represented",
    relationNote:
      "Connections describe documented roles and public actions. They do not imply personal alliances, hidden motives, or agreement.",
    participationNote:
      "The official event page lists witnesses. Lawmakers appear here only when a cited hearing record or statement supports their role; this is not a complete attendance list.",
    records: "Primary records",
    source: "Source",
    record: "Open official record",
    limits: "What this brief can and cannot tell you",
    download: "Download brief",
    print: "Print / save PDF",
    shareX: "Share on X",
    copy: "Copy link",
    shareNote:
      "Share on X opens an editable post. Nothing is posted automatically.",
    official: "Official hearing & webcast",
    empty: "This hearing is not in the library.",
    back: "Browse the hearing library",
    noCommittee:
      "No reviewed hearing for this committee yet. Explore the available events below.",
    currentRoster: "Current committee directory",
    detail: "Event context",
    declared:
      "Published testimony or statement; claims are attributed to the speaker.",
    sourceTypes: {
      hearing: "Official hearing page",
      testimony: "Prepared testimony",
      statement: "Official statement",
      jurisdiction: "Committee jurisdiction",
      report: "Senator’s account",
      reference: "Background explainer",
    },
  },
  zh: {
    eyebrow: "国会听证会",
    title: "国会听证简报",
    intro: "按场次查阅听证议题、各方主张和已有结果。人物背景、书面证词与官方视频都在同一篇简报中。",
    library: "选择听证会",
    libraryNote: "当前收录四场听证会，每篇都附官方原文，并标明核对日期。",
    latest: "最新简报",
    archive: "历史听证",
    date: "听证日期",
    reviewed: "审核日期",
    brief: "听证简报",
    people: "人物与关系",
    sourcebook: "资料来源",
    minute: "这场听证会的三个重点",
    why: "为什么是这个委员会来问？",
    positions: "各方主张与人物背景",
    prep: "还需哪些资料才能查清",
    analysis: "编辑分析",
    prepNote:
      "下面是我们整理的延伸阅读问题，帮你继续查资料；不是听证会上的原话。",
    actors: "认识关键人物",
    fullProfile: "查看参议员履历",
    role: "在这场听证会中做什么",
    background: "以前做过什么",
    map: "这些人分别来做什么？",
    mapIntro: "选择人物，查看其职务、经历，以及公开记录中的发言和工作关系。",
    oversight: "主持听证的委员会",
    lawmakers: "参议员",
    witnesses: "到国会作说明的人（证人）",
    organizations: "代表的机构",
    relationNote:
      "这里展示的是公开记录中的工作关系和行动，不能据此判断私人关系或动机。",
    participationNote:
      "证人按官方页面列出；议员按与本场听证会有关的公开记录列出。出现在这里，不一定代表亲自到场；这不是完整出席名单。",
    records: "原始资料",
    source: "来源",
    record: "打开官方记录",
    limits: "还有哪些情况需要注意",
    download: "下载简报",
    print: "打印 / 存为PDF",
    shareX: "分享到 X",
    copy: "复制链接",
    shareNote: "“分享到 X”将打开可编辑的帖子，不会自动发布。",
    official: "官方听证与视频",
    empty: "事件库中没有这场听证会。",
    back: "浏览听证事件库",
    noCommittee: "该委员会暂未收录已审核的听证会，可先浏览下列事件。",
    currentRoster: "查看委员会成员",
    detail: "事件背景",
    declared: "以下按公开书面证词和声明整理。某人提出指控或担忧，不等于相关情况已经查实。",
    sourceTypes: {
      hearing: "官方听证页面",
      testimony: "提前提交的书面证词",
      statement: "官方声明",
      jurisdiction: "委员会职责",
      report: "参议员办公室的记述",
      reference: "术语解释来源",
    },
  },
};

export function renderHearingRoom(data, params, lang, helpers) {
  const { esc, external, icon } = helpers;
  const m = hearingMessages[lang],
    text = (value) => hearingText(value, lang);
  const hearings = data.hearings || [],
    h = selectHearing(hearings, params);
  const href = (changes = {}) =>
    route("briefing", { hearing: h?.id, lang, ...changes });
  if (!h)
    return `<section class="empty-state"><h1>${m.empty}</h1><a class="button primary" href="${route("briefing", { lang })}">${m.back}</a></section>`;
  const date = (value) =>
    new Intl.DateTimeFormat(lang === "zh" ? "zh-CN" : "en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(new Date(value + "T12:00:00Z"));
  const section = ["brief", "people", "sources"].includes(params.section)
    ? params.section
    : "brief";
  const getPerson = (id) => h.participants.find((p) => p.id === id);
  const person =
    getPerson(params.person) ||
    h.participants.find((p) => p.kind === "witness") ||
    h.participants[0];
  const getMember = (p) =>
    data.members.find((member) => member.id === p.memberId);
  const name = (id) =>
    id === "committee"
      ? text(h.committeeName)
      : getPerson(id)?.name ||
        text(h.organizations.find((o) => o.id === id)?.name) ||
        "";
  const refs = (ids) =>
    `<span class="hearing-citations">${(ids || [])
      .map((id) => {
        const index = h.sources.findIndex((s) => s.id === id),
          source = h.sources[index];
        return source
          ? `<a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(m.source + " " + (index + 1) + ": " + text(source.title))}" title="${esc(text(source.title))}">[${index + 1}]</a>`
          : "";
      })
      .join("")}</span>`;
  const w = (en, zh) => lang === "zh" ? zh : en;
  const avatar = (p, cls = "") => personPhoto(data, getMember(p) || p, "hearing-portrait " + cls, lang);
  const identity = (p) => { const member = getMember(p); return member?.party && member?.stateName ? `<span class="participant-identity">${w({ R: "Republican", D: "Democrat", I: "Independent" }[member.party], { R: "共和党", D: "民主党", I: "独立人士" }[member.party])} · ${esc(text(member.stateName))}</span>` : ""; };
  const intro = (p) => `<p class="participant-intro">${esc(text(p.intro || p.role))} ${refs(p.introSourceIds || p.sourceIds)}</p>`;
  const background = (p) => {
    const member = getMember(p);
    if (!member?.summary) return "";
    const sentences = lang === "zh"
      ? text(member.summary).match(/[^。！？]+[。！？]/gu) || [text(member.summary)]
      : text(member.summary).split(/(?<=[.!?])\s+(?=[A-Z])/u);
    const first = sentences.find((s) => /Before|background includes|进入参议院前|履历包括/.test(s)) || sentences[0];
    return `<p class="participant-background">${esc(first)} <a href="${route("profile/" + member.id, { lang })}">${w("Full biography", "完整履历")}</a></p>`;
  };
  const personButton = (p) =>
    `<a class="hearing-person ${p.id === person?.id ? "selected" : ""}" href="${href({ section: "people", person: p.id })}" ${section === "people" && p.id === person?.id ? 'aria-current="true"' : ""}>${avatar(p)}<span><strong>${esc(p.name)}</strong><small>${esc(text(p.role))}</small><span class="person-open-label">${w("See background & role", "查看背景与本场角色")}</span></span></a>`;
  const sourcebook = () =>
    `<section class="hearing-section sourcebook"><p class="eyebrow">${m.sourcebook}</p><h2>${m.records}</h2><ol class="hearing-source-list">${h.sources.map((s, i) => `<li><span class="source-number">${i + 1}</span><div><span class="record-type">${esc(m.sourceTypes[s.type] || m.source)}${s.publishedAt ? " · " + esc(s.publishedAt) : ""}</span><h3>${external(s.url, esc(text(s.title)), "hearing-record-link")}</h3><span class="source-host">${esc(new URL(s.url).hostname)}</span><span class="print-url">${esc(s.url)}</span></div></li>`).join("")}</ol><div class="hearing-limits"><h3>${m.limits}</h3><ul>${h.limitations.map((l) => `<li>${esc(text(l))}</li>`).join("")}</ul><p>${m.participationNote}</p></div></section>`;
  const prep = (print = false) =>
    `<details class="hearing-section preparation reader-questions" ${print ? "open" : ""}><summary>${m.prep}<span>${m.analysis}</span></summary><p class="section-description">${m.prepNote}</p><ol>${h.questions.map((q) => `<li><h3>${esc(text(q.text))}</h3><p>${esc(text(q.why))} ${refs(q.sourceIds)}</p></li>`).join("")}</ol></details>`;
  const terms = (print = false) => h.terms?.length ? `<details class="hearing-terms" ${print ? "open" : ""}><summary>${w("Terms in this hearing", "本场听证中的术语")}<span>${h.terms.map((t) => esc(text(t.term))).join(" · ")}</span></summary><dl>${h.terms.map((t) => `<div><dt>${esc(text(t.term))}</dt><dd>${esc(text(t.meaning))} ${refs(t.sourceIds)}</dd></div>`).join("")}</dl></details>` : "";
  const readerContext = () => h.readerGuide ? `<div class="hearing-reader-context"><article><h3>${esc(text(h.readerGuide.whyCareTitle))}</h3><p>${esc(text(h.readerGuide.whyCare))} ${refs(h.readerGuide.sourceIds)}</p></article><article><h3>${esc(text(h.readerGuide.whatChangedTitle))}</h3><p>${esc(text(h.readerGuide.whatChanged))} ${refs(h.readerGuide.sourceIds)}</p>${h.relatedEventId ? `<a class="text-link" href="${route("event/" + h.relatedEventId, { lang })}">${w("Later event: the GENIUS Act becomes law", "后续：GENIUS 法案成为法律")}</a>` : ""}</article></div>` : "";
  const positionCard = (position, print = false) => {
    const p = getPerson(position.personId);
    return `<article class="reader-position"><div class="position-person">${avatar(p)}<div><h3>${esc(p.name)}</h3>${identity(p)}<span>${esc(text(p.role))}</span></div></div>${intro(p)}${background(p)}<div class="position-takeaway"><span>${w("Position in the cited record", "公开记录中的主张")}</span><p>${esc(text(position.takeaway || position.stance))} ${refs(position.sourceIds)}</p></div><details class="position-detail" ${print ? "open" : ""}><summary>${w("Read the statement and sources", "展开具体说法和出处")}</summary><p>${esc(text(position.stance))} ${refs(position.sourceIds)}</p>${position.caveatInDetail ? `<p class="position-caveat">${esc(text(position.caveat))}</p>` : ""}</details>${position.caveatInDetail ? "" : `<p class="position-caveat">${esc(text(position.caveat))}</p>`}<a class="text-link person-open-label" href="${href({ section: "people", person: p.id })}">${w("See background & role at this hearing", "查看人物背景与本场角色")}</a></article>`;
  };
  const overview = (print = false) =>
    `<section class="hearing-section reader-start">${readerContext()}${terms(print)}<div class="section-label"><h2>${m.minute}</h2><span class="reading-time">${h.briefKind === "analysis" ? m.analysis : w("Written testimony", "书面证词摘要")}</span></div><div class="takeaway-grid">${h.takeaways.map((item) => `<article><h3>${esc(text(item.title))}</h3><p>${esc(text(item.body))} ${refs(item.sourceIds)}</p></article>`).join("")}</div><details class="hearing-remit reader-remit" ${print ? "open" : ""}><summary>${m.why}</summary><p>${esc(text(h.committeeContext.text))} ${refs(h.committeeContext.sourceIds)}</p></details></section><section class="hearing-section"><div class="section-label"><h2>${m.positions}</h2></div><p class="section-description">${esc(text(h.readerGuide?.evidenceNote)) || m.declared}</p><div class="hearing-positions">${h.positions.map((p) => positionCard(p, print)).join("")}</div></section><section class="hearing-section hearing-key-people"><div class="section-label"><h2>${m.actors}</h2><a class="text-link" href="${href({ section: "people" })}">${m.people}</a></div><div class="hearing-people-strip">${h.participants.map(personButton).join("")}</div><p class="section-description">${m.participationNote}</p></section>${prep(print)}`;
  const edge = (c) =>
    `<li><span class="relationship-names"><strong>${esc(name(c.from))}</strong><span class="relationship-verb">${esc(text(c.label))}</span><strong>${esc(name(c.to))}</strong></span>${refs(c.sourceIds)}</li>`;
  const people = (print = false) => {
    const member = getMember(person);
    return `<section class="hearing-section relationship-section"><h2>${m.map}</h2><p class="section-description">${m.mapIntro}</p><div class="relationship-map"><div class="committee-node"><span class="record-type">${m.oversight}</span><h3>${esc(text(h.committeeName))}</h3>${refs(h.committeeContext.sourceIds)}<a class="text-link" href="${route("committee/" + h.committeeId, { lang })}">${m.currentRoster}</a></div><div class="map-columns"><div class="map-lane"><h3>${m.lawmakers}</h3>${h.participants
      .filter((p) => p.kind === "senator")
      .map(personButton)
      .join(
        "",
      )}</div><div class="map-lane"><h3>${m.witnesses}</h3>${h.participants
      .filter((p) => p.kind === "witness")
      .map(personButton)
      .join(
        "",
      )}<div class="organization-nodes"><h3>${m.organizations}</h3>${h.organizations.map((org) => `<div>${esc(text(org.name))}</div>`).join("")}</div></div></div></div>${
      print
        ? `<div class="print-participants">${h.participants.map((p) => `<article><h3>${esc(p.name)} · ${esc(text(p.role))}</h3><p>${esc(text(p.detail))} ${refs(p.sourceIds)}</p></article>`).join("")}</div>`
        : `<section class="person-dossier" aria-label="${esc(person.name)}"><div class="dossier-heading">${avatar(person)}<div><p class="eyebrow">${m.role}</p><h3>${esc(person.name)}</h3><span>${esc(text(person.role))}</span></div></div>${intro(person)}<p>${esc(text(person.detail))} ${refs(person.sourceIds)}</p>${portraitCredit(data, person.id, lang)}${member ? `<div class="dossier-background"><h4>${m.background}</h4><p>${esc(text(member.summary))}</p><a class="button outline small" href="${route("profile/" + member.id, { lang })}">${m.fullProfile}</a></div>` : ""}<ul class="relationship-edges">${h.connections
            .filter((c) => c.from === person.id || c.to === person.id)
            .map(edge)
            .join("")}</ul></section>`
    }<div class="all-relationships"><h3>${lang === "zh" ? "有来源的关系" : "Documented connections"}</h3><ul class="relationship-edges">${h.connections.map(edge).join("")}</ul></div><p class="section-description">${m.relationNote} ${m.participationNote}</p></section>`;
  };
  const noCommittee =
    params.committee &&
    !hearings.some((event) => event.committeeId === params.committee);
  return `<section class="page-intro hearing-intro"><div><p class="eyebrow">${m.eyebrow}</p><h1>${m.title}</h1><p class="lead">${m.intro}</p></div>${placePhoto(data, "congress", lang, "hearing-place", true)}</section>${noCommittee ? `<p class="notice">${m.noCommittee}</p>` : ""}<div class="hearing-room"><aside class="hearing-library"><h2>${m.library}</h2><nav aria-label="${m.library}">${hearings.map((event) => `<a class="hearing-option ${event.id === h.id ? "active" : ""}" href="${route("briefing", { hearing: event.id, lang })}" ${event.id === h.id ? 'aria-current="page"' : ""}><span class="event-card-meta"><time datetime="${event.date}">${date(event.date)}</time>${event.featured ? `<span class="featured-label">${m.latest}</span>` : ""}</span><strong>${esc(text(event.shortTitle))}</strong><span class="event-committee">${esc(text(event.committeeName))}</span><span class="event-tags">${event.topics.map((topic) => `<span>${esc(text(topic))}</span>`).join("")}</span></a>`).join("")}</nav><p class="library-note">${m.libraryNote}</p></aside><article class="hearing-detail"><header class="event-header"><div class="event-kicker"><span>${h.featured ? m.latest : m.archive}</span><span>${m.reviewed}: ${h.reviewedAt}</span></div><div class="event-subject">${avatar(h.participants.find((p) => p.kind === "witness"))}<h2>${esc(text(h.shortTitle))}</h2></div><div class="event-metadata"><time datetime="${h.date}">${date(h.date)}</time><span>${esc(h.time ? (lang === "zh" ? h.time.replace("listed time", "官方列出时间") : h.time) : "")}</span><span>${esc(text(h.committeeName))}</span></div><p class="event-summary">${esc(text(h.readerGuide?.whatHappened || h.summary))} ${refs(h.readerGuide?.sourceIds || h.summarySourceIds)}</p>${hearingOutcomePanel(h, data, lang)}<details class="official-title"><summary>${w("Official hearing title", "官方听证会标题")}</summary><p>${esc(text(h.title))}</p></details><div class="event-record-link">${external(h.sources.find((s) => s.type === "hearing").url, m.official)}</div><div class="event-actions"><button class="button primary small" data-action="download-hearing">${icon("download")}${m.download}</button><button class="button outline small" data-action="print-hearing">${icon("file")}${m.print}</button>${external(xIntentUrl(h, lang), m.shareX, "button outline small")}<button class="button outline small" data-action="share">${icon("link")}${m.copy}</button></div><p class="share-explanation">${m.shareNote}</p></header><nav class="hearing-section-nav" aria-label="${m.detail}">${[
    ["brief", m.brief],
    ["people", m.people],
    ["sources", m.sourcebook],
  ]
    .map(
      ([key, label]) =>
        `<a href="${href({ section: key })}" ${section === key ? 'aria-current="page"' : ""}>${label}</a>`,
    )
    .join(
      "",
    )}</nav><div class="hearing-screen-content">${section === "people" ? people() : section === "sources" ? sourcebook() : overview()}</div><div class="hearing-print-content">${overview(true)}${people(true)}${sourcebook()}</div></article></div>`;
}
