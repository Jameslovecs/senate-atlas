import { messages, partyKey, glossary } from "./i18n.js";
import {
  committeeId,
  filterMembers,
  toggleId,
  parseHash,
  route,
  validateStoredIds,
  safeUrl,
  sortMembers,
  briefingMarkdown,
} from "./model.js";
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const icons = {
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  compare: '<path d="M4 5h6v14H4zM14 5h6v14h-6z"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  link: '<path d="m10 13 4-4M8 15l-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0M13 8l1-1a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5"/>',
  book: '<path d="M12 5v16M12 5C8 2 4 3 2 4v15c3-1 6-1 10 2 4-3 7-3 10-2V4c-2-1-6-2-10 1Z"/>',
  building: '<path d="m2 8 10-6 10 6H2ZM4 21h16M6 11v7m6-7v7m6-7v7"/>',
  globe:
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18"/>',
  file: '<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/>',
};
const icon = (k) =>
  `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[k] || icons.file}</svg>`;
let data,
  lang = "en",
  view = "directory",
  params = {},
  saved = [],
  compared = [],
  limit = 12,
  briefSelected = null,
  briefCommittee = "SSBK",
  briefTopic = "",
  briefNotes = "",
  toastTimer;
const storage = {
  read(k, f) {
    try {
      return JSON.parse(localStorage.getItem("atlas:" + k)) ?? f;
    } catch {
      return f;
    }
  },
  write(k, v) {
    try {
      localStorage.setItem("atlas:" + k, JSON.stringify(v));
    } catch {}
  },
};
lang = storage.read("lang", "en") === "zh" ? "zh" : "en";
const t = (k) => messages[lang][k] || messages.en[k] || k;
const localized = (o) => o?.[lang] || o?.en || "";
const url = (path, p = {}) => route(path, { ...p, lang });
const external = (href, label, cls = "source-link") =>
  `<a class="${cls}" href="${esc(safeUrl(href))}" target="_blank" rel="noopener noreferrer">${label}</a>`;
const member = (id) => data.members.find((m) => m.id === id);
const committee = (id) => data.committees.find((c) => c.id === id);
const portrait = (m, cls = "") =>
  m.photo
    ? `<img class="portrait ${cls}" src="./${esc(m.photo)}" alt="${esc(m.name)}" width="90" height="110" loading="lazy">`
    : `<div class="portrait portrait-placeholder ${cls}" role="img" aria-label="${esc(t("photoMissing"))}">${esc(m.first_name[0] + m.last_name[0])}</div>`;
const party = (m) =>
  `<span class="party party-${esc(m.party)}"><i></i>${t(m.party)}</span>`;
const stateName = (m) => localized(m.stateName);
const countLabel = (n) => `${n} ${t(n === 1 ? "result" : "results")}`;
const metaLine = () =>
  `<span class="snapshot" title="${esc(t("snapshotHelp"))}">${t("snapshot")} <time datetime="${data.meta.retrieved}">${data.meta.retrieved}</time></span>`;
