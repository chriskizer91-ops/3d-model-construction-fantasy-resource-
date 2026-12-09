// GATEHOUSE DETAILS — floors and roads, tower rooms and the spiral stair to the roof,
// portcullises, the crescent-and-heart crest, the banner, rubble, ivy, wisteria and lupines.
import * as THREE from 'three';
import { rng, fbm, noise3, hex, mix3, clamp, smooth } from './util.js';
import { G, D2R, towerR, TOWERS, TDOOR, towerTop, pointedHalfWidth, CURTAIN, curtainTop, wrapDeg } from './gplan.js';
import { addBlock, addRubble, stoneColor, addHexa } from './stone.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const R = rng(9119);
const V3 = THREE.Vector3;
const gold = (v, k = 1) => { const n = fbm(v.x * 4, v.y * 4, v.z * 4, 3); const c = mix3(hex(0xa8742c), hex(0xe8b860), clamp(0.55 + n, 0, 1)); return [c[0] * k, c[1] * k, c[2] * k]; };
const iron = (v) => mix3(hex(0x2a2422), hex(0x5c3a26), clamp(0.35 + fbm(v.x * 7, v.y * 7, v.z * 7, 2), 0, 1));
const wood = (v, k = 1) => { const g = fbm(v.x * 3, v.y * 9, v.z * 3, 3); const c = mix3(hex(0x3c2818), hex(0x6a4a30), clamp(0.5 + g, 0, 1)); return [c[0] * k, c[1] * k, c[2] * k]; };
export const STAIRS = [];

export function buildDetails(Y) {
  floors(Y);
  for (const T of TOWERS) towerInside(Y, T);
  wallWalk(Y);
  portcullis(Y, G.BZ - 0.7, 7.1);
  portcullis(Y, -G.BZ + 0.42, 7.4);
  crest(Y);
  banner(Y);
  ground(Y);
  rubble(Y);
  plants(Y);
  lights(Y);
}

// ---- floors ------------------------------------------------------------------------------
function flagRect(Y, name, stage, x0, x1, z0, z1, y, size, opts = {}) {
  const B = Y.get(name, stage, 'stone');
  let z = z0, row = 0;
  while (z < z1 - 0.05) {
    const dz = Math.min(size * (0.8 + R() * 0.5), z1 - z);
    let x = x0 + (row % 2 ? -size * 0.4 : 0);
    while (x < x1 - 0.05) {
      const dx = size * (0.9 + R() * 0.8);
      const xa = Math.max(x, x0), xb = Math.min(x + dx, x1);
      if (xb - xa > 0.08) {
        const g = G.joint;
        const L = (a, b, c) => [xa + g + a, y + c, z + dz - g - b];   // face up: a=+x, b=−z
        addBlock(B, L, xb - xa - 2 * g, dz - 2 * g, 0.25, { seed: R(), nu: 8, nv: 6, bevel: 0.025, pillow: 0.008, rough: 0.012, chip: R() > 0.7, colorOpts: { lichen: -0.35, moss: -0.05, ...(opts.colorOpts || {}) } });
      }
      x += dx;
    }
    z += dz; row++;
  }
}
function flagDisc(Y, name, stage, cx, cz, y, rOut, skip, ringsIn) {
  const B = Y.get(name, stage, 'stone');
  const rings = ringsIn || [[0.0, 0.7, 1], [0.7, 1.35, 8], [1.35, 1.9, 12], [1.9, rOut, 15]];
  for (const [r0, r1, n] of rings) {
    if (r0 === 0) {
      const L = (a, b, c) => { const th = -a / 0.4; const r = 0.04 + b; return [cx + r * Math.sin(th), y + c, cz + r * Math.cos(th)]; };
      addBlock(B, L, Math.PI * 2 * 0.4, r1 - 0.06, 0.25, { seed: 0.5, nu: 25, nv: 5, bevel: 0.02, pillow: 0.004, rough: 0.008, colorOpts: { lichen: -0.4 }, noCollide: true });
      // a round stone has no corners: give it a square collision block that fits inside it
      const q = r1 * 0.74; addHexa([[cx - q, y - 0.25, cz - q], [cx + q, y - 0.25, cz - q], [cx + q, y, cz - q], [cx - q, y, cz - q], [cx - q, y - 0.25, cz + q], [cx + q, y - 0.25, cz + q], [cx + q, y, cz + q], [cx - q, y, cz + q]]);
      continue;
    }
    const off = R() * 360;
    for (let k = 0; k < n; k++) {
      const a0 = off + k * 360 / n, a1 = a0 + 360 / n; const am = wrapDeg((a0 + a1) / 2);
      const rm = (r0 + r1) / 2;
      if (skip && skip(am, rm)) continue;
      const g = G.joint / rm / D2R;
      const th1 = (a1 - g) * D2R, span = (a1 - a0 - 2 * g) * D2R;
      const L = (a, b, c) => { const th = th1 - a / rm; const r = r0 + G.joint + b; return [cx + r * Math.sin(th), y + c, cz + r * Math.cos(th)]; };
      addBlock(B, L, span * rm, r1 - r0 - 2 * G.joint, 0.25, { seed: R(), nu: 8, nv: 5, bevel: 0.02, pillow: 0.008, rough: 0.01, chip: R() > 0.7, colorOpts: { lichen: -0.35, moss: -0.05 } });
    }
  }
}
function floors(Y) {
  // the road: through the passage and out both ends
  flagRect(Y, 'roadFlags', 2, -G.PW / 2 + 0.02, G.PW / 2 - 0.02, -G.BZ - 0.0, G.BZ + 0.0, 0.0, 0.62);
  flagRect(Y, 'roadFlags', 2, -2.9, 2.9, G.BZ, G.BZ + 6.5, 0.0, 0.62, { colorOpts: { moss: 0.1 } });
  flagRect(Y, 'roadFlags', 2, -2.9, 2.9, -G.BZ - 6.5, -G.BZ, 0.0, 0.62, { colorOpts: { moss: 0.1 } });
  Y.count('Road and passage flags', 1);
  for (const T of TOWERS) {
    flagDisc(Y, 'towerFloors', 4, T.cx, T.cz, G.floor, G.Rin + 0.08);
    // tunnel floor from the passage into the tower
    const sx = -T.side, xa = T.side * G.PW / 2, xb = T.cx + sx * G.Rin;
    flagRect(Y, 'towerFloors', 4, Math.min(xa, xb) - 0.05, Math.max(xa, xb) + 0.15, -TDOOR.w / 2, TDOOR.w / 2, 0.07, 0.5);
  }
}

