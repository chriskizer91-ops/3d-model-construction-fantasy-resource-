// THE ALTARS — shared bones, from Chris's art (the wayside star stone, the observatory's great star floor) and the
// altars of Eleven Altars: a ten-sided stone dais, a ten-pointed star set into its floor edged in gold, faint blue rings,
// a central altar with a band of moon phases, candles, lamps and a scrying basin. Angles: 0 = +z, 90° = +x.
import * as THREE from 'three';
import { box } from './kitgeo.js';
import { tube } from './giants.js';

export const TAU = Math.PI * 2;
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const VA = (k) => Math.PI / 10 + k * Math.PI / 5;        // the ten corners of a decagon
export const FA = (k) => k * Math.PI / 5;                        // the middles of its ten sides (side 0 faces +z)
export const at = (a, r) => [Math.sin(a) * r, Math.cos(a) * r];

// a ten-sided block (a side faces +z) from y0 to y1; r is to the corners
export function deca(K, mat, r, y0, y1, x = 0, z = 0, rTop = r, seg = 10) {
  const g = new THREE.CylinderGeometry(rTop, r, y1 - y0, seg, 1); g.rotateY(Math.PI / seg); g.translate(x, (y0 + y1) / 2, z);
  return K.add(mat, g);
}
// a flat strip along the ground from a to b ([x, z]), its bottom at y
export function strip(K, mat, a, b, y, w, h) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
  return K.add(mat, box(w, h, L + w * 0.6), new THREE.Matrix4().makeRotationY(Math.atan2(dx, dz)).setPosition((a[0] + b[0]) / 2, y + h / 2, (a[1] + b[1]) / 2));
}
// the points of a ten-pointed star, outer points toward the decagon's corners
export function starPts(Ro, Ri, n = 10, a0 = Math.PI / 10) {
  const P = []; for (let k = 0; k < n; k++) { P.push(at(a0 + k * TAU / n, Ro)); P.push(at(a0 + (k + 0.5) * TAU / n, Ri)); } return P;
}
// the dais: tiers of 0.25 m steps all round (walk up from any side). Returns the floor's height.
export function dais(K, R, tiers, stepW, x = 0, z = 0) {
  for (let k = 0; k < tiers; k++) deca(K, 'dressed', R + (tiers - 1 - k) * stepW, -0.6, (k + 1) * 0.25, x, z);
  const top = tiers * 0.25 + 0.02; deca(K, 'flag', R - 0.05, top - 0.04, top, x, z);
  return top;
}
// the star in the floor: a darker ten-pointed star, gold edges, a gold rim, two faint blue rings
export function starFloor(K, R, y, near, o = {}) {
  const { x = 0, z = 0, Ro = R * 0.84, Ri = R * 0.5, line = 'gold', body = 'stoneIn', rim = 'gold', ring = 'rune', lineW = 0.24, rings = [0.68, 0.36] } = o;
  const P = starPts(Ro, Ri).map(([a, b]) => [a + x, b + z]);
  if (body) { const sh = new THREE.Shape(); sh.moveTo(P[0][0] - x, -(P[0][1] - z)); for (const p of P.slice(1)) sh.lineTo(p[0] - x, -(p[1] - z));
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(x, y, z); K.add(body, g); }
  for (let i = 0; i < P.length; i++) strip(K, line, P[i], P[(i + 1) % P.length], y, lineW, 0.07);
  if (rim) for (let k = 0; k < 10; k++) { const a = at(VA(k), R - 0.55), b = at(VA(k + 1), R - 0.55); strip(K, rim, [a[0] + x, a[1] + z], [b[0] + x, b[1] + z], y, lineW * 1.2, 0.07); }
  if (ring) for (const f of rings) { const g = new THREE.TorusGeometry(R * f, 0.03, 4, near ? 96 : 40); g.rotateX(Math.PI / 2); g.translate(x, y + 0.05, z); K.add(ring, g); }
  return P;
}
// a frame on a surface: x along it, y up, z out of it (n = [nx, nz], level)
export function faceFrame(p, n) { const Z = V3(n[0], 0, n[1]).normalize(), Y = V3(0, 1, 0), X = new THREE.Vector3().crossVectors(Y, Z); return new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(p); }
// one moon on a stone face: phase 0 full … 4 thin crescent. The bite is the face's own stone, standing proud of the gold.
export function moon(K, frame, rad, phase, faceMat = 'dressed', near = true) {
  const seg = near ? 20 : 10;
  const g = new THREE.CylinderGeometry(rad, rad, 0.06, seg); g.rotateX(Math.PI / 2); g.translate(0, 0, 0.03); K.add('gold', g, frame);
  const off = [0, 1.45, 1.0, 0.62, 0.36][phase];
  if (off) { const d = new THREE.CylinderGeometry(rad * 1.02, rad * 1.02, 0.07, seg); d.rotateX(Math.PI / 2); d.translate(rad * off, 0, 0.045); K.add(faceMat, d, frame); }
}
// a band of moons across a flat face: waning to full to waxing
export function moonRow(K, centre, n, along, count, spacing, rad, faceMat, near) {
  const half = (count - 1) / 2 || 1;
  for (let i = 0; i < count; i++) { const u = (i - (count - 1) / 2) * spacing;
    const p = V3(centre.x + along[0] * u, centre.y, centre.z + along[1] * u);
    const f = faceFrame(p, n); if (i > (count - 1) / 2) f.multiply(new THREE.Matrix4().makeRotationZ(Math.PI));   // waxing on the other side
    moon(K, f, rad, Math.min(4, Math.round(Math.abs(i - (count - 1) / 2) * 4 / half)), faceMat, near); }
}
// a candle: wax, a melted lip, a flame
export function candle(K, x, y, z, r, h, near, flame = 'glow') {
  K.add('flesh', new THREE.CylinderGeometry(r * 0.96, r, h, near ? 9 : 5), new THREE.Matrix4().makeTranslation(x, y + h / 2, z));
  if (near) K.add('flesh', new THREE.TorusGeometry(r * 0.9, r * 0.16, 4, 9).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(x, y + h - r * 0.05, z));
  const f = Math.max(0.035, r * 0.42);
  K.add(flame, new THREE.SphereGeometry(f, 6, 4), new THREE.Matrix4().makeTranslation(x, y + h + f * 1.2, z));
  K.add(flame, new THREE.ConeGeometry(f * 0.95, f * 3.2, 6), new THREE.Matrix4().makeTranslation(x, y + h + f * 2.8, z));
}
export function candles(K, x, y, z, n, spread, scale, r, near, flame = 'glow', lit = 1) {
  for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * spread;
    const cr = (0.07 + r() * 0.08) * scale, ch = (0.35 + r() * r() * 1.3) * scale;
    if (r() < lit) candle(K, x + Math.sin(a) * d, y, z + Math.cos(a) * d, cr, ch, near, flame);
    else K.add('flesh', new THREE.CylinderGeometry(cr * 0.96, cr, ch * 0.35, near ? 9 : 5), new THREE.Matrix4().makeTranslation(x + Math.sin(a) * d, y + ch * 0.175, z + Math.cos(a) * d)); }
}
// a standing iron lamp with a glowing core
export function lamp(K, x, y, z, h, s, near, core = 'glow') {
  const T = (gx, gy, gz) => new THREE.Matrix4().makeTranslation(x + gx, y + gy, z + gz);
  K.add('iron', new THREE.CylinderGeometry(0.16 * s, 0.24 * s, 0.25 * s, 8), T(0, 0.12 * s, 0));
  K.add('iron', new THREE.CylinderGeometry(0.06 * s, 0.08 * s, h, near ? 6 : 4), T(0, h / 2, 0));
  const ly = h + 0.05 * s;
  K.add('iron', new THREE.CylinderGeometry(0.2 * s, 0.13 * s, 0.07 * s, 8), T(0, ly, 0));
  K.add(core, new THREE.CylinderGeometry(0.13 * s, 0.13 * s, 0.38 * s, near ? 8 : 5), T(0, ly + 0.25 * s, 0));
  if (near) for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; K.add('iron', box(0.025 * s, 0.46 * s, 0.025 * s), T(Math.sin(a) * 0.17 * s, ly + 0.25 * s, Math.cos(a) * 0.17 * s)); }
  K.add('iron', new THREE.ConeGeometry(0.27 * s, 0.26 * s, 8), T(0, ly + 0.6 * s, 0));
  if (near) K.add('iron', new THREE.TorusGeometry(0.06 * s, 0.015 * s, 4, 8), T(0, ly + 0.8 * s, 0));
}
// the scrying basin (Io's): a bowl on a stem, glowing water
export function basin(K, x, y, z, r, near, water = 'glowMush') {
  const pr = [[0.3, 0], [0.42, 0.06], [0.2, 0.14], [0.16, 0.42], [0.28, 0.5], [0.8, 0.62], [1.04, 0.76], [1.06, 0.84], [0.96, 0.82], [0.75, 0.68], [0.25, 0.6], [0.001, 0.6]].map(([a, b]) => new THREE.Vector2(a * r, b * r));
  K.add('gold', new THREE.LatheGeometry(pr, near ? 22 : 10), new THREE.Matrix4().makeTranslation(x, y, z));
  K.add(water, new THREE.CylinderGeometry(r * 0.93, r * 0.93, 0.02, near ? 22 : 10), new THREE.Matrix4().makeTranslation(x, y + r * 0.79, z));
}
// the central altar: a plinth, a ten-sided block banded with gold and moons, a slab with a small star on it.
// Returns the height of its top.
export function centralAltar(K, x, z, y, r, h, near, o = {}) {
  const { block = 'stone', trim = 'dressed', line = 'gold', moons = true } = o;
  deca(K, trim, r + 0.55, y, y + 0.32, x, z);
  deca(K, block, r, y + 0.32, y + 0.32 + h, x, z, r * 0.94);
  deca(K, line, r * 0.95 + 0.05, y + 0.32 + h - 0.42, y + 0.32 + h - 0.3, x, z);
  const top = y + 0.32 + h + 0.26; deca(K, trim, r + 0.28, top - 0.26, top, x, z);
  for (let i = 0, P = starPts(r * 0.85, r * 0.42); i < P.length; i++) strip(K, line, [P[i][0] + x, P[i][1] + z], [P[(i + 1) % P.length][0] + x, P[(i + 1) % P.length][1] + z], top, 0.09, 0.03);
  if (moons) for (let k = 0; k < 10; k++) { const a = FA(k), ap = r * 0.97 * Math.cos(Math.PI / 10), [nx, nz] = at(a, 1);
    moon(K, faceFrame(V3(x + nx * ap, y + 0.32 + h * 0.45, z + nz * ap), [nx, nz]), Math.min(0.3, r * 0.1), k % 5, block, near); }
  return top;
}
// a square pillar of the great altar: plinth, shaft, a band of moons, capital. `broken` stops the shaft short.
export function pillar(K, x, z, y, w, H, near, o = {}) {
  const { band = H * 0.62, broken = 0, rnd = Math.random } = o;
  const T = (gy) => new THREE.Matrix4().makeTranslation(x, y + gy, z);
  K.add('dressed', box(w + 1.4, 2.2, w + 1.4), T(1.1)); K.add('dressed', box(w + 0.7, 0.4, w + 0.7), T(2.4));
  const top = broken || H, b0 = Math.min(band, top), b1 = band + 1.9;
  K.add('stone', box(w, b0 - 2.6, w), T(2.6 + (b0 - 2.6) / 2));
  if (top > band) {
    K.add('dressed', box(w + 0.5, 1.9, w + 0.5), T(band + 0.95));
    for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) moonRow(K, V3(x + nx * (w / 2 + 0.25), y + band + 0.95, z + nz * (w / 2 + 0.25)), [nx, nz], [nz, -nx], 3, w * 0.3, w * 0.11, 'dressed', near);
    if (top > b1) K.add('stone', box(w, top - b1, w), T(b1 + (top - b1) / 2));
  }
  if (!broken) { K.add('dressed', box(w + 0.9, 0.7, w + 0.9), T(H + 0.35)); K.add('dressed', box(w + 1.3, 0.35, w + 1.3), T(H + 0.87)); return H + 1.05; }
  for (let i = 0; i < 7; i++) {   // the broken top: jagged blocks
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((rnd() - 0.5) * 0.6, rnd() * 3, (rnd() - 0.5) * 0.6));
    m.setPosition(x + (rnd() - 0.5) * w * 0.7, y + top + rnd() * 0.5, z + (rnd() - 0.5) * w * 0.7);
    K.add('stone', box(w * (0.25 + rnd() * 0.3), 0.6 + rnd() * 1.4, w * (0.25 + rnd() * 0.3)), m);
  }
  return top;
}
// a gold ten-pointed star medallion on a stone disc, facing along the frame's z
export function medallion(K, frame, R, near) {
  const d = new THREE.CylinderGeometry(R, R, 0.3, near ? 24 : 12); d.rotateX(Math.PI / 2); d.translate(0, 0, 0.15); K.add('dressed', d, frame);
  const sh = new THREE.Shape(), P = starPts(R * 0.88, R * 0.44, 10, 0); sh.moveTo(P[0][0], P[0][1]); for (const p of P.slice(1)) sh.lineTo(p[0], p[1]);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false }); g.translate(0, 0, 0.3); K.add('gold', g, frame);
}
// a thread strung between two points with bells hanging from it
export function thread(K, a, b, sag, mat, near, bells = true) {
  const P = []; for (let i = 0; i <= 18; i++) { const t = i / 18; P.push({ p: a.clone().lerp(b, t).add(V3(0, -sag * 4 * t * (1 - t), 0)), r: 0.055 }); }
  tube(K, mat, P, near ? 5 : 3, { rRef: 0.1 });
  if (!bells || !near) return;
  for (let i = 2; i < 18; i += 2) { const p = P[i].p;
    K.add('iron', box(0.02, 0.34, 0.02), new THREE.Matrix4().makeTranslation(p.x, p.y - 0.17, p.z));
    const pr = [[0.001, 0.32], [0.06, 0.31], [0.1, 0.22], [0.12, 0.08], [0.17, 0.0]].map(([u, v]) => new THREE.Vector2(u, v));
    K.add('gold', new THREE.LatheGeometry(pr, 8), new THREE.Matrix4().makeTranslation(p.x, p.y - 0.66, p.z)); }
}
// a crystal shard: six-sided, pointed, standing from `base` along `dir`
export function shard(K, base, dir, L, r, near, mat = 'crystal') {
  const d = dir.clone().normalize(), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d);
  const body = new THREE.CylinderGeometry(r, r * 1.08, L * 0.8, 6); body.translate(0, L * 0.4, 0);
  const tip = new THREE.ConeGeometry(r, L * 0.2, 6); tip.translate(0, L * 0.9, 0);
  const m = new THREE.Matrix4().compose(base, q, V3(1, 1, 1));
  return [K.add(mat, body, m), K.add(mat, tip, m)];
}
