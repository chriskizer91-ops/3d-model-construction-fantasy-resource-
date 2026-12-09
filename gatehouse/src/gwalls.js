// GATEHOUSE MASONRY — laid course by course like the watchtower:
// round towers (outer + inner faces, openings framed by the courses), the gate block's
// faces, the passage walls, the pointed vault laid in courses with transverse ribs,
// arch orders round both gate openings, corbel rings, parapets and merlons, curtain walls.
import * as THREE from 'three';
import { rng, fbm, noise3, clamp } from './util.js';
import { G, D2R, towerR, TOWERS, TDOOR, winFor, towerTop, inPointed, pointedHalfWidth, CURTAIN, curtainTop, wrapDeg } from './gplan.js';
import { addBlock, addRubble, curvedFrame, stoneColor } from './stone.js';

const R = rng(4404);
// courses run between fixed lines (vault spring, wall-walk, crenel sills, roof, merlons) so every
// level the plan needs is a real bed joint
export const COURSES = [];
{ const lines = [0, 0.6, G.spring, G.walk, 13.9, G.roof, 15.0, G.merlon0, G.merlonTop + 0.4];
  COURSES.push({ y0: 0, y1: 0.6, plinth: true });
  for (let i = 1; i < lines.length - 1; i++) {
    const a = lines[i], b = lines[i + 1], n = Math.max(1, Math.round((b - a) / G.course));
    let y = a; for (let k = 0; k < n; k++) { const y1 = k === n - 1 ? b : a + (b - a) * (k + 1) / n + (R() - 0.5) * 0.04; COURSES.push({ y0: y, y1 }); y = y1; }
  } }

// split a free interval [a,b] (metres along a face) into stones
function split(a, b, len) {
  const L = b - a, n = Math.max(1, Math.round(L / len)), cuts = [a];
  for (let i = 1; i < n; i++) cuts.push(a + L * (i + (R() - 0.5) * 0.4) / n);
  cuts.push(b); const out = []; for (let i = 0; i < n; i++) out.push([cuts[i], cuts[i + 1]]); return out;
}
// free intervals of [lo,hi] minus centred zones [[c,h]]
function free(lo, hi, zs) {
  const iv = zs.map(([c, h]) => [c - h, c + h]).sort((p, q) => p[0] - q[0]);
  const out = []; let cur = lo;
  for (const [a, b] of iv) { if (b <= cur) continue; if (a > cur) out.push([cur, Math.min(a, hi)]); cur = Math.max(cur, b); if (cur >= hi) break; }
  if (cur < hi) out.push([cur, hi]);
  return out.filter(([a, b]) => b - a > 0.06);
}
const stoneOpts = (seed, extra = {}) => ({ seed, nu: 9, nv: 6, bevel: 0.03 + seed * 0.015, pillow: 0.014 + seed * 0.014, rough: 0.018, chip: seed > 0.7, ...extra });

const overlap = (iv, a, b) => { let o = 0; for (const [p, q] of iv) o += Math.max(0, Math.min(b, q) - Math.max(a, p)); return o; };
const touches = (iv, x) => iv.some(([p, q]) => Math.abs(p - x) < 0.02 || Math.abs(q - x) < 0.02);
// ---- a flat face: origin o (x,z), t = along the face (to the right seen from outside), n = outward
export function layFlat(Y, f) {
  const { o, t, n } = f;
  const L0 = (u0, y0) => (a, b, c) => [o[0] + t[0] * (u0 + a) + n[0] * c, y0 + b, o[1] + t[1] * (u0 + a) + n[1] * c];
  let lostBelow = [];                    // stones that fell from the course below (ruin, not openings)
  for (const [ci, c] of COURSES.entries()) {
    if (c.y0 < (f.yMin ?? 0) - 0.01 || c.y1 > (f.yMax ?? 99) + 0.01) continue;
    const zs = f.zones ? f.zones(c.y0, c.y1) : [];
    const cand = [], lost = [];
    for (const [a, b] of free(f.u0, f.u1, zs)) {
      for (const [s0, s1] of split(a, b, f.len || 0.55)) {
        const um = (s0 + s1) / 2;
        const top = f.top ? f.top(um) : 99;
        // a stone stays only below the break line and with stone under at least half of it
        if (c.y1 > top + 0.03 || overlap(lostBelow, s0, s1) > 0.5 * (s1 - s0)) { lost.push([s0, s1]); continue; }
        cand.push([s0, s1]);
      }
    }
    // a lone stone left standing on a broken edge, with fallen stones on both sides, falls too
    const keep = cand.filter(([s0, s1]) => { const iso = touches(lost, s0) && touches(lost, s1); if (iso) lost.push([s0, s1]); return !iso; });
    for (const [s0, s1] of keep) {
      const um = (s0 + s1) / 2;
      const wx = o[0] + t[0] * um, wz = o[1] + t[1] * um;
      if (f.skip && f.skip(wx, wz, c.y0)) continue;
      const B = Y.get(f.name || 'wallStones', f.stage || 2, 'stone');
      const J = G.joint, seed = R();
      const depth = typeof f.depth === 'function' ? f.depth(c) : (f.depth || 0.5);
      addBlock(B, L0(s0 + J, c.y0 + J), s1 - s0 - 2 * J, c.y1 - c.y0 - 2 * J, depth, stoneOpts(seed, { colorOpts: f.colorOpts || {}, nu: c.plinth ? 11 : 9 }));
      Y.count('Wall stones');
    }
    if (lost.length) Y.count('Stones fallen from the ruin', lost.length);
    lostBelow = lost;
  }
}

