export const committeeId = (c) =>
  c.id || c.url?.match(/memberships_(\w+)\.htm/)?.[1] || "";
export function normalize(value = "") {
  return String(value)
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}
export function filterMembers(members, filters = {}, saved = []) {
  const {
    q = "",
    party = "",
    state = "",
    committee = "",
    savedOnly = false,
    policyOnly = false,
  } = filters;
  const terms = normalize(q).split(/\s+/).filter(Boolean),
    ids = new Set(saved);
  return members.filter(
    (m) =>
      (!policyOnly || m.policyCount > 0) &&
      (!party || m.party === party) &&
      (!state || m.state === state) &&
      (!committee || m.committees.some((c) => committeeId(c) === committee)) &&
      (!savedOnly || ids.has(m.id)) &&
      terms.every((t) =>
        normalize(
          [
            m.name,
            m.aliases,
            m.state,
            m.stateName?.en,
            m.stateName?.zh,
            m.summary?.en,
            m.summary?.zh,
            m.bio,
            ...(m.backgroundTags || []).flatMap((t) => [t.en, t.zh]),
            ...m.committees.map((c) => c.name),
          ].join(" "),
        ).includes(t),
      ),
  );
}
export function toggleId(ids, id, max = Infinity) {
  if (ids.includes(id)) return ids.filter((v) => v !== id);
  return ids.length >= max ? ids : [...ids, id];
}
export function parseHash(hash) {
  const [path, query = ""] = hash.replace(/^#/, "").split("?");
  const p = new URLSearchParams(query);
  return {
    path: path || "directory",
    params: Object.fromEntries(p),
    lang: p.get("lang") === "zh" ? "zh" : p.get("lang") === "en" ? "en" : null,
  };
}
export function route(path, params = {}) {
  const q = new URLSearchParams(
    Object.entries(params).filter(
      ([, v]) => v !== "" && v !== false && v !== null && v !== undefined,
    ),
  );
  return "#" + path + (q.size ? "?" + q : "");
}
export function validateStoredIds(value, known) {
  return Array.isArray(value)
    ? [
        ...new Set(
          value.filter((id) => typeof id === "string" && known.has(id)),
        ),
      ]
    : [];
}
export function safeUrl(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : "#";
  } catch {
    return "#";
  }
}
export function sortMembers(members, sort = "name") {
  return [...members].sort((a, b) =>
    sort === "state"
      ? a.state.localeCompare(b.state) || a.last_name.localeCompare(b.last_name)
      : a.last_name.localeCompare(b.last_name) ||
        a.first_name.localeCompare(b.first_name),
  );
}
export function briefingMarkdown({
  committee,
  members,
  policies = [],
  topic = "",
  notes = "",
  lang = "en",
  meta,
}) {
  const zh = lang === "zh",
    name = committee?.name?.[lang] || committee?.name?.en || "Senate";
  const lines = [
    `# ${zh ? "委员会背景简报" : "Committee background brief"}: ${name}`,
    "",
    `> ${zh ? "资料快照日期" : "Directory snapshot"}: ${meta.retrieved}. ${zh ? "这是一份基于公开资料的背景简报，不是问题预测。" : "This is a public-source background brief, not a prediction of questions."}`,
    "",
  ];
  if (topic) lines.push(`## ${zh ? "你的议题" : "Your topic"}`, topic, "");
  if (committee?.description)
    lines.push(
      `## ${zh ? "委员会职责" : "Committee remit"}`,
      committee.description[lang] || committee.description.en,
      committee.contextSource || committee.url,
      "",
    );
  for (const m of members) {
    lines.push(
      `## ${m.name} — ${m.state} (${m.party})`,
      m.summary?.[lang] ||
        m.summary?.en ||
        m.bio ||
        (zh ? "履历未核验" : "Biography not verified"),
      "",
      `${zh ? "官网" : "Official website"}: ${m.website}`,
      `${zh ? "官方传记" : "Official biography"}: https://bioguide.congress.gov/search/bio/${m.id}`,
      "",
    );
    const positions = policies.filter((p) => p.senatorId === m.id);
    for (const p of positions) {
      lines.push(
        `- ${p.topic[lang]}: ${p.stance[lang]} (${p.publishedAt || "date not supplied"})`,
        `  ${p.sourceUrl}`,
        `  ${p.caveat?.[lang] || p.caveat?.en || ""}`,
        "",
      );
    }
  }
  if (notes.trim())
    lines.push(
      "",
      `## ${zh ? "个人笔记（非来源事实）" : "Personal notes (not sourced facts)"}`,
      notes.trim(),
    );
  lines.push(
    "",
    `## ${zh ? "数据来源与限制" : "Sources and limitations"}`,
    `- Senate roster: https://www.senate.gov/senators/`,
    `- Committee assignments: https://www.senate.gov/general/committee_assignments/assignments.htm`,
    `- Biography edition: ${meta.bioEdition} — https://www.govinfo.gov/content/pkg/CDIR-${meta.bioEdition}/pdf/CDIR-${meta.bioEdition}.pdf`,
    `- ${zh ? "未覆盖的立场不代表中立。历史职位不代表现任职位。" : "Missing policy coverage does not imply neutrality. Historical positions are not current offices."}`,
    `- Senate Atlas: https://jameslovecs.github.io/senate-atlas/`,
  );
  return lines.join("\n");
}
