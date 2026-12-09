// THE WALLS — laid the way a mason lays a round tower:
// footing → chamfered plinth course → courses of ashlar, outer face and inner face,
// headers and stretchers of different depths, a rubble-and-mortar core between them,
// openings framed by the courses themselves, merlons on top.
// Then the ruin: each stone is tested against the standing line; stones above it are
// "lost" (kept, so the intact tower can still be shown), stones near it are loosened.
import * as THREE from 'three';
import { rng, fbm, noise3, clamp } from './util.js';
import { PLAN, D2R, outerR, innerR, SLITS, DOOR, NICHE, SHELF, halfDeg, standingTop, wrapDeg, makeCourses } from './plan.js';
import { addBlock, curvedFrame, addRubble, stoneColor, PAL } from './stone.js';

const R = rng(20261209);

// ---- forbidden zones per course (degrees, centred intervals) ----------------
function archHalf(w, spring, yLo, yHi, extra) {
  // half-width (m) an arched opening needs over [yLo,yHi]: intrados worst case, extrados at mid
  const ri = w / 2, re = w / 2 + extra;
  let h = 0;
  for (let k = 0; k <= 4; k++) {
    const y = yLo + (yHi - yLo) * k / 4;
    if (y <= spring) h = Math.max(h, ri);
    else if (y - spring < ri) h = Math.max(h, Math.sqrt(ri * ri - (y - spring) ** 2));
  }
  const ym = (yLo + yHi) / 2;
  if (ym > spring && ym - spring < re) h = Math.max(h, Math.sqrt(re * re - (ym - spring) ** 2) - 0.02);
  else if (ym <= spring) h = Math.max(h, ri);
  return h;
}
export const SOCKETS = [];
for (const y of PLAN.floorSockets) for (let k = 0; k < 9; k++) {
  const th = -160 + k * 40 + (y > 10 ? 20 : 0);
  SOCKETS.push({ th, y0: y, y1: y + 0.3, w: 0.26 });
}

function zones(face, y0, y1, r) {
  const z = [];
  // door: straight through both faces
  if (y0 < DOOR.y1 + 0.42 && y1 > DOOR.y0) {
    const hw = archHalf(DOOR.w, DOOR.spring, Math.max(y0, DOOR.y0), y1, 0.4);
    if (hw > 0) z.push([DOOR.th, hw / r / D2R]);
  }
  for (const s of SLITS) {
    if (face > 0) { if (y0 < s.y1 && y1 > s.y0) z.push([s.th, halfDeg(s.w, r)]); }
    else { const a = s.y0 - 0.3, b = s.y1 + 0.42; if (y0 < b && y1 > a) z.push([s.th, halfDeg(0.86, r)]); }
  }
  if (face > 0 && y0 < NICHE.y1 + 0.3 && y1 > NICHE.y0) {
    const hw = archHalf(NICHE.w, NICHE.spring, Math.max(y0, NICHE.y0), y1, 0.3);
    if (hw > 0) z.push([NICHE.th, hw / r / D2R]);
  }
  if (face < 0 && y0 < SHELF.y1 + 0.35 && y1 > SHELF.y0) {
    const hw = archHalf(SHELF.w, SHELF.spring, Math.max(y0, SHELF.y0), y1, 0.32);
    if (hw > 0) z.push([SHELF.th, hw / r / D2R]);
  }
  if (face < 0) for (const s of SOCKETS) if (y0 < s.y1 && y1 > s.y0) z.push([s.th, halfDeg(s.w, r)]);
  return z;
}
// merlons on the parapet: open crenels between them
function crenelZones(r) {
  const z = []; const circ = 2 * Math.PI * r; const pitch = PLAN.merlonW + PLAN.crenelW;
  const n = Math.round(circ / pitch); const step = 360 / n;
  for (let k = 0; k < n; k++) z.push([k * step + 4 + step * PLAN.merlonW / pitch + step * PLAN.crenelW / pitch / 2, (PLAN.crenelW / 2) / r / D2R]);
  return z;
}

// free intervals on the circle (deg, unwrapped from start) given centred zones
function freeIntervals(zs, start) {
  const iv = zs.map(([c, h]) => { let a = wrapDeg(c - h - start); if (a < 0) a += 360; return [a, a + 2 * h]; });
  iv.sort((p, q) => p[0] - q[0]);
  const merged = [];
  for (const [a, b] of iv) { if (merged.length && a <= merged[merged.length - 1][1]) merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], b); else merged.push([a, b]); }
  // wraparound
  if (merged.length && merged[merged.length - 1][1] > 360) { const over = merged[merged.length - 1][1] - 360; merged[merged.length - 1][1] = 360; if (merged[0][0] <= over) merged[0][0] = 0, merged[0][1] = Math.max(merged[0][1], over); else merged.unshift([0, over]); }
  const free = []; let cur = 0;
  for (const [a, b] of merged) { if (a > cur) free.push([cur, a]); cur = Math.max(cur, b); }
  if (cur < 360) free.push([cur, 360]);
  if (!merged.length) return [[0, 360, true]];
  return free.map(([a, b]) => [a + start, b + start]);
}

