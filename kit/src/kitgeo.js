// KIT GEOMETRY — the low-poly building blocks every piece is made from.
// All pieces share one texture pack. Texture coordinates are in metres (each material knows how
// many metres one copy of its texture covers), so stone size is the same on every piece and
// pieces line up when they are placed side by side.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const D2R = Math.PI / 180;
// metres covered by one copy of each texture (u, v)
export const TILE = {
  stone: [6.0, 3.0], stoneIn: [6.0, 3.0], dressed: [3.0, 1.5], flag: [3.0, 3.0], rubble: [2.0, 2.0],
  wood: [2.0, 2.0], beam: [2.0, 2.0], iron: [1.0, 1.0], ground: [4.0, 4.0], thatch: [2.0, 2.0], foliage: [3.0, 3.0], needles: [2.0, 2.0], bark: [2.5, 4.0], leaves: [1, 1], canopy: [3.0, 3.0], blossom: [1, 1], vine: [1, 2], glowWitch: [1, 1], glowBrew: [1, 1], glowMush: [1, 1], ivy: [1, 1], banner: [1, 1], gold: [1, 1], glow: [1, 1], enamel: [1, 1],
};

// cheap per-vertex variation so no two walls look alike: tint drift, moss low down and on tops, damp at the foot
function hash3(x, y, z) { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const f = (t) => t * t * (3 - 2 * t); let v = 0;
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++)
    v += hash3(xi + a, yi + b, zi + c) * (a ? f(xf) : 1 - f(xf)) * (b ? f(yf) : 1 - f(yf)) * (c ? f(zf) : 1 - f(zf));
  return v;
}
export function variation(p, n, mat, seed = 0) {
  if (['ivy', 'banner', 'glow', 'gold', 'enamel', 'iron', 'glowWitch', 'glowBrew', 'glowMush'].includes(mat)) return [1, 1, 1];
  const t = 0.86 + 0.24 * vnoise(p.x * 0.35 + seed, p.y * 0.35, p.z * 0.35);
  const lift = 0.86 + 0.22 * Math.min(1, Math.max(0, p.y / 14));   // walls lighten with height, like his paintings
  let c = [t * lift, t * lift * (0.97 + 0.05 * vnoise(p.x * 0.2, p.y * 0.2 + 7, p.z * 0.2)), t * lift];
  if (mat === 'stone' || mat === 'dressed' || mat === 'rubble' || mat === 'stoneIn') {
    const low = Math.max(0, 1 - p.y / 1.4) * (0.55 + 0.45 * vnoise(p.x * 0.9, 3, p.z * 0.9));
    const up = Math.max(0, n.y) * 0.8 * (vnoise(p.x * 1.3, p.y, p.z * 1.3) > 0.45 ? 1 : 0.3);
    const moss = Math.min(1, low * 0.9 + up);
    c = [c[0] * (1 - moss * 0.45) + 0.36 * moss * 0.45, c[1] * (1 - moss * 0.45) + 0.42 * moss * 0.45, c[2] * (1 - moss * 0.45) + 0.18 * moss * 0.45];
    if (p.y < 0.5) c = c.map((v) => v * (0.8 + 0.4 * p.y));
  }
  return c;
}

export class Kit {
  constructor(name) { this.name = name; this.parts = {}; this.snaps = []; this.cyl = null; }
  // add a geometry (any space) through a matrix into material `mat`; uv mode: 'box' (default) or {cyl:[cx,cz,r]}
  add(mat, geo, matrix = null, uvMode = 'box') {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (matrix) g.applyMatrix4(matrix);
    g.deleteAttribute('uv'); g.deleteAttribute('normal');
    g.computeVertexNormals();
    worldUV(g, TILE[mat] || [1, 1], uvMode);
    (this.parts[mat] || (this.parts[mat] = [])).push(g);
    return g;
  }
  // a quad with its own texture coordinates (cards: ivy, banner)
  card(mat, corners, uvs) {
    const g = new THREE.BufferGeometry();
    const P = [corners[0], corners[1], corners[2], corners[0], corners[2], corners[3]].flat();
    const U = [uvs[0], uvs[1], uvs[2], uvs[0], uvs[2], uvs[3]].flat();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.computeVertexNormals();
    (this.parts[mat] || (this.parts[mat] = [])).push(g);
  }
  addRaw(mat, g) { if (!g.attributes.normal) g.computeVertexNormals(); if (!g.attributes.uv) worldUV(g, TILE[mat] || [1, 1], 'box'); (this.parts[mat] || (this.parts[mat] = [])).push(g); }
  finish(seed = 0) {
    const out = {};
    let tris = 0;
    for (const [mat, gs] of Object.entries(this.parts)) {
      const clean = gs.map((g) => { const h = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) h.setAttribute(k, g.attributes[k]); return h; });
      const m = mergeGeometries(clean);
      // per-vertex variation colours
      const pos = m.attributes.position, nrm = m.attributes.normal, col = new Float32Array(pos.count * 3);
      const p = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) { p.fromBufferAttribute(pos, i); n.fromBufferAttribute(nrm, i); const c = variation(p, n, mat, seed); col.set(c, i * 3); }
      m.setAttribute('color', new THREE.BufferAttribute(col, 3));
      m.computeBoundingBox(); m.computeBoundingSphere();
      out[mat] = m; tris += pos.count / 3;
    }
    return { name: this.name, meshes: out, tris: Math.round(tris), snaps: this.snaps };
  }
}

