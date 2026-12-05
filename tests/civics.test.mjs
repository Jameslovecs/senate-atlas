import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { filterPeople, peopleRecords, personPath, searchIndex, searchCivics, learningProgress, checkAnswer, guideMarkdown, validateCivics } from "../src/civics-model.js";
import { renderCivicView, civicLabels } from "../src/civics.js";
import { parseHash } from "../src/model.js";

const read = async (p) => JSON.parse(await readFile(new URL(p, import.meta.url), "utf8"));
const data = await read("../dist/data.json");
// Test reviewed source files, even before rebuilding the committed distribution.
for (const [key, name] of Object.entries({ house: "house-members", government: "government", learning: "learning-guide", events: "politics-events" }))
  data[key] = await read("../data/" + name + ".json");
const render = (view, lang = "en", params = {}, extra = {}) => renderCivicView({ data, lang, view, params, ...extra });

test("expanded data distinguishes current members, vacant seats, biographies, and government offices", () => {
  assert.equal(validateCivics(data), true);
  assert.equal(data.house.members.length, 439);
  assert.equal(data.house.members.filter((m) => m.voting).length, 433);
  assert.equal(data.house.members.filter((m) => !m.voting).length, 6);
  assert.deepEqual(data.house.vacancies.map((v) => v.state + "-" + v.district).sort(), ["FL-20", "TX-23"]);
  assert.equal(data.house.members.filter((m) => m.biographyVerified).length, 429);
  assert.equal(data.house.members.some((m) => m.id === "H001082"), false, "Kevin Hern must not be substituted from predecessor-info");
  assert.equal(data.house.members.find((m) => m.state === "OK" && m.district === 1).id, "T000493");
  assert.equal(data.government.justices.length, 9);
  assert.equal(data.government.departments.length, 15);
});

test("unresolved evidence and invalid quiz answers prevent publication", () => {
  const broken = structuredClone(data);
  broken.government.justices[0].sourceIds.push("missing");
  assert.throws(() => validateCivics(broken), /unresolved source/);
  const quiz = structuredClone(data);
  quiz.learning.lessons[0].quiz.correct = "none";
  assert.throws(() => validateCivics(quiz), /quiz answer/);
  const duplicate = structuredClone(data);
  duplicate.house.members[1].id = duplicate.house.members[0].id;
  assert.throws(() => validateCivics(duplicate), /duplicate House member/);
});

test("House and Senate filters compose without treating at-large seats as vacancies", () => {
  assert.equal(filterPeople(data).length, 539);
  assert.equal(filterPeople(data, { chamber: "house" }).length, 439);
  assert.equal(filterPeople(data, { chamber: "senate" }).length, 100);
  assert.equal(filterPeople(data, { seat: "nonvoting" }).length, 6);
  assert.equal(filterPeople(data, { seat: "voting" }).length, 533);
  assert.equal(filterPeople(data, { state: "AS" }).length, 1);
  const alaska = filterPeople(data, { chamber: "house", state: "AK", district: "0", seat: "voting" });
  assert.equal(alaska.length, 1);
  assert.equal(alaska[0].name, "Nicholas J. Begich III");
  assert.deepEqual(filterPeople(data, { chamber: "house", state: "CA", district: "11", party: "D" }).map((m) => m.id), ["P000197"]);
  assert.deepEqual(filterPeople(data, { q: "CA-11" }).map((m) => m.id), ["P000197"]);
  assert.deepEqual(filterPeople(data, { q: "佩洛西" }).map((m) => m.id), ["P000197"]);
  assert.equal(filterPeople(data, { q: "pelosi", party: "R" }).length, 0);
});

test("site search finds bilingual institutions, lessons, and events with distinct identities", () => {
  const index = searchIndex(data);
  assert.equal(new Set(index.map((r) => r.id)).size, index.length);
  const treasury = searchCivics(data, "财政部")[0];
  assert.equal(treasury.id, "department:treasury");
  assert.equal(parseHash(treasury.path).params.department, "treasury");
  assert.equal(searchCivics(data, "贝森特")[0].id, "department:treasury");
  assert.equal(searchCivics(data, "Marco Rubio")[0].id, "department:state");
  assert.ok(searchCivics(data, "Loper Bright").some((r) => r.id === "event:loper-bright-2024"));
  assert.ok(searchCivics(data, "impeachment").some((r) => r.category === "term"));
  assert.equal(searchCivics(data, "  ").length, 0);
  assert.ok(peopleRecords(data).every((m) => personPath(m).startsWith(m.chamber === "house" ? "house/" : "profile/")));
});