// split an interval into stones of roughly `len` metres
function split(a, b, r, len, rnd) {
  const L = (b - a) * D2R * r;
  const n = Math.max(1, Math.round(L / len));
  const cuts = [a];
  for (let i = 1; i < n; i++) cuts.push(a + (b - a) * (i + (rnd() - 0.5) * 0.42) / n);
  cuts.push(b);
  const out = [];
  for (let i = 0; i < n; i++) out.push([cuts[i], cuts[i + 1]]);
  return out;
}

export const WALL = { stones: [], cores: [] };   // records for other modules (rubble, plants)

export function buildWalls(Y) {
  const courses = makeCourses(R);
  WALL.courses = courses;
  const J = PLAN.joint;
  courses.forEach((c, ci) => {
    const yMid = (c.y0 + c.y1) / 2;
    const ro = outerR(yMid), ri = innerR(yMid);
    const T = ro - ri;
    const parapet = c.y0 >= PLAN.wallTop - 0.01;
    if (c.y0 > 20.9) return;
    for (const face of [1, -1]) {
      const r = face > 0 ? ro : ri;
      const zs = c.plinth && face < 0 ? [] : zones(face, c.y0, c.y1, r);
      if (parapet) zs.push(...crenelZones(ro).filter(([zc]) => !(wrapDeg(zc) > 42 && wrapDeg(zc) < 68)));
      if (c.plinth && face < 0) continue;          // inside, the floor covers the plinth course
      const target = c.plinth ? 0.85 : face > 0 ? 0.5 : 0.47;
      const start = (ci % 2 ? 0.5 : 0) * (target / r / D2R) + R() * 3;
      const free = freeIntervals(zs, start);
      for (const [a, b] of free) {
        for (const [t0, t1] of split(a, b, r, target, R)) {
          layStone(Y, { face, ci, c, t0, t1, r, ro, ri, T, J, parapet });
        }
      }
    }
  });
  Y.count('Courses', courses.length);
}

function layStone(Y, s) {
  const { face, c, t0, t1, ro, ri, T, J, parapet } = s;
  const thc = (t0 + t1) / 2;
  const top = standingTop(thc);
  const lost = c.y1 > top + 0.05;
  const seed = R();
  const header = R() < 0.3;
  let depth = face > 0 ? (header ? 0.55 : 0.36) : (header ? 0.48 : 0.32);
  depth = Math.min(depth, T * (face > 0 ? 0.48 : 0.42));
  if (parapet) depth = T * 0.5 + 0.02;  // merlon stones meet in the middle
  // outside stones beside a slit stop where the inside splay begins
  if (face > 0) for (const sl of SLITS) if (c.y0 < sl.y1 + 0.45 && c.y1 > sl.y0 - 0.35 && Math.abs(wrapDeg(thc - sl.th)) < halfDeg(1.3, ro)) depth = Math.min(depth, 0.28);
  if (c.plinth) depth = 0.7;
  const rFace = face > 0 ? (c.plinth ? (y) => outerR(Math.max(y, 0)) + 0.1 : outerR) : innerR;
  const rRef = face > 0 ? outerR((c.y0 + c.y1) / 2) : innerR(0);
  const gap = J / rRef / D2R;
  const th0 = (face > 0 ? t0 + gap : t1 - gap) * D2R;   // inside faces run the other way
  const A = Math.abs(t1 - t0 - 2 * gap) * D2R * rRef;
  const y0 = c.y0 + J, Bh = c.y1 - c.y0 - 2 * J;
  if (A < 0.08) return;
  // loose stones near the broken edge tip and slide a little
  let matrix = null;
  const dTop = top - c.y1;
  const nz = noise3(thc * 0.13, c.y0 * 1.1, face * 3.3) * 0.5 + 0.5;
  if (!lost && dTop < 1.0 && nz > 0.52) {
    const ang = thc * D2R, rr = face > 0 ? ro : ri;
    const pivot = new THREE.Vector3(rr * Math.sin(ang), c.y0, rr * Math.cos(ang));
    const out = new THREE.Vector3(Math.sin(ang), 0, Math.cos(ang)).multiplyScalar(face);
    const axis = new THREE.Vector3(Math.cos(ang), 0, -Math.sin(ang));
    const tilt = (nz - 0.52) * 0.22 * (R() < 0.5 ? 1 : -1);
    matrix = new THREE.Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z)
      .premultiply(new THREE.Matrix4().makeRotationAxis(axis, tilt))
      .premultiply(new THREE.Matrix4().makeRotationY((R() - 0.5) * 0.06))
      .premultiply(new THREE.Matrix4().makeTranslation(pivot.x + out.x * 0.03 * nz, pivot.y, pivot.z + out.z * 0.03 * nz));
  }
  const B = Y.get(c.plinth ? 'plinth' : 'wallStones', 2, 'stone', lost);
  const L = curvedFrame(th0, y0, rFace, face, rRef);
  addBlock(B, L, A, Bh, depth, {
    seed, nu: c.plinth ? 13 : 11, nv: c.plinth ? 8 : 7,
    bevel: c.plinth ? 0.05 : 0.03 + seed * 0.015,
    pillow: c.plinth ? 0.014 : 0.016 + seed * 0.016, rough: 0.02,
    chip: seed > 0.72 || (dTop < 1.4 && seed > 0.3),
    matrix,
    colorOpts: { moss: (dTop < 1.2 ? 0.15 : 0) + (face < 0 ? 0.04 : 0), lichen: face < 0 ? -0.15 : 0, shade: face < 0 ? 0.78 : 1 },
  });
  Y.count(lost ? 'Wall stones (fallen in the ruin)' : 'Wall stones', 1);
  WALL.stones.push({ face, th: thc, y0: c.y0, y1: c.y1, lost, top, depth });
  // core behind this stone (rubble & lime mortar between the two faces)
  const coreIn = face > 0 ? ri + Math.min(0.6, 0.5 * T) : ri + depth;
  const coreOut = face > 0 ? ro - depth : ro - Math.min(0.55, 0.5 * T);
  if (coreOut - coreIn > 0.04 && !c.plinth) {
    const CB = Y.get('core', 2, 'core', lost);
    // behind an outside stone the core must stay clear of the wider inside openings (splays)
    let pieces = [[Math.min(t0, t1), Math.max(t0, t1)]];
    if (face > 0) {
      const rm = (ri + ro) / 2;
      for (const [zc, zh] of zones(-1, c.y0, c.y1, rm)) {
        const za = zc - zh, zb = zc + zh; const nx = [];
        for (const [pa, pb] of pieces) {
          // compare on the wrapped circle
          const off = Math.round(((pa + pb) / 2 - zc) / 360) * 360; const A0 = za + off, B0 = zb + off;
          if (pb <= A0 || pa >= B0) { nx.push([pa, pb]); continue; }
          if (pa < A0) nx.push([pa, A0]); if (pb > B0) nx.push([B0, pb]);
        }
        pieces = nx;
      }
    }
    for (const [pa, pb] of pieces) {
      if ((pb - pa) * D2R * ri < 0.04) continue;
      const ta = pa * D2R + 0.004, tb = pb * D2R - 0.004;
      addCore(CB, ta, tb, c.y0 + (face > 0 ? 0 : 0.003), c.y1 - (face > 0 ? 0.004 : 0.008), coreIn, coreOut, seed);
    }
    WALL.cores.push({ th: thc, y1: c.y1, rIn: coreIn, rOut: coreOut, exposed: !lost && (dTop < c.y1 - c.y0 + 0.05) });
  }
}

