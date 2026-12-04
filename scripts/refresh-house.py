#!/usr/bin/env python3
"""Build a reviewable House snapshot from official sources (standard library only).

Default output is data/candidate/house-members.json; review before replacing live data.
Example: python3 scripts/refresh-house.py --retrieved 2026-12-04
Optional --directory-text accepts pdftotext output from the specified official edition.
Without it, historical biographies are retained only for an unchanged ID AND name.
"""

import argparse
from collections import Counter
from datetime import date
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import unicodedata
from urllib.request import Request, urlopen
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET


ROOT = Path(__file__).resolve().parents[1]
CLERK_URL = "https://clerk.house.gov/xml/lists/MemberData.xml"
HOUSE_URL = "https://www.house.gov/representatives"
EXPLAINED_URL = "https://www.house.gov/the-house-explained"
DIRECTORY_URL = "https://www.govinfo.gov/content/pkg/CDIR-2026-02-20/pdf/CDIR-2026-02-20.pdf"
NONVOTING = {"AS", "DC", "GU", "MP", "PR", "VI"}
STATE_ZH = dict(zip(
    "AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY AS DC GU MP PR VI".split(),
    "阿拉巴马 阿拉斯加 亚利桑那 阿肯色 加利福尼亚 科罗拉多 康涅狄格 特拉华 佛罗里达 佐治亚 夏威夷 爱达荷 伊利诺伊 印第安纳 艾奥瓦 堪萨斯 肯塔基 路易斯安那 缅因 马里兰 马萨诸塞 密歇根 明尼苏达 密西西比 密苏里 蒙大拿 内布拉斯加 内华达 新罕布什尔 新泽西 新墨西哥 纽约 北卡罗来纳 北达科他 俄亥俄 俄克拉荷马 俄勒冈 宾夕法尼亚 罗得岛 南卡罗来纳 南达科他 田纳西 得克萨斯 犹他 佛蒙特 弗吉尼亚 华盛顿 西弗吉尼亚 威斯康星 怀俄明 美属萨摩亚 哥伦比亚特区 关岛 北马里亚纳群岛 波多黎各 美属维尔京群岛".split(),
))
COMMITTEE_ZH = {
    "AG00": "农业委员会", "AP00": "拨款委员会", "AS00": "军事委员会",
    "BA00": "金融服务委员会", "BU00": "预算委员会", "ED00": "教育与劳动力委员会",
    "FA00": "外交事务委员会", "GO00": "监督与政府改革委员会", "HA00": "众议院行政委员会",
    "HM00": "国土安全委员会", "IF00": "能源与商业委员会", "II00": "自然资源委员会",
    "JU00": "司法委员会", "PW00": "交通与基础设施委员会", "RU00": "规则委员会",
    "SM00": "小企业委员会", "SO00": "道德委员会", "SY00": "科学、太空与技术委员会",
    "VR00": "退伍军人事务委员会", "WM00": "筹款委员会", "IG00": "情报常设特别委员会",
    "QJ00": "调查2021年1月6日事件遗留问题特别小组委员会",
    "ZS00": "美国与中国共产党战略竞争特别委员会", "EC00": "联合经济委员会",
    "IT00": "税收联合委员会", "JL00": "国会图书馆联合委员会", "JP00": "印刷联合委员会",
}


def normalize(value):
    return "".join(c for c in unicodedata.normalize("NFKD", value).lower()
                   if c.isalnum() and not unicodedata.combining(c))


def fetch(url, local=None):
    if local:
        return Path(local).read_bytes()
    with urlopen(Request(url, headers={"User-Agent": "USPoliticsGuide/1.0 (official public data refresh)"}), timeout=45) as response:
        return response.read()