// ---- a round tower face (outer side=+1, inner side=-1) ------------------------------------
const ovDeg = (iv, a, b) => { let o = 0; for (const [p, q] of iv) for (const k of [-360, 0, 360]) o += Math.max(0, Math.min(b, q + k) - Math.max(a, p + k)); return o; };
const touchDeg = (iv, x) => iv.some(([p, q]) => [-360, 0, 360].some((k) => Math.abs(p + k - x) < 0.6 || Math.abs(q + k - x) < 0.6));
function layRing(Y, T, side, f) {
  let lostBelow = [];
  for (const [ci, c] of COURSES.entries()) {
    if (c.y0 < f.yMin - 0.01 || c.y1 > f.yMax + 0.01) continue;
    const cand = [], lost = [];
    const ym = (c.y0 + c.y1) / 2, r = f.rFace(ym);
    const zs = (f.zones ? f.zones(c.y0, c.y1, r) : []);
    const target = side > 0 ? 0.52 : 0.46;
    const off = (ci % 2 ? 0.5 : 0) * target / r / D2R + R() * 4;
    for (const [a, b] of free(-180 + off, 180 + off, zs.map(([zc, zh]) => [((zc - off + 540) % 360) - 180 + off, zh]).concat(
      zs.map(([zc, zh]) => [((zc - off + 540) % 360) - 180 + off + 360, zh]), zs.map(([zc, zh]) => [((zc - off + 540) % 360) - 180 + off - 360, zh])))) {
      const L = (b - a) * D2R * r; const n = Math.max(1, Math.round(L / target));
      for (let k = 0; k < n; k++) {
        const t0 = a + (b - a) * (k + (k ? (R() - 0.5) * 0.35 : 0)) / n, t1 = a + (b - a) * (k + 1 + (k < n - 1 ? (R() - 0.5) * 0.35 : 0)) / n;
        const thc = (t0 + t1) / 2;
        if (c.y1 > f.top(thc) + 0.03 || ovDeg(lostBelow, t0, t1) > 0.5 * (t1 - t0)) { lost.push([t0, t1]); continue; }
        cand.push([t0, t1]);
      }
    }
    for (const [t0, t1] of cand) {
      if (touchDeg(lost, t0) && touchDeg(lost, t1)) { lost.push([t0, t1]); continue; }
      {
        const thc = (t0 + t1) / 2;
        const wx = T.cx + r * Math.sin(thc * D2R), wz = T.cz + r * Math.cos(thc * D2R);
        if (f.skip && f.skip(wx, wz, c.y0)) continue;
        const gap = G.joint / r / D2R;
        const th0 = (side > 0 ? t0 + gap : t1 - gap) * D2R;
        const A = (t1 - t0 - 2 * gap) * D2R * r;
        const Lf = curvedFrame(th0, c.y0 + G.joint, f.rFace, side, r);
        const Lw = (aa, bb, cc) => { const p = Lf(aa, bb, cc); return [p[0] + T.cx, p[1], p[2] + T.cz]; };
        const seed = R();
        addBlock(Y.get(f.name || 'towerStones', 2, 'stone'), Lw, A, c.y1 - c.y0 - 2 * G.joint, f.depth(c), stoneOpts(seed, { nu: c.plinth ? 12 : 9, nv: c.plinth ? 7 : 6, colorOpts: { shade: side < 0 ? 0.82 : 1, ...(f.colorOpts || {}) } }));
        Y.count('Wall stones');
      }
    }
    if (lost.length) Y.count('Stones fallen from the ruin', lost.length);
    lostBelow = lost;
  }
}

