import { hearingText, selectHearing, xIntentUrl } from "./hearing-model.js";
import { route } from "./model.js";

export const hearingMessages = {
  en: {
    eyebrow: "THE HEARING ROOM",
    title: "See the hearing. Understand the stakes.",
    intro:
      "Choose an event. Meet the people, follow their connections, and get a sourced briefing in minutes.",
    library: "Choose a hearing",
    libraryNote:
      "A curated library, reviewed on December 3, 2026. New events require editorial review.",
    latest: "Latest briefing",
    archive: "Earlier hearing",
    date: "Hearing date",
    reviewed: "Reviewed",
    brief: "The briefing",
    people: "People & relationships",
    sourcebook: "Sources",
    minute: "The one-minute brief",
    why: "Why this committee?",
    positions: "What participants said",
    prep: "Prepare for the conversation",
    analysis: "Editorial analysis",
    prepNote:
      "Research prompts for executives and viewers. These are not questions asked at the hearing or predictions of future questions.",
    actors: "People to know",
    fullProfile: "Explore senator profile",
    role: "Role at this event",
    background: "Background from the directory",
    map: "Follow the relationships",
    mapIntro:
      "Select a person to see their role, background, and documented connections.",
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
    },
  },
  zh: {
    eyebrow: "听证事件室",
    title: "看懂听证会，也看懂它的分量。",
    intro: "选择一场听证会，认识关键人物、理清关系，几分钟读完有来源的简报。",
    library: "选择听证会",
    libraryNote: "精选事件库，资料审核于2026年12月3日。新增事件需经编辑核验。",
    latest: "最新简报",
    archive: "历史听证",
    date: "听证日期",
    reviewed: "审核日期",
    brief: "听证简报",
    people: "人物与关系",
    sourcebook: "资料来源",
    minute: "一分钟读懂",
    why: "为什么由这个委员会听证？",
    positions: "各方如何表述",
    prep: "为讨论做好准备",
    analysis: "编辑分析",
    prepNote:
      "面向高管和观众的研究提示。并非听证中已提出的问题，也不是对未来提问的预测。",
    actors: "认识关键人物",
    fullProfile: "查看参议员履历",
    role: "本次事件中的职责",
    background: "人物目录中的背景",
    map: "理清人物关系",
    mapIntro: "选择人物，查看其职责、背景及有来源的关系。",
    oversight: "主持听证的委员会",
    lawmakers: "参议员",
    witnesses: "官方列明的证人",
    organizations: "代表的机构",
    relationNote:
      "连线表示有记录的职责与公开行动，不表示私人联盟、隐含动机或观点一致。",
    participationNote:
      "证人来自官方听证页面；参议员只有在听证记录或相关声明支持其职责时才列出。这不是完整出席名单。",
    records: "原始资料",
    source: "来源",
    record: "打开官方记录",
    limits: "这份简报的范围与限制",
    download: "下载简报",
    print: "打印 / 存为PDF",
    shareX: "分享到 X",
    copy: "复制链接",
    shareNote: "“分享到 X”将打开可编辑的帖子，不会自动发布。",
    official: "官方听证与视频",
    empty: "事件库中没有这场听证会。",
    back: "浏览听证事件库",
    noCommittee: "该委员会暂未收录已审核的听证会，可先浏览下列事件。",
    currentRoster: "当前委员会人物目录",
    detail: "事件背景",
    declared: "来自公开证词或声明；观点和主张归属于发言者。",
    sourceTypes: {
      hearing: "官方听证页面",
      testimony: "预备证词",
      statement: "官方声明",
      jurisdiction: "委员会职责",
      report: "参议员办公室的记述",
    },
  },
};

