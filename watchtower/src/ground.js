// GROUND — the footing below grade, the mound the tower stands on, and the rubble:
// fallen stones are dropped one at a time onto a height map so they pile and tilt
// the way real fallen masonry does (each lands on whatever is already there).
import * as THREE from 'three';
import { rng, fbm, noise3, hex, mix3, clamp, smooth } from './util.js';
import { PLAN, D2R, outerR, innerR, BREACH, standingTop, wrapDeg } from './plan.js';
import { addRubble, stoneColor } from './stone.js';
import { WALL } from './walls.js';

const R = rng(99);
export const GROUND = {};

// terrain height: a low mound, a little lumpy
export function terrainY(x, z) {
  const r = Math.hypot(x, z);
  const th = Math.atan2(x, z) / D2R;
  const doorGap = smooth(9, 30, Math.abs(wrapDeg(th - 13)));          // keep the steps' approach low
  return 0.05 - 0.55 * smooth(4.5, 11.5, r) - 0.04 + 0.08 * fbm(x * 0.4, 0.3, z * 0.4, 3)
    + doorGap * 0.75 * (1 - smooth(4.6, 8.2, r)) * smooth(outerR(0) - 0.3, outerR(0) + 0.5, r) * (0.75 + 0.5 * fbm(x * 0.5, 2, z * 0.5, 2));
}

export function buildGround(Y) {
  footing(Y);
  terrain(Y);
  rubble(Y);
}

function footing(Y) {
  const B = Y.get('footing', 1, 'stone');
  const r0 = innerR(0) - 0.25, r1 = outerR(0) + 0.1 + PLAN.footingProject;
  for (let layer = 0; layer < 2; layer++) {
    const y = -PLAN.footingDepth + 0.25 + layer * 0.48;
    for (const rr of [r0 + 0.38, (r0 + r1) / 2 + 0.05, r1 - 0.38]) {
      const n = Math.round(2 * Math.PI * rr / 0.75);
      for (let k = 0; k < n; k++) {
        const th = (k + (layer ? 0.5 : 0) + R() * 0.15) * 2 * Math.PI / n;
        const m = new THREE.Matrix4().makeRotationY(th + (R() - 0.5) * 0.1).setPosition(rr * Math.sin(th), y, rr * Math.cos(th));
        addRubble(B, m, 0.72, 0.46, 0.66, R(), { colorOpts: { moss: -0.4, lichen: -0.5 } });
      }
    }
  }
  Y.count('Footing stones', B.pieces);
}

function terrain(Y) {
  const B = Y.get('ground', 2, 'earth');
  const nr = 52, nt = 160, rMax = 34;
  const pts = [], cols = [];
  for (let i = 0; i <= nr; i++) for (let j = 0; j < nt; j++) {
    const r = rMax * Math.pow(i / nr, 1.9), t = j / nt * Math.PI * 2;
    const x = r * Math.sin(t), z = r * Math.cos(t), y = terrainY(x, z);
    pts.push([x, y, z]);
    const g = fbm(x * 0.9, 1.7, z * 0.9, 4), h = noise3(x * 5, 0, z * 5);
    let c = mix3(hex(0x1c2010), hex(0x323a1c), clamp(0.5 + g * 1.4, 0, 1));
    c = mix3(c, hex(0x2c1e26), smooth(0.1, 0.4, h + g));            // earth showing through
    c = mix3(c, hex(0x0c040a), smooth(6.5, 14, r));                    // fade into the night
    cols.push(c);
  }
  const base = B.addVerts(pts, cols);
  for (let i = 0; i < nr; i++) for (let j = 0; j < nt; j++) {
    const j1 = (j + 1) % nt; const a = base + i * nt + j, b = base + i * nt + j1, c = base + (i + 1) * nt + j1, d = base + (i + 1) * nt + j;
    B.quad(a, d, c, b);
  }
  B.pieces++;
}