function toast(text) {
  $("#toast").textContent = text;
  $("#toast").classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("#toast").classList.remove("visible"), 3500);
}
function header() {
  return `<header class="site-header"><div class="header-inner"><a class="brand" href="${url("directory")}" aria-label="Senate Atlas"><span class="logo-mark">Sa.</span><span>Senate Atlas<small>${t("brandTag")}</small></span></a><nav aria-label="${lang === "zh" ? "主导航" : "Main navigation"}">${[
    ["directory", "directory"],
    ["committees", "committees"],
    ["briefing", "briefing"],
  ]
    .map(
      ([v, k]) =>
        `<a ${view === v || view.startsWith(v.slice(0, -1) + "/") ? 'aria-current="page"' : ""} href="${url(v)}">${t(k)}</a>`,
    )
    .join(
      "",
    )}</nav><div class="header-tools"><a class="saved-nav" href="${url("saved")}" ${view === "saved" ? 'aria-current="page"' : ""}>${icon("bookmark")}<span>${t("saved")}</span><b data-saved-count>${saved.length}</b></a><button class="language-toggle" data-action="language" aria-label="${t("language")}">${icon("globe")}<span>${lang === "en" ? "中文" : "EN"}</span></button></div></div></header>`;
}
function footer() {
  return `<footer class="site-footer"><div><a class="footer-brand" href="${url("directory")}">Senate Atlas</a><p>${t("builtFor")}</p><p class="fine">${t("footer")}</p></div><div class="footer-links"><a href="${url("about")}">${t("about")}</a><a href="https://github.com/Jameslovecs/senate-atlas" target="_blank" rel="noopener">GitHub</a><a href="https://github.com/Jameslovecs/senate-atlas/issues/new" target="_blank" rel="noopener">${t("reportIssue")}</a><span class="fine">${t("noAccount")}</span></div></footer>`;
}
function hero() {
  const counts = { D: 0, R: 0, I: 0 };
  data.members.forEach((m) => counts[m.party]++);
  let dots = "",
    i = 0;
  const parties = [
    ...Array(counts.D).fill("D"),
    ...Array(counts.I).fill("I"),
    ...Array(counts.R).fill("R"),
  ];
  for (const [row, n] of [12, 16, 20, 24, 28].entries()) {
    const r = 66 + row * 26;
    for (let j = 0; j < n; j++) {
      const a = Math.PI - (j * Math.PI) / (n - 1);
      dots += `<circle class="seat-${parties[i++]}" cx="${200 + Math.cos(a) * r}" cy="${194 - Math.sin(a) * r}" r="5"/>`;
    }
  }
  return `<section class="hero"><div class="hero-copy"><p class="eyebrow">${t("heroEyebrow")}</p><h1>${t("heroTitle")}</h1><p class="hero-body">${t("heroBody")}</p><div class="hero-actions"><a class="button primary" href="${url("briefing")}">${icon("file")}${t("buildBrief")}</a><span class="subtle">${t("noAccount")}</span></div>${metaLine()}</div><div class="chamber-panel"><div class="chamber-top"><span>THE U.S. SENATE</span><span>119TH CONGRESS</span></div><svg class="chamber" viewBox="0 0 400 218" role="img" aria-label="${counts.D} ${t("democrats")}, ${counts.R} ${t("republicans")}, ${counts.I} ${t("independents")}">${dots}</svg><div class="chamber-number"><b>100</b><span>${t("senators")}<em>50 ${t("states")}</em></span></div><div class="legend">${["D", "R", "I"].map((p) => `<span class="party party-${p}"><i></i>${counts[p]} ${t(partyKey[p])}</span>`).join("")}</div></div></section>`;
}
function saveButton(m, iconOnly = false) {
  return `<button class="save-button ${saved.includes(m.id) ? "is-saved" : ""} ${iconOnly ? "icon-only" : ""}" data-action="save" data-id="${m.id}" aria-label="${esc(t(saved.includes(m.id) ? "unsave" : "save") + " " + m.name)}" aria-pressed="${saved.includes(m.id)}">${icon(saved.includes(m.id) ? "check" : "bookmark")}${iconOnly ? "" : `<span>${t(saved.includes(m.id) ? "unsave" : "save")}</span>`}</button>`;
}
function compareButton(m) {
  return `<button class="compare-toggle ${compared.includes(m.id) ? "selected" : ""}" data-action="compare" data-id="${m.id}" aria-pressed="${compared.includes(m.id)}" aria-label="${esc(t("compare") + " " + m.name)}">${icon(compared.includes(m.id) ? "check" : "compare")}<span>${t(compared.includes(m.id) ? "compareSelected" : "compare")}</span></button>`;
}
function card(m) {
  const c = m.committees.find((c) => c.id === "SSBK") || m.committees[0],
    policies = data.policies.filter((p) => p.senatorId === m.id);
  return `<article class="person-card"><div class="card-head">${portrait(m)}<div>${party(m)}<h3><a href="${url("profile/" + m.id)}">${esc(m.name)}</a></h3><p>${esc(stateName(m))} <span>· ${m.state}</span></p></div>${saveButton(m, true)}</div><p class="card-summary">${esc(localized(m.summary))}</p><div class="background-tags">${m.backgroundTags
    .slice(0, 2)
    .map((tag) => `<span>${esc(localized(tag))}</span>`)
    .join(
      "",
    )}</div><div class="card-committee">${icon("building")} ${c ? `<a href="${url("committee/" + c.id)}">${esc(localized(committee(c.id)?.name))}</a>` : `<span>${t("committeeMissing")}</span>`}</div><div class="card-footer"><a class="text-link" href="${url("profile/" + m.id)}">${t("viewProfile")}</a>${compareButton(m)}</div>${policies.length ? `<div class="coverage-badge">${policies.length} ${t("policyRecords").toLowerCase()}</div>` : ""}</article>`;
}
function filters(savedOnly = false, fixedCommittee = "") {
  const states = [
    ...new Map(data.members.map((m) => [m.state, m.stateName])).entries(),
  ].sort((a, b) => localized(a[1]).localeCompare(localized(b[1])));
  return `<div class="directory-controls"><label class="search-field">${icon("search")}<input type="search" id="search" value="${esc(params.q || "")}" placeholder="${esc(t("search"))}" aria-label="${t("searchLabel")}" autocomplete="off"></label><div class="select-filters"><label class="select"><select id="filter-state" aria-label="${t("allStates")}"><option value="">${t("allStates")}</option>${states.map(([code, n]) => `<option value="${code}" ${params.state === code ? "selected" : ""}>${esc(localized(n))} · ${code}</option>`).join("")}</select></label>${fixedCommittee ? "" : `<label class="select committee-select"><select id="filter-committee" aria-label="${t("allCommittees")}"><option value="">${t("allCommittees")}</option>${data.committees.map((c) => `<option value="${c.id}" ${params.committee === c.id ? "selected" : ""}>${esc(localized(c.name))}</option>`).join("")}</select></label>`}</div></div><div class="filter-row"><div class="party-filters" aria-label="${t("allParties")}">${["", "D", "R", "I"].map((p) => `<button data-action="party" data-party="${p}" aria-pressed="${(params.party || "") === p}" class="${(params.party || "") === p ? "active" : ""}">${t(p ? partyKey[p] : "all")}</button>`).join("")}</div><div class="filter-options"><label class="policy-filter"><input type="checkbox" id="filter-evidence" ${params.evidence === "1" ? "checked" : ""}> ${t("hasPolicies")}</label><label class="select sort-select"><select id="filter-sort" aria-label="${t("sortLabel")}"><option value="name">${t("sortName")}</option><option value="state" ${params.sort === "state" ? "selected" : ""}>${t("sortState")}</option></select></label></div></div><div class="results-line"><p id="result-count" role="status" aria-live="polite"></p><button class="text-button" data-action="reset">${t("reset")}</button></div><div id="results" class="profile-grid"></div><div id="load-more" class="load-more"></div>`;
}
function directoryView() {
  const isSaved = view === "saved",
    fixed = view.startsWith("committee/") ? view.split("/")[1] : "";
  if (fixed && !committee(fixed)) return emptyPage(t("unknownCommittee"));
  let intro = "";
  if (fixed) {
    const c = committee(fixed);
    intro = `<section class="page-intro committee-intro"><a class="back-link" href="${url("committees")}">${t("committees")}</a><p class="eyebrow">${t("committeeDetail")}</p><h1>${esc(localized(c.name))}</h1><p class="lead">${esc(localized(c.description) || t("committeeDescriptionMissing"))}</p><div class="intro-links">${external(c.contextSource || c.url, t("committeeOfficial"))}<a class="button primary small" href="${url("briefing", { committee: fixed })}">${icon("file")}${t("buildBrief")}</a></div>${metaLine()}</section>`;
  } else if (!isSaved) {
    intro =
      hero() +
      `<section class="banking-banner"><div class="banner-icon">${icon("building")}</div><div><h2>${t("bankTitle")}</h2><p>${t("bankBody")}</p></div><a class="button outline small" href="${url("committee/SSBK")}">${t("bankButton")}</a></section>`;
  }
  return (
    intro +
    `<section class="directory-section ${isSaved ? "saved-page" : ""}" id="directory"><div class="section-heading"><div><p class="eyebrow">${isSaved ? t("localOnly") : "THE DIRECTORY"}</p><h${isSaved ? "1" : "2"} class="section-title">${t(isSaved ? "savedTitle" : "directoryTitle")}</h${isSaved ? "1" : "2"}><p>${t(isSaved ? "savedBody" : "directoryBody")}</p></div>${isSaved ? "" : `<a class="quiet-link" href="${url("about")}">${icon("book")}${t("allSources")}</a>`}</div>${filters(isSaved, fixed)}</section>`
  );
}
function activeFilters() {
  return {
    q: params.q || "",
    state: params.state || "",
    party: params.party || "",
    committee: view.startsWith("committee/")
      ? view.split("/")[1]
      : params.committee || "",
    savedOnly: view === "saved",
    policyOnly: params.evidence === "1",
  };
}
function updateResults() {
  if (!$("#results")) return;
  const list = sortMembers(
    filterMembers(data.members, activeFilters(), saved),
    params.sort || "name",
  );
  $("#result-count").textContent = countLabel(list.length);
  $("#results").innerHTML =
    list.slice(0, limit).map(card).join("") ||
    `<div class="empty-state"><div class="empty-symbol">${icon(view === "saved" ? "bookmark" : "search")}</div><h2>${t(view === "saved" && !saved.length ? "savedEmptyTitle" : "emptyTitle")}</h2><p>${t(view === "saved" && !saved.length ? "savedEmptyBody" : "emptyBody")}</p><a class="button outline" href="${url("directory")}">${t("goDirectory")}</a></div>`;
  $("#load-more").innerHTML =
    list.length > limit
      ? `<p>${t("showing")} ${limit} ${t("of")} ${list.length}</p><button class="button outline" data-action="load-more">${t("loadMore")}</button>`
      : list.length
        ? `<p>${t("showing")} ${list.length} ${t("of")} ${list.length}</p>`
        : "";
}
function policyCard(p) {
  return `<article class="policy-card"><div class="policy-meta"><span class="label">${esc(localized(p.topic))}</span><time datetime="${esc(p.publishedAt || "")}">${esc(p.publishedAt || t("undated"))}</time></div><h3>${esc(localized(p.stance))}</h3><p>${esc(localized(p.evidence))}</p><div class="policy-caveat">${esc(localized(p.caveat))}</div><div class="policy-source"><span>${t(p.sourceType === "Legislation" ? "legislation" : "officialStatement")}</span>${external(p.sourceUrl, t("readSource"))}</div></article>`;
}
function sourceList(m) {
  return `<ul class="source-list"><li>${external("https://www.senate.gov/senators/", t("rosterSource"))}<span>${data.meta.retrieved}</span></li><li>${external("https://www.senate.gov/general/committee_assignments/assignments.htm", t("committeeSource"))}<span>${data.meta.retrieved}</span></li>${m.biographySource ? `<li>${external(m.biographySource, t("sourceDocument"))}<span>${data.meta.bioEdition}</span></li>` : ""}<li>${external("https://bioguide.congress.gov/search/bio/" + m.id, t("bioguide"))}</li></ul>`;
}
function profileView(id) {
  const m = member(id);
  if (!m) return emptyPage(t("unknownProfile"));
  const policies = data.policies
    .filter((p) => p.senatorId === m.id)
    .sort((a, b) => (b.publishedAt || "").localeCompare(a.publishedAt || ""));
  const sections = [
    ["education", "education"],
    ["military service", "service"],
    ["professional history", "career"],
    ["professional", "career"],
    ["election history", "elections"],
  ].filter(([k]) => m.sections[k]);
  const other = data.members.find((p) => p.state === m.state && p.id !== m.id);
  return `<section class="profile-page"><a class="back-link" href="${url("directory")}">${t("back")}</a><div class="profile-hero">${portrait(m, "large")}<div class="profile-identity">${party(m)}<h1>${esc(m.name)}</h1><p>${esc(stateName(m))} · ${m.state} <span> / ${esc(m.class)}</span></p><div class="profile-tags">${m.backgroundTags.map((tag) => `<span>${esc(localized(tag))}</span>`).join("")}</div></div><div class="profile-actions">${saveButton(m)}${compareButton(m)}<button class="button outline small" data-action="share">${icon("link")}${t("share")}</button></div></div><div class="profile-layout"><div class="profile-content"><section class="summary-panel"><p class="eyebrow">${t("summary")}</p><p class="profile-summary">${esc(localized(m.summary))}</p><p class="fine">${t("summaryNote")}</p></section><section class="profile-section"><div class="section-label"><h2>${t("biography")}</h2><span>${t("sourceEdition")}: ${data.meta.bioEdition}</span></div>${sections.map(([k, title]) => `<div class="bio-row"><h3>${t(title)}</h3><p lang="en">${esc(m.sections[k])}</p></div>`).join("") || `<p class="notice">${t("bioMissing")}</p>`}${m.bio ? `<details class="original-bio"><summary>${t("original")}</summary><p class="fine">${t("originalNote")}</p><p lang="en">${esc(m.bio)}</p>${external(m.biographySource, t("sourceDocument"))}</details>` : ""}</section><section class="profile-section" id="positions"><div class="section-label"><h2>${t("positions")}</h2><span>${policies.length} ${t("policyRecords").toLowerCase()}</span></div><p class="section-description">${t("positionNote")}</p>${policies.map(policyCard).join("") || `<p class="notice">${t("noPositions")}</p>`}</section></div><aside class="profile-sidebar"><section class="side-panel"><h2>${t("committeeRoles")}</h2><p class="fine">${t("roleNote")}</p><ul class="role-list">${m.committees.map((c) => `<li><a href="${url("committee/" + c.id)}">${esc(localized(committee(c.id)?.name))}</a><span>${t(c.role)}</span></li>`).join("") || `<li>${t("committeeMissing")}</li>`}</ul></section><section class="side-panel"><h2>${t("sources")}</h2>${sourceList(m)}<p class="fine">${t("dataCaution")}</p>${external(m.website, t("officialSite"), "button outline full")}</section>${other ? `<section class="side-panel"><p class="eyebrow">${t("otherSenator")}</p><a class="related-person" href="${url("profile/" + other.id)}">${portrait(other)}<span><strong>${esc(other.name)}</strong><small>${t(other.party)} · ${other.state}</small></span></a></section>` : ""}</aside></div></section>`;
}
function committeesView() {
  return `<section class="page-intro"><p class="eyebrow">THE COMMITTEES</p><h1>${t("committeeTitle")}</h1><p class="lead">${t("committeeBody")}</p>${metaLine()}</section><section class="committee-grid">${data.committees
    .map((c) => {
      const ms = data.members.filter((m) =>
        m.committees.some((x) => x.id === c.id),
      );
      const chair = ms.find(
        (m) => m.committees.find((x) => x.id === c.id).role === "chair",
      );
      return `<article class="committee-card ${c.id === "SSBK" ? "featured" : ""}"><div class="committee-card-top">${icon("building")}<span>${ms.length} ${t("members")}</span></div><h2><a href="${url("committee/" + c.id)}">${esc(localized(c.name))}</a></h2><div class="member-faces">${ms
        .slice(0, 4)
        .map((m) => portrait(m))
        .join(
          "",
        )}<span>+${Math.max(0, ms.length - 4)}</span></div>${chair ? `<p class="fine">${t("chair")}: ${esc(chair.name)}</p>` : ""}<div class="card-footer"><a class="text-link" href="${url("committee/" + c.id)}">${t("viewMembers")}</a><a class="quiet-link" href="${url("briefing", { committee: c.id })}">${icon("file")}${t("briefing")}</a></div></article>`;
    })
    .join("")}</section>`;
}
function compareView() {
  const ids = [
    ...new Set((params.ids || compared.join(",")).split(",").filter(Boolean)),
  ].slice(0, 3);
  const ms = ids.map(member).filter(Boolean);
  return `<section class="page-intro"><p class="eyebrow">SIDE BY SIDE</p><h1>${t("compareTitle")}</h1><p class="lead">${t("compareBody")}</p><div class="intro-links"><a class="quiet-link" href="${url("directory")}">${t("back")}</a><button class="button outline small" data-action="share">${icon("link")}${t("share")}</button></div></section>${
    ms.length < 2
      ? `<div class="empty-state"><p>${t("compareEmpty")}</p><a class="button primary" href="${url("directory")}">${t("goDirectory")}</a></div>`
      : `<section class="comparison-grid" style="--columns:${ms.length}">${ms
          .map(
            (m) =>
              `<article class="comparison-card"><div class="comparison-person">${portrait(m)}${party(m)}<h2><a href="${url("profile/" + m.id)}">${esc(m.name)}</a></h2><p>${esc(stateName(m))}</p>${saveButton(m)}</div><div class="comparison-block"><h3>${t("summary")}</h3><p>${esc(localized(m.summary))}</p></div><div class="comparison-block"><h3>${t("education")}</h3><p lang="en">${esc(m.sections.education || t("missing"))}</p></div><div class="comparison-block"><h3>${t("committeeRoles")}</h3><ul>${m.committees.map((c) => `<li><a href="${url("committee/" + c.id)}">${esc(localized(committee(c.id)?.name))}</a><small>${t(c.role)}</small></li>`).join("") || `<li>${t("committeeMissing")}</li>`}</ul></div><div class="comparison-block"><h3>${t("positions")}</h3>${
                data.policies
                  .filter((p) => p.senatorId === m.id)
                  .map(
                    (p) =>
                      `<div class="compare-policy"><p>${esc(localized(p.stance))}</p>${external(p.sourceUrl, p.publishedAt || t("readSource"))}</div>`,
                  )
                  .join("") || `<p class="fine">${t("noPositions")}</p>`
              }</div><div class="comparison-block">${external(m.website, t("officialSite"))}</div></article>`,
          )
          .join("")}</section>`
  }`;
}
function briefMembers() {
  return data.members.filter((m) =>
    m.committees.some((c) => c.id === briefCommittee),
  );
}
function briefPreview() {
  const c = committee(briefCommittee),
    ms = briefMembers().filter((m) => briefSelected?.includes(m.id));
  return `<div class="brief-paper"><div class="paper-header"><span>SENATE ATLAS</span><span>${t("snapshot")}: ${data.meta.retrieved}</span></div><h2>${esc(localized(c?.name))}</h2>${briefTopic ? `<p class="brief-topic">${esc(briefTopic)}</p>` : ""}<p class="fine">${t("briefScope")}</p>${c?.description ? `<div class="brief-context"><h3>${t("whyItMatters")}</h3><p>${esc(localized(c.description))}</p>${external(c.contextSource || c.url, t("readSource"))}</div>` : ""}<div class="brief-count">${ms.length} ${t("members")} · ${data.policies.filter((p) => ms.some((m) => m.id === p.senatorId)).length} ${t("policyRecords").toLowerCase()}</div>${
    ms.length
      ? ms
          .map(
            (m) =>
              `<section class="brief-person"><h3>${esc(m.name)} <small>${m.state} · ${t(m.party)}</small></h3><p>${esc(localized(m.summary))}</p>${data.policies
                .filter((p) => p.senatorId === m.id)
                .map(
                  (p) =>
                    `<p class="brief-policy">${esc(localized(p.stance))} ${external(p.sourceUrl, esc(p.publishedAt || t("readSource")))}</p>`,
                )
                .join(
                  "",
                )}<div class="brief-links">${external(m.website, t("officialSite"))}${external("https://bioguide.congress.gov/search/bio/" + m.id, t("bioguide"))}</div></section>`,
          )
          .join("")
      : `<p class="notice">${t("briefEmpty")}</p>`
  }${briefNotes ? `<section class="brief-notes"><h3>${t("yourNotes")}</h3><p>${esc(briefNotes)}</p></section>` : ""}<div class="paper-footer"><h3>${t("sourceLimits")}</h3><p>${t("briefDisclaimer")} ${t("dataCaution")}</p><p>${t("sourceEdition")}: ${data.meta.bioEdition}</p>${external("https://www.senate.gov/general/committee_assignments/assignments.htm", t("committeeSource"))} · ${external("https://www.govinfo.gov/content/pkg/CDIR-" + data.meta.bioEdition + "/pdf/CDIR-" + data.meta.bioEdition + ".pdf", t("sourceDocument"))}</div></div>`;
}
function briefingView() {
  if (
    params.committee &&
    committee(params.committee) &&
    params.committee !== briefCommittee
  ) {
    briefCommittee = params.committee;
    briefSelected = null;
  }
  if (!briefSelected) briefSelected = briefMembers().map((m) => m.id);
  return `<section class="page-intro"><p class="eyebrow">THE BRIEFING ROOM</p><h1>${t("briefTitle")}</h1><p class="lead">${t("briefBody")}</p></section><div class="briefing-layout"><section class="brief-controls"><label for="brief-committee">${t("chooseCommittee")}</label><label class="select"><select id="brief-committee">${data.committees.map((c) => `<option value="${c.id}" ${c.id === briefCommittee ? "selected" : ""}>${esc(localized(c.name))}</option>`).join("")}</select></label><label for="brief-topic">${t("topic")}</label><input id="brief-topic" maxlength="200" value="${esc(briefTopic)}" placeholder="${esc(t("topicPlaceholder"))}"><p class="input-help">${t("topicHelp")}</p><label for="brief-notes">${t("notes")}</label><textarea id="brief-notes" maxlength="10000" rows="4" placeholder="${esc(t("notesPlaceholder"))}">${esc(briefNotes)}</textarea><p class="input-help">${t("notesHelp")}</p><div class="brief-selection-head"><h2>${t("includeMembers")}</h2><div><button class="text-button" data-action="brief-all">${t("selectAll")}</button><button class="text-button" data-action="brief-none">${t("deselectAll")}</button></div></div><div class="brief-member-list">${briefMembers()
    .map(
      (m) =>
        `<label><input type="checkbox" data-brief-id="${m.id}" ${briefSelected.includes(m.id) ? "checked" : ""}><span>${esc(m.name)}<small>${m.state} · ${t(m.party)}</small></span></label>`,
    )
    .join(
      "",
    )}</div><div class="brief-actions"><button class="button primary full" data-action="download-brief">${icon("download")}${t("downloadBrief")}</button><button class="button outline full" data-action="print-brief">${icon("file")}${t("printBrief")}</button></div><p class="fine">${t("briefDisclaimer")}</p></section><section class="brief-preview" aria-label="${t("briefPreview")}" id="brief-preview">${briefPreview()}</section></div>`;
}
function aboutView() {
  return `<section class="page-intro narrow"><p class="eyebrow">SOURCES, NOT SCORES</p><h1>${t("methodTitle")}</h1><p class="lead">${t("methodBody")}</p></section><section class="coverage-panel"><h2>${t("coverage")}</h2><div class="coverage-stats">${[
    [data.meta.recordCount, "senators"],
    [data.meta.biographyCount, "verifiedBios"],
    [data.meta.policyRecordCount, "policyRecords"],
    [data.meta.policySenatorCount, "policyPeople"],
  ]
    .map(([n, k]) => `<div><strong>${n}</strong><span>${t(k)}</span></div>`)
    .join(
      "",
    )}</div><p>${t("snapshot")}: ${data.meta.retrieved} · ${t("sourceEdition")}: ${data.meta.bioEdition}</p><p class="fine">${t("dataCaution")}</p><a class="button outline small" href="./data.json" download="senate-atlas-data.json">${icon("download")}${t("dataDownload")}</a></section><div class="method-grid">${[1, 2, 3].map((i) => `<section><h2>${t("method" + i + "Title")}</h2><p>${t("method" + i + "Body")}</p></section>`).join("")}</div><section class="about-sources"><h2>${t("sources")}</h2><ul class="source-list">${data.meta.sources.map((s) => `<li>${external(s.url, esc(s.title))}<span>${esc(s.published || s.retrieved || "")}</span></li>`).join("")}</ul><p class="fine">${lang === "zh" ? "肖像来自公开资料库，可能不是最新照片。人物摘要经过编辑，官方履历原文保留英文。" : "Portraits come from a public collection and may not be current. Summaries are editorial; the official biography text remains in English."}</p></section><section class="glossary"><p class="eyebrow">A FIELD GUIDE</p><h2>${t("glossaryTitle")}</h2><div class="glossary-grid">${glossary.map((g) => `<details><summary>${esc(g[lang][0])}</summary><p>${esc(g[lang][1])}</p></details>`).join("")}</div><div class="source-links">${external("https://www.senate.gov/committees/committees_faq.htm", "Senate committee FAQ")}${external("https://www.senate.gov/reference/glossary.htm", "Senate glossary")}</div></section><section class="privacy"><h2>${t("privacyTitle")}</h2><p>${t("privacyBody")}</p><div class="intro-links"><a class="button primary" href="https://github.com/Jameslovecs/senate-atlas" target="_blank" rel="noopener">${t("openSource")}</a><a class="text-link" href="https://github.com/Jameslovecs/senate-atlas/issues/new" target="_blank" rel="noopener">${t("reportIssue")}</a></div></section>`;
}
function emptyPage(text) {
  return `<section class="empty-state"><h1>${text}</h1><a class="button primary" href="${url("directory")}">${t("goDirectory")}</a></section>`;
}
function updateCompareTray() {
  const el = $("#compare-tray");
  if (!el) return;
  el.innerHTML =
    compared.length && view !== "compare"
      ? `<div class="compare-tray-inner"><div class="tray-people">${compared
          .map((id) => {
            const m = member(id);
            return `<button data-action="compare" data-id="${id}" title="${esc(t("remove") + " " + m.name)}">${portrait(m)}<span>${esc(m.last_name)}</span>${icon("close")}</button>`;
          })
          .join(
            "",
          )}</div><span class="tray-count">${compared.length}/3 ${t("compareBar")}</span><button class="text-button" data-action="clear-compare">${t("clear")}</button><a class="button primary small" href="${url("compare", { ids: compared.join(",") })}" ${compared.length < 2 ? 'aria-disabled="true" tabindex="-1"' : ""}>${t("compareButton")}</a></div>`
      : "";
  document.body.classList.toggle(
    "has-compare",
    !!compared.length && view !== "compare",
  );
}
function render() {
  const r = parseHash(location.hash);
  view = r.path;
  params = r.params;
  if (r.lang) lang = r.lang;
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  $(".skip-link").textContent = t("skip");
  storage.write("lang", lang);
  let content;
  if (view === "directory" || view === "saved" || view.startsWith("committee/"))
    content = directoryView();
  else if (view.startsWith("profile/"))
    content = profileView(view.split("/")[1]);
  else if (view === "committees") content = committeesView();
  else if (view === "compare") content = compareView();
  else if (view === "briefing") content = briefingView();
  else if (view === "about") content = aboutView();
  else content = emptyPage(t("unknownProfile"));
  $("#app").innerHTML =
    header() +
    `<main id="main" tabindex="-1" class="main-container">${content}</main>` +
    footer() +
    '<div id="compare-tray"></div>';
  updateResults();
  updateCompareTray();
  document.title =
    (view.startsWith("profile/")
      ? (member(view.split("/")[1])?.name || t("profile")) + " — "
      : view.startsWith("committee/")
        ? localized(committee(view.split("/")[1])?.name) + " — "
        : view === "directory"
          ? ""
          : t(view) + " — ") + "Senate Atlas";
}
function updateFilters() {
  params = {
    ...params,
    q: $("#search")?.value || "",
    state: $("#filter-state")?.value || "",
    committee: $("#filter-committee")?.value || "",
    sort: $("#filter-sort")?.value || "name",
    evidence: $("#filter-evidence")?.checked ? "1" : "",
  };
  history.replaceState(null, "", url(view, params));
  limit = 12;
  updateResults();
}
function updateBrief() {
  if ($("#brief-preview")) $("#brief-preview").innerHTML = briefPreview();
}
function updateButtons() {
  document.querySelectorAll('[data-action="save"]').forEach((btn) => {
    const m = member(btn.dataset.id);
    if (m) {
      btn.setAttribute("aria-pressed", String(saved.includes(m.id)));
      btn.setAttribute(
        "aria-label",
        t(saved.includes(m.id) ? "unsave" : "save") + " " + m.name,
      );
      btn.classList.toggle("is-saved", saved.includes(m.id));
      btn.innerHTML =
        icon(saved.includes(m.id) ? "check" : "bookmark") +
        (btn.classList.contains("icon-only")
          ? ""
          : `<span>${t(saved.includes(m.id) ? "unsave" : "save")}</span>`);
    }
  });
  $$("[data-saved-count]").forEach((x) => (x.textContent = saved.length));
  $$(".compare-toggle").forEach((btn) => {
    const selected = compared.includes(btn.dataset.id);
    btn.classList.toggle("selected", selected);
    btn.setAttribute("aria-pressed", String(selected));
    btn.innerHTML =
      icon(selected ? "check" : "compare") +
      `<span>${t(selected ? "compareSelected" : "compare")}</span>`;
  });
  updateCompareTray();
}
function download(text, name, type = "text/markdown;charset=utf-8") {
  const blob = new Blob([text], { type }),
    href = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = href;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}