// ---- tower rooms: spiral stair (to the roof in the left tower), roof platform --------------
function towerInside(Y, T) {
  const n = 60, rise = (G.roof - G.floor) / n, dth = -12.5 * (T.side < 0 ? 1 : -1);
  const th0 = T.side < 0 ? 58 : -58;
  const lostFrom = T.ruined ? 25 : 999;
  const W = 1.05, rIn = G.Rin - W, rOut = G.Rin + 0.3, rm = G.Rin - 0.5;
  const steps = [];
  for (let i = 0; i < n; i++) {
    if (i >= lostFrom) break;
    const top = G.floor + (i + 1) * rise;
    const a = th0 + i * dth, b = a + dth;
    const B = Y.get('stairTreads', 4, 'stone');
    const g = 0.012 / rm;
    const thHi = Math.max(a, b) * D2R - g, span = Math.abs(dth) * D2R - 2 * g + 0.004;
    let w = W; if (i === lostFrom - 1) w = 0.55;
    const L = (aa, bb, cc) => { const th = thHi - aa / rm; const r = G.Rin - w + bb; return [T.cx + r * Math.sin(th), top + cc, T.cz + r * Math.cos(th)]; };
    addBlock(B, L, span * rm, w + 0.3, 0.34, { seed: R(), nu: 9, nv: 6, bevel: 0.028, pillow: 0.005, rough: 0.012, chip: R() > 0.6, colorOpts: { lichen: -0.2 } });
    steps.push({ a, b, top });
    Y.count('Stair treads');
  }
  STAIRS.push({ T, th0, dth, rise, n: Math.min(n, lostFrom), rIn, rOut });
  if (T.ruined) {
    // the right tower lost its roof; a couple of charred joists still sit in their pockets
    const WB = Y.get('timbers', 4, 'wood');
    for (const [a, b, y] of [[160, -10, 9.6], [120, -60, 9.5]]) {
      const p0 = new V3(T.cx + (G.Rin + 0.2) * Math.sin(a * D2R), y, T.cz + (G.Rin + 0.2) * Math.cos(a * D2R));
      const p1 = new V3(T.cx + (G.Rin - 0.8) * Math.sin(b * D2R), y - 1.2, T.cz + (G.Rin - 0.8) * Math.cos(b * D2R));
      const len = p0.distanceTo(p1); const g = new THREE.BoxGeometry(len, 0.26, 0.22, 8, 1, 1);
      const m = new THREE.Matrix4().compose(p0.clone().add(p1).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new V3(1, 0, 0), p1.clone().sub(p0).normalize()), new V3(1, 1, 1));
      WB.addGeometry(g, m, (v) => wood(v, 0.7));
    }
    return;
  }
  // roof platform at G.roof: flagstones with a hatch where the stair comes up
  // the hatch: open over every tread with less than a 2 m person's headroom under the roof, plus a margin
  const need = steps.filter((s) => G.roof - 0.25 - s.top < G.person + 0.35);
  const last = steps.slice(-12);
  const hatch = (am, rm2) => rm2 > G.Rin - W - 0.15 && rm2 < G.Rin + 0.1 && need.concat(last).some((s) => { const d = wrapDeg(am - (s.a + s.b) / 2); return Math.abs(d) < Math.abs(dth) * 0.5 + 11; });
  const rOutR = G.R + G.parapetOut - G.parapetT + 0.05;
  flagDisc(Y, 'roofFlags', 4, T.cx, T.cz, G.roof, rOutR, hatch, [[0, 0.6, 1], [0.6, 1.05, 7], [1.05, G.Rin + 0.02, 18], [G.Rin + 0.02, rOutR, 20]]);
  // a timber rail round the hatch
  const WB = Y.get('timbers', 4, 'wood');
  const pts = last.map((s) => { const t = ((s.a + s.b) / 2) * D2R, r = G.Rin - W - 0.08; return new V3(T.cx + r * Math.sin(t), G.roof + 0.95, T.cz + r * Math.cos(t)); });
  WB.addGeometry(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.045, 6), new THREE.Matrix4(), (v) => wood(v, 0.9));
  for (const p of pts.filter((_, i) => i % 3 === 0)) WB.addGeometry(new THREE.CylinderGeometry(0.05, 0.05, 0.95, 6), new THREE.Matrix4().setPosition(p.x, G.roof + 0.48, p.z), (v) => wood(v, 0.8));
  Y.count('Roof platform');
}