class HouseDirectory(HTMLParser):
    """Read state tables only; the page repeats people in an alphabetical listing."""
    def __init__(self):
        super().__init__()
        self.in_caption = self.in_cell = self.in_table = self.is_state = False
        self.caption = self.cell = self.href = ""
        self.row, self.rows = [], []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "table":
            self.in_table, self.is_state, self.caption = True, False, ""
        elif tag == "caption":
            self.in_caption, self.caption = True, ""
            self.is_state = attrs.get("id", "").startswith("state-")
        elif tag == "tr":
            self.row = []
        elif tag == "td":
            self.in_cell, self.cell, self.href = True, "", ""
        elif tag == "a" and self.in_cell:
            self.href = attrs.get("href", "")

    def handle_data(self, data):
        if self.in_caption:
            self.caption += data
        if self.in_cell:
            self.cell += data

    def handle_endtag(self, tag):
        if tag == "caption":
            self.in_caption = False
        elif tag == "td":
            self.in_cell = False
            self.row.append((" ".join(self.cell.split()), self.href))
        elif tag == "tr" and self.in_table and self.is_state and self.row:
            self.rows.append((self.caption.strip(), self.row))
        elif tag == "table":
            self.in_table = self.is_state = False


def biographies(text):
    heading = re.compile(
        r"^([^\n]{3,110}?), (?:M\.D\., )?"
        r"(?:Republican|Democrat(?:ic-Farmer-Labor Party)?|Independent)"
        r"(?: Delegate)?(?:,)? (?:of |Resident Commissioner of )", re.M)
    result = {}
    for match in heading.finditer(text):
        end = text.find("Congressional Office", match.end())
        if end < 0 or end - match.start() > 5000:
            continue
        paragraph = text[match.start():end].strip()
        biography_start = re.search(r"[,;]\s+(born|raised|education:)\s+", paragraph)
        if not biography_start:
            continue
        # Exclude historical party/constituency labels; the current Clerk roster supplies those.
        paragraph = biography_start[1].capitalize() + " " + paragraph[biography_start.end():]
        paragraph = re.sub(r"(?m)^\d+ Congressional Directory [A-Z ]+\n?", "", paragraph)
        paragraph = re.sub(r"(?m)^\d+\d+(?:th|st|nd|rd) Congress[A-Z ]+\n?", "", paragraph)
        paragraph = re.sub(r"([a-z])-\n([a-z])", r"\1\2", paragraph)
        paragraph = " ".join(paragraph.split())
        key = normalize(match[1])
        if key in result:
            raise ValueError(f"Ambiguous biography identity: {match[1]}")
        result[key] = paragraph
    return result


