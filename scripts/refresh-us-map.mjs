#!/usr/bin/env node
// One-time build conversion. The website needs neither TopoJSON nor D3 at runtime.
import {createHash} from 'node:crypto';
import {writeFile} from 'node:fs/promises';

const reviewedAt = process.argv[2];
if (!/^\d{4}-\d{2}-\d{2}$/.test(reviewedAt ?? '') || Number.isNaN(Date.parse(reviewedAt))) {
  throw new Error('Usage: node scripts/refresh-us-map.mjs YYYY-MM-DD');
}

const version = '3.0.1';
const commit = 'd6968f52f5418bc71afc64e034cbfdba8d898de4';
const dataUrl = `https://cdn.jsdelivr.net/npm/us-atlas@${version}/states-albers-10m.json`;
const dataSha256 = '6e7bb086a3c791490361968a3094f377f7726c5d0c4900fec03cc42db2305a3d';
const codesUrl = 'https://www2.census.gov/geo/docs/reference/state.txt';
const codesSha256 = 'bea4e03f71a1fa0045ae732aabad11fa541e5932b071c2369bb0d325e8cba5a0';
const licenseUrl = `https://raw.githubusercontent.com/topojson/us-atlas/${commit}/LICENSE`;
const licenseSha256 = '8048290dfdb6e83fbed17e8985c8cfc4ce9da9b842642f3d3e497280790cfa31';

async function fetchPinned(url, expectedHash) {
  const response = await fetch(url, {signal: AbortSignal.timeout(30_000)});
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const actualHash = createHash('sha256').update(bytes).digest('hex');
  if (actualHash !== expectedHash) {
    throw new Error(`SHA-256 mismatch for ${url}: ${actualHash}; review upstream before changing the pin`);
  }
  return bytes.toString('utf8');
}

const [dataText, codesText, licenseText] = await Promise.all([
  fetchPinned(dataUrl, dataSha256),
  fetchPinned(codesUrl, codesSha256),
  fetchPinned(licenseUrl, licenseSha256)
]);
const topology = JSON.parse(dataText);
if (topology.type !== 'Topology' || !topology.transform || !topology.objects.states) {
  throw new Error('Expected the pinned preprojected states TopoJSON');
}
const codeRows = new Map(codesText.trim().split(/\r?\n/).slice(1).map(row => {
  const [fips, code, name] = row.split('|');
  return [fips, {fips, code, name}];
}));

// Quantized TopoJSON stores each arc as delta-encoded integer coordinates.
const {scale, translate} = topology.transform;
const decodedArcs = topology.arcs.map(arc => {
  let x = 0;
  let y = 0;
  return arc.map(point => {
    x += point[0];
    y += point[1];
    return [x * scale[0] + translate[0], y * scale[1] + translate[1]];
  });
});

function decodeRing(arcIds) {
  const ring = [];
  for (const id of arcIds) {
    // A negative arc index refers to the bitwise-complement index, reversed.
    const points = id < 0 ? decodedArcs[~id].slice().reverse() : decodedArcs[id];
    if (ring.length) {
      const last = ring[ring.length - 1];
      if (Math.hypot(last[0] - points[0][0], last[1] - points[0][1]) > 1e-8) {
        throw new Error('Disconnected TopoJSON arc');
      }
      ring.push(...points.slice(1));
    } else {
      ring.push(...points);
    }
  }
  if (ring.length < 2) throw new Error('Invalid polygon ring');
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) ring.push([...first]);
  // Quantization can collapse a tiny island to a degenerate ring. Match the
  // TopoJSON client convention of repeating the first point to retain it.
  while (ring.length < 4) ring.push([...first]);
  return ring;
}

function polygonArea(ring) {
  let doubledArea = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    doubledArea += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  }
  return Math.abs(doubledArea) / 2;
}