function wallWalk(Y) {
  flagRect(Y, 'walkFlags', 2, -G.BX + 0.05, G.BX - 0.05, -G.BZ + G.parapetT, G.BZ - G.parapetT, G.walk, 0.6, { colorOpts: { moss: 0.15 } });
}

// ---- portcullis (raised) -------------------------------------------------------------------
function portcullis(Y, z, bottom) {
  const W = Y.get('portcullis', 3, 'wood'), I = Y.get('portcullisIron', 3, 'iron');
  const w = G.PW - 0.1, h = w / 2, pitch = 0.42;
  const topAt = (u) => G.spring + Math.sqrt(Math.max(0, w * w - (Math.abs(u) + h) ** 2)) - 0.04;   // under the pointed arch
  for (let u = -h + 0.15; u <= h - 0.1; u += pitch) {
    const t = topAt(u); if (t < bottom + 0.2) continue;
    W.addGeometry(new THREE.BoxGeometry(0.11, t - bottom, 0.11), new THREE.Matrix4().setPosition(u, (t + bottom) / 2, z), (v) => wood(v, 0.85));
    const spike = new THREE.ConeGeometry(0.06, 0.34, 8).rotateX(Math.PI);
    I.addGeometry(spike, new THREE.Matrix4().setPosition(u, bottom - 0.17, z), (v) => iron(v));
  }
  for (let y = bottom + 0.2; y < G.apex - 0.2; y += pitch) {
    const hw = pointedHalfWidth(w, G.spring, y) - 0.05; if (hw < 0.2) continue;
    W.addGeometry(new THREE.BoxGeometry(hw * 2, 0.1, 0.1), new THREE.Matrix4().setPosition(0, y, z + 0.1), (v) => wood(v, 0.8));
    I.addGeometry(new THREE.BoxGeometry(hw * 2, 0.04, 0.018), new THREE.Matrix4().setPosition(0, y, z + 0.16), (v) => iron(v));
    for (let u = -h + 0.15; u <= h - 0.1; u += pitch) if (Math.abs(u) < hw) I.addGeometry(new THREE.SphereGeometry(0.025, 6, 4), new THREE.Matrix4().setPosition(u, y, z + 0.17), (v) => iron(v));
  }
  Y.count('Portcullises');
}