// ---- rubble piling ----------------------------------------------------------------
const CELL = 0.16, HALF = 13;
const N = Math.ceil(2 * HALF / CELL);
function makeField() {
  const h = new Float32Array(N * N);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = -HALF + (i + 0.5) * CELL, z = -HALF + (j + 0.5) * CELL;
    const r = Math.hypot(x, z);
    let y = terrainY(x, z);
    if (r < innerR(0)) y = PLAN.floorY;
    else if (r < outerR(0) + 0.12) {
      const th = Math.atan2(x, z) / D2R;
      y = 99;                                                // wall: stones can't land on it
    }
    h[i * N + j] = y;
  }
  return h;
}

function support(H, x, z, sx, sz, c, s) {
  const samp = []; let maxY = -99, minY = 99;
  for (let u = -1; u <= 1; u += 0.5) for (let v = -1; v <= 1; v += 0.5) {
    const px = x + (u * sx / 2) * c + (v * sz / 2) * s, pz = z - (u * sx / 2) * s + (v * sz / 2) * c;
    const i = Math.floor((px + HALF) / CELL), j = Math.floor((pz + HALF) / CELL);
    const y = (i >= 0 && j >= 0 && i < N && j < N) ? H[i * N + j] : -1;
    samp.push([u, v, y]); maxY = Math.max(maxY, y); minY = Math.min(minY, y);
  }
  return { samp, maxY, minY };
}
function dropStone(Y, B, H, x, z, sx, sy, sz, yaw, seed, opts = {}) {
  // footprint corners after yaw
  const c = Math.cos(yaw), s = Math.sin(yaw);
  // slide downhill while the support is steeper than the angle of repose (~35°)
  for (let k = 0; k < 14; k++) {
    const S = support(H, x, z, sx, sz, c, s);
    if (S.maxY > 6) return false;
    const span = Math.max(sx, sz);
    if (S.maxY - S.minY < span * 0.62) break;
    // move toward the lowest sample
    let lo = S.samp[0]; for (const q of S.samp) if (q[2] < lo[2]) lo = q;
    const du = lo[0] * sx / 2, dv = lo[1] * sz / 2;
    const dx = du * c + dv * s, dz = -du * s + dv * c; const L = Math.hypot(dx, dz) || 1;
    x += dx / L * 0.22; z += dz / L * 0.22;
    if (k === 13) return false;
  }
  const samp = []; let maxY = -99;
  for (let u = -1; u <= 1; u += 0.5) for (let v = -1; v <= 1; v += 0.5) {
    const px = x + (u * sx / 2) * c + (v * sz / 2) * s, pz = z - (u * sx / 2) * s + (v * sz / 2) * c;
    const i = Math.floor((px + HALF) / CELL), j = Math.floor((pz + HALF) / CELL);
    const y = (i >= 0 && j >= 0 && i < N && j < N) ? H[i * N + j] : -1;
    samp.push([u, v, y]); maxY = Math.max(maxY, y);
  }
  if (maxY > 6) return false;                                 // would land on the wall top
  // fit a tilt to the support under the stone (least squares plane)
  let su = 0, sv = 0, suy = 0, svy = 0, sy0 = 0;
  for (const [u, v, y] of samp) { su += u * u; sv += v * v; suy += u * y; svy += v * y; sy0 += y; }
  const gu = clamp(suy / su / (sx / 2), -0.7, 0.7), gv = clamp(svy / sv / (sz / 2), -0.7, 0.7);
  const tiltX = Math.atan(gv) + (R() - 0.5) * 0.25, tiltZ = -Math.atan(gu) + (R() - 0.5) * 0.25;
  const avg = sy0 / samp.length;
  const yBase = Math.max(avg, maxY - 0.12) - 0.04;
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tiltX, yaw, tiltZ, 'YXZ'));
  m.setPosition(x, yBase + sy / 2 * Math.cos(Math.max(Math.abs(tiltX), Math.abs(tiltZ))), z);
  addRubble(B, m, sx, sy, sz, seed, { broken: opts.broken, lumpy: 0.07, seg: 3, colorOpts: { moss: -0.12 + (opts.moss || 0) * 0.5, lichen: -0.2, shade: 0.8 } });
  // raise the field under the stone
  const top = yBase + sy * 0.92;
  const rx = sx / 2 + 0.02, rz = sz / 2 + 0.02;
  for (let u = -rx; u <= rx; u += CELL * 0.7) for (let v = -rz; v <= rz; v += CELL * 0.7) {
    const px = x + u * c + v * s, pz = z - u * s + v * c;
    const i = Math.floor((px + HALF) / CELL), j = Math.floor((pz + HALF) / CELL);
    if (i >= 0 && j >= 0 && i < N && j < N) H[i * N + j] = Math.max(H[i * N + j], top - 0.06 * (Math.abs(u) / rx + Math.abs(v) / rz));
  }
  return true;
}