function insideRing(point, ring) {
  let inside = false;
  const [x, y] = point;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function insidePolygon(point, polygon) {
  return insideRing(point, polygon[0]) && !polygon.slice(1).some(ring => insideRing(point, ring));
}

function segmentDistanceSquared(point, start, end) {
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared ? Math.max(0, Math.min(1, ((point[0] - start[0]) * dx + (point[1] - start[1]) * dy) / lengthSquared)) : 0;
  const x = start[0] + t * dx;
  const y = start[1] + t * dy;
  return (point[0] - x) ** 2 + (point[1] - y) ** 2;
}

function clearance(point, polygon) {
  if (!insidePolygon(point, polygon)) return -1;
  let nearestSquared = Infinity;
  for (const ring of polygon) {
    for (let i = 0; i < ring.length - 1; i++) {
      nearestSquared = Math.min(nearestSquared, segmentDistanceSquared(point, ring[i], ring[i + 1]));
    }
  }
  return Math.sqrt(nearestSquared);
}

// Find a useful interior label in the largest land polygon, rather than a
// centroid that might land in water between islands. This is deterministic
// coarse-to-fine sampling; it does not claim an exact geometric optimum.
function interiorLabel(polygons) {
  const polygon = [...polygons].sort((a, b) => {
    const area = rings => polygonArea(rings[0]) - rings.slice(1).reduce((sum, ring) => sum + polygonArea(ring), 0);
    return area(b) - area(a);
  })[0];
  const xs = polygon[0].map(point => point[0]);
  const ys = polygon[0].map(point => point[1]);
  const bounds = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  let best = null;
  let bestDistance = -1;
  const consider = point => {
    const distance = clearance(point, polygon);
    if (distance > bestDistance) {
      best = point;
      bestDistance = distance;
    }
  };
  const grid = 24;
  let dx = (bounds[2] - bounds[0]) / grid;
  let dy = (bounds[3] - bounds[1]) / grid;
  for (let x = 0; x < grid; x++) {
    for (let y = 0; y < grid; y++) {
      consider([bounds[0] + (x + 0.5) * dx, bounds[1] + (y + 0.5) * dy]);
    }
  }
  if (!best) throw new Error('Could not locate a label inside the largest polygon');
  for (let pass = 0; pass < 5; pass++) {
    const center = [...best];
    for (let x = -3; x <= 3; x++) {
      for (let y = -3; y <= 3; y++) consider([center[0] + x * dx / 3, center[1] + y * dy / 3]);
    }
    dx /= 3;
    dy /= 3;
  }
  const rounded = best.map(value => Number(value.toFixed(3)));
  if (!insidePolygon(rounded, polygon) || clearance(rounded, polygon) <= 0) {
    throw new Error('Rounded label falls outside its largest polygon');
  }
  return {x: rounded[0], y: rounded[1]};
}

const format = value => String(Number(value.toFixed(3)));
function svgPath(polygons) {
  return polygons.flatMap(polygon => polygon.map(ring => {
    const points = ring.slice(0, -1);
    return points.map((point, i) => `${i ? 'L' : 'M'}${format(point[0])},${format(point[1])}`).join('') + 'Z';
  })).join('');
}

const viewBox = [-65, 0, 1040, 615];
const states = topology.objects.states.geometries
  .filter(geometry => Number(geometry.id) < 60 && geometry.id !== '11')
  .map(geometry => {
    const identity = codeRows.get(geometry.id);
    if (!identity || identity.name !== geometry.properties.name) throw new Error(`State identity mismatch: ${geometry.id}`);
    const arcs = geometry.type === 'Polygon' ? [geometry.arcs] : geometry.type === 'MultiPolygon' ? geometry.arcs : null;
    if (!arcs) throw new Error(`Unexpected geometry type: ${geometry.type}`);
    const polygons = arcs.map(polygon => polygon.map(decodeRing));
    for (const polygon of polygons) {
      for (const ring of polygon) {
        for (const [x, y] of ring) {
          if (!Number.isFinite(x) || !Number.isFinite(y) || x < viewBox[0] || x > viewBox[0] + viewBox[2] || y < viewBox[1] || y > viewBox[1] + viewBox[3]) {
            throw new Error(`Coordinate outside viewBox for ${identity.code}`);
          }
        }
      }
    }
    return {...identity, d: svgPath(polygons), label: interiorLabel(polygons)};
  })
  .sort((a, b) => a.code.localeCompare(b.code, 'en'));
if (states.length !== 50 || new Set(states.map(state => state.code)).size !== 50 || new Set(states.map(state => state.fips)).size !== 50) {
  throw new Error('Expected exactly 50 unique U.S. states');
}

const output = {
  reviewedAt,
  viewBox: viewBox.join(' '),
  projection: {name: 'Albers USA',scale: 1300,translate: [487.5, 305],sourceViewBox: '0 0 975 610',insets: ['Alaska', 'Hawaii']},
  source: {
    projectUrl: 'https://github.com/topojson/us-atlas',
    dataUrl,
    version,
    commit,
    sha256: dataSha256,
    packageMetadataUrl: `https://registry.npmjs.org/us-atlas/${version}`,
    packageTarballUrl: `https://registry.npmjs.org/us-atlas/-/us-atlas-${version}.tgz`,
    packageTarballSha1: '367d64e4b31d3f945827710f1a43813c38e17d6b',
    originalDataUrl: 'https://www2.census.gov/geo/tiger/GENZ2017/shp/cb_2017_us_state_5m.zip',
    originalDataEdition: '2017 Census cartographic state boundaries, 1:5,000,000',
    generationScriptUrl: `https://github.com/topojson/us-atlas/blob/${commit}/prepublish`,
    codesUrl,
    codesSha256,
    license: 'ISC',
    licenseUrl,
    licenseSha256,
    licenseText: licenseText.trim(),
    credit: 'U.S. Census Bureau; us-atlas / Copyright 2013–2019 Michael Bostock',
    scope: '50 states only; DC and territories are separate UI controls. These are state boundaries, not congressional district boundaries.'
  },
  rendering: {
    fillRule: 'evenodd',
    coordinatePrecision: 3,
    labelMethod: 'Approximate interior point maximizing boundary clearance in the largest projected land polygon; not a state capital or geographic centroid.',
    extentNote: 'Viewport extends left of the upstream 975×610 frame to retain Alaska’s western islands; source coordinates are unchanged.'
  },
  states
};
const outputUrl = new URL('../data/us-map.json', import.meta.url);
const json = JSON.stringify(output, null, 2) + '\n';
await writeFile(outputUrl, json);
console.log(JSON.stringify({states: states.length,bytes: Buffer.byteLength(json),viewBox: output.viewBox,sourceSha256: dataSha256,outputSha256: createHash('sha256').update(json).digest('hex')}));