def build(xml_bytes, html_bytes, retrieved, bio_text=None, directory_url=DIRECTORY_URL, directory_edition="2026-02-20"):
    root = ET.fromstring(xml_bytes)
    parser = HouseDirectory()
    parser.feed(html_bytes.decode("utf-8"))
    website_rows = {}
    for state_name, cells in parser.rows:
        district_match = re.search(r"\d+", cells[0][0])
        district = int(district_match[0]) if district_match else 0
        key = (state_name, district)
        if key in website_rows:
            raise ValueError(f"Duplicate House directory seat: {key}")
        website_rows[key] = cells
    committee_names = {
        c.get("comcode"): " ".join(c.findtext("committee-fullname", "").split())
        for c in root.findall("./committees/committee")
    }
    source_bios = biographies(bio_text) if bio_text else {}
    old_file = ROOT / "data/house-members.json"
    old_members = {m["id"]: m for m in json.loads(old_file.read_text())["members"]} if old_file.exists() else {}
    members, vacancies = [], []
    for seat in root.findall("./members/member"):
        info = seat.find("member-info")
        state = info.find("state").get("postal-code")
        state_name = info.findtext("state/state-fullname")
        district = int(seat.findtext("statedistrict")[2:])
        member_id = info.findtext("bioguideID")
        if not member_id:
            vacancies.append({"state": state, "district": district})
            continue
        name = info.findtext("official-name")
        row = website_rows.get((state_name, district))
        expected_names = {
            normalize(info.findtext("namelist")),
            normalize(" ".join(info.findtext(k, "") or "" for k in ["lastname", "firstname", "middlename", "suffix"])),
        }
        if not row or normalize(row[1][0]) not in expected_names:
            raise ValueError(f"House/Clerk identity mismatch for {member_id}: {name}")
        website = row[1][1]
        parsed_website = urlsplit(website)
        if parsed_website.scheme not in {"http", "https"} or not (parsed_website.hostname or "").endswith(".house.gov"):
            raise ValueError(f"Unexpected official website for {name}: {website}")
        if website.startswith("http://"):
            secure_website = "https://" + website[len("http://"):]
            with urlopen(Request(secure_website, method="HEAD"), timeout=30) as response:
                if response.status == 200:
                    website = secure_website
        voting = state not in NONVOTING
        role = {"en": "U.S. Representative", "zh": "联邦众议员"} if voting else (
            {"en": "Resident Commissioner", "zh": "驻众议院专员"} if state == "PR" else
            {"en": "Delegate", "zh": "众议院代表"})
        committees = []
        for assignment in seat.findall("./committee-assignments/committee"):
            code = assignment.get("comcode")
            if not code and not any(assignment.attrib.values()):
                continue
            if code not in committee_names:
                raise ValueError(f"Unresolved committee: {code}")
            committee = {"id": code, "name": committee_names[code]}
            if code in COMMITTEE_ZH:
                committee["nameZh"] = COMMITTEE_ZH[code]
            if assignment.get("leadership"):
                committee["role"] = assignment.get("leadership")
            committees.append(committee)
        party = info.findtext("party")
        if party not in {"D", "R", "I"}:
            raise ValueError(f"Unknown party: {party}")
        affiliation_en = {"D": "Democratic", "R": "Republican", "I": "independent"}[party]
        affiliation_zh = {"D": "民主党", "R": "共和党", "I": "无党籍"}[party]
        if voting:
            constituency_en = f"{state_name}'s district {district}" if district else f"{state_name}'s at-large district"
            constituency_zh = f"{STATE_ZH[state]}州第{district}选区" if district else f"{STATE_ZH[state]}州全州选区"
            summary_en = f"{name} is the {affiliation_en} U.S. representative for {constituency_en}."
            summary_zh = f"{name} 是代表{constituency_zh}的{affiliation_zh}联邦众议员。"
        else:
            summary_en = f"{name} represents {state_name} as a {affiliation_en} {role['en'].lower()}. This office does not carry a vote when the full House meets as the House of Representatives."
            summary_zh = f"{name} 是代表{STATE_ZH[state]}的{affiliation_zh}{role['zh']}；众议院以全院身份开会时，该职位不享有表决权。"
        if committees:
            summary_en += " Listed committee assignments include " + "; ".join(c["name"] for c in committees) + "."
            summary_zh += "官方列明的委员会分工包括" + "、".join(c.get("nameZh", c["name"]) for c in committees) + "。"
        member = {
            "id": member_id, "name": name,
            "first_name": info.findtext("firstname"), "last_name": info.findtext("lastname"),
            "state": state, "stateName": {"en": state_name, "zh": STATE_ZH[state]},
            "district": district, "party": party, "voting": voting, "role": role,
            "website": website, "bioguideUrl": f"https://bioguide.congress.gov/search/bio/{member_id}",
            "committees": committees, "summary": {"en": summary_en, "zh": summary_zh},
            "biographyVerified": False,
        }
        bio = source_bios.get(normalize(name))
        if bio:
            member.update(bio=bio, biographySource=directory_url,
                          biographyEdition=directory_edition, biographyVerified=True)
        elif not bio_text:
            old = old_members.get(member_id, {})
            if normalize(old.get("name", "")) == normalize(name) and old.get("state") == state and old.get("biographyVerified"):
                for field in ("bio", "biographySource", "biographyEdition", "biographyVerified"):
                    if field in old:
                        member[field] = old[field]
        members.append(member)
    members.sort(key=lambda m: (m["state"], m["district"]))
    vacancies.sort(key=lambda v: (v["state"], v["district"]))
    if len({m["id"] for m in members}) != len(members):
        raise ValueError("Duplicate Bioguide ID")
    seats = [(m["state"], m["district"]) for m in members + vacancies]
    if len(set(seats)) != len(seats):
        raise ValueError("Duplicate occupied/vacant seat")
    occupied_voting = sum(m["voting"] for m in members)
    if occupied_voting + len(vacancies) != 435 or sum(not m["voting"] for m in members) != 6:
        raise ValueError("Unexpected apportionment: review statutory seats, vacancies, and delegates")
    verified = sum(m["biographyVerified"] for m in members)
    return {
        "retrieved": retrieved, "sourceUrl": CLERK_URL, "sourceTitle": "Office of the Clerk — House Member Data",
        "members": members, "vacancies": vacancies,
        "meta": {
            "congress": int(root.findtext("./title-info/congress-num")),
            "session": int(root.findtext("./title-info/session")),
            "sourcePublished": root.get("publish-date"),
            "occupied": len(members), "occupiedVoting": occupied_voting,
            "nonvoting": sum(not m["voting"] for m in members), "vacantVoting": len(vacancies),
            "statutoryVotingSeats": 435, "partyCounts": dict(sorted(Counter(m["party"] for m in members).items())),
            "votingPartyCounts": dict(sorted(Counter(m["party"] for m in members if m["voting"]).items())),
            "biographiesVerified": verified, "briefProfilesOnly": len(members) - verified,
            "briefProfileIds": [m["id"] for m in members if not m["biographyVerified"]],
            "sources": [
                {"url": CLERK_URL, "title": "House Clerk Member Data", "retrieved": retrieved,
                 "published": root.get("publish-date"), "sha256": hashlib.sha256(xml_bytes).hexdigest()},
                {"url": HOUSE_URL, "title": "House of Representatives official directory", "retrieved": retrieved,
                 "sha256": hashlib.sha256(html_bytes).hexdigest()},
                {"url": EXPLAINED_URL, "title": "The House Explained — voting members, delegates, and resident commissioner", "retrieved": retrieved},
                {"url": directory_url, "title": "Official Congressional Directory", "edition": directory_edition,
                 "retrieved": retrieved, "usedFor": "Historical biography text, exact normalized full-name matching"},
            ],
            "notes": {
                "en": "The 435 figure counts statutory voting seats, not occupied members. Five delegates and Puerto Rico's resident commissioner are additional nonvoting offices. Vacancies are separate records; predecessor names are never substituted. Current identities, party labels and committee roles come from the Clerk snapshot. A committee assignment is a responsibility, not evidence of a policy position. Biographies are historical excerpts from the dated Congressional Directory, matched by exact normalized full name; biographyVerified means the identity match was checked, not that every biographical claim was independently audited. Text extraction may retain typographical artifacts. Members absent from that edition receive factual current-role profiles and official links. Chinese role and committee names are editorial translations.",
                "zh": "435指法定有表决权席位数，不等于在任人数。另有5位代表及波多黎各驻众议院专员，其职位不享有全院表决权。空缺单列，绝不以先前任职者填补。在任身份、党籍及委员会分工以众议院书记官快照为准。委员会职责不代表政策立场。履历节选自注明版本日期的官方《国会名录》，通过标准化全名精确匹配；biographyVerified表示身份匹配已核对，并不意味着每项履历事实均经独立审计。文本提取可能保留排版瑕疵。未能匹配该版本的成员仅提供当前职务简介及官方链接。中文职务与委员会名称为编辑翻译。",
            },
        },
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "data/candidate/house-members.json")
    parser.add_argument("--retrieved", default=date.today().isoformat())
    parser.add_argument("--clerk-xml", type=Path)
    parser.add_argument("--house-html", type=Path)
    parser.add_argument("--directory-text", type=Path)
    parser.add_argument("--directory-url", default=DIRECTORY_URL)
    parser.add_argument("--directory-edition", default="2026-02-20")
    args = parser.parse_args()
    date.fromisoformat(args.retrieved)
    snapshot = build(fetch(CLERK_URL, args.clerk_xml), fetch(HOUSE_URL, args.house_html), args.retrieved,
                     args.directory_text.read_text() if args.directory_text else None,
                     args.directory_url, args.directory_edition)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"output": str(args.output), **{k: snapshot["meta"][k] for k in
                     ["occupied", "occupiedVoting", "nonvoting", "vacantVoting", "biographiesVerified", "briefProfilesOnly"]}}))


if __name__ == "__main__":
    main()