function rubble(Y) {
  const H = makeField();
  GROUND.field = H; GROUND.cell = CELL; GROUND.half = HALF; GROUND.n = N;
  const B = Y.get('rubble', 5, 'stone');
  const BB = Y.get('rubbleBig', 5, 'stone');
  const lost = WALL.stones.filter((s) => s.lost).length;
  // the big leaning slab (a fallen pier stone) against the foot of the tower, front-left
  {
    const th = -60 * D2R, r = outerR(0) + 1.35;
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.05, th + Math.PI / 2 + 0.25, -1.08, 'YXZ'));
    m.setPosition(r * Math.sin(th), 1.2, r * Math.cos(th));
    addRubble(BB, m, 3.1, 0.55, 0.95, 0.31, { colorOpts: { moss: 0.2, lichen: 0.1 } });
    Y.count('Fallen stones');
  }
  const brC = (BREACH.a + BREACH.b) / 2;
  let placed = 0, tries = 0;
  const want = Math.min(520, Math.round(lost * 0.55));
  while (placed < want && tries < 6000) {
    tries++;
    // most stones fell outward from the breach; a scatter lies all round the foot
    let th, r;
    const k = R();
    if (k < 0.55) { th = brC + R.gauss() * 30; r = outerR(0) + 0.15 + Math.abs(R.gauss()) * 2.6; }
    else if (k < 0.585) { th = brC - 12 + R.gauss() * 12; r = innerR(0) - 0.25 - R() * 0.45; }  // a few fell inside
    else { th = R() * 360 - 180; r = outerR(0) + 0.05 + Math.abs(R.gauss()) * 1.15; }
    const x = r * Math.sin(th * D2R), z = r * Math.cos(th * D2R);
    // keep the door path and steps clear
    if (Math.abs(wrapDeg(th - 13)) < 13 && r > outerR(0) - 0.2 && r < outerR(0) + 2.4) continue;
    if (r < innerR(0) && (Math.hypot(x, z) < 1.6)) continue;            // keep the moon circle mostly clear
    const broken = R() < 0.25;
    const sc = broken ? 0.55 + R() * 0.4 : 1.0 + R() * 0.45;
    const sx = 0.55 * sc * (0.8 + R() * 0.6), sy = 0.42 * sc * (0.8 + R() * 0.4), sz = 0.45 * sc * (0.8 + R() * 0.5);
    const big = !broken && R() < 0.2;
    if (dropStone(Y, big ? BB : B, H, x, z, big ? sx * 2.2 : sx, big ? sy * 1.3 : sy, big ? sz * 1.4 : sz, R() * Math.PI * 2, R(), { broken, moss: 0.22 })) {
      placed++; Y.count('Fallen stones');
    }
  }
  // small chips and gravel
  const G = Y.get('gravel', 5, 'stone');
  for (let i = 0; i < 160; i++) {
    const th = (R() < 0.6 ? brC + R.gauss() * 40 : R() * 360) * D2R;
    const r = outerR(0) + Math.abs(R.gauss()) * 3.5;
    const s = 0.08 + R() * 0.16;
    dropStone(Y, G, H, r * Math.sin(th), r * Math.cos(th), s * 1.3, s * 0.7, s, R() * 6.3, R(), { broken: true });
  }
  Y.count('Gravel and chips', 160);
}
