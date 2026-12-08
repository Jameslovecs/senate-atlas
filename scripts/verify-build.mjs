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
  "media.js",
  "reader.css",
  "discovery.js",
  "discovery-model.js",
  "discovery.css",
  "state-map.js",
  "state-map-model.js",
  "state-map.css",
  "analytics.js",
  "news.js",
  "news.css",
  "news-wire.json",
  "server/index.js",
  ".openai/hosting.json",
  "i18n.js",
  "style.css",
  "favicon.svg",
  "manifest.webmanifest",
  ".nojekyll",
])
  await access("dist/" + file);
assert.match(html, /type="module"/);
assert.match(html, /Content-Security-Policy/);
assert.doesNotMatch(html, /googletagmanager|google-analytics|plausible\.io/);
assert.match(html, /connect-src 'self' https:\/\/senate-context-ranran\.jamesbonds520\.chatgpt\.site;/);
const hosting = JSON.parse(await readFile(".openai/hosting.json", "utf8"));
assert.equal(hosting.d1, "DB");
assert.equal(hosting.static, undefined);
const worker = await readFile("dist/server/index.js", "utf8");
assert.doesNotMatch(worker, /\/\* build:(?:pages|assets) \*\//);
assert.doesNotMatch(worker, /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i);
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
assert.equal(data.usMap.states.length, 50);
assert.match(html, /Civic Atlas/);
const version = html.match(/app\.js\?v=([a-f0-9]{12})/)?.[1];
assert.ok(version, "The entry module must have a content version");
for (const file of ["style.css", "civics.css", "reader.css", "discovery.css", "state-map.css"])
  assert.ok(html.includes(file + "?v=" + version), "Unversioned stylesheet: " + file);
for (const file of ["app.js", "model.js", "i18n.js", "hearings.js", "hearing-model.js", "civics.js", "civics-model.js", "media.js", "discovery.js", "discovery-model.js", "state-map.js", "state-map-model.js"]) {
  const source = await readFile("dist/" + file, "utf8");
  for (const match of source.matchAll(/from\s+["'](\.\/[^"']+)["']/g))
    assert.ok(match[1].endsWith("?v=" + version), "Mixed module versions in " + file);
}
for (const asset of data.media.assets) {
  const bytes = await readFile("dist/" + asset.path);
  assert.ok(bytes.length > 1000, "Empty media: " + asset.id);
  assert.equal(bytes[0], 0xff, "Expected JPEG: " + asset.id);
  assert.equal(bytes[1], 0xd8, "Expected JPEG: " + asset.id);
}
assert.equal(data.house.members.filter((m) => m.photo).length, 426);
assert.equal(data.government.justices.filter((m) => m.photo).length, 9);
assert.equal(data.government.executiveLeaders.filter((m) => m.photo).length, 2);
assert.equal(data.media.assets.length, 456);
assert.equal(data.government.departments.filter((d) => d.leaderPhoto).length, 15);
for (const d of data.government.departments) {
  const asset = data.media.assets.find((a) => a.id === d.leaderPhotoAssetId);
  assert.equal(asset.name, d.leaderName);
  assert.equal(asset.path, d.leaderPhoto);
  assert.equal(asset.identitySourceUrl, d.leaderIdentitySource);
}
console.log("Static assets, 456 credited photos, 15 department-leader matches, policy counts and CSP checks passed.");
