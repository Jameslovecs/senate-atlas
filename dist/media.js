import { safeUrl } from "./model.js?v=2cba48fd759a";

const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const local = (value, lang) => value?.[lang] || value?.en || "";

export const portraitAsset = (data, id) =>
  data.media?.assets.find((a) => a.kind === "portrait" && a.personId === id);
export const placeAsset = (data, key) =>
  data.media?.assets.find((a) => a.kind === "place" && a.placeKey === key);

export function personPhoto(data, person, className = "", lang = "en", eager = false) {
  const asset = portraitAsset(data, person.id || person.memberId);
  const path = person.photo || asset?.path;
  if (!path) {
    const initials = person.name.split(/\s+/).filter((s) => /^[A-Za-z]/.test(s)).slice(0, 2).map((s) => s[0]).join("");
    return `<span class="person-photo photo-unavailable ${esc(className)}" role="img" aria-label="${esc(person.name + (lang === "zh" ? "：暂无核实的照片" : ": verified portrait unavailable"))}">${esc(initials)}</span>`;
  }
  return `<img class="person-photo ${esc(className)}" src="./${esc(path)}" alt="${esc(person.name)}" width="225" height="275" loading="${eager ? "eager" : "lazy"}" decoding="async">`;
}

export function placePhoto(data, key, lang = "en", className = "", eager = false) {
  const asset = placeAsset(data, key);
  if (!asset) return "";
  return `<figure class="place-photo ${esc(className)}"><img src="./${esc(asset.path)}" alt="${esc(local(asset.alt, lang))}" width="1200" height="800" loading="${eager ? "eager" : "lazy"}" decoding="async"><figcaption><span>${esc(local(asset.caption, lang))}</span><a href="#photos?photo=${encodeURIComponent(asset.id)}&lang=${lang}">${lang === "zh" ? "照片来源" : "Photo credit"}</a></figcaption></figure>`;
}

export function portraitCredit(data, id, lang = "en") {
  const asset = portraitAsset(data, id);
  return asset ? `<a class="portrait-credit" href="#photos?photo=${encodeURIComponent(asset.id)}&lang=${lang}">${lang === "zh" ? "照片来源与授权" : "Photo credit & license"}</a>` : "";
}

export function renderPhotoCredits(data, lang, selectedId) {
  const zh = lang === "zh", w = (en, cn) => zh ? cn : en;
  const assets = data.media?.assets || [];
  const selected = assets.find((a) => a.id === selectedId);
  const external = (url, title) => `<a href="${esc(safeUrl(url))}" target="_blank" rel="noopener noreferrer">${esc(title)}</a>`;
  const credit = (a) => `<article class="photo-credit-record" id="photo-${esc(a.id)}"><img src="./${esc(a.path)}" alt="${esc(local(a.alt, lang))}" width="150" height="150" loading="lazy"><div><h2>${esc(a.name || local(a.caption, lang))}</h2><p>${esc(a.credit)} · ${esc(a.license)}</p><p>${esc(local(a.caption, lang))}</p><div>${external(a.sourceUrl, w("Original source", "原始出处"))}${external(a.licenseUrl, w("Reuse terms", "使用许可"))}</div></div></article>`;
  const other = assets.filter((a) => a !== selected);
  return `<div class="civic-page-head"><p class="eyebrow">${w("REAL PEOPLE, REAL PLACES", "真实人物与场地照片")}</p><h1>${w("Photo sources and credits", "照片从哪里来")}</h1><p>${w("Photos come from official or openly licensed sources. An older portrait does not prove a current job. Building photos show the place, not a scene from the selected hearing.", "照片来自政府网站或允许公开使用的图库。旧照片只用于辨认人物，不能说明其现任职位。建筑照片是场地资料图，不是某场听证会的现场照片。")}</p></div>${selected ? credit(selected) : ""}<div class="photo-credit-groups">${["place", "portrait"].map((kind) => {
    const group = other.filter((a) => a.kind === kind);
    return `<details ${kind === "place" && !selected ? "open" : ""}><summary>${kind === "place" ? w("Buildings and places", "建筑与场地") : w("People", "人物照片")} (${group.length})</summary>${group.map(credit).join("")}</details>`;
  }).join("")}</div><p class="fine">${w("Existing senator portraits use the same Bioguide-ID collection:", "原有参议员照片来自按国会人物编号整理的图库：")} ${external("https://github.com/unitedstates/images", "unitedstates/images")}. ${w("When a verified photo is unavailable, initials are shown instead.", "尚未找到核实照片的人物，页面会保留姓名缩写。")}</p>`;
}

export function validateMedia(media, peopleIds) {
  if (!media || !Array.isArray(media.assets)) throw Error("Missing media registry");
  const ids = new Set(), people = new Set(), places = new Set();
  for (const a of media.assets) {
    if (!/^[a-zA-Z0-9_-]+$/.test(a.id) || ids.has(a.id)) throw Error("Invalid media identity: " + a.id);
    ids.add(a.id);
    if (!/^media\/[a-zA-Z0-9_./-]+\.(jpg|jpeg|png|webp)$/.test(a.path) || a.path.includes("..")) throw Error("Invalid media path");
    for (const field of ["sourceUrl", "imageUrl", "licenseUrl"]) {
      if (!a[field]?.startsWith("https://") || safeUrl(a[field]) === "#") throw Error("Missing media source: " + a.id);
    }
    if (!a.credit || !a.license || !a.alt?.en || !a.alt?.zh || !a.caption?.en || !a.caption?.zh) throw Error("Incomplete photo credit: " + a.id);
    if (a.kind === "portrait") {
      if (!peopleIds.has(a.personId) || people.has(a.personId)) throw Error("Photo identity mismatch: " + a.id);
      people.add(a.personId);
    } else if (a.kind === "place") {
      if (!["congress", "executive", "court"].includes(a.placeKey) || places.has(a.placeKey)) throw Error("Invalid place photo");
      places.add(a.placeKey);
    } else throw Error("Invalid media kind");
  }
  return true;
}

export function validateCabinetPortraits(registry, departments) {
  if (!Array.isArray(registry?.assets) || !Array.isArray(registry?.missing)) throw Error("Missing department portrait registry");
  const seen = new Set();
  for (const asset of registry.assets) {
    const department = departments.find((d) => d.id === asset.departmentId);
    if (!department || seen.has(department.id)) throw Error("Unknown or duplicate department portrait");
    // An office ID alone cannot prove identity when its officeholder changes.
    if (asset.personId !== "cabinet-" + department.id || asset.name !== department.leaderName)
      throw Error("Department portrait does not match current leader: " + asset.departmentId);
    if (!asset.identitySourceUrl?.startsWith("https://") || safeUrl(asset.identitySourceUrl) === "#")
      throw Error("Missing department leader verification: " + asset.departmentId);
    seen.add(department.id);
  }
  for (const missing of registry.missing) {
    const id = missing.departmentId;
    if (!departments.some((d) => d.id === id) || seen.has(id) || !missing.reason)
      throw Error("Invalid missing department portrait");
    seen.add(id);
  }
  if (seen.size !== departments.length) throw Error("Unreviewed department portrait coverage");
  return true;
}
