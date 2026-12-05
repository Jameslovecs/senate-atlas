import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  selectHearing,
  hearingBriefMarkdown,
  hearingShareText,
  xIntentUrl,
  validateHearings,
} from "../src/hearing-model.js";
import { hearingMessages, renderHearingRoom } from "../src/hearings.js";
import { committeeId, parseHash } from "../src/model.js";
const hearings = JSON.parse(
  await readFile(new URL("../data/hearings.json", import.meta.url)),
);
const raw = JSON.parse(
  await readFile(new URL("../data/senators.json", import.meta.url)),
);
const committeeIds = new Set(
  raw.members.flatMap((m) => m.committees.map(committeeId)),
);
const featured = hearings.find((h) => h.featured);

test("event catalog validates source references, identities and bilingual evidence", () => {
  assert.equal(hearings.length, 4);
  assert.equal(validateHearings(hearings, raw.members, committeeIds), true);
  assert.equal(featured.date, "2026-12-03");
  assert.equal(
    featured.participants.filter((p) => p.kind === "witness").length,
    1,
  );
  assert.equal(
    featured.participants.find((p) => p.kind === "witness").name,
    "Jensen Huang",
  );
  assert.ok(featured.sources.find((s) => s.type === "jurisdiction"));
  for (const h of hearings) {
    assert.equal(h.takeaways.length, 3);
    assert.equal(h.questions.length, 3);
    assert.ok(h.sources.some((s) => s.type === "testimony"));
    assert.ok(h.limitations.some((l) => /attendance/.test(l.en)));
  }
});
test("broken relationship and source references prevent a publishable dataset", () => {
  let bad = structuredClone(hearings);
  bad[0].connections[0].to = "invented-person";
  assert.throws(
    () => validateHearings(bad, raw.members, committeeIds),
    /endpoint/,
  );
  bad = structuredClone(hearings);
  bad[0].takeaways[0].sourceIds = ["invented-source"];
  assert.throws(
    () => validateHearings(bad, raw.members, committeeIds),
    /source reference/,
  );
  bad = structuredClone(hearings);
  bad[0].participants.find((p) => p.memberId).name = "Another person";
  assert.throws(
    () => validateHearings(bad, raw.members, committeeIds),
    /identity mismatch/,
  );
});
test("event selection respects explicit IDs, committee links, and missing-event state", () => {
  assert.equal(selectHearing(hearings).id, featured.id);
  const commerce = hearings.find((h) => h.committeeId === "SSCM");
  assert.equal(selectHearing(hearings, { committee: "SSCM" }).id, commerce.id);
  assert.equal(
    selectHearing(hearings, { hearing: commerce.id, committee: "SSBK" }).id,
    commerce.id,
  );
  assert.equal(selectHearing(hearings, { hearing: "missing" }), null);
  assert.equal(selectHearing([]), null);
});
test("brief export follows the selected event in both languages with evidence and limits", () => {
  for (const h of hearings)
    for (const lang of ["en", "zh"]) {
      const out = hearingBriefMarkdown(h, lang);
      assert.ok(out.includes(h.title[lang]));
      assert.ok(out.includes(h.date));
      for (const p of h.participants) assert.ok(out.includes(p.name));
      for (const s of h.sources) assert.ok(out.includes(s.url));
      for (const l of h.limitations) assert.ok(out.includes(l[lang]));
      for (const q of h.questions) assert.ok(out.includes(q.text[lang]));
      for (const key of ["whatHappened", "whyCare", "whatChanged", "whyCareTitle", "whatChangedTitle", "evidenceNote"]) assert.ok(out.includes(h.readerGuide[key][lang]));
      for (const term of h.terms) assert.ok(out.includes(term.meaning[lang]));
      for (const person of h.participants) assert.ok(out.includes(person.intro[lang]));
      for (const position of h.positions) assert.ok(out.includes(position.takeaway[lang]));
      assert.ok(
        out.includes(lang === "zh" ? "编辑分析" : "editorial analysis"),
      );
    }
  assert.doesNotMatch(
    hearingBriefMarkdown(hearings.find((h) => h.committeeId === "SSCM")),
    /Jensen Huang/,
  );
});
test("X sharing opens an editable post with a public event-specific link and bounded length", () => {
  for (const h of hearings)
    for (const lang of ["en", "zh"]) {
      const url = new URL(xIntentUrl(h, lang));
      assert.equal(url.origin, "https://x.com");
      assert.equal(url.pathname, "/intent/post");
      const post = url.searchParams.get("text");
      assert.equal(post, hearingShareText(h, lang));
      const permalink = new URL(post.match(/https:\/\/\S+$/)[0]);
      assert.equal(permalink.origin, "https://jameslovecs.github.io");
      assert.equal(parseHash(permalink.hash).params.hearing, h.id);
      assert.equal(parseHash(permalink.hash).lang, lang);
      const weighted = [
        ...post.replace(/https:\/\/\S+$/, "x".repeat(23)),
      ].reduce((n, c) => n + (c.codePointAt(0) >= 0x1100 ? 2 : 1), 0);
      assert.ok(weighted <= 280, `${h.id} ${lang}: ${weighted}`);
    }
});
test("hearing view offers event choices without any topic, notes, or prompt input", () => {
  const esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const helpers = {
    esc,
    external: (href, label) => `<a href="${esc(href)}">${label}</a>`,
    icon: () => "",
    portrait: (m) => `<img alt="${esc(m.name)}">`,
  };
  for (const lang of ["en", "zh"])
    for (const section of ["brief", "people", "sources"]) {
      const html = renderHearingRoom(
        { hearings, members: raw.members },
        { hearing: featured.id, section },
        lang,
        helpers,
      );
      assert.doesNotMatch(html, /<(?:input|textarea|form)\b/);
      assert.match(html, /download-hearing/);
      assert.ok(html.includes(hearingMessages[lang].library));
    }
  assert.deepEqual(
    Object.keys(hearingMessages.en).sort(),
    Object.keys(hearingMessages.zh).sort(),
  );
  assert.deepEqual(
    Object.keys(hearingMessages.en.sourceTypes).sort(),
    Object.keys(hearingMessages.zh.sourceTypes).sort(),
  );
});
