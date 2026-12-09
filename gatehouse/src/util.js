// Small shared helpers: seeded random, 3D noise, colour mixing and a mesh builder
// that collects many pieces into one geometry per material (like a materials takeoff:
// every piece is counted as it is added).
import * as THREE from 'three';

export function rng(seed) {
  let a = seed >>> 0;
  const r = () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (lo, hi) => lo + (hi - lo) * r();
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  r.sign = () => (r() < 0.5 ? -1 : 1);
  r.gauss = () => (r() + r() + r() - 1.5) / 1.5;
  return r;
}

// ---- value noise (3D), smooth and cheap ---------------------------------
const P = new Uint8Array(512);
{ const r = rng(1337); const p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a, b, t) => a + (b - a) * t;
function grad(h, x, y, z) {
  const u = h < 8 ? x : y, v = h < 4 ? y : (h === 12 || h === 14 ? x : z);
  return ((h & 1) ? -u : u) + ((h & 2) ? -v : v);
}
export function noise3(x, y, z) {
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255;
  x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
  const u = fade(x), v = fade(y), w = fade(z);
  const A = P[X] + Y, AA = P[A] + Z, AB = P[A + 1] + Z, B = P[X + 1] + Y, BA = P[B] + Z, BB = P[B + 1] + Z;
  return lerp(
    lerp(lerp(grad(P[AA] & 15, x, y, z), grad(P[BA] & 15, x - 1, y, z), u),
         lerp(grad(P[AB] & 15, x, y - 1, z), grad(P[BB] & 15, x - 1, y - 1, z), u), v),
    lerp(lerp(grad(P[AA + 1] & 15, x, y, z - 1), grad(P[BA + 1] & 15, x - 1, y, z - 1), u),
         lerp(grad(P[AB + 1] & 15, x, y - 1, z - 1), grad(P[BB + 1] & 15, x - 1, y - 1, z - 1), u), v), w);
}
export function fbm(x, y, z, oct = 4) {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { s += a * noise3(x * f, y * f, z * f); f *= 2.03; a *= 0.5; }
  return s;
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const hex = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];

// ---- Builder -------------------------------------------------------------
// One Builder per (stage, material). Pieces are appended as raw triangles.
export class Builder {
  constructor(name, stage, material) {
    this.name = name; this.stage = stage; this.material = material;
    this.pos = []; this.col = []; this.idx = []; this.pieces = 0;
    this.lost = false; // pieces that exist only in the intact tower
  }
  get vcount() { return this.pos.length / 3; }
  // add vertices with per-vertex colour; returns base index
  addVerts(points, colors) {
    const base = this.vcount;
    for (let i = 0; i < points.length; i++) {
      const p = points[i], c = colors[i];
      this.pos.push(p[0], p[1], p[2]); this.col.push(c[0], c[1], c[2]);
    }
    return base;
  }
  tri(a, b, c) { this.idx.push(a, b, c); }
  quad(a, b, c, d) { this.idx.push(a, b, c, a, c, d); }
  // merge a THREE.BufferGeometry, transformed, coloured by fn(worldPos, normal) or a fixed colour
  addGeometry(geo, matrix, color) {
    const g = geo.index ? geo : geo; const pos = g.attributes.position;
    const nrm = g.attributes.normal;
    const v = new THREE.Vector3(), n = new THREE.Vector3();
    const nm = new THREE.Matrix3().getNormalMatrix(matrix);
    const base = this.vcount;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(matrix);
      if (nrm) n.fromBufferAttribute(nrm, i).applyMatrix3(nm).normalize(); else n.set(0, 1, 0);
      const c = typeof color === 'function' ? color(v, n, i) : color;
      this.pos.push(v.x, v.y, v.z); this.col.push(c[0], c[1], c[2]);
    }
    if (g.index) { const ix = g.index.array; for (let i = 0; i < ix.length; i++) this.idx.push(base + ix[i]); }
    else for (let i = 0; i < pos.count; i++) this.idx.push(base + i);
    this.pieces++;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    const c8 = new Uint8Array(this.col.length);
    for (let i = 0; i < this.col.length; i++) c8[i] = Math.round(clamp(this.col[i], 0, 1) * 255);
    g.setAttribute('color', new THREE.BufferAttribute(c8, 3, true));
    const big = this.vcount > 65535;
    g.setIndex(big ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}

// Registry of builders by key
export class Yard {
  constructor() { this.b = new Map(); this.instanced = []; this.counts = {}; }
  get(name, stage, material, lost = false) {
    const key = name + '|' + stage + '|' + material + '|' + lost;
    if (!this.b.has(key)) { const bb = new Builder(name, stage, material); bb.lost = lost; this.b.set(key, bb); }
    return this.b.get(key);
  }
  count(what, n = 1) { this.counts[what] = (this.counts[what] || 0) + n; }
}
