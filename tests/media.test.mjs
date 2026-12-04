import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { validateMedia, personPhoto, placePhoto, renderPhotoCredits } from "../src/media.js";
const read = async (file) => JSON.parse(await readFile(new URL("../data/" + file, import.meta.url), "utf8"));
const [media, house, government, hearings, senators] = await Promise.all([
  "media.json", "house-members.json", "government.json", "hearings.json", "senators.json",
].map(read));
const people = [...house.members, ...government.justices, ...government.executiveLeaders, ...hearings.flatMap((h) => h.participants), ...senators.members];
const peopleIds = new Set(people.map((p) => p.id));

test("each photo has a unique matched identity, source, reuse terms and local asset", async () => {
  assert.equal(validateMedia(media, peopleIds), true);
  assert.equal(media.assets.length, 441);
  for (const asset of media.assets) {
    const bytes = await readFile(new URL("../public/" + asset.path, import.meta.url));
    assert.equal(bytes.readUInt16BE(0), 0xffd8, asset.id);
    assert.ok(bytes.length > 1000);
  }
});

test("unknown or duplicated identities and unsafe image paths cannot be published", () => {
  const original = media.assets.find((a) => a.kind === "portrait");
  for (const change of [{ personId: "not-a-person" }, { path: "media/../../private.jpg" }, { sourceUrl: "javascript:alert(1)" }, { credit: "" }]) {
    const bad = { ...media, assets: [{ ...original, ...change }] };
    assert.throws(() => validateMedia(bad, peopleIds));
  }
  assert.throws(() => validateMedia({ assets: [original, { ...original, id: "duplicate-person" }] }, peopleIds), /identity mismatch/);
});

test("missing photos use an explicit fallback while known people keep their own portrait", () => {
  const a = media.assets.find((a) => a.kind === "portrait" && a.personId === "jensen-huang");
  assert.ok(personPhoto({ media }, { id: "jensen-huang", name: "Jensen Huang" }, "", "zh").includes(a.path));
  const missing = personPhoto({ media }, { id: "no-photo", name: "Unknown Person" }, "", "zh");
  assert.match(missing, /暂无核实的照片/);
  assert.doesNotMatch(missing, /<img/);
});

test("photo credits stay accessible in both languages and distinguish exterior reference views", () => {
  for (const lang of ["en", "zh"]) {
    for (const key of ["congress", "executive", "court"]) {
      const html = placePhoto({ media }, key, lang);
      assert.match(html, /<figcaption>/);
      assert.ok(html.includes("lang=" + lang));
      assert.match(html, /reference|参考/);
    }
    const credits = renderPhotoCredits({ media }, lang, "portrait-jensen-huang");
    for (const a of media.assets) {
      assert.ok(credits.includes(a.sourceUrl.replaceAll("&", "&amp;")), a.id);
      assert.ok(credits.includes(a.licenseUrl.replaceAll("&", "&amp;")), a.id);
    }
  }
});
