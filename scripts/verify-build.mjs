import { readFile, access, stat } from "node:fs/promises";
import assert from "node:assert/strict";
const html = await readFile("dist/index.html", "utf8"),
  data = JSON.parse(await readFile("dist/data.json", "utf8"));
for (const file of [
  "app.js",
  "model.js",
  "hearings.js",
  "hearing-model.js",
  "civics.js",
  "civics-model.js",
  "civics.css",
  "i18n.js",
  "style.css",
  "favicon.svg",
  "manifest.webmanifest",
  ".nojekyll",
])
  await access("dist/" + file);
assert.match(html, /type="module"/);
assert.match(html, /Content-Security-Policy/);
assert.doesNotMatch(html, /https?:\/\/.*(?:analytics|googletagmanager)/);
for (const m of data.members) {
  if (m.photo) {
    const info = await stat("dist/" + m.photo);
    assert.ok(info.size > 1000, "Invalid portrait: " + m.id);
  }
  assert.equal(
    m.policyCount,
    data.policies.filter((p) => p.senatorId === m.id).length,
  );
}
assert.equal(data.members.length, 100);
assert.equal(data.meta.policySenatorCount, 6);
assert.equal(data.hearings.length, 4);
assert.equal(data.meta.hearingCount, data.hearings.length);
assert.equal(data.house.members.length, 439);
assert.equal(data.learning.lessons.length, 6);
assert.equal(data.government.justices.length, 9);
assert.equal(data.government.departments.length, 15);
assert.equal(data.events.events.length, 2);
assert.match(html, /Civic Atlas/);
console.log("Static asset, portrait, policy count and CSP checks passed.");