test("learning completion tolerates corrupt storage and requires a real correct answer", () => {
  const lessons = data.learning.lessons, id = lessons[0].id;
  assert.deepEqual(learningProgress([id, id, "missing", null, 10], lessons), [id]);
  assert.deepEqual(learningProgress({ [id]: true }, lessons), []);
  assert.equal(checkAnswer(lessons[0], "missing"), false);
  assert.equal(checkAnswer(undefined, "a"), false);
  for (const lesson of lessons) {
    assert.equal(lesson.quiz.options.filter((o) => checkAnswer(lesson, o.id)).length, 1);
    assert.match(render("learn/" + lesson.id), /data-action="complete-lesson"[^>]+disabled/);
    assert.doesNotMatch(render("learn/" + lesson.id, "en", {}, { answers: { [lesson.id]: lesson.quiz.correct } }), /data-action="complete-lesson"[^>]+disabled/);
  }
});

test("downloaded guides include every lesson, bilingual answer key, and its source links", () => {
  for (const lang of ["en", "zh"]) {
    const markdown = guideMarkdown(data, lang);
    for (const lesson of data.learning.lessons) {
      assert.ok(markdown.includes(lesson.title[lang]));
      assert.ok(markdown.includes(lesson.quiz.explanation[lang]));
      for (const id of lesson.sourceIds) assert.ok(markdown.includes(data.learning.sources.find((s) => s.id === id).url));
    }
    assert.ok(markdown.includes(data.learning.reviewedAt));
    assert.doesNotMatch(markdown, /undefined|\[object Object\]/);
  }
});

test("all new screens and every House profile render in both languages without missing values", () => {
  assert.deepEqual(Object.keys(civicLabels.en).sort(), Object.keys(civicLabels.zh).sort());
  assert.equal(parseHash("").path, "home");
  const routes = ["home", "learn", "people", "events", "glossary", "search", "about", ...data.learning.lessons.map((l) => "learn/" + l.id), ...data.house.members.map((m) => "house/" + m.id), ...data.government.justices.map((m) => "justice/" + m.id), ...data.events.events.map((m) => "event/" + m.id)];
  for (const lang of ["en", "zh"]) {
    for (const view of routes) {
      const html = render(view, lang);
      assert.ok(html?.includes("<h1>"), view);
      assert.doesNotMatch(html, /undefined|\[object Object\]|NaN/, view);
      for (const [, href] of html.matchAll(/href="(#[^"]+)"/g))
        assert.equal(parseHash(href.replaceAll("&amp;", "&")).lang, lang, view);
    }
    for (const branch of ["congress", "executive", "court"]) {
      const html = render("institutions", lang, { branch });
      assert.doesNotMatch(html, /undefined|\[object Object\]/);
      if (branch === "executive") {
        assert.equal((html.match(/class="department /g) || []).length, 15);
        for (const d of data.government.departments) {
          const summary = html.split('id="department-' + d.id + '"')[1].split("</summary>")[0];
          assert.ok(summary.includes("media/cabinet/" + d.id + ".jpg"), d.id);
          assert.ok(summary.includes(d.leaderName), d.id);
          assert.ok(summary.includes(d.leaderRole[lang]), d.id);
        }
      }
      if (branch === "court") assert.equal((html.match(/class="justice-card"/g) || []).length, 9);
    }
  }
});

test("queries remain escaped and empty or unknown routes have usable recovery", () => {
  const q = '\"><img src=x onerror=alert(1)>';
  for (const view of ["people", "glossary", "search"]) {
    const html = render(view, "en", { q });
    assert.doesNotMatch(html, /<img src=x/);
    assert.ok(html.includes("&lt;img"));
  }
  assert.match(render("house/missing"), /This page is not in the guide/);
  assert.match(render("justice/missing"), /This page is not in the guide/);
  assert.match(render("event/missing"), /This page is not in the guide/);
  assert.match(render("people", "en", { q: "no-such-person", page: "-50" }), /Page 1 \/ 1/);
  assert.equal(render("briefing"), null, "existing hearing route stays in its own module");
});