document.addEventListener("click", async (e) => {
  if (e.target.closest(".skip-link")) {
    e.preventDefault();
    $("#main")?.focus();
    $("#main")?.scrollIntoView();
    return;
  }
  const disabled = e.target.closest('[aria-disabled="true"]');
  if (disabled) {
    e.preventDefault();
    toast(t("compareMin"));
    return;
  }
  const b = e.target.closest("[data-action]");
  if (!b) return;
  const action = b.dataset.action,
    id = b.dataset.id;
  if (action === "language") {
    lang = lang === "en" ? "zh" : "en";
    history.replaceState(null, "", url(view, params));
    render();
  } else if (action === "save") {
    saved = toggleId(saved, id);
    storage.write("saved", saved);
    if (view === "saved") updateResults();
    updateButtons();
    toast(t(saved.includes(id) ? "savedToast" : "unsavedToast"));
  } else if (action === "compare") {
    if (compared.length === 3 && !compared.includes(id)) {
      toast(t("compareLimit"));
      return;
    }
    compared = toggleId(compared, id, 3);
    storage.write("compared", compared);
    updateButtons();
  } else if (action === "clear-compare") {
    compared = [];
    storage.write("compared", []);
    updateButtons();
  } else if (action === "party") {
    params.party = b.dataset.party;
    $$('[data-action="party"]').forEach((x) => {
      x.classList.toggle("active", x === b);
      x.setAttribute("aria-pressed", String(x === b));
    });
    updateFilters();
  } else if (action === "reset") {
    params = { lang };
    limit = 12;
    history.replaceState(null, "", url(view));
    render();
  } else if (action === "load-more") {
    limit += 12;
    updateResults();
  } else if (action === "share") {
    try {
      await navigator.clipboard.writeText(location.href);
      toast(t("copied"));
    } catch {
      toast(t("copyFailed"));
    }
  } else if (action === "brief-all" || action === "brief-none") {
    briefSelected =
      action === "brief-all" ? briefMembers().map((m) => m.id) : [];
    $$("[data-brief-id]").forEach(
      (x) => (x.checked = briefSelected.includes(x.dataset.briefId)),
    );
    updateBrief();
  } else if (action === "download-brief") {
    if (!briefSelected.length) {
      toast(t("briefEmpty"));
      return;
    }
    download(
      briefingMarkdown({
        committee: committee(briefCommittee),
        members: briefMembers().filter((m) => briefSelected.includes(m.id)),
        policies: data.policies,
        topic: briefTopic,
        notes: briefNotes,
        lang,
        meta: data.meta,
      }),
      "senate-atlas-" + briefCommittee + "-" + lang + ".md",
    );
    toast(t("briefSaved"));
  } else if (action === "print-brief") {
    if (!briefSelected.length) {
      toast(t("briefEmpty"));
      return;
    }
    document.body.classList.add("printing-brief");
    window.print();
    document.body.classList.remove("printing-brief");
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "search") updateFilters();
  if (e.target.id === "brief-topic") {
    briefTopic = e.target.value;
    updateBrief();
  }
  if (e.target.id === "brief-notes") {
    briefNotes = e.target.value;
    updateBrief();
  }
});
document.addEventListener("change", (e) => {
  if (
    [
      "filter-state",
      "filter-committee",
      "filter-sort",
      "filter-evidence",
    ].includes(e.target.id)
  )
    updateFilters();
  if (e.target.id === "brief-committee") {
    briefCommittee = e.target.value;
    briefSelected = null;
    params.committee = briefCommittee;
    history.replaceState(null, "", url("briefing", params));
    render();
  }
  if (e.target.matches("[data-brief-id]")) {
    briefSelected = toggleId(briefSelected, e.target.dataset.briefId);
    updateBrief();
  }
});
window.addEventListener("hashchange", () => {
  limit = 12;
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
  $("#main")?.focus({ preventScroll: true });
});
window.addEventListener("afterprint", () =>
  document.body.classList.remove("printing-brief"),
);
try {
  const res = await fetch("./data.json");
  if (!res.ok) throw Error("data");
  data = await res.json();
  const known = new Set(data.members.map((m) => m.id));
  saved = validateStoredIds(storage.read("saved", []), known);
  compared = validateStoredIds(storage.read("compared", []), known).slice(0, 3);
  render();
} catch (error) {
  $("#app").innerHTML =
    `<main class="loading"><div class="logo-mark">Sa.</div><h1>${t("errorTitle")}</h1><p>${t("errorBody")}</p><a class="button primary" href="${esc(location.pathname)}">${t("retry")}</a>${external("https://www.senate.gov/senators/", t("rosterSource"))}</main>`;
  console.error("Senate Atlas could not load its data.");
}
