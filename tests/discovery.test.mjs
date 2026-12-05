import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolveQuestion, suggestedQuestions, cleanFollowState, toggleFollow, markTopicRead, topicHasUpdate, cleanNotebook, addNotebookQuestion, topicMarkdown, validateDiscovery } from "../src/discovery-model.js";
import { renderDiscoveryView, hearingOutcomePanel } from "../src/discovery.js";
import { hearingBriefMarkdown } from "../src/hearing-model.js";
import { searchCivics } from "../src/civics-model.js";
import { parseHash } from "../src/model.js";

const read = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
const data = await read("../dist/data.json");
data.topics = await read("../data/topics.json");
data.questions = await read("../data/questions.json");
const outcomes = await read("../data/hearing-outcomes.json");
data.hearings = (await read("../data/hearings.json")).map((h) => ({ ...h, outcome: outcomes.find((o) => o.hearingId === h.id) }));
const render = (view, lang = "en", params = {}, extra = {}) => renderDiscoveryView({ data, lang, view, params, ...extra });

test("topic histories and hearing outcomes require bilingual evidence and distinguish future dates", () => {
  assert.equal(validateDiscovery(data), true);
  for (const breakData of [
    (d) => d.topics.topics[0].timeline[0].sourceIds.push("missing"),
    (d) => { d.topics.topics[0].timeline[0].date = "2027-01-01"; },
    (d) => { delete d.hearings[0].outcome.nextSteps[0].date; },
    (d) => { d.questions.questions[0].answer.zh = ""; },
    (d) => d.questions.questions[0].followUpIds.push("missing"),
  ]) {
    const copy = structuredClone(data); breakData(copy);
    assert.throws(() => validateDiscovery(copy), /Discovery data/);
  }
  assert.equal(outcomes.find((o) => o.hearingId.startsWith("huang")).nextSteps.find((s) => s.kind === "scheduled").date, "2026-12-10");
  assert.equal(data.topics.topics.find((t) => t.id === "stablecoins").outlook.find((s) => s.kind === "scheduled").date, "2027-01-18");
});

test("all reviewed questions and natural-language aliases retrieve their own answer in both languages", () => {
  for (const q of data.questions.questions) for (const lang of ["en", "zh"]) {
    for (const phrase of [q.question[lang], ...q.aliases[lang]]) {
      const result = resolveQuestion(data.questions, phrase);
      assert.equal(result.status, "answer", phrase);
      assert.equal(result.answer.id, q.id, phrase);
    }
  }
  for (const [query, expected] of [["英伟达听证会有什么结果？", "nvidia-hearing-result"], ["What was the result of the NVIDIA hearing?", "nvidia-hearing-result"], ["When is the next NVIDIA hearing?", "nvidia-next-hearing"]]) {
    assert.equal(resolveQuestion(data.questions, query).answer?.id, expected, query);
  }
});

test("retrieval handles ambiguity and unsupported questions without generating a new answer", () => {
  for (const query of ["稳定币", "NVIDIA", "Will Nvidia shares go up tomorrow?", "推荐一家北京餐馆", "<script>alert(1)</script>", "What was the result of the 2016 NVIDIA hearing?", "英伟达2025年听证会结果是什么？"]) {
    assert.notEqual(resolveQuestion(data.questions, query).status, "answer", query);
  }
  assert.equal(resolveQuestion(data.questions, " ").status, "empty");
  assert.equal(resolveQuestion(data.questions, "a".repeat(501)).status, "too-long");
  assert.equal(resolveQuestion(data.questions, "", {}, "not-a-question").status, "missing");
  const nvidia = data.questions.questions.find((q) => q.id === "nvidia-hearing-result");
  const unrelated = resolveQuestion(data.questions, nvidia.question.en, { topic: "stablecoins" });
  assert.notEqual(unrelated.answer?.id, nvidia.id);
  assert.ok(suggestedQuestions(data.questions, { hearing: nvidia.hearingId }).every((q) => q.hearingId === nvidia.hearingId));
});