// pointed arch ring of voussoirs. F: {o:[x,z] centre on the face line, t, n}, face depth d0..d1 along n
export function pointedRing(Y, F, w, spring, thick, d0, d1, nStones, opts = {}) {
  const h = w / 2;
  const B = Y.get(opts.name || 'archStones', opts.stage || 3, 'stone');
  const P = (u, y, d) => [F.o[0] + F.t[0] * u + F.n[0] * d, y, F.o[1] + F.t[1] * u + F.n[1] * d];
  const half = Math.ceil(nStones / 2);
  for (const sideArc of [-1, 1]) {
    // left arc: centre +h, angle 180 → 120 ; right arc: centre −h, angle 60 → 0 (built apex → springing for winding)
    const cx = sideArc < 0 ? h : -h;
    const aS = sideArc < 0 ? Math.PI : 0, aE = sideArc < 0 ? Math.PI * 2 / 3 : Math.PI / 3;
    for (let k = 0; k < half; k++) {
      const g = 0.01 / w;
      const f0 = aS + (aE - aS) * k / half, f1 = aS + (aE - aS) * (k + 1) / half;
      const key = k === half - 1;
      const ext = thick * (key ? 1.25 : 1);
      // a runs across the face (so the face points along +n): for the left arc go f0→f1, right arc f1→f0
      const L = (a, b, c) => {
        const ph = sideArc < 0 ? f0 + g + (f1 - f0 - 2 * g) * a : f1 - g - (f1 - f0 - 2 * g) * a;
        const rr = w + b;
        return P(cx + rr * Math.cos(ph), spring + rr * Math.sin(ph), d1 + c);
      };
      addBlock(B, L, 1, ext, d1 - d0, stoneOpts(R(), { nu: 7, nv: 5, bevel: 0.025, ...opts.stone }));
      Y.count('Arch voussoirs');
    }
  }
}

export function buildMasonry(Y) {
  towers(Y);
  gateBlock(Y);
  passage(Y);
  curtains(Y);
}

function insideBlock(x, z, pad = 0.05) { return Math.abs(x) < G.BX + pad && Math.abs(z) < G.BZ + pad; }