// ---- the crescent and heart crest over the front arch ----------------------------------------
function crest(Y) {
  const B = Y.get('crest', 3, 'bronze'), E = Y.get('crestHeart', 3, 'enamel');
  const z = G.BZ + 0.1, cy = G.apex + 1.35;
  const SC = 1.9;   // the crest is big on the reference: about a third of the gate face
  const ex = (shape, d) => new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 18 });
  // crescent
  const cr = new THREE.Shape(); const P = [];
  for (let i = 0; i <= 30; i++) { const a = -0.25 * Math.PI + 1.5 * Math.PI * i / 30; P.push(new THREE.Vector2(Math.cos(a) * 0.42, Math.sin(a) * 0.42)); }
  for (let i = 0; i <= 30; i++) { const a = 1.25 * Math.PI - 1.5 * Math.PI * i / 30; P.push(new THREE.Vector2(0.0 + Math.cos(a) * 0.34, 0.12 + Math.sin(a) * 0.34)); }
  cr.setFromPoints(P);
  B.addGeometry(ex(cr, 0.06), new THREE.Matrix4().makeRotationZ(Math.PI * 1.0).scale(new V3(SC, SC, SC)).setPosition(0, cy + 0.95 * SC, z), (v) => gold(v, 1.1));
  // heart in an enamel lozenge frame
  const hs = new THREE.Shape(); hs.moveTo(0, -0.42);
  hs.bezierCurveTo(-0.15, -0.25, -0.5, -0.05, -0.42, 0.18); hs.bezierCurveTo(-0.36, 0.38, -0.08, 0.4, 0, 0.2);
  hs.bezierCurveTo(0.08, 0.4, 0.36, 0.38, 0.42, 0.18); hs.bezierCurveTo(0.5, -0.05, 0.15, -0.25, 0, -0.42);
  E.addGeometry(ex(hs, 0.1), new THREE.Matrix4().makeScale(SC * 0.92, SC * 0.92, SC).setPosition(0, cy + 0.1, z + 0.04), (v) => { const k = 0.8 + 0.3 * noise3(v.x * 6, v.y * 6, 1); return [0.3 * k, 0.025 * k, 0.085 * k]; });
  const rim = new THREE.Shape(); rim.moveTo(0, -0.52);
  rim.bezierCurveTo(-0.2, -0.3, -0.62, -0.06, -0.52, 0.22); rim.bezierCurveTo(-0.44, 0.48, -0.1, 0.5, 0, 0.28);
  rim.bezierCurveTo(0.1, 0.5, 0.44, 0.48, 0.52, 0.22); rim.bezierCurveTo(0.62, -0.06, 0.2, -0.3, 0, -0.52);
  B.addGeometry(ex(rim, 0.05), new THREE.Matrix4().makeScale(SC, SC, SC).setPosition(0, cy + 0.1, z - 0.01), (v) => gold(v));
  // filigree scrolls either side
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const pts = [];
      const len = (1.3 - k * 0.25) * SC, y0 = cy + (0.25 - k * 0.32) * SC;
      for (let i = 0; i <= 40; i++) {
        const t = i / 40; const ang = t * Math.PI * 2.2; const rr = 0.18 * (1 - t * 0.6);
        const x = s * (0.55 * SC + t * len), y = y0 + Math.sin(t * Math.PI) * 0.25 * SC + (t > 0.7 ? Math.sin(ang) * rr * SC : 0);
        pts.push(new V3(x + (t > 0.7 ? s * Math.cos(ang) * rr * SC : 0), y, z + 0.03));
      }
      B.addGeometry(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, (0.045 - k * 0.008) * SC, 7), new THREE.Matrix4(), (v) => gold(v));
      // leaves along the scroll
      for (let j = 3; j < 34; j += 3) { const p = pts[j]; const lf = new THREE.SphereGeometry(0.075 * SC, 8, 5); lf.scale(1.7, 0.65, 0.45); B.addGeometry(lf, new THREE.Matrix4().makeRotationZ(s * (0.5 + j * 0.03)).setPosition(p.x, p.y + 0.05, p.z), (v) => gold(v, 0.95)); }
    }
  }
  Y.count('Crest');
}