test("following persists through serialization, handles corruption, and shows only unseen editorial updates", () => {
  const topic = data.topics.topics[0], empty = cleanFollowState(null, data.topics.topics);
  assert.deepEqual(empty, { ids: [], seen: {} });
  let state = toggleFollow(empty, topic);
  state = cleanFollowState(JSON.parse(JSON.stringify(state)), data.topics.topics);
  assert.equal(state.ids[0], topic.id);
  assert.equal(topicHasUpdate(topic, state), false);
  const newer = { ...topic, updatedAt: "2026-12-04" };
  assert.equal(topicHasUpdate(newer, state), true);
  state = markTopicRead(state, newer);
  assert.equal(topicHasUpdate(newer, state), false);
  state = toggleFollow(state, newer);
  assert.equal(state.ids.length, 0);
  const dirty = cleanFollowState({ ids: [topic.id, topic.id, "missing", null], seen: { [topic.id]: "bad", missing: "2026-12-01" } }, data.topics.topics);
  assert.deepEqual(dirty, { ids: [topic.id], seen: {} });
});

test("the question notebook keeps only deliberate valid entries and bounds stored data", () => {
  assert.deepEqual(cleanNotebook({ notes: [] }), []);
  let notes = addNotebookQuestion([], "Why this rule?", "2026-12-04", "note-one");
  notes = addNotebookQuestion(notes, " Why this rule? ", "2026-12-04", "note-two");
  assert.equal(notes.length, 1);
  notes = cleanNotebook([...notes, { id: "bad", text: "bad date", savedAt: "2026-02-30" }, { id: "bad2", text: "x".repeat(501), savedAt: "2026-12-04" }]);
  assert.equal(notes.length, 1);
  const many = Array.from({ length: 30 }, (_, i) => ({ id: `note-${i}`, text: `Question ${i}`, savedAt: "2026-12-04" }));
  assert.equal(cleanNotebook(many).length, 20);
  assert.deepEqual(cleanNotebook([{ ...notes[0], unwanted: "strip this" }]), notes);
});

test("every answer and topic renders in both languages with citations and safe recovery", () => {
  for (const lang of ["en", "zh"]) {
    const pages = [render("topics", lang), render("topics", lang, { following: "1" }), render("ask", lang), render("topic/missing", lang), ...data.topics.topics.map((t) => render("topic/" + t.id, lang)), ...data.questions.questions.map((q) => render("ask", lang, { question: q.id }))];
    for (const html of pages) {
      assert.ok(html.includes("<h1>"));
      assert.doesNotMatch(html, /undefined|\[object Object\]|NaN/);
      for (const [, href] of html.matchAll(/href="(#[^"]+)"/g)) {
        if (href.startsWith("#topic-")) continue;
        assert.equal(parseHash(href.replaceAll("&amp;", "&")).lang, lang, href);
      }
    }
    const unsafe = '</textarea><img src=x onerror="alert(1)">';
    const html = render("ask", lang, {}, { query: unsafe, submitted: true });
    assert.doesNotMatch(html, /<img src=x/);
    assert.match(html, /&lt;img/);
    for (const h of data.hearings) {
      const html = hearingOutcomePanel(h, data, lang).replaceAll("&#39;", "'").replaceAll("&quot;", '"').replaceAll("&amp;", "&");
      assert.ok(html.includes(h.outcome.result[lang]));
      assert.ok(html.includes(h.outcome.followUpStatus[lang]));
    }
  }
});

test("downloads preserve dated outcomes, conditional analysis and original evidence", () => {
  for (const lang of ["en", "zh"]) {
    for (const h of data.hearings) {
      const markdown = hearingBriefMarkdown(h, lang);
      assert.ok(markdown.includes(h.outcome.result[lang]));
      assert.ok(markdown.includes(h.outcome.followUpStatus[lang]));
      for (const s of h.outcome.nextSteps) assert.ok(markdown.includes(s.body[lang]));
      for (const s of h.outcome.sources) assert.ok(markdown.includes(s.url));
    }
    for (const t of data.topics.topics) {
      const markdown = topicMarkdown(t, data.topics.reviewedAt, lang);
      assert.ok(markdown.includes(t.title[lang]));
      for (const s of t.outlook) assert.ok(markdown.includes(s.body[lang]));
      for (const c of t.coverage) assert.ok(markdown.includes(c.url));
      assert.doesNotMatch(markdown, /undefined|\[object Object\]/);
    }
  }
});

test("site search discovers topic trackers and answers with shareable routes", () => {
  assert.ok(searchCivics(data, "稳定币", "topic").some((r) => r.id === "topic:stablecoins"));
  const answers = searchCivics(data, "英伟达", "question");
  assert.ok(answers.length >= 3);
  assert.ok(answers.every((r) => parseHash(r.path).path === "ask" && parseHash(r.path).params.question));
});