// texture coordinates in metres: each triangle projected along its main axis; towers use their own curve
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3();
export function worldUV(g, tile, mode) {
  const pos = g.attributes.position, uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i += 3) {
    _a.fromBufferAttribute(pos, i); _b.fromBufferAttribute(pos, i + 1); _c.fromBufferAttribute(pos, i + 2);
    _n.subVectors(_b, _a).cross(new THREE.Vector3().subVectors(_c, _a)).normalize();
    const ax = Math.abs(_n.x), ay = Math.abs(_n.y), az = Math.abs(_n.z);
    for (let k = 0; k < 3; k++) {
      const v = k === 0 ? _a : k === 1 ? _b : _c;
      let u, w;
      if (mode && mode.cyl && ay < 0.7) {
        const [cx, cz, r] = mode.cyl; let th = Math.atan2(v.x - cx, v.z - cz);
        // keep one triangle on one side of the seam
        const th0 = Math.atan2(_a.x - cx, _a.z - cz); if (th - th0 > Math.PI) th -= 2 * Math.PI; if (th0 - th > Math.PI) th += 2 * Math.PI;
        u = th * r; w = v.y;
      } else if (ay >= ax && ay >= az) { u = v.x; w = v.z; }
      else if (ax >= az) { u = v.z * Math.sign(_n.x || 1) * -1; w = v.y; }
      else { u = v.x * Math.sign(_n.z || 1); w = v.y; }
      uv[(i + k) * 2] = u / tile[0]; uv[(i + k) * 2 + 1] = w / tile[1];
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

// ---- shapes ----------------------------------------------------------------------------------
// pointed (equilateral) arch outline, for holes: width w, sill y0, spring
export function pointedPts(cx, w, y0, spring, seg = 8) {
  const h = w / 2, pts = [[cx - h, y0], [cx + h, y0], [cx + h, spring]];
  for (let i = 1; i < seg; i++) { const a = Math.PI / 3 * i / seg; pts.push([cx - h + w * Math.cos(a), spring + w * Math.sin(a)]); }
  pts.push([cx, spring + w * Math.sin(Math.PI / 3)]);
  for (let i = seg - 1; i >= 1; i--) { const a = Math.PI / 3 * i / seg; pts.push([cx + h - w * Math.cos(a), spring + w * Math.sin(a)]); }
  pts.push([cx - h, spring]);
  return pts;
}
export function roundPts(cx, w, y0, spring, seg = 10) {
  const h = w / 2, pts = [[cx - h, y0], [cx + h, y0], [cx + h, spring]];
  for (let i = 1; i < seg; i++) { const a = Math.PI * i / seg; pts.push([cx + h * Math.cos(a), spring + h * Math.sin(a)]); }
  pts.push([cx - h, spring]); return pts;
}
export function rectPts(cx, w, y0, y1) { return [[cx - w / 2, y0], [cx + w / 2, y0], [cx + w / 2, y1], [cx - w / 2, y1]]; }

// A straight wall slab in its own frame: u along the wall (0..len), y up, thickness across (−t/2..t/2, +t/2 = outside).
// top: function u → height (stepped for ruins) or a number; holes: list of outlines in (u, y).
// Returns geometries placed by `frame` (a Matrix4 that maps local x=u, y, z=across into the world).
export function wallSlab(K, frame, len, thick, top, holes = [], mats = {}) {
  const outM = mats.out || 'stone', inM = mats.in || 'stoneIn', sideM = mats.side || 'dressed', topM = mats.top || 'rubble';
  const shape = new THREE.Shape();
  const stepTop = typeof top === 'function';
  const base = mats.base || 0;
  // openings that reach the ground are notches in the outline, not holes
  const notches = holes.filter((h) => Math.min(...h.map((p) => p[1])) <= 0.02).sort((a, b) => a[0][0] - b[0][0]);
  holes = holes.filter((h) => !notches.includes(h));
  shape.moveTo(0, base);
  if (base > 0) notches.length = 0;
  for (const h of notches) { const arc = h.slice(2).reverse(); shape.lineTo(h[0][0], 0); for (const p of arc) shape.lineTo(p[0], p[1]); shape.lineTo(h[1][0], 0); }
  shape.lineTo(len, base);
  if (!stepTop) { shape.lineTo(len, top); shape.lineTo(0, top); }
  else {
    // stepped broken top in courses of 0.42 m, sampled every 0.5 m
    const n = Math.max(2, Math.round(len / 0.5)); const q = (h) => Math.max(0.42, Math.round(h / 0.42) * 0.42);
    let prev = q(top(len));
    shape.lineTo(len, prev);
    for (let i = n - 1; i >= 0; i--) { const u = len * i / n; const h = q(top(u + len / n / 2)); if (h !== prev) { shape.lineTo(u + len / n, prev); shape.lineTo(u + len / n, h); prev = h; } }
    shape.lineTo(0, prev);
  }
  shape.lineTo(0, base);
  for (const h of holes) { const p = new THREE.Path(); p.moveTo(h[0][0], h[0][1]); for (let i = 1; i < h.length; i++) p.lineTo(h[i][0], h[i][1]); p.lineTo(h[0][0], h[0][1]); shape.holes.push(p); }
  const ex = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 6 });
  ex.translate(0, 0, -thick / 2);
  const g = ex.toNonIndexed(); g.applyMatrix4(frame);
  // split triangles by where they face: outside / inside / everything else (tops, ends, reveals)
  const pos = g.attributes.position; const n = new THREE.Vector3(); const outN = new THREE.Vector3(0, 0, 1).transformDirection(frame);
  const buckets = { [outM]: [], [inM]: [], [sideM]: [], [topM]: [] };
  for (let i = 0; i < pos.count; i += 3) {
    _a.fromBufferAttribute(pos, i); _b.fromBufferAttribute(pos, i + 1); _c.fromBufferAttribute(pos, i + 2);
    n.subVectors(_b, _a).cross(new THREE.Vector3().subVectors(_c, _a)).normalize();
    const d = n.dot(outN);
    const m = d > 0.9 ? outM : d < -0.9 ? inM : n.y > 0.7 ? topM : sideM;
    buckets[m].push(_a.x, _a.y, _a.z, _b.x, _b.y, _b.z, _c.x, _c.y, _c.z);
  }
  for (const [m, arr] of Object.entries(buckets)) if (arr.length) { const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); K.add(m, h); }
}

