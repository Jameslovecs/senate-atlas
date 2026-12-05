import { states } from "./i18n.js?v=2cba48fd759a";
import { civicStates, filterPeople, regionName } from "./civics-model.js?v=2cba48fd759a";
import { route } from "./model.js?v=2cba48fd759a";

export const smallMapStates = ["CT", "DE", "MA", "MD", "NH", "NJ", "RI", "VT"];
export const districtOrder = (a, b) => a.district - b.district || a.last_name.localeCompare(b.last_name);
export function stateDelegation(data, code) {
  if (!Object.hasOwn(civicStates, code || "")) return null;
  return {
    code,
    isState: Object.hasOwn(states, code),
    senators: data.members.filter((m) => m.state === code).map((m) => ({ ...m, chamber: "senate" })).sort((a, b) => a.last_name.localeCompare(b.last_name)),
    house: data.house.members.filter((m) => m.state === code).map((m) => ({ ...m, chamber: "house" })).sort(districtOrder),
    vacancies: data.house.vacancies.filter((v) => v.state === code),
  };
}

// Choosing a state on the map starts with its full delegation, even when the
// previous directory search had a party, name, chamber or district filter.
export function stateMapRoute(code, lang = "en") {
  return route("people", { ...(Object.hasOwn(civicStates, code || "") ? { state: code } : {}), lang });
}

export function stateDirectory(data, params = {}) {
  const delegation = stateDelegation(data, params.state);
  if (!delegation) return null;
  const matches = filterPeople(data, params);
  const senators = matches.filter((p) => p.chamber === "senate"), house = matches.filter((p) => p.chamber === "house").sort(districtOrder);
  const pages = Math.max(1, Math.ceil(house.length / 24));
  const page = Math.max(1, Math.min(pages, Math.floor(Number(params.page) || 1)));
  return { delegation, senators, house, page, pages, visibleHouse: house.slice((page - 1) * 24, page * 24), total: matches.length };
}

export function mapStateLabel(data, code, lang = "en") {
  const d = stateDelegation(data, code);
  if (!d) return "";
  return lang === "zh"
    ? `${regionName(code, lang)} · ${code}：${d.senators.length}名参议员，${d.house.length}名众议院成员${d.vacancies.length ? `，${d.vacancies.length}个空缺选区` : ""}`
    : `${regionName(code)} · ${code}: ${d.senators.length} senators, ${d.house.length} House member${d.house.length === 1 ? "" : "s"}${d.vacancies.length ? `, ${d.vacancies.length} vacant district${d.vacancies.length === 1 ? "" : "s"}` : ""}`;
}

export function validateStateMap(map) {
  const fail = (s) => { throw Error("State map: " + s); };
  if (!map || !Array.isArray(map.states) || map.states.length !== 50) fail("expected 50 state shapes");
  const codes = map.states.map((s) => s.code);
  if (new Set(codes).size !== 50 || codes.some((s) => !Object.hasOwn(states, s))) fail("unknown or duplicate state code");
  const bounds = String(map.viewBox).trim().split(/\s+/).map(Number);
  if (bounds.length !== 4 || bounds.some((n) => !Number.isFinite(n)) || bounds[2] <= 0 || bounds[3] <= 0) fail("invalid viewBox");
  for (const state of map.states) {
    if (!state.name || !/^\d{2}$/.test(state.fips)) fail("missing state identity");
    if (typeof state.d !== "string" || !state.d.startsWith("M") || !/^[MLZmlz0-9eE.,\s+\-]+$/.test(state.d) || state.d.length < 30) fail("invalid SVG path");
    if (![state.label?.x, state.label?.y].every(Number.isFinite)) fail("missing label coordinates");
    if (state.label.x < bounds[0] || state.label.x > bounds[0] + bounds[2] || state.label.y < bounds[1] || state.label.y > bounds[1] + bounds[3]) fail("label outside map");
  }
  if (!map.source?.dataUrl?.startsWith("https://") || !map.source.projectUrl?.startsWith("https://") || !map.source.licenseUrl?.startsWith("https://") || !/^[a-f0-9]{64}$/.test(map.source.sha256 || "") || !map.source.license) fail("missing provenance");
  return true;
}