export function renderHearingRoom(data, params, lang, helpers) {
  const { esc, external, icon, portrait } = helpers;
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
  const avatar = (p) => {
    const member = getMember(p);
    return member
      ? portrait(member)
      : `<span class="hearing-avatar" aria-hidden="true">${esc(
          p.name
            .split(" ")
            .map((n) => n[0])
            .slice(0, 2)
            .join(""),
        )}</span>`;
  };
  const personButton = (p) =>
    `<a class="hearing-person ${p.id === person?.id ? "selected" : ""}" href="${href({ section: "people", person: p.id })}" ${section === "people" && p.id === person?.id ? 'aria-current="true"' : ""}>${avatar(p)}<span><strong>${esc(p.name)}</strong><small>${esc(text(p.role))}</small></span>${icon("file")}</a>`;
  const sourcebook = () =>
    `<section class="hearing-section sourcebook"><p class="eyebrow">${m.sourcebook}</p><h2>${m.records}</h2><ol class="hearing-source-list">${h.sources.map((s, i) => `<li><span class="source-number">${i + 1}</span><div><span class="record-type">${esc(m.sourceTypes[s.type] || m.source)}${s.publishedAt ? " · " + esc(s.publishedAt) : ""}</span><h3>${external(s.url, esc(text(s.title)), "hearing-record-link")}</h3><span class="source-host">${esc(new URL(s.url).hostname)}</span><span class="print-url">${esc(s.url)}</span></div></li>`).join("")}</ol><div class="hearing-limits"><h3>${m.limits}</h3><ul>${h.limitations.map((l) => `<li>${esc(text(l))}</li>`).join("")}</ul><p>${m.participationNote}</p></div></section>`;
  const prep = () =>
    `<section class="hearing-section preparation"><div class="section-label"><h2>${m.prep}</h2><span class="analysis-label">${m.analysis}</span></div><p class="section-description">${m.prepNote}</p><ol>${h.questions.map((q) => `<li><h3>${esc(text(q.text))}</h3><p>${esc(text(q.why))} ${refs(q.sourceIds)}</p></li>`).join("")}</ol></section>`;
  const overview = () =>
    `<section class="hearing-section"><div class="section-label"><h2>${m.minute}</h2><span class="reading-time">${h.briefKind === "analysis" ? m.analysis : lang === "zh" ? "书面证词摘要" : "Prepared testimony"}</span></div><div class="takeaway-grid">${h.takeaways.map((item) => `<article><h3>${esc(text(item.title))}</h3><p>${esc(text(item.body))} ${refs(item.sourceIds)}</p></article>`).join("")}</div><div class="hearing-remit"><span class="remit-icon">${icon("building")}</span><div><h3>${m.why}</h3><p>${esc(text(h.committeeContext.text))} ${refs(h.committeeContext.sourceIds)}</p></div></div></section><section class="hearing-section"><div class="section-label"><h2>${m.positions}</h2><span class="analysis-label">${lang === "zh" ? "有来源的表述" : "Sourced positions"}</span></div><p class="section-description">${m.declared}</p><div class="hearing-positions">${h.positions.map((p) => `<article><a class="position-person" href="${href({ section: "people", person: p.personId })}">${avatar(getPerson(p.personId))}<strong>${esc(name(p.personId))}</strong></a><p>${esc(text(p.stance))} ${refs(p.sourceIds)}</p><p class="position-caveat">${esc(text(p.caveat))}</p></article>`).join("")}</div></section>${prep()}<section class="hearing-section hearing-key-people"><div class="section-label"><h2>${m.actors}</h2><a class="text-link" href="${href({ section: "people" })}">${m.people}</a></div><div class="hearing-people-strip">${h.participants.map(personButton).join("")}</div><p class="section-description">${m.participationNote}</p></section>`;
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
        : `<section class="person-dossier" aria-label="${esc(person.name)}"><div class="dossier-heading">${avatar(person)}<div><p class="eyebrow">${m.role}</p><h3>${esc(person.name)}</h3><span>${esc(text(person.role))}</span></div></div><p>${esc(text(person.detail))} ${refs(person.sourceIds)}</p>${member ? `<div class="dossier-background"><h4>${m.background}</h4><p>${esc(text(member.summary))}</p><a class="button outline small" href="${route("profile/" + member.id, { lang })}">${m.fullProfile}</a></div>` : ""}<ul class="relationship-edges">${h.connections
            .filter((c) => c.from === person.id || c.to === person.id)
            .map(edge)
            .join("")}</ul></section>`
    }<div class="all-relationships"><h3>${lang === "zh" ? "有来源的关系" : "Documented connections"}</h3><ul class="relationship-edges">${h.connections.map(edge).join("")}</ul></div><p class="section-description">${m.relationNote} ${m.participationNote}</p></section>`;
  };
  const noCommittee =
    params.committee &&
    !hearings.some((event) => event.committeeId === params.committee);
  return `<section class="page-intro hearing-intro"><div><p class="eyebrow">${m.eyebrow}</p><h1>${m.title}</h1><p class="lead">${m.intro}</p></div><div class="library-count"><strong>${hearings.length}</strong><span>${lang === "zh" ? "场已核验事件" : "reviewed events"}</span></div></section>${noCommittee ? `<p class="notice">${m.noCommittee}</p>` : ""}<div class="hearing-room"><aside class="hearing-library"><h2>${m.library}</h2><nav aria-label="${m.library}">${hearings.map((event) => `<a class="hearing-option ${event.id === h.id ? "active" : ""}" href="${route("briefing", { hearing: event.id, lang })}" ${event.id === h.id ? 'aria-current="page"' : ""}><span class="event-card-meta"><time datetime="${event.date}">${date(event.date)}</time>${event.featured ? `<span class="featured-label">${m.latest}</span>` : ""}</span><strong>${esc(text(event.shortTitle))}</strong><span class="event-committee">${esc(text(event.committeeName))}</span><span class="event-tags">${event.topics.map((topic) => `<span>${esc(text(topic))}</span>`).join("")}</span></a>`).join("")}</nav><p class="library-note">${m.libraryNote}</p></aside><article class="hearing-detail"><header class="event-header"><div class="event-kicker"><span>${h.featured ? m.latest : m.archive}</span><span>${m.reviewed}: ${h.reviewedAt}</span></div><h2>${esc(text(h.title))}</h2><div class="event-metadata"><time datetime="${h.date}">${date(h.date)}</time><span>${esc(h.time ? (lang === "zh" ? "10:00 AM · 官方列明时间" : h.time) : "")}</span><span>${esc(text(h.committeeName))}</span></div><p class="event-summary">${esc(text(h.summary))} ${refs(h.summarySourceIds)}</p><div class="event-record-link">${external(h.sources.find((s) => s.type === "hearing").url, m.official)}</div><div class="event-actions"><button class="button primary small" data-action="download-hearing">${icon("download")}${m.download}</button><button class="button outline small" data-action="print-hearing">${icon("file")}${m.print}</button>${external(xIntentUrl(h, lang), m.shareX, "button outline small")}<button class="button outline small" data-action="share">${icon("link")}${m.copy}</button></div><p class="share-explanation">${m.shareNote}</p></header><nav class="hearing-section-nav" aria-label="${m.detail}">${[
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
    )}</nav><div class="hearing-screen-content">${section === "people" ? people() : section === "sources" ? sourcebook() : overview()}</div><div class="hearing-print-content">${overview()}${people(true)}${sourcebook()}</div></article></div>`;
}