// ---- banner on the left tower ------------------------------------------------------------------
const bez = (P, s) => { const q = 1 - s; return [q ** 3 * P[0][0] + 3 * q * q * s * P[1][0] + 3 * q * s * s * P[2][0] + s ** 3 * P[3][0], q ** 3 * P[0][1] + 3 * q * q * s * P[1][1] + 3 * q * s * s * P[2][1] + s ** 3 * P[3][1]]; };
const FL_SIDE = [...Array(41).keys()].map((k) => bez([[0.1, 0.2], [0.3, -0.55], [0.78, -0.5], [0.62, 0.04]], k / 40));
const FL_LOW = [...Array(25).keys()].map((k) => bez([[0.06, 0.34], [0.12, 0.62], [0.36, 0.62], [0.33, 0.44]], k / 24));
function nearCurve(pts, x, y, t0, t1) { const n = pts.length - 1; for (let k = 0; k <= n; k++) { const t = t0 + (t1 - t0) * k / n; if ((x - pts[k][0]) ** 2 + (y - pts[k][1]) ** 2 < t * t) return true; } return false; }
function bannerColor(u, v) {
  // u across 0..1, v down 0..1 (fringe at the bottom). crimson field, gold border, gold fleur-de-lis
  const crimson = hex(0x7a1430), deep = hex(0x4e0a20), goldC = hex(0xd8a048);
  let c = mix3(crimson, deep, clamp(0.5 + fbm(u * 6, v * 12, 3, 3) * 0.8, 0, 1));
  const b = Math.min(u, 1 - u), top = v;
  if ((b < 0.06 && b > 0.035) || (top < 0.05 && top > 0.03) || (v > 0.78 && v < 0.8)) return goldC;
  // fleur-de-lis centred at (0.5, 0.4); x right, y down, both about −1..1
  const x = (u - 0.5) / 0.56, y = (v - 0.32) * 3.03 / 0.56, ax = Math.abs(x);   // the banner is ~3× longer than wide
  let petal = false;
  if (y >= -1.05 && y <= 0.25) { const t = (y + 1.05) / 1.3; petal = ax < 0.27 * Math.pow(Math.sin(Math.PI * t * 0.88), 0.6); }
  const side = nearCurve(FL_SIDE, ax, y, 0.1, 0.045);
  const tip = Math.hypot(ax - 0.6, y - 0.07) < 0.075;
  const band = Math.abs(y - 0.29) < 0.07 && ax < 0.42;
  const lower = nearCurve(FL_LOW, ax, y, 0.065, 0.035) || (ax < 0.06 * (1 - (y - 0.36) / 0.4) && y > 0.33 && y < 0.76);
  if (petal || side || tip || band || lower) return mix3(goldC, hex(0xf0c870), clamp(0.5 + noise3(u * 30, v * 30, 1), 0, 1));
  return c;
}
function banner(Y) {
  const T = TOWERS[0];
  const th = -8 * D2R, n = new V3(Math.sin(th), 0, Math.cos(th)), t = new V3(Math.cos(th), 0, -Math.sin(th));
  const r = G.R + 0.02, yRod = 13.0, W = 1.75, H = 5.3, off = 0.45;
  const base = new V3(T.cx + n.x * r, yRod, T.cz + n.z * r);
  const BR = Y.get('bannerRod', 3, 'bronze');
  // bracket arm out of the wall and a rod across
  BR.addGeometry(new THREE.CylinderGeometry(0.05, 0.05, off + 0.1, 10).rotateX(Math.PI / 2), new THREE.Matrix4().makeBasis(t, new V3(0, 1, 0), n).setPosition(base.x + n.x * off / 2, yRod + 0.05, base.z + n.z * off / 2), (v) => gold(v));
  const rodC = base.clone().addScaledVector(n, off);
  BR.addGeometry(new THREE.CylinderGeometry(0.055, 0.055, W + 0.5, 12).rotateZ(Math.PI / 2), new THREE.Matrix4().makeBasis(t, new V3(0, 1, 0), n).setPosition(rodC.x, yRod, rodC.z), (v) => gold(v, 1.1));
  for (const s of [-1, 1]) BR.addGeometry(new THREE.SphereGeometry(0.1, 12, 8), new THREE.Matrix4().setPosition(rodC.x + t.x * s * (W / 2 + 0.28), yRod, rodC.z + t.z * s * (W / 2 + 0.28)), (v) => gold(v, 1.15));
  // cloth: a grid with gentle folds and a frayed, swallow-tailed foot
  const C = Y.get('banner', 3, 'cloth');
  const nu = 60, nv = 180, pts = [], cols = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv;
    const fold = 0.06 * Math.sin(u * Math.PI * 4 + v * 2) * (0.3 + v) + 0.03 * Math.sin(v * 9 + u * 3);
    let len = H * v;
    // fringe: a ragged bottom edge
    if (v > 0.8) { const rag = 0.5 + 0.5 * Math.sin(u * 37) * Math.sin(u * 11 + 1); len = H * (0.8 + (v - 0.8) * (0.55 + 0.45 * rag)); }
    const p = rodC.clone().addScaledVector(t, (u - 0.5) * W * (1 - v * 0.06)).add(new V3(0, -0.06 - len, 0)).addScaledVector(n, fold - v * 0.12);
    pts.push([p.x, p.y, p.z]); cols.push(bannerColor(u, v));
  }
  const b0 = C.addVerts(pts, cols);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b0 + j * (nu + 1) + i; C.quad(a, a + nu + 1, a + nu + 2, a + 1); }
  C.pieces++;
  Y.count('Banner');
}

