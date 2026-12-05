# U.S. state map source and reproduction notes

Reviewed **December 4, 2026**. The asset is `data/us-map.json`; the dependency-free build conversion is `scripts/refresh-us-map.mjs`.

## Source and reuse

The map uses **us-atlas 3.0.1**, published by the official [topojson/us-atlas project](https://github.com/topojson/us-atlas). Its [documentation](https://github.com/topojson/us-atlas/blob/d6968f52f5418bc71afc64e034cbfdba8d898de4/README.md) identifies the source as 2017 Census cartographic boundaries and gives an Albers USA projection with Alaska and Hawaii insets. The [pinned generation script](https://github.com/topojson/us-atlas/blob/d6968f52f5418bc71afc64e034cbfdba8d898de4/prepublish) identifies the original [Census state boundary ZIP](https://www2.census.gov/geo/tiger/GENZ2017/shp/cb_2017_us_state_5m.zip), at 1:5,000,000 scale.

Use is permitted under the project's [ISC license at the pinned commit](https://raw.githubusercontent.com/topojson/us-atlas/d6968f52f5418bc71afc64e034cbfdba8d898de4/LICENSE), which allows use, modification and redistribution, including commercial use, while retaining its copyright and permission notice. The full upstream license is retained below and in `source.licenseText` inside the JSON. Preserve that notice when distributing the derived paths; the site owner can also incorporate it into the site's existing notices. The credit is **U.S. Census Bureau; us-atlas / Copyright 2013–2019 Michael Bostock**. No endorsement is implied.

State names, FIPS identifiers and USPS abbreviations are matched to the Census Bureau's [state code table](https://www2.census.gov/geo/docs/reference/state.txt), linked from its [ANSI state codes reference](https://www.census.gov/library/reference/code-lists/ansi/ansi-codes-for-states.html). The converter rejects a name mismatch between that table and the topology.

## Immutable source pins

| Item | Pin |
| --- | --- |
| npm package | `us-atlas@3.0.1` |
| npm metadata | `https://registry.npmjs.org/us-atlas/3.0.1` |
| Published package `gitHead` | `d6968f52f5418bc71afc64e034cbfdba8d898de4` |
| TopoJSON URL | `https://cdn.jsdelivr.net/npm/us-atlas@3.0.1/states-albers-10m.json` |
| TopoJSON SHA-256 | `6e7bb086a3c791490361968a3094f377f7726c5d0c4900fec03cc42db2305a3d` |
| TopoJSON byte length | `82031` |
| Published npm tarball SHA-1 | `367d64e4b31d3f945827710f1a43813c38e17d6b` |
| Census state-code table SHA-256 | `bea4e03f71a1fa0045ae732aabad11fa541e5932b071c2369bb0d325e8cba5a0` |
| Upstream license SHA-256 | `8048290dfdb6e83fbed17e8985c8cfc4ce9da9b842642f3d3e497280790cfa31` |
| Initial derived JSON SHA-256 | `7744cada64d2bb1728c3c14bafbeadf9565159e13aa9533985cb034295142c6e` |

The [published npm tarball](https://registry.npmjs.org/us-atlas/-/us-atlas-3.0.1.tgz) was downloaded in memory. Its recorded SHA-1 matched npm metadata, and its enclosed `states-albers-10m.json` had the same SHA-256 as the jsDelivr download. Thus the CDN bytes were checked against the actual published package. The converter independently enforces SHA-256 for every input it downloads and stops if any input changes.

## Rendering contract

```text
{
  reviewedAt,
  viewBox: "-65 0 1040 615",
  projection,
  source,
  rendering: { fillRule: "evenodd", ... },
  states: [{ code, fips, name, d, label: { x, y } }]
}
```

- Exactly **50 states** are included. `code` is the USPS abbreviation; `fips` retains its two-character leading-zero form. Entries are sorted by USPS code.
- Each `d` is a reusable SVG path in common projected pixel coordinates. Render with `fill-rule="evenodd"` to preserve polygon holes. No browser projection, TopoJSON decoding, D3 dependency or network request is required.
- The source projection is `geoAlbersUsa().scale(1300).translate([487.5, 305])`, originally intended for a 975×610 viewport. Actual data bounds are approximately `[-57.665, 12.976, 957.524, 606.569]`; western Alaskan islands extend left of the nominal viewport. The delivered viewBox retains this full extent without changing source coordinates.
- The converter joins delta-decoded TopoJSON arcs, reverses negative arc references, preserves all state polygons, and serializes SVG coordinates to three decimal places. Tiny rings collapsed by upstream quantization are retained using the same minimum-ring-length convention described in the official [TopoJSON client](https://github.com/topojson/topojson-client/blob/master/src/feature.js).
- Labels are deterministic interior points chosen by approximate boundary-clearance sampling within each state's largest projected land polygon. They are **not capitals or geographic centroids**. Alaska's label is inside its main landmass; Hawaii's is inside its largest island; Michigan's is inside its lower peninsula. Every rounded label is checked to be inside that polygon and outside any holes.
- Small states still need accessible text shortcuts or external labels. Label coordinates do not guarantee that an entire text label fits inside a small state.
- DC is excluded from the upstream 51-shape state collection. Territories are not included in this projected collection. The application handles them through explicit separate controls.
- These are generalized **state boundaries from the 2017 source edition**, not congressional districts, current electoral boundaries, parcel boundaries or a precise surveying product. No district shapes were inferred.

## Reproduction and checks

From the repository root with Node 18 or newer:

```sh
node scripts/refresh-us-map.mjs 2026-12-04
```

The script writes only `data/us-map.json`. It needs no npm install and does not write downloaded source files. The date is explicit so a rerun remains reproducible. To change a source/version, first review the new source and license, then deliberately update the pins; a changed download must not be accepted silently.

Validation performed:

- Input hashes verified, including independent comparison with the published package.
- Exactly 50 distinct state codes and FIPS identifiers, with matching official names.
- Every output coordinate is finite and inside the common viewBox.
- Every label is strictly inside the largest land polygon after rounding.
- The generated map was visually rendered and inspected, including Alaska/Hawaii insets, Michigan, coastal states, New England and the full western Alaskan island extent.
- Initial output: **153,530 bytes**, including complete provenance and license text.

## Upstream ISC license

```text
Copyright 2013-2019 Michael Bostock

Permission to use, copy, modify, and/or distribute this software for any purpose
with or without fee is hereby granted, provided that the above copyright notice
and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS
OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
THIS SOFTWARE.
```