function towers(Y) {
  for (const T of TOWERS) {
    const wins = winFor(T);
    const top = (th) => towerTop(T, th);
    const winZones = (y0, y1, r, inner) => {
      const z = [];
      for (const w of wins) {
        const a = inner ? w.y0 - 0.35 : w.y0, b = inner ? w.y1 + 0.45 : w.y1;
        if (y0 < b && y1 > a) z.push([w.th, ((inner ? 1.05 : w.w) / 2) / r / D2R]);
      }
      return z;
    };
    // the shaft: outer face (hidden parts inside the gate block are skipped)
    layRing(Y, T, 1, {
      yMin: 0, yMax: G.roof, rFace: towerR,
      top, depth: () => 0.62,
      zones: (y0, y1, r) => winZones(y0, y1, r, false),
      skip: (x, z) => insideBlock(x, z, 0.25),
    });
    // inner face, with the doorway from the passage and the windows' splays
    layRing(Y, T, -1, {
      yMin: 0, yMax: G.roof - 0.25, rFace: () => G.Rin,
      top, depth: () => 0.62,
      zones: (y0, y1, r) => {
        const z = winZones(y0, y1, r, true);
        if (y0 < TDOOR.apex + 0.35) { const hw = Math.max(pointedHalfWidth(TDOOR.w, TDOOR.spring, y0), pointedHalfWidth(TDOOR.w, TDOOR.spring, y1), y0 < TDOOR.spring ? TDOOR.w / 2 : 0.15) + 0.02; z.push([T.doorTh, hw / r / D2R]); }
        return z;
      },
    });
    Y.count('Towers');
    // parapet (oversailing on the corbel ring): outer and inner faces, merlons above G.merlon0
    const rP = G.R + G.parapetOut, rPi = rP - G.parapetT;
    const pitch = 0.95 + 0.62, nM = Math.round(2 * Math.PI * rP / pitch), step = 360 / nM;
    const crenels = (y0, r) => (y0 >= G.merlon0 - 0.01 ? [...Array(nM).keys()].map((k) => [-180 + k * step + step * 0.8, (0.62 / 2) / r / D2R]) : []);
    for (const [side, rf] of [[1, rP], [-1, rPi]]) {
      layRing(Y, T, side, { yMin: G.roof, yMax: G.merlonTop + 0.5, rFace: () => rf, top, depth: () => G.parapetT / 2 + 0.01,
        zones: (y0, y1, r) => crenels(y0, r), name: 'parapetStones' });
    }
    // corbel ring: stepped brackets carrying the parapet (machicolations)
    const CB = Y.get('corbels', 3, 'stone');
    const nC = Math.round(2 * Math.PI * G.R / 0.82);
    for (let k = 0; k < nC; k++) {
      const th = (k + 0.5) * 360 / nC - 180;
      if (G.roof > top(th) + 0.2) continue;
      if (insideBlock(T.cx + G.R * Math.sin(th * D2R), T.cz + G.R * Math.cos(th * D2R), 0.4)) continue;
      for (let s = 0; s < 3; s++) {
        const y = G.roof - 0.8 + s * 0.27 + 0.13, out = 0.08 + s * 0.1, r = G.R + out / 2 + 0.02;
        const m = new THREE.Matrix4().makeRotationY(th * D2R).setPosition(T.cx + r * Math.sin(th * D2R), y, T.cz + r * Math.cos(th * D2R));
        addRubble(CB, m, 0.34, 0.25, 0.3 + out, R(), { lumpy: 0.02, colorOpts: { moss: 0.05 } });
      }
      Y.count('Corbels');
    }
    // band courses (string courses) and the chamfered plinth
    const BB = Y.get('bands', 3, 'stone');
    for (const yb of G.bands) bandRing(BB, T, yb, G.bandH, G.bandOut, top);
    bandRing(BB, T, 1.25, 0.3, 0.42, top, true);
    // window dressings: frame stones, splays, glow
    for (const w of wins) if (w.y1 + 0.5 < top(w.th)) towerWindow(Y, T, w);
    // the doorway tunnel from the passage into the tower
    doorTunnel(Y, T);
  }
}

function bandRing(B, T, y0, H, out, top, plinth = false) {
  const n = 120;
  for (let k = 0; k < n; k++) {
    const a = -180 + k * 360 / n, b = a + 360 / n - 0.25, c = (a + b) / 2;
    if (y0 + H > top(c) - 0.02) continue;
    const x = T.cx + G.R * Math.sin(c * D2R), z = T.cz + G.R * Math.cos(c * D2R);
    if (insideBlock(x, z, 0.3)) continue;
    const prof = plinth ? [[-0.02, 0], [out, 0], [out, 0.12], [0.02, H]] : [[-0.02, 0], [out - 0.03, 0], [out, 0.04], [out, H - 0.08], [out - 0.06, H], [-0.02, H]];
    const pts = [], cols = [];
    for (const t of [a, b]) for (const [dr, dy] of prof) {
      const r = towerR(y0 + dy) + dr; const p = [T.cx + r * Math.sin(t * D2R), y0 + dy, T.cz + r * Math.cos(t * D2R)];
      pts.push(p); cols.push(stoneColor(p[0], p[1], p[2], dy > H - 0.02 ? 1 : 0, (k * 0.37) % 1, false, { lichen: 0.1 }));
    }
    const base = B.addVerts(pts, cols), m = prof.length;
    for (let j = 0; j < m - 1; j++) B.quad(base + j, base + m + j, base + m + j + 1, base + j + 1);
    B.pieces++;
  }
}

