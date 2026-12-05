#!/usr/bin/env python3
"""Validate or restore the reviewed photograph collection, without editing images.

    python3 scripts/refresh-media.py --check
    python3 scripts/refresh-media.py --download

The checked-in data/media.json and data/cabinet-portraits.json contain the source/credit/license registries. Downloads
restore missing local files from its reviewed image URLs; --force also replaces
existing files. This script does not discover photos, infer identities, change
licenses, or claim that a reference photograph was taken at a hearing. Review
source pages and update the registry explicitly when curating new photographs.
"""

import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
MEDIA = PUBLIC / "media"


def asset_path(asset):
    path = (PUBLIC / asset["path"]).resolve()
    if not path.is_relative_to(MEDIA.resolve()) or path.suffix.lower() != ".jpg":
        raise ValueError(f"Unexpected media path: {asset['path']}")
    return path


def validate_registry(registry):
    assets = registry["assets"]
    required = {"id", "path", "kind", "name", "alt", "caption", "sourceUrl", "imageUrl",
                "credit", "license", "licenseUrl", "reviewedAt"}
    for asset in assets:
        if not required.issubset(asset):
            raise ValueError(f"Incomplete asset: {asset.get('id')}")
        asset_path(asset)
        for key in ("sourceUrl", "imageUrl", "licenseUrl"):
            if urlsplit(asset[key]).scheme != "https":
                raise ValueError(f"Non-HTTPS {key}: {asset['id']}")
        if asset["kind"] == "portrait" and not asset.get("personId"):
            raise ValueError(f"Portrait has no identity: {asset['id']}")
        if asset["kind"] == "place" and asset.get("placeKey") not in {"congress", "executive", "court"}:
            raise ValueError(f"Unknown place: {asset['id']}")
        for field in ("alt", "caption"):
            if not all(asset[field].get(language) for language in ("en", "zh")):
                raise ValueError(f"Missing translation: {asset['id']} {field}")
    for field in ("id", "path", "personId", "placeKey"):
        values = [a[field] for a in assets if field in a]
        if len(set(values)) != len(values):
            raise ValueError(f"Duplicate {field}")
    house = {m["id"]: m["name"] for m in json.loads((ROOT / "data/house-members.json").read_text())["members"]}
    for asset in assets:
        if asset["path"].startswith("media/house/"):
            if house.get(asset["personId"]) != asset["name"]:
                raise ValueError(f"House identity changed; review portrait: {asset['id']}")
            if not asset["path"].endswith(f"/{asset['personId']}.jpg"):
                raise ValueError(f"Bioguide filename mismatch: {asset['id']}")
    departments = {d["id"]: d for d in json.loads((ROOT / "data/government.json").read_text())["departments"]}
    for asset in assets:
        if asset.get("departmentId"):
            department = departments.get(asset["departmentId"])
            if not department or department["leaderName"] != asset["name"] or asset["personId"] != "cabinet-" + department["id"]:
                raise ValueError(f"Department leader changed; review portrait: {asset['id']}")


def validate_image(path):
    content = path.read_bytes()
    if not content.startswith(b"\xff\xd8") or not content.endswith(b"\xff\xd9"):
        raise ValueError(f"Not a complete JPEG: {path}")
    return len(content)


def download(asset, force=False):
    path = asset_path(asset)
    if path.exists() and not force:
        return
    request = Request(asset["imageUrl"], headers={"User-Agent": "USPoliticsGuide/1.0 (licensed image restoration)"})
    with urlopen(request, timeout=45) as response:
        content = response.read()
        if not response.headers.get("Content-Type", "").startswith("image/"):
            raise ValueError(f"Image URL returned another content type: {asset['id']}")
    if not content.startswith(b"\xff\xd8") or not content.endswith(b"\xff\xd9"):
        raise ValueError(f"Image URL returned an incomplete JPEG: {asset['id']}")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(content)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true", help="Validate the registry and local JPEGs (default)")
    mode.add_argument("--download", action="store_true", help="Restore missing reviewed photographs")
    parser.add_argument("--force", action="store_true", help="With --download, replace existing photographs too")
    args = parser.parse_args()
    if args.force and not args.download:
        parser.error("--force requires --download")
    registries = [json.loads((ROOT / "data" / name).read_text()) for name in ("media.json", "cabinet-portraits.json")]
    registry = {"assets": [a for r in registries for a in r["assets"]],
                "missing": [a for r in registries for a in r["missing"]]}
    validate_registry(registry)
    if args.download:
        with ThreadPoolExecutor(max_workers=3) as pool:
            list(pool.map(lambda asset: download(asset, args.force), registry["assets"]))
    size = sum(validate_image(asset_path(asset)) for asset in registry["assets"])
    print(json.dumps({
        "assets": len(registry["assets"]), "bytes": size,
        "kinds": dict(Counter(a["kind"] for a in registry["assets"])),
        "missingPhotosDocumented": len(registry["missing"]),
    }))


if __name__ == "__main__":
    main()
