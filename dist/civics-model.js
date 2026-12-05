import { normalize, route, validateStoredIds } from "./model.js?v=09cdcb9c11d0";
import { states } from "./i18n.js?v=09cdcb9c11d0";

export const territories = {
  DC: ["District of Columbia", "哥伦比亚特区"],
  AS: ["American Samoa", "美属萨摩亚"],
  GU: ["Guam", "关岛"],
  MP: ["Northern Mariana Islands", "北马里亚纳群岛"],
  PR: ["Puerto Rico", "波多黎各"],
  VI: ["U.S. Virgin Islands", "美属维尔京群岛"],
};
export const civicStates = { ...states, ...territories };
export const textOf = (value, lang = "en") =>
  typeof value === "string" ? value : value?.[lang] || value?.en || "";
export const regionName = (code, lang = "en") =>
  civicStates[code]?.[lang === "zh" ? 1 : 0] || code;
const nameAliases = {
  J000299: "Mike Johnson 迈克 约翰逊", J000294: "Hakeem Jeffries 哈基姆 杰弗里斯",
  O000172: "Alexandria Ocasio-Cortez AOC 亚历山德里娅 奥卡西奥 科尔特斯",
  P000197: "Nancy Pelosi 南希 佩洛西", J000289: "Jim Jordan 吉姆 乔丹",
};
export function peopleRecords(data) {
  return [
    ...data.members.map((m) => ({ ...m, chamber: "senate" })),
    ...data.house.members.map((m) => ({ ...m, chamber: "house", aliases: nameAliases[m.id] || "" })),
  ];
}
export const personPath = (person) =>
  (person.chamber === "house" ? "house/" : "profile/") + person.id;