// ---- ground, rubble -----------------------------------------------------------------------------
export const groundY = () => 0;
function ground(Y) {
  const B = Y.get('ground', 2, 'earth');
  const nr = 40, nt = 160, rMax = 40, pts = [], cols = [];
  for (let i = 0; i <= nr; i++) for (let j = 0; j < nt; j++) {
    const r = rMax * Math.pow(i / nr, 1.8), a = j / nt * Math.PI * 2, x = r * Math.sin(a), z = r * Math.cos(a);
    const y = -0.03 - smooth(16, 40, r) * 1.2;
    pts.push([x, y, z]);
    const g = fbm(x * 0.8, 2, z * 0.8, 4);
    let c = mix3(hex(0x1c2410), hex(0x36421a), clamp(0.5 + g * 1.4, 0, 1));
    c = mix3(c, hex(0x2c1e26), smooth(0.15, 0.45, noise3(x * 3, 1, z * 3) + g));
    c = mix3(c, hex(0x0c040a), smooth(10, 20, r));
    cols.push(c);
  }
  const b = B.addVerts(pts, cols);
  for (let i = 0; i < nr; i++) for (let j = 0; j < nt; j++) { const j1 = (j + 1) % nt; B.quad(b + i * nt + j, b + (i + 1) * nt + j, b + (i + 1) * nt + j1, b + i * nt + j1); }
  B.pieces++;
}
function rubble(Y) {
  // fallen stones are dropped one at a time onto a height map: each lands on what is already there,
  // slides down anything steeper than ~35° (real rubble's angle of repose) and tilts to what it rests on
  const B = Y.get('rubble', 5, 'stone');
  const CELL = 0.15, HALF = 24, N = Math.ceil(2 * HALF / CELL), H = new Float32Array(N * N);
  const idx = (x, z) => { const i = Math.floor((x + HALF) / CELL), j = Math.floor((z + HALF) / CELL); return i < 0 || j < 0 || i >= N || j >= N ? -1 : i * N + j; };
  const solid = (x, z) => TOWERS.some((T) => Math.hypot(x - T.cx, z - T.cz) < towerR(0) + 0.05) || (Math.abs(x) < G.BX + 0.05 && Math.abs(z) < G.BZ + 0.05) ||
    CURTAIN.some((C) => { const dx = x - C.x0, dz = z - C.z0, u = dx * C.dir[0] + dz * C.dir[1], v = Math.abs(dx * C.dir[1] - dz * C.dir[0]); return u > -0.5 && u < C.len && v < C.thick / 2 + 0.05 && curtainTop(C, u) > 0.6; });
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = -HALF + (i + 0.5) * CELL, z = -HALF + (j + 0.5) * CELL; H[i * N + j] = solid(x, z) ? 99 : 0; }
  const clear = (x, z) => Math.abs(x) < 3.2 && Math.abs(z) < G.BZ + 7;
  const support = (x, z, sx, sz, c, s) => {
    const samp = []; let mx = -99, mn = 99;
    for (let u = -1; u <= 1; u += 0.5) for (let v = -1; v <= 1; v += 0.5) {
      const k = idx(x + (u * sx / 2) * c + (v * sz / 2) * s, z - (u * sx / 2) * s + (v * sz / 2) * c); const y = k < 0 ? 0 : H[k];
      samp.push([u, v, y]); mx = Math.max(mx, y); mn = Math.min(mn, y);
    }
    return { samp, mx, mn };
  };
  const drop = (x, z, sx, sy, sz, yaw) => {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    let S;
    for (let k = 0; k < 16; k++) {
      S = support(x, z, sx, sz, c, s);
      if (S.mx > 50) { // landed against a wall: slide away from it
        let lo = S.samp[0]; for (const q of S.samp) if (q[2] < lo[2]) lo = q;
        const du = lo[0] * sx / 2, dv = lo[1] * sz / 2, dx = du * c + dv * s, dz = -du * s + dv * c, L = Math.hypot(dx, dz) || 1;
        x += dx / L * 0.25; z += dz / L * 0.25; continue;
      }
      if (S.mx - S.mn < Math.max(sx, sz) * 0.62) break;
      let lo = S.samp[0]; for (const q of S.samp) if (q[2] < lo[2]) lo = q;
      const du = lo[0] * sx / 2, dv = lo[1] * sz / 2, dx = du * c + dv * s, dz = -du * s + dv * c, L = Math.hypot(dx, dz) || 1;
      x += dx / L * 0.2; z += dz / L * 0.2;
      if (k === 15) return;
    }
    if (S.mx > 50 || clear(x, z)) return;
    let su = 0, sv = 0, suy = 0, svy = 0, sy0 = 0;
    for (const [u, v, y] of S.samp) { su += u * u; sv += v * v; suy += u * y; svy += v * y; sy0 += y; }
    const gu = clamp(suy / su / (sx / 2), -0.7, 0.7), gv = clamp(svy / sv / (sz / 2), -0.7, 0.7);
    const yBase = Math.max(sy0 / S.samp.length, S.mx - 0.1) - 0.05;
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.atan(gv) + (R() - 0.5) * 0.12, yaw, -Math.atan(gu) + (R() - 0.5) * 0.12, 'YXZ'));
    m.setPosition(x, yBase + sy / 2, z);
    addRubble(B, m, sx, sy, sz, R(), { lumpy: 0.06, seg: 3, colorOpts: { moss: 0.1, shade: 0.85 } });
    const top = yBase + sy * 0.92;
    for (let u = -sx / 2; u <= sx / 2; u += CELL * 0.7) for (let v = -sz / 2; v <= sz / 2; v += CELL * 0.7) { const k = idx(x + u * c + v * s, z - u * s + v * c); if (k >= 0 && H[k] < 50) H[k] = Math.max(H[k], top); }
    Y.count('Fallen stones');
  };
  // under the broken parapet of the right tower, at the broken ends of the curtain walls, round every foot
  const sources = [[TOWERS[1].cx + 1.6, 4.6, 1.5, 70], ...CURTAIN.map((C) => [C.x0 + C.dir[0] * 6.4, C.z0 + C.dir[1] * 6.4, 1.3, 50]), ...CURTAIN.map((C) => [C.x0 + C.dir[0] * 3.5 + C.dir[1] * 1.4, C.z0 + C.dir[1] * 3.5 - C.dir[0] * 1.4, 1.2, 20])];
  for (const [cx, cz, spread, n] of sources) for (let i = 0; i < n; i++) {
    const s = 0.7 + R() * 0.6; drop(cx + R.gauss() * spread, cz + R.gauss() * spread, 0.52 * s, 0.4 * s, 0.44 * s, R() * 6.3);
  }
  for (let i = 0; i < 90; i++) {
    const T = TOWERS[i % 2]; const a = R() * Math.PI * 2, r = towerR(0) + 0.4 + Math.abs(R.gauss()) * 1.3;
    const s = 0.45 + R() * 0.6; drop(T.cx + r * Math.sin(a), T.cz + r * Math.cos(a), 0.5 * s, 0.38 * s, 0.42 * s, R() * 6.3);
  }
}

