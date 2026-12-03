import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import {
  filterMembers,
  normalize,
  toggleId,
  parseHash,
  route,
  validateStoredIds,
  safeUrl,
  briefingMarkdown,
  committeeId,
} from "../src/model.js";
import { messages } from "../src/i18n.js";
const raw = JSON.parse(
  await readFile(new URL("../data/senators.json", import.meta.url)),
);
const summaries = JSON.parse(
  await readFile(new URL("../data/profile-summaries.json", import.meta.url)),
);
const policies = JSON.parse(
  await readFile(new URL("../data/policy-evidence.json", import.meta.url)),
);
const ms = raw.members.map((m) => ({ ...m, ...summaries[m.id] }));
test("100 unique identities, two seats per state, and no predecessor biography substitution", () => {
  assert.equal(ms.length, 100);
  assert.equal(new Set(ms.map((m) => m.id)).size, 100);
  const states = new Map();
  for (const m of ms) states.set(m.state, (states.get(m.state) || 0) + 1);
  assert.equal(states.size, 50);
  assert.ok([...states.values()].every((n) => n === 2));
  const graham = ms.find((m) => m.id === "G000608");
  assert.equal(graham.bio, "");
  assert.deepEqual(graham.sections, {});
  assert.match(graham.summary.en, /not been verified/);
  assert.ok(!ms.find((m) => m.id === "H001082").committees.length);
});
test("bilingual summary coverage and translation keys remain complete", () => {
  assert.deepEqual(
    Object.keys(messages.en).sort(),
    Object.keys(messages.zh).sort(),
  );
  for (const m of ms) {
    assert.ok(m.summary.en.length > 30, m.id);
    assert.ok(m.summary.zh.length > 10, m.id);
    assert.ok(m.backgroundTags.length <= 3);
    for (const tag of m.backgroundTags) {
      assert.ok(tag.en);
      assert.ok(tag.zh);
    }
  }
});
test("search combines terms and handles accents and Chinese content", () => {
  assert.equal(filterMembers(ms, { q: "warren rutgers" })[0].id, "W000817");
  assert.equal(filterMembers(ms, { q: "LUJAN" })[0].id, "L000570");
  assert.ok(
    filterMembers(ms, { q: "法学教授" }).some((m) => m.id === "W000817"),
  );
  assert.equal(filterMembers(ms, { q: "unmatchablewordzzzz" }).length, 0);
});
test("committee filtering stays within one member block", () => {
  const banking = filterMembers(ms, { committee: "SSBK" });
  assert.equal(banking.length, 24);
  assert.ok(banking.some((m) => m.id === "S001184"));
  assert.ok(banking.some((m) => m.id === "W000817"));
  assert.ok(!banking.some((m) => m.name === "Tammy Baldwin"));
  assert.ok(!banking.some((m) => m.name === "Ted Cruz"));
  assert.equal(filterMembers(ms, { committee: "SSBK", party: "D" }).length, 11);
});
test("state, party, saved and query filters compose", () => {
  const found = filterMembers(
    ms,
    { state: "MA", party: "D", savedOnly: true, q: "warren" },
    ["W000817"],
  );
  assert.equal(found.length, 1);
  assert.equal(found[0].id, "W000817");
  assert.equal(filterMembers(ms, { state: "MA", party: "R" }).length, 0);
});
test("compare and favorites tolerate limits, removals, and corrupt storage", () => {
  assert.deepEqual(toggleId(["a", "b", "c"], "d", 3), ["a", "b", "c"]);
  assert.deepEqual(toggleId(["a", "b"], "a", 3), ["b"]);
  assert.deepEqual(validateStoredIds({ bad: true }, new Set(["a"])), []);
  assert.deepEqual(validateStoredIds(["a", "a", 42, "old"], new Set(["a"])), [
    "a",
  ]);
});
test("share URLs round-trip bilingual queries and do not create HTML", () => {
  const hash = route("directory", {
    q: "AI 芯片 & finance",
    lang: "zh",
    party: "D",
    state: "",
  });
  const parsed = parseHash(hash);
  assert.equal(parsed.params.q, "AI 芯片 & finance");
  assert.equal(parsed.lang, "zh");
  assert.equal(parsed.params.party, "D");
  assert.equal(parsed.params.state, undefined);
  assert.equal(safeUrl("javascript:alert(1)"), "#");
  assert.equal(safeUrl("data:text/html,test"), "#");
  assert.equal(safeUrl("https://www.senate.gov/"), "https://www.senate.gov/");
});
test("policy records have dated primary sources and bilingual caveats", () => {
  const known = new Set(ms.map((m) => m.id));
  assert.equal(policies.length, 12);
  assert.equal(new Set(policies.map((p) => p.id)).size, 12);
  assert.equal(new Set(policies.map((p) => p.senatorId)).size, 6);
  for (const p of policies) {
    assert.ok(known.has(p.senatorId));
    assert.match(new URL(p.sourceUrl).hostname, /(^|\.)senate\.gov$/);
    assert.match(p.publishedAt, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(p.publishedAt <= raw.retrieved);
    for (const field of ["topic", "stance", "evidence", "caveat"]) {
      assert.ok(p[field].en);
      assert.ok(p[field].zh);
    }
  }
});
test("brief export includes only selected members, original dates, caveats and user notes", () => {
  const w = ms.find((m) => m.id === "W000817");
  const text = briefingMarkdown({
    committee: {
      name: { en: "Banking", zh: "银行" },
      url: "https://www.senate.gov/",
    },
    members: [w],
    policies,
    topic: "AI exports",
    notes: "Check source dates",
    lang: "en",
    meta: raw,
  });
  assert.match(text, /Elizabeth Warren/);
  assert.doesNotMatch(text, /## Tim Scott/);
  assert.match(text, /AI exports/);
  assert.match(text, /Check source dates/);
  assert.match(text, /2025-05-09/);
  assert.ok(text.includes(policies[0].caveat.en));
  assert.match(text, /not a prediction/);
  assert.match(text, /2026-02-20/);
});
test("committee links contain usable IDs and verified HTTPS URLs", () => {
  for (const m of ms)
    for (const c of m.committees) {
      assert.match(committeeId(c), /^[A-Z]{4}$/);
      assert.equal(new URL(c.url).protocol, "https:");
    }
});
test("reviewed-policy filter exposes exactly the covered senators", () => {
  const enriched = ms.map((m) => ({
    ...m,
    policyCount: policies.filter((p) => p.senatorId === m.id).length,
  }));
  const covered = filterMembers(enriched, { policyOnly: true });
  assert.equal(covered.length, 6);
  assert.ok(covered.every((m) => m.policyCount === 2));
  assert.equal(
    filterMembers(enriched, { policyOnly: true, party: "R" }).length,
    3,
  );
});
