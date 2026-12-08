import { readFile, writeFile, mkdir, rm, cp, readdir, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { committeeNames, states } from "../src/i18n.js";
import { committeeId } from "../src/model.js";
const read = async (p) => JSON.parse(await readFile(p, "utf8"));
import { validateHearings } from "../src/hearing-model.js";
import { validateCivics } from "../src/civics-model.js";
import { validateDiscovery } from "../src/discovery-model.js";
import { validateStateMap } from "../src/state-map-model.js";
import { buildAnalytics } from "./build-analytics.mjs";
import { validateMedia, validateCabinetPortraits } from "../src/media.js";
const baseMedia = await read("data/media.json");
const cabinetMedia = await read("data/cabinet-portraits.json");
const [house, government, learning, events] = await Promise.all([
  "data/house-members.json", "data/government.json", "data/learning-guide.json", "data/politics-events.json",
].map(read));
validateCabinetPortraits(cabinetMedia, government.departments);
const media = { ...baseMedia, assets: [...baseMedia.assets, ...cabinetMedia.assets], missing: [...baseMedia.missing, ...cabinetMedia.missing] };
const hearings = await read("data/hearings.json");
const [topics, questions, outcomes] = await Promise.all(["data/topics.json", "data/questions.json", "data/hearing-outcomes.json"].map(read));
const usMap = await read("data/us-map.json");
validateStateMap(usMap);
if (outcomes.length !== hearings.length || new Set(outcomes.map((o) => o.hearingId)).size !== hearings.length || outcomes.some((o) => !hearings.some((h) => h.id === o.hearingId))) throw Error("Expected one outcome record for each hearing");
for (const hearing of hearings) hearing.outcome = outcomes.find((o) => o.hearingId === hearing.id);
const photoByPerson = new Map(media.assets.filter((a) => a.kind === "portrait").map((a) => [a.personId, a]));
for (const person of [...house.members, ...government.justices, ...government.executiveLeaders]) {
  const photo = photoByPerson.get(person.id);
  person.photo = photo?.path || null;
  person.photoAssetId = photo?.id || null;
}
for (const department of government.departments) {
  const photo = photoByPerson.get("cabinet-" + department.id);
  department.leaderPhoto = photo?.path || null;
  department.leaderPhotoAssetId = photo?.id || null;
  department.leaderIdentitySource = photo?.identitySourceUrl || null;
}
const raw = await read("data/senators.json");
const summaries = await read("data/profile-summaries.json");
const policies = await read("data/policy-evidence.json");
const details = await read("data/committee-context.json");
const files = new Set(await readdir("public/portraits"));
const aliases = {
  W000817: "Elizabeth Warren 伊丽莎白 沃伦",
  S001184: "Tim Scott 蒂姆 斯科特",
  S000033: "Bernie Sanders 伯尼 桑德斯",
  S000148: "Chuck Schumer 查克 舒默",
  C001098: "Ted Cruz 特德 克鲁兹",
  H001089: "Josh Hawley 乔什 霍利",
  M000355: "Mitch McConnell 米奇 麦康奈尔",
  L000571: "Cynthia Lummis 辛西娅 卢米斯",
  V000128: "Chris Van Hollen 克里斯 范霍伦",
  B001319: "Katie Britt 凯蒂 布里特",
  W000805: "Mark Warner 马克 沃纳",
  C000127: "Maria Cantwell 玛丽亚 坎特韦尔",
};
const all = [];
for (const m of raw.members) {
  const b = summaries[m.id];
  if (!b) throw Error("Missing summary: " + m.id);
  if (b.sourceName !== m.name)
    throw Error("Summary identity changed; review " + m.id);
  const committees = m.committees.map((c) => ({
    id: committeeId(c),
    name: c.name.replace(
      /\s*\((Chairman|Ranking|Cochairman|Vice Chairman)\)\s*$/,
      "",
    ),
    role: /\(Ranking\)/.test(c.name)
      ? "ranking"
      : /\((Chairman|Cochairman)\)/.test(c.name)
        ? "chair"
        : "member",
    url: c.url,
  }));
  all.push({
    id: m.id,
    name: m.name,
    policyCount: policies.filter((p) => p.senatorId === m.id).length,
    first_name: m.first_name,
    last_name: m.last_name,
    state: m.state,
    stateName: { en: states[m.state][0], zh: states[m.state][1] },
    party: m.party,
    class: m.class,
    website: m.website,
    bioguide_id: m.id,
    bio: m.bio,
    sections: m.sections,
    committees,
    aliases: aliases[m.id] || "",
    summary: b.summary,
    backgroundTags: b.backgroundTags || [],
    photo: files.has(m.id + ".jpg") ? "portraits/" + m.id + ".jpg" : null,
    biographySource: m.bio
      ? "https://www.govinfo.gov/content/pkg/CDIR-" +
        raw.bioEdition +
        "/pdf/CDIR-" +
        raw.bioEdition +
        ".pdf"
      : null,
    biographyVerified: !!m.bio,
  });
}
const committeeMap = new Map();
for (const m of all)
  for (const c of m.committees) {
    if (!committeeMap.has(c.id)) {
      const n = committeeNames[c.id] || [c.name, c.name];
      committeeMap.set(c.id, {
        id: c.id,
        name: { en: n[0], zh: n[1] },
        url: c.url,
        ...details[c.id],
      });
    }
  }
const dataset = {
  meta: {
    schemaVersion: 6,
    discoveryReviewed: topics.reviewedAt,
    civicsReviewed: learning.reviewedAt,
    hearingReviewed: hearings.map((h) => h.reviewedAt).sort().at(-1),
    hearingCount: hearings.length,
    retrieved: raw.retrieved,
    bioEdition: raw.bioEdition,
    policyReviewed: "2026-12-03",
    recordCount: all.length,
    biographyCount: all.filter((m) => m.bio).length,
    policyRecordCount: policies.length,
    policySenatorCount: new Set(policies.map((p) => p.senatorId)).size,
    sources: [
      {
        title: "U.S. Senate member directory",
        url: "https://www.senate.gov/general/contact_information/senators_cfm.xml",
        retrieved: raw.retrieved,
      },
      {
        title: "Committee assignments",
        url: "https://www.senate.gov/general/committee_assignments/assignments.htm",
        retrieved: raw.retrieved,
      },
      {
        title: "Congressional Directory",
        url:
          "https://www.govinfo.gov/content/pkg/CDIR-" +
          raw.bioEdition +
          "/pdf/CDIR-" +
          raw.bioEdition +
          ".pdf",
        published: raw.bioEdition,
      },
      {
        title: "Portrait collection",
        url: "https://github.com/unitedstates/images",
        retrieved: raw.retrieved,
      },
    ],
    knownGaps: all
      .filter((m) => !m.bio || !m.committees.length)
      .map((m) => ({
        id: m.id,
        name: m.name,
        biography: !!m.bio,
        committees: !!m.committees.length,
      })),
  },
  members: all,
  committees: [...committeeMap.values()].sort((a, b) =>
    a.name.en.localeCompare(b.name.en),
  ),
  policies,
  hearings,
  house,
  government,
  learning,
  events,
  media,
  topics,
  questions,
  usMap,
  news: await read("data/news.json"),
  newsWire: await read("data/news-wire.json"),
};
validateMedia(media, new Set([...all, ...house.members, ...government.justices, ...government.executiveLeaders, ...hearings.flatMap((h) => h.participants), ...government.departments.map((d) => ({ id: "cabinet-" + d.id }))].map((p) => p.id)));
for (const asset of media.assets) {
  const info = await stat("public/" + asset.path);
  if (!info.isFile() || info.size < 1000) throw Error("Missing or empty image: " + asset.id);
}
validateCivics(dataset);
validateDiscovery(dataset);
validateHearings(hearings, all, new Set(committeeMap.keys()));
if (all.length !== 100 || new Set(all.map((m) => m.id)).size !== 100)
  throw Error(
    "Expected 100 unique members; review roster changes before building.",
  );
for (const p of policies)
  if (!all.find((m) => m.id === p.senatorId))
    throw Error("Policy has unknown senator: " + p.id);
await mkdir("dist", { recursive: true });
for (const f of await readdir("dist"))
  await rm("dist/" + f, { force: true, recursive: true });
await cp("public", "dist", { recursive: true });
const sourceFiles = [
  "index.html",
  "app.js",
  "model.js",
  "i18n.js",
  "style.css",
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
];
const sourceContents = new Map(await Promise.all(sourceFiles.map(async (file) => [file, await readFile("src/" + file, "utf8")])));
// GitHub Pages caches static files. Version the whole UI bundle so returning
// visitors receive matching modules and styles as soon as a release is live.
const bundleVersion = createHash("sha256").update([...sourceContents.values()].join("\0")).digest("hex").slice(0, 12);
for (const [file, source] of sourceContents) {
  const output = file.endsWith(".html")
    ? source.replace(/((?:href|src)="\.\/[^"?]+\.(?:js|css))"/g, `$1?v=${bundleVersion}"`)
    : file.endsWith(".js")
      ? source.replace(/(from\s+["']\.\/[^"'?]+\.js)(["'])/g, `$1?v=${bundleVersion}$2`)
      : source;
  await writeFile("dist/" + file, output);
}
await writeFile("dist/data.json", JSON.stringify(dataset));
await writeFile("dist/news-wire.json", JSON.stringify(dataset.newsWire));
await writeFile("dist/.nojekyll", "");
await cp("dist/index.html", "dist/404.html");
await buildAnalytics(dataset);
console.log(
  `Built ${all.length} profiles, ${dataset.meta.biographyCount} biographies, ${policies.length} policy records, ${hearings.length} hearing briefings. No API keys or runtime dependencies.`,
);