// curved slab of core with a rough top (only the top and ends ever show)
function addCore(B, ta, tb, y0, y1, r0, r1, seed) {
  const n = Math.max(2, Math.ceil((tb - ta) * 3 / 0.15));
  const m = 3;
  const pts = [], cols = [];
  const col = (x, y, z, top) => {
    const k = 0.8 + 0.4 * (fbm(x * 4, y * 4, z * 4, 3) + 0.5);
    const c = top ? PAL.mortar : PAL.core;
    const s = stoneColor(x, y, z, top ? 1 : 0, seed, false, { moss: top ? 0.1 : -0.2 });
    return [(c[0] * 0.6 + s[0] * 0.4) * k, (c[1] * 0.6 + s[1] * 0.4) * k, (c[2] * 0.6 + s[2] * 0.4) * k];
  };
  // grid over (t, radial) on top and bottom
  const grid = (y, isTop) => {
    const base = B.vcount; const P = [], C = [];
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const t = ta + (tb - ta) * i / n, r = r0 + (r1 - r0) * j / m;
      const x = r * Math.sin(t), z = r * Math.cos(t);
      const yy = y + (isTop ? 0.04 * fbm(x * 3 + seed, y, z * 3, 3) : 0);
      P.push([x, yy, z]); C.push(col(x, yy, z, isTop));
    }
    B.addVerts(P, C);
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const a = base + j * (n + 1) + i, b = a + 1, c = a + n + 2, d = a + n + 1;
      if (isTop) B.quad(a, d, c, b); else B.quad(a, b, c, d);
    }
    return base;
  };
  const tTop = grid(y1, true), tBot = grid(y0, false);
  // ends
  for (const [i, s] of [[0, 1], [n, -1]]) {
    const t = ta + (tb - ta) * i / n;
    const P = [], C = [];
    for (const r of [r0, r1]) for (const y of [y0, y1]) { const x = r * Math.sin(t), z = r * Math.cos(t); P.push([x, y, z]); C.push(col(x, y, z, false)); }
    const b = B.addVerts(P, C);
    if (s > 0) B.quad(b, b + 1, b + 3, b + 2); else B.quad(b, b + 2, b + 3, b + 1);
  }
  B.pieces++;
}