export function filterPeople(data, filters = {}) {
  const terms = normalize(filters.q).split(/\s+/).filter(Boolean);
  return peopleRecords(data).filter((m) =>
    (!filters.chamber || filters.chamber === "all" || m.chamber === filters.chamber) &&
    (!filters.state || m.state === filters.state) &&
    (!filters.party || m.party === filters.party) &&
    (!filters.seat || (filters.seat === "nonvoting" ? m.chamber === "house" && !m.voting : m.chamber === "senate" || m.voting)) &&
    (!filters.district || (m.chamber === "house" && String(m.district) === String(Number(filters.district)))) &&
    terms.every((term) => normalize([
      m.name, m.aliases, m.state, regionName(m.state), regionName(m.state, "zh"),
      m.chamber === "house" ? `House 众议院 众议员 ${m.state}-${m.district}` : "Senate 参议院 参议员",
      m.summary.en, m.summary.zh,
      ...m.committees.map((c) => textOf(c.name)),
    ].join(" ")).includes(term)),
  ).sort((a, b) => a.last_name.localeCompare(b.last_name) || a.first_name.localeCompare(b.first_name) || a.chamber.localeCompare(b.chamber));
}
export function searchIndex(data) {
  const list = peopleRecords(data).map((m) => ({
    id: m.chamber + ":" + m.id, category: m.chamber,
    title: { en: m.name, zh: m.name }, summary: m.summary, path: personPath(m),
    keywords: [m.aliases, m.state, regionName(m.state), regionName(m.state, "zh")].join(" "),
  }));
  const add = (items, category, path, summary) => items.forEach((m) => list.push({
    id: category + ":" + m.id, category,
    title: m.title || (typeof m.name === "string" ? { en: m.name, zh: m.name } : m.name) || m.term,
    summary: m[summary] || m.summary || m.dek || m.definition,
    path: typeof path === "function" ? path(m) : path + m.id,
    keywords: [textOf(m.role), textOf(m.role, "zh"), m.leaderName || "", m.leaderNameZh || "", textOf(m.leaderRole), textOf(m.leaderRole, "zh")].join(" "),
  }));
  add(data.learning.lessons, "lesson", "learn/");
  add(data.learning.glossary, "term", (m) => route("glossary", { term: m.id }), "definition");
  add(data.government.justices, "court", "justice/");
  add(data.government.executiveLeaders, "executive", (m) => route("institutions", { branch: "executive", person: m.id }));
  add(data.government.departments, "department", (m) => route("institutions", { branch: "executive", department: m.id }), "mission");
  add(data.events.events, "event", "event/");
  add(data.hearings, "hearing", (m) => route("briefing", { hearing: m.id }));
  add(data.topics?.topics || [], "topic", "topic/");
  add((data.questions?.questions || []).map((q) => ({ ...q, title: q.question, summary: q.answer })), "question", (q) => route("ask", { question: q.id }));
  return list;
}
export function searchCivics(data, query, category = "") {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return searchIndex(data).filter((r) => (!category || r.category === category) &&
    terms.every((term) => normalize([r.title.en, r.title.zh, r.summary?.en, r.summary?.zh, r.keywords].join(" ")).includes(term)),
  ).map((r) => ({ ...r, score: terms.reduce((n, t) => n + (normalize(r.title.en + " " + r.title.zh).includes(t) ? 2 : 0), 0) }))
    .sort((a, b) => b.score - a.score || a.title.en.localeCompare(b.title.en));
}
export function learningProgress(value, lessons) {
  return validateStoredIds(value, new Set(lessons.map((x) => x.id)));
}
export function checkAnswer(lesson, answer) {
  return !!lesson && lesson.quiz.options.some((o) => o.id === answer) && lesson.quiz.correct === answer;
}
export function guideMarkdown(data, lang = "en") {
  const zh = lang === "zh", local = (x) => textOf(x, lang);
  return [
    `# ${zh ? "30分钟美国政治入门" : "U.S. politics in 30 minutes"}`, "",
    `${zh ? "审核" : "Reviewed"}: ${data.learning.reviewedAt}`, "",
    ...data.learning.lessons.flatMap((lesson, i) => [
      `## ${i + 1}. ${local(lesson.title)}`, "", local(lesson.dek), "",
      ...lesson.sections.flatMap((s) => [`### ${local(s.title)}`, local(s.body), ""]),
      `**${zh ? "常见误区" : "Common misconception"}**: ${local(lesson.misconception)}`, "",
      `**${zh ? "自测" : "Check your understanding"}**: ${local(lesson.quiz.question)}`,
      ...lesson.quiz.options.map((o) => `- ${o.id.toUpperCase()}. ${local(o.text)}`),
      `${zh ? "答案" : "Answer"}: ${lesson.quiz.correct.toUpperCase()}. ${local(lesson.quiz.explanation)}`, "",
      ...lesson.sourceIds.map((id) => data.learning.sources.find((s) => s.id === id)).filter(Boolean).map((s) => `- ${local(s.title)}: ${s.url}`), "",
    ]),
    `## ${zh ? "术语速查" : "Glossary"}`, "",
    ...data.learning.glossary.map((g) => `- **${local(g.term)}**: ${local(g.definition)}`), "",
    "Civic Atlas — https://jameslovecs.github.io/senate-atlas/",
  ].join("\n");
}
export function validateCivics(data) {
  const fail = (message) => { throw Error("Civics data: " + message); };
  const bilingual = (value, label) => {
    if (!value?.en?.trim() || !value?.zh?.trim()) fail("missing bilingual text: " + label);
  };
  const unique = (rows, label) => {
    if (new Set(rows.map((r) => r.id)).size !== rows.length) fail("duplicate " + label);
    if (rows.some((r) => !/^[A-Za-z0-9_-]+$/.test(r.id))) fail("invalid identifier: " + label);
  };
  const checkSources = (record, sources) => {
    if (!record.sourceIds?.length || record.sourceIds.some((id) => !sources.some((s) => s.id === id))) fail("unresolved source: " + record.id);
  };
  for (const group of [data.learning, data.government, data.events]) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(group.reviewedAt)) fail("missing review date");
    unique(group.sources, "source");
    for (const source of group.sources) {
      if (!/^https:\/\//.test(source.url)) fail("non-HTTPS source");
      bilingual(source.title, source.id);
    }
  }
  unique(data.house.members, "House member");
  if (data.house.members.filter((m) => m.voting).length + data.house.vacancies.length !== 435) fail("House seat count");
  if (data.house.members.filter((m) => !m.voting).length !== 6) fail("nonvoting seat count");
  for (const m of data.house.members) {
    bilingual(m.summary, m.id); bilingual(m.role, m.id);
    if (!m.name || !civicStates[m.state] || !["R", "D", "I"].includes(m.party) || !Number.isInteger(m.district) || typeof m.voting !== "boolean") fail("invalid House identity: " + m.id);
    if (m.biographyVerified && (!m.bio || !m.biographySource)) fail("unsupported biography: " + m.id);
  }
  if (data.government.justices.length !== 9 || data.government.departments.length !== 15 || data.government.executiveLeaders.length !== 2) fail("government coverage");
  for (const group of [data.government.justices, data.government.departments, data.government.executiveLeaders]) {
    unique(group, "government record");
    for (const row of group) {
      checkSources(row, data.government.sources);
      bilingual(row.summary || row.mission, row.id);
    }
  }
  for (const department of data.government.departments) {
    bilingual(department.leaderRole, department.id + " leader role");
    bilingual(department.exampleTitle, department.id + " example title");
    bilingual(department.example, department.id + " example");
    if (!department.leaderName || !department.leaderNameZh) fail("missing department leader name");
  }
  if (data.learning.lessons.length !== 6 || data.learning.lessons.reduce((sum, l) => sum + l.minutes, 0) !== 30) fail("30-minute curriculum");
  for (const group of [data.learning.lessons, data.learning.scenarios, data.learning.glossary]) {
    unique(group, "learning record");
    for (const row of group) {
      checkSources(row, data.learning.sources);
      bilingual(row.title || row.term, row.id);
    }
  }
  for (const lesson of data.learning.lessons) {
    bilingual(lesson.dek, lesson.id); bilingual(lesson.quiz.question, lesson.id); bilingual(lesson.quiz.explanation, lesson.id);
    unique(lesson.quiz.options, "answer");
    if (lesson.quiz.options.length !== 3 || !checkAnswer(lesson, lesson.quiz.correct)) fail("quiz answer: " + lesson.id);
    lesson.quiz.options.forEach((o) => bilingual(o.text, lesson.id));
    lesson.sections.forEach((s) => { bilingual(s.title, lesson.id); bilingual(s.body, lesson.id); });
  }
  for (const scenario of data.learning.scenarios) {
    bilingual(scenario.trigger, scenario.id); bilingual(scenario.caution, scenario.id);
    for (const step of scenario.steps) {
      if (!["congress", "executive", "court"].includes(step.branch)) fail("unknown branch");
      bilingual(step.title, scenario.id); bilingual(step.body, scenario.id);
    }
  }
  unique(data.events.events, "event");
  for (const event of data.events.events) {
    bilingual(event.title, event.id); bilingual(event.dek, event.id); bilingual(event.limitTitle, event.id);
    checkSources(event, data.events.sources);
    if (event.relatedHearingId && !data.hearings.some((h) => h.id === event.relatedHearingId)) fail("event hearing link");
    event.sections.forEach((s) => { bilingual(s.title, event.id); bilingual(s.body, event.id); checkSources({ ...s, id: event.id }, data.events.sources); });
  }
  for (const hearing of data.hearings) {
    if (hearing.relatedEventId && !data.events.events.some((event) => event.id === hearing.relatedEventId)) fail("hearing event link");
  }
  return true;
}