function towerWindow(Y, T, w) {
  const S = Y.get('windowDressings', 3, 'stone'), Gw = Y.get('windowGlow', 3, 'glowWarm');
  const a = w.th * D2R, n = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), t = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
  const P = (u, y, d) => [T.cx + t.x * u + n.x * d, y, T.cz + t.z * u + n.z * d];
  const M = (u, y, d) => new THREE.Matrix4().makeBasis(t, new THREE.Vector3(0, 1, 0), n).setPosition(...P(u, y, d));
  const ro = towerR(w.y0), ri = G.Rin, throat = ro - 0.3;
  // splayed reveal
  const outer = [[-w.w / 2, w.y0], [w.w / 2, w.y0], [w.w / 2, w.y1], [-w.w / 2, w.y1]];
  const inner = [[-0.52, w.y0 - 0.35], [0.52, w.y0 - 0.35], [0.52, w.y1 + 0.45], [-0.52, w.y1 + 0.45]];
  const pts = [], cols = [];
  for (const [lp, d] of [[outer, ro + 0.03], [outer, throat], [inner, ri - 0.01]]) for (let k = 0; k < 4; k++) {
    const [x0, y0] = lp[k], [x1, y1] = lp[(k + 1) % 4];
    for (let q = 0; q < 3; q++) { const s = q / 3; const p = P(x0 + (x1 - x0) * s, y0 + (y1 - y0) * s, d); pts.push(p); cols.push(stoneColor(p[0], p[1], p[2], 0, 0.4, d === throat, {})); }
  }
  const base = S.addVerts(pts, cols), N = 12;
  for (let L = 0; L < 2; L++) for (let k = 0; k < N; k++) { const k1 = (k + 1) % N; S.quad(base + L * N + k, base + L * N + k1, base + (L + 1) * N + k1, base + (L + 1) * N + k); }
  S.pieces++;
  Gw.addGeometry(new THREE.PlaneGeometry(w.w + 0.02, w.y1 - w.y0), M(0, (w.y0 + w.y1) / 2, throat - 0.04), [1, 1, 1]);
  // frame: jamb stones and a pointed head ring proud of the face, sill below
  const sp = w.y1 - w.w * 0.9;
  for (const s of [-1, 1]) {
    let y = w.y0; while (y < sp - 0.05) { const hh = Math.min(0.36, sp - y); addRubble(S, M(s * (w.w / 2 + 0.11), y + hh / 2, ro + 0.04), 0.2, hh - 0.02, 0.32, R(), { lumpy: 0.015 }); y += hh; }
  }
  pointedRing(Y, { o: [T.cx + n.x * (ro + 0.02), T.cz + n.z * (ro + 0.02)], t: [t.x, t.z], n: [n.x, n.z] }, w.w, sp, 0.2, -0.3, 0.06, 6, { name: 'windowDressings' });
  addRubble(S, M(0, w.y0 - 0.07, ro + 0.06), w.w + 0.45, 0.14, 0.34, R(), { colorOpts: { moss: 0.15 } });
  addRubble(S, M(0, w.y0 - 0.42, ri - 0.06), 1.15, 0.14, 0.3, R(), {});
  Y.count('Lancet windows');
}

// the short tunnel through the passage wall and tower wall: jambs, pointed soffit, door leaf swung open
function doorTunnel(Y, T) {
  const sx = -T.side;                         // direction from the tower toward the passage
  const xIn = T.side * (G.PW / 2);                  // the passage face
  const x0 = Math.min(xIn, T.cx + sx * G.Rin), x1 = Math.max(xIn, T.cx + sx * G.Rin);
  const len = x1 - x0 + 0.25;
  const S = Y.get('doorTunnels', 3, 'stone');
  const h = TDOOR.w / 2;
  // jamb stones: faces looking into the tunnel (±z)
  let y = 0;
  while (y < TDOOR.spring - 0.05) {
    const hh = Math.min(0.42, TDOOR.spring - y);
    for (const s of [-1, 1]) {
      const zf = TDOOR.z + s * h;
      // face normal = -s z (into the opening); a along x
      const L = s < 0 ? (a, b, c) => [x0 - 0.1 + a, y + b, zf + c] : (a, b, c) => [x1 + 0.15 - a, y + b, zf - c];
      addBlock(S, L, len, hh - 0.02, 0.35, stoneOpts(R(), { nu: 11, nv: 5 }));
    }
    y += hh;
  }
  // pointed soffit: voussoir strips running the length of the tunnel
  const nS = 8;
  for (let k = 0; k < nS; k++) {
    for (const arc of [-1, 1]) {
      const cx = arc < 0 ? h : -h;
      const aS = arc < 0 ? Math.PI : 0, aE = arc < 0 ? Math.PI * 2 / 3 : Math.PI / 3;
      const f0 = aS + (aE - aS) * k / nS, f1 = aS + (aE - aS) * (k + 1) / nS;
      if (k >= nS / 2) continue;
      const L = (a, b, c) => { const ph = f0 + (f1 - f0) * b; const rr = TDOOR.w - c; const zz = TDOOR.z + cx + rr * Math.cos(ph); return [arc < 0 ? x0 - 0.1 + a : x1 + 0.15 - a, TDOOR.spring + rr * Math.sin(ph), zz]; };
      addBlock(S, L, len, 1, 0.3, stoneOpts(R(), { nu: 11, nv: 4, bevel: 0.02, noCollide: false }));
    }
  }
  // arch rings on both faces
  pointedRing(Y, { o: [xIn, TDOOR.z], t: [0, -sx], n: [sx, 0] }, TDOOR.w, TDOOR.spring, 0.32, -0.35, 0.05, 8, { name: 'doorTunnels' });
  pointedRing(Y, { o: [T.cx + sx * G.Rin, TDOOR.z], t: [0, sx], n: [-sx, 0] }, TDOOR.w, TDOOR.spring, 0.3, -0.35, 0.04, 8, { name: 'doorTunnels' });
  Y.count('Tower doorways');
}