// arch ring of dressed stone standing proud of a face: outline built from two offset pointed arcs
export function archRing(K, frame, cx, w, spring, ringW, depth, proud = 0.06, pointed = true) {
  const outer = pointed ? pointedPts(cx, w + 2 * ringW, spring - 0.001, spring) : roundPts(cx, w + 2 * ringW, spring - 0.001, spring);
  const inner = pointed ? pointedPts(cx, w, spring - 0.001, spring) : roundPts(cx, w, spring - 0.001, spring);
  // keep only the arched parts (drop the two bottom corners) and build a band between them
  const o = outer.slice(2), i = inner.slice(2);
  const sh = new THREE.Shape(); sh.moveTo(o[0][0], o[0][1]); for (const p of o.slice(1)) sh.lineTo(p[0], p[1]);
  for (const p of i.slice().reverse()) sh.lineTo(p[0], p[1]); sh.lineTo(o[0][0], o[0][1]);
  const g = new THREE.ExtrudeGeometry(sh, { depth: depth + proud, bevelEnabled: false });
  g.translate(0, 0, -depth);
  K.add('dressed', g, frame);
}
// a column: shaft, base, capital
export function column(K, m, r, h) {
  K.add('dressed', new THREE.CylinderGeometry(r, r * 1.04, h - 0.5, 10, 1), new THREE.Matrix4().makeTranslation(0, 0.28 + (h - 0.5) / 2, 0).premultiply(m));
  K.add('dressed', new THREE.CylinderGeometry(r * 1.6, r * 1.8, 0.28, 10, 1), new THREE.Matrix4().makeTranslation(0, 0.14, 0).premultiply(m));
  K.add('dressed', new THREE.CylinderGeometry(r * 1.9, r * 1.15, 0.22, 10, 1), new THREE.Matrix4().makeTranslation(0, h - 0.11, 0).premultiply(m));
}
export const M = (x, y, z, ry = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
