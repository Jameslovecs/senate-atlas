import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { stateDelegation, stateDirectory, stateMapRoute, mapStateLabel, validateStateMap } from "../src/state-map-model.js";
import { renderStateMap } from "../src/state-map.js";
import { renderCivicView } from "../src/civics.js";
import { civicStates, territories } from "../src/civics-model.js";
import { parseHash } from "../src/model.js";

const data = JSON.parse(await readFile(new URL("../dist/data.json", import.meta.url), "utf8"));
data.usMap = JSON.parse(await readFile(new URL("../data/us-map.json", import.meta.url), "utf8"));

test("the geographic asset covers exactly 50 safe state shapes with reproducible provenance", () => {
  assert.equal(validateStateMap(data.usMap), true);
  assert.ok(data.usMap.states.some((s) => s.code === "AK"));
  assert.ok(data.usMap.states.some((s) => s.code === "HI"));
  assert.ok(data.usMap.source.licenseText.includes("Copyright 2013-2019 Michael Bostock"));
  for (const mutate of [
    (m) => m.states.pop(),
    (m) => { m.states[0].code = m.states[1].code; },
    (m) => { m.states[0].code = "DC"; },
    (m) => { m.states[0].d = '\"><script>alert(1)</script>'; },
    (m) => { m.states[0].label.x = Infinity; },
    (m) => { m.source.sha256 = "unpinned"; },
  ]) { const bad = structuredClone(data.usMap); mutate(bad); assert.throws(() => validateStateMap(bad), /State map/); }
});

test("each state opens its own full delegation with two senators and no borrowed members", () => {
  for (const state of data.usMap.states) {
    const d = stateDelegation(data, state.code);
    assert.equal(d.isState, true);
    assert.equal(d.senators.length, 2, state.code);
    assert.ok(d.house.length > 0, state.code);
    assert.ok([...d.senators, ...d.house].every((p) => p.state === state.code));
    assert.equal(d.house.length, data.house.members.filter((m) => m.state === state.code).length);
    for (const lang of ["en", "zh"]) {
      const parsed = parseHash(stateMapRoute(state.code, lang));
      assert.equal(parsed.path, "people");
      assert.deepEqual(parsed.params, { state: state.code, lang });
      assert.ok(mapStateLabel(data, state.code, lang).includes(state.code));
    }
  }
  assert.equal(stateDelegation(data, "<script>"), null);
  assert.equal(stateDelegation(data, "__proto__"), null);
  assert.equal(parseHash(stateMapRoute("missing", "zh")).params.state, undefined);
});

test("D.C. and territories have no senators and retain their actual House voting role", () => {
  for (const code of Object.keys(territories)) {
    const d = stateDelegation(data, code);
    assert.equal(d.isState, false);
    assert.equal(d.senators.length, 0);
    assert.equal(d.house.length, 1);
    assert.equal(d.house[0].voting, false);
    assert.equal(d.vacancies.length, 0);
  }
  assert.equal(stateDelegation(data, "AK").house[0].district, 0);
  assert.equal(stateDelegation(data, "AK").house[0].voting, true);
});

test("House pagination is by district and never removes the selected state's senators", () => {
  const pages = [1, 2, 3].map((page) => stateDirectory(data, { state: "CA", page }));
  assert.equal(pages[0].delegation.house.length, 52);
  assert.deepEqual(pages.map((p) => p.visibleHouse.length), [24, 24, 4]);
  assert.ok(pages.every((p) => p.senators.length === 2));
  const members = pages.flatMap((p) => p.visibleHouse);
  assert.equal(new Set(members.map((p) => p.id)).size, 52);
  assert.deepEqual(members.map((p) => p.district), Array.from({ length: 52 }, (_, i) => i + 1));
  assert.equal(stateDirectory(data, { state: "CA", page: 500 }).page, 3);
  assert.equal(stateDirectory(data, { state: "CA", page: -1 }).page, 1);
  const alaska = stateDirectory(data, { state: "AK", district: "0" });
  assert.equal(alaska.house.length, 1);
  assert.equal(alaska.senators.length, 0);
  const filtered = stateDirectory(data, { state: "CA", party: "R", chamber: "house" });
  assert.ok(filtered.house.length > 0);
  assert.ok(filtered.house.every((p) => p.party === "R" && p.state === "CA"));
  assert.equal(filtered.senators.length, 0);
});

test("vacant districts are identified rather than assigned a predecessor or counted as occupied", () => {
  for (const [code, district, occupied] of [["FL", 20, 27], ["TX", 23, 37]]) {
    const d = stateDelegation(data, code);
    assert.equal(d.house.length, occupied);
    assert.deepEqual(d.vacancies.map((v) => v.district), [district]);
    assert.equal(d.house.some((m) => m.district === district), false);
    const html = renderCivicView({ data, lang: "en", view: "people", params: { state: code } });
    assert.ok(html.includes(`${code}-${district}`));
    assert.ok(html.includes("Vacant seats in this roster"));
  }
});

test("all map and state-directory views render with working bilingual profile and state links", () => {
  for (const lang of ["en", "zh"]) {
    const map = renderStateMap(data, lang, "CA");
    assert.equal((map.match(/data-map-state=/g) || []).length, 50);
    assert.match(map, /role="group"/);
    assert.match(map, /data-map-state="CA"[^>]+aria-current="true"/);
    for (const state of data.usMap.states) assert.ok(map.includes(stateMapRoute(state.code, lang)));
    for (const code of Object.keys(civicStates)) {
      const html = renderCivicView({ data, lang, view: "people", params: { state: code } });
      assert.doesNotMatch(html, /undefined|\[object Object\]|NaN/);
      assert.match(html, /id="state-delegation"/);
      assert.match(html, /id="state-house-list"/);
      const d = stateDelegation(data, code);
      for (const senator of d.senators) assert.ok(html.includes(`profile/${senator.id}`));
      for (const house of d.house.slice(0, 24)) assert.ok(html.includes(`house/${house.id}`));
    }
  }
});