// ---- the gate block ------------------------------------------------------------------------
function gateBlock(Y) {
  const ordersF = [G.PW + 1.3, G.PW + 0.65, G.PW];      // front arch: three orders, stepping in
  const ordersB = [G.PW + 0.8, G.PW];                   // rear: two orders
  const stepD = 0.28;
  for (const face of [1, -1]) {
    const orders = face > 0 ? ordersF : ordersB;
    const z0 = face * G.BZ;
    const o = [0, z0], t = [face, 0], n = [0, face];
    const W0 = orders[0];
    const ringT = 0.45;
    // face stones, cut round the outermost order's extrados; crenels above the wall-walk
    const pitch = 0.95 + 0.62;
    layFlat(Y, {
      o, t, n, u0: -G.BX, u1: G.BX, yMax: 15.0, len: 0.55,
      depth: (c) => (c.y0 >= G.walk - 0.01 ? G.parapetT / 2 + 0.01 : 0.6),
      zones: (y0, y1) => {
        const z = [];
        const hw = Math.max(pointedHalfWidth(W0 + 2 * ringT, G.spring, y0), pointedHalfWidth(W0 + 2 * ringT, G.spring, y1));
        if (y0 < G.spring + (W0 + 2 * ringT) * 0.87) z.push([0, Math.max(hw, y0 < G.spring ? W0 / 2 + ringT : 0) + 0.01]);
        if (face < 0 && y0 < 12.2 && y1 > 11.2) for (const u of [-1.3, 0, 1.3]) z.push([u, 0.09]);     // three slits above the rear arch
        if (y0 >= 13.89) for (let k = -3; k <= 3; k++) z.push([k * pitch + 0.4, 0.31]);
        return z;
      },
      skip: (x, z) => TOWERS.some((T) => Math.hypot(x - T.cx, z - T.cz) < G.R - 0.1),
    });
    // parapet's inner face along the wall-walk
    layFlat(Y, { o: [0, z0 - face * G.parapetT], t: [-face, 0], n: [0, -face], u0: -G.BX + 0.3, u1: G.BX - 0.3, yMin: G.walk - 0.01, yMax: 15.0, depth: G.parapetT / 2,
      zones: (y0) => (y0 >= 13.89 ? [...Array(7).keys()].map((k) => [-(k - 3) * pitch - 0.4, 0.31]) : []), name: 'parapetStones' });
    // side returns of the block (only the bits not swallowed by the towers)
    for (const sx of [-1, 1]) layFlat(Y, { o: [sx * G.BX, 0], t: [0, -sx], n: [sx, 0], u0: -G.BZ, u1: G.BZ, yMax: G.walk, depth: 0.5,
      skip: (x, z) => TOWERS.some((T) => Math.hypot(x - T.cx, z - T.cz) < G.R + 0.15) });
    // arch orders: each a voussoir ring with its jamb stones and a colonnette in the corner
    orders.forEach((w, k) => {
      const dTop = -k * stepD, dBot = -(k + 1) * stepD;
      const F = { o: [0, z0], t, n };
      const thick = k === orders.length - 1 ? 0.42 : 0.3;
      pointedRing(Y, F, w, G.spring, thick, dBot, dTop + 0.02, 14, { name: 'archStones' });
      // jambs
      const S = Y.get('archStones', 3, 'stone');
      for (const s of [-1, 1]) {
        let y = 0; while (y < G.spring - 0.05) {
          const hh = Math.min(0.42, G.spring - y);
          const u = s * (w / 2 + thick / 2);
          const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(t[0], 0, t[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(n[0], 0, n[1])).setPosition(u * t[0], y + hh / 2, z0 + face * (dTop + dBot) / 2);
          addRubble(S, m, thick, hh - 0.02, stepD + 0.02, R(), { lumpy: 0.02 });
          y += hh;
        }
        // colonnette with base and capital in the order's corner
        const cu = s * (w / 2 + 0.11), cz = z0 + face * (dBot + 0.08);
        colonnette(Y, cu * t[0], cz, 0.09, 0, G.spring);
      }
    });
    // reveal between the last order and the vault: passage portal stones (deep)
  }
}

export function colonnette(Y, x, z, r, y0, y1) {
  const S = Y.get('colonnettes', 3, 'stone');
  const col = (v) => stoneColor(v.x, v.y, v.z, 0, 0.82, false, { lichen: 0.05, moss: 0.05 });
  const hgt = y1 - y0 - 0.5;
  S.addGeometry(new THREE.CylinderGeometry(r, r * 1.05, hgt, 14, 4), new THREE.Matrix4().setPosition(x, y0 + 0.28 + hgt / 2, z), col);
  S.addGeometry(new THREE.CylinderGeometry(r * 1.6, r * 1.8, 0.28, 14, 1), new THREE.Matrix4().setPosition(x, y0 + 0.14, z), col);
  S.addGeometry(new THREE.CylinderGeometry(r * 1.9, r * 1.2, 0.22, 14, 1), new THREE.Matrix4().setPosition(x, y1 - 0.11, z), col);
  for (const yy of [y0 + 0.3, y1 - 0.24]) S.addGeometry(new THREE.TorusGeometry(r * 1.15, r * 0.25, 5, 14).rotateX(Math.PI / 2), new THREE.Matrix4().setPosition(x, yy, z), col);
}

// ---- the passage: side walls with pilasters, pointed vault in courses, ribs, ridge, bosses -----
function passage(Y) {
  const h = G.PW / 2;
  const zA = -G.BZ + 2 * 0.28 + 0.01, zB = G.BZ - 3 * 0.28 - 0.01;     // between the inner orders
  for (const sx of [-1, 1]) {
    // wall face at x = sx*h looking into the passage (normal -sx); u runs along z
    layFlat(Y, { o: [sx * h, 0], t: [0, sx], n: [-sx, 0], u0: sx > 0 ? zA : -zB, u1: sx > 0 ? zB : -zA, yMax: G.spring, depth: 0.55, len: 0.6,
      zones: (y0, y1) => {
        const z = [];
        if (y0 < TDOOR.apex + 0.35) z.push([sx * TDOOR.z, Math.max(pointedHalfWidth(TDOOR.w + 0.64, TDOOR.spring, y0), y0 < TDOOR.spring ? TDOOR.w / 2 + 0.32 : 0.2)]);
        return z;
      }, colorOpts: { shade: 0.9 } });
    // lancet slits through to the tower rooms (glowing)
    for (const zz of []) {
      const Gw = Y.get('windowGlow', 3, 'glowWarm');
      Gw.addGeometry(new THREE.PlaneGeometry(0.2, 1.4).rotateY(Math.PI / 2), new THREE.Matrix4().setPosition(sx * (h + 0.2), 3.65, zz), [1, 1, 1]);
      pointedRing(Y, { o: [sx * h, zz], t: [0, sx], n: [-sx, 0] }, 0.2, 4.25, 0.16, -0.25, 0.04, 4, { name: 'archStones' });
    }
    // clustered pilasters under each rib
    for (const zr of G.ribs) for (const dz of [-0.14, 0, 0.14]) colonnette(Y, sx * (h - 0.1 - (dz === 0 ? 0.04 : 0)), zr + dz, dz === 0 ? 0.11 : 0.08, 0, G.spring);
  }
  // vault: stones in courses along the passage, each course a band of the pointed arc
  const V = Y.get('vaultStones', 2, 'stone');
  const nArc = 9;              // courses per half arc
  for (const arc of [-1, 1]) {
    const cx = arc < 0 ? h : -h;
    const aS = arc < 0 ? Math.PI : 0, aE = arc < 0 ? Math.PI * 2 / 3 : Math.PI / 3;
    for (let k = 0; k < nArc; k++) {
      const f0 = aS + (aE - aS) * k / nArc, f1 = aS + (aE - aS) * (k + 1) / nArc;
      for (const [z0, z1] of split(zA, zB, 0.62).map(([a, b]) => (k % 2 ? [a + 0.2, b + 0.2] : [a, b])).filter(([a, b]) => b <= zB + 0.25)) {
        const za = Math.max(zA, z0), zb = Math.min(zB, z1);
        const g = 0.012;
        // face looks toward the arc centre; a along z (direction chosen so the face points inward)
        const L = (a, b, c) => {
          const ph = f0 + (f1 - f0) * (b + g / G.PW) * 0.999;
          const rr = G.PW - c;
          const zz = arc < 0 ? zb - g - a : za + g + a;
          return [cx + rr * Math.cos(ph), G.spring + rr * Math.sin(ph), zz];
        };
        addBlock(V, L, zb - za - 2 * g, 1 - 2 * g / G.PW, 0.4, stoneOpts(R(), { nu: 9, nv: 5, colorOpts: { shade: 0.88, moss: -0.1 } }));
        Y.count('Vault stones');
      }
    }
  }
  // transverse ribs, a ridge rib and carved bosses
  for (const zr of G.ribs) {
    pointedRing(Y, { o: [0, zr + 0.19], t: [1, 0], n: [0, 1] }, G.PW - 0.3, G.spring, 0.3, -0.38, 0, 12, { name: 'ribs' });
    boss(Y, 0, G.apex - 0.18, zr);
  }
  const RB = Y.get('ribs', 3, 'stone');
  for (let z = zA; z < zB - 0.1; z += 0.6) addRubble(RB, new THREE.Matrix4().setPosition(0, G.apex - 0.06, Math.min(z + 0.3, zB - 0.3)), 0.2, 0.14, 0.58, R(), { lumpy: 0.01, noCollide: true });
}
function boss(Y, x, y, z) {
  const B = Y.get('bosses', 3, 'bronze');
  const col = (v) => { const k = 0.75 + 0.3 * noise3(v.x * 9, v.y * 9, v.z * 9); return [0.62 * k, 0.44 * k, 0.3 * k]; };
  for (let i = 0; i < 4; i++) { const g = new THREE.SphereGeometry(0.09, 8, 6); g.scale(1, 0.6, 1.6); g.rotateY(i * Math.PI / 4); B.addGeometry(g, new THREE.Matrix4().setPosition(x, y - 0.05, z), col); }
  B.addGeometry(new THREE.SphereGeometry(0.08, 10, 8), new THREE.Matrix4().setPosition(x, y - 0.1, z), col);
}

// ---- ruined curtain walls ---------------------------------------------------------------------
function curtains(Y) {
  for (const C of CURTAIN) {
    const nrm = [C.dir[1], -C.dir[0]];          // left of travel
    for (const s of [1, -1]) {
      const n = [nrm[0] * s, nrm[1] * s];
      const o = [C.x0 + n[0] * C.thick / 2, C.z0 + n[1] * C.thick / 2];
      // t must point right when seen from outside: t = (n.z, -n.x)... keep a consistent right-hand frame
      const t = [n[1], -n[0]];
      const sign = t[0] * C.dir[0] + t[1] * C.dir[1];       // +1 if t runs with the wall direction
      layFlat(Y, { o, t, n, u0: sign > 0 ? 0 : -C.len, u1: sign > 0 ? C.len : 0, yMax: 9.5, depth: C.thick / 2 + 0.01, name: 'curtainStones',
        top: (u) => curtainTop(C, Math.abs(u)),
        zones: (y0, y1) => { const w = C.win; const z = []; if (y1 > w.y0 && y0 < w.spring + w.w * 0.87 + 0.3) z.push([sign * w.u, Math.max(pointedHalfWidth(w.w, w.spring, y0), y0 < w.spring ? w.w / 2 : 0.12)]); return z; },
        skip: (x, z) => TOWERS.some((T) => Math.hypot(x - T.cx, z - T.cz) < G.R + 0.05) });
    }
    // window reveal: arch rings on both faces
    const P = [C.x0 + C.dir[0] * C.win.u, C.z0 + C.dir[1] * C.win.u];
    for (const s of [1, -1]) { const n = [nrm[0] * s, nrm[1] * s]; pointedRing(Y, { o: [P[0] + n[0] * C.thick / 2, P[1] + n[1] * C.thick / 2], t: [n[1], -n[0]], n }, C.win.w, C.win.spring, 0.26, -0.35, 0.04, 8, { name: 'curtainStones' }); }
    Y.count('Curtain walls');
  }
}