// ---- plants: ivy, wisteria, lupines ------------------------------------------------------------------
function leafGeo() {
  const s = new THREE.Shape(), pts = [];
  for (let i = 0; i <= 14; i++) { const a = Math.PI * 2 * i / 14; const lobe = 0.62 + 0.38 * Math.pow(Math.abs(Math.cos(1.5 * (a - Math.PI / 2))), 0.7); pts.push(new THREE.Vector2(Math.cos(a) * 0.5 * lobe, Math.sin(a) * 0.5 * lobe + 0.42)); }
  s.setFromPoints(pts); const g = new THREE.ShapeGeometry(s, 1);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.3 * x * x - 0.1 * (y - 0.4) ** 2); }
  g.computeVertexNormals(); return g;
}
const LEAF = leafGeo();
const IVY = [hex(0x34421a), hex(0x4a561e), hex(0x2a3614), hex(0x5a5e22), hex(0x3e3a16)];
const WIST = [hex(0xb08ae0), hex(0x9a70d0), hex(0xc8a8f0), hex(0x8a60c0)];
function basis(nrm, up) { const z = nrm.clone().normalize(); let x = new V3().crossVectors(up, z); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize(); return new THREE.Matrix4().makeBasis(x, new V3().crossVectors(z, x), z); }
function leaf(B, pos, nrm, up, size, col) { const m = basis(nrm, up).scale(new V3(size, size, size)).setPosition(pos); const k = 0.8 + R() * 0.35; B.addGeometry(LEAF, m, (v) => { const t = 0.85 + 0.25 * noise3(v.x * 40, v.y * 40, v.z * 40); return [col[0] * k * t, col[1] * k * t, col[2] * k * t]; }); }
const FLO = new THREE.IcosahedronGeometry(1, 0);
function raceme(B, top, len, col) {
  // a hanging wisteria cluster: a cone of small florets, widest at the top
  const n = Math.round(len * 70);
  for (let i = 0; i < n; i++) {
    const t = i / n, a = i * 2.4, r = 0.16 * (1 - t * 0.7);
    const p = top.clone().add(new V3(Math.cos(a) * r, -t * len, Math.sin(a) * r));
    const s = 0.05 * (1 - t * 0.35);
    const c = mix3(col, hex(0xe8d8ff), t * 0.45 + R() * 0.15);
    B.addGeometry(FLO, new THREE.Matrix4().makeScale(s, s * 0.8, s).setPosition(p), [c[0], c[1], c[2]]);
  }
}
function lupine(B, L, base) {
  const h = 0.45 + R() * 0.35, col = WIST[Math.floor(R() * WIST.length)];
  for (let i = 0; i < 26; i++) { const t = i / 26, a = i * 2.4, r = 0.05 * (1 - t * 0.7); const p = base.clone().add(new V3(Math.cos(a) * r, 0.25 + t * h, Math.sin(a) * r)); const s = 0.03 * (1 - t * 0.5); B.addGeometry(FLO, new THREE.Matrix4().makeScale(s, s, s).setPosition(p), mix3(col, hex(0xf0e0ff), t * 0.5)); }
  for (let k = 0; k < 6; k++) { const a = k * 1.05 + R(); leaf(L, base.clone().add(new V3(Math.cos(a) * 0.12, 0.06, Math.sin(a) * 0.12)), new V3(Math.cos(a) * 0.6, 1, Math.sin(a) * 0.6), new V3(Math.cos(a), 0.3, Math.sin(a)), 0.13, IVY[k % 3]); }
}
function plants(Y) {
  const L = Y.get('ivyLeaves', 6, 'plant'), F = Y.get('wisteria', 6, 'plant'), S = Y.get('ivyStems', 6, 'bark');
  // ivy strips on the towers: [tower, θ, y0, y1, spread]
  const strips = [[0, 52, 0, 16.6, 0.7], [0, 38, 6, 16.6, 0.5], [0, -72, 0, 14.5, 0.65], [0, -110, 0, 12, 0.5], [0, 175, 0, 15.5, 0.6], [1, -52, 0, 15.8, 0.75], [1, -30, 9, 15, 0.5], [1, 72, 0, 13.5, 0.65], [1, 150, 0, 12, 0.55], [1, 115, 0, 14, 0.5], [0, 120, 8, 16.5, 0.45], [1, -120, 7, 15.5, 0.5]];
  for (const [ti, th0, y0, y1, spread] of strips) {
    const T = TOWERS[ti];
    for (let s = 0; s < 8; s++) {
      let th = th0 + R.gauss() * spread * 9, y = y0 + R() * 0.3; const path = [];
      const yEnd = y1 - R() * 3;
      while (y < yEnd) {
        if (y > towerTop(T, th) - 0.1) break;
        const r = towerR(y) + 0.03 + (G.bands.some((b) => y > b && y < b + G.bandH) ? G.bandOut : 0) + (y > G.roof - 0.8 ? G.parapetOut + 0.05 : 0);
        const x = T.cx + r * Math.sin(th * D2R), z = T.cz + r * Math.cos(th * D2R);
        if (Math.abs(x) < G.BX + 0.2 && Math.abs(z) < G.BZ + 0.2) break;
        path.push(new V3(x, y, z));
        th += noise3(s * 3 + th0, y * 0.6, ti) * 2.2; y += 0.11;
      }
      if (path.length < 3) continue;
      S.addGeometry(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), path.length, 0.02, 4), new THREE.Matrix4(), (v) => mix3(hex(0x3a2a1a), hex(0x5a3a24), 0.5));
      for (let i = 0; i < path.length; i++) {
        const p = path[i], ang = Math.atan2(p.x - T.cx, p.z - T.cz);
        const out = new V3(Math.sin(ang), 0, Math.cos(ang)), tan = new V3(Math.cos(ang), 0, -Math.sin(ang));
        for (let q = 0; q < 5; q++) {
          const pos = p.clone().addScaledVector(tan, R.gauss() * spread * 0.55).addScaledVector(out, 0.02 + R() * 0.07).add(new V3(0, (R() - 0.5) * 0.1, 0));
          leaf(L, pos, out.clone().add(new V3((R() - 0.5) * 0.9, (R() - 0.2) * 0.8, (R() - 0.5) * 0.9)), new V3((R() - 0.5), R() < 0.3 ? -1 : 1, R() - 0.5), 0.12 + R() * 0.1, IVY[Math.floor(R() * IVY.length)]);
          Y.count('Ivy leaves');
        }
        if (R() < 0.06 && p.y > 3) { raceme(F, p.clone().addScaledVector(out, 0.12), 0.5 + R() * 0.5, WIST[Math.floor(R() * WIST.length)]); Y.count('Wisteria clusters'); }
      }
    }
  }
  // wisteria hanging from the parapets and the gate block's crenels
  for (let i = 0; i < 70; i++) {
    const T = TOWERS[i % 2]; const th = R() * 360 - 180;
    if (G.merlon0 > towerTop(T, th)) continue;
    const r = G.R + G.parapetOut + 0.06; const x = T.cx + r * Math.sin(th * D2R), z = T.cz + r * Math.cos(th * D2R);
    if (Math.abs(x) < G.BX + 0.3 && Math.abs(z) < G.BZ + 0.3) continue;
    raceme(F, new V3(x, G.roof + 0.2 + R() * 0.4, z), 0.6 + R() * 0.7, WIST[Math.floor(R() * WIST.length)]); Y.count('Wisteria clusters');
  }
  for (let i = 0; i < 22; i++) { const x = (R() - 0.5) * 2 * (G.BX - 0.3), z = (R() < 0.5 ? 1 : -1) * (G.BZ + 0.08); raceme(F, new V3(x, G.walk - 0.1 - R() * 0.4, z), 0.6 + R() * 0.6, WIST[Math.floor(R() * WIST.length)]); }
  // lupines and leaves along the foot of the walls and in the passage edges
  const LU = Y.get('lupines', 6, 'plant');
  for (let i = 0; i < 70; i++) {
    let p;
    const k = R();
    if (k < 0.35) { const T = TOWERS[i % 2]; const a = R() * Math.PI * 2, r = towerR(0) + 0.15 + R() * 0.5; p = new V3(T.cx + r * Math.sin(a), 0, T.cz + r * Math.cos(a)); if (Math.abs(p.x) < 3.3 && Math.abs(p.z) < 10) continue; }
    else if (k < 0.6) { const sx = R() < 0.5 ? -1 : 1; p = new V3(sx * (G.PW / 2 - 0.15), 0, (R() - 0.5) * (2 * G.BZ - 1.5)); if (Math.abs(p.z) < 0.9) continue; }
    else { const sx = R() < 0.5 ? -1 : 1; p = new V3(sx * (2.9 + R() * 0.6), 0, (R() < 0.5 ? 1 : -1) * (G.BZ + 0.3 + R() * 6)); }
    lupine(LU, LU, p); Y.count('Lupines');
  }
}

function lights(Y) {
  const L = (Y.lights || (Y.lights = []));
  for (const z of [-1.4, 1.4]) { const p = new THREE.PointLight(0xffa860, 5, 9, 1.4); p.position.set(0, 3.6, z); L.push(p); }
  for (const T of TOWERS) { const p = new THREE.PointLight(0xffb070, 4, 8, 1.5); p.position.set(T.cx, 3.2, T.cz); L.push(p); }
  const p = new THREE.PointLight(0xffb070, 3, 10, 1.5); p.position.set(TOWERS[0].cx, 9.5, 0); L.push(p);
}
