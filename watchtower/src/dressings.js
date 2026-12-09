// DRESSINGS — the worked stone and metal that frame the openings:
// door (columns, voussoir arch, jambs, barrel soffit, oak leaves with iron straps, steps),
// arrow slits (sill, lancet head, splayed reveal, warm light in the throat),
// shrine niche (columns, archivolt, bronze bowl, violet flame), carved bronze-stone bands.
import * as THREE from 'three';
import { rng, fbm, noise3, hex, mix3, clamp } from './util.js';
import { PLAN, D2R, outerR, innerR, SLITS, DOOR, NICHE, SHELF, halfDeg, standingTop, wrapDeg } from './plan.js';
import { addBlock, addRubble, stoneColor, PAL } from './stone.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const R = rng(77);
const V3 = THREE.Vector3;

// local frame on the wall at azimuth th (deg): t = along the wall (to the right seen
// from outside), u = up, n = outward normal, o = point on the axis at height y
export function frame(th) {
  const a = th * D2R;
  return { t: new V3(Math.cos(a), 0, -Math.sin(a)), u: new V3(0, 1, 0), n: new V3(Math.sin(a), 0, Math.cos(a)) };
}
// point: x along t, y height, d distance from the tower axis along n
const at = (F, x, y, d) => [F.t.x * x + F.n.x * d, y, F.t.z * x + F.n.z * d];
const mat = (F, x, y, d) => new THREE.Matrix4().makeBasis(F.t, F.u, F.n).setPosition(...at(F, x, y, d));

export function bronzeColor(x, y, z, edge) {
  const n = fbm(x * 3, y * 3, z * 3, 3);
  let c = mix3(hex(0x9a6a32), hex(0xc8954a), clamp(0.5 + n, 0, 1));
  const grime = clamp(0.4 + fbm(x * 1.2 + 5, y * 1.2, z * 1.2, 3) * 1.4, 0, 1);
  c = mix3(c, hex(0x4a3220), grime * 0.35);
  if (noise3(x * 2, y * 2 + 4, z * 2) > 0.32) c = mix3(c, hex(0x6f7a3c), 0.4); // a little moss
  const e = edge ? 0.7 : 1;
  return [c[0] * e, c[1] * e, c[2] * e];
}
const woodColor = (x, y, z, k = 1) => {
  const g = Math.sin((x * 37 + z * 37 + fbm(x * 2, y * 0.3, z * 2, 3) * 6)) * 0.5 + 0.5;
  const c = mix3(hex(0x5a3a22), hex(0x7d5634), g * 0.7 + fbm(x * 9, y * 0.8, z * 9, 2) * 0.3);
  return [c[0] * k, c[1] * k, c[2] * k];
};
const ironColor = (x, y, z) => mix3(hex(0x2a2624), hex(0x5a3a26), clamp(0.3 + fbm(x * 8, y * 8, z * 8, 2), 0, 1));

// ---- generic hollow (recess) from a 2D outline, facing outward along +n -------------
function addHollow(B, F, outline, dFace, depth, colorFn, steps = 4) {
  const n = outline.length;
  const pts = [], cols = [];
  for (let s = 0; s <= steps; s++) {
    const d = dFace - depth * s / steps;
    for (const [x, y] of outline) { const p = at(F, x, y, d); pts.push(p); cols.push(colorFn(p, s / steps)); }
  }
  const base = B.addVerts(pts, cols);
  for (let s = 0; s < steps; s++) for (let k = 0; k < n; k++) {
    const k1 = (k + 1) % n;
    const F0 = base + s * n + k, F1 = base + s * n + k1, B1 = base + (s + 1) * n + k1, B0 = base + (s + 1) * n + k;
    B.quad(F0, F1, B1, B0);
  }
  // back
  const v2 = outline.map(([x, y]) => new THREE.Vector2(x, y));
  const tris = THREE.ShapeUtils.triangulateShape(v2, []);
  const bp = [], bc = [];
  for (const [x, y] of outline) { const p = at(F, x, y, dFace - depth); bp.push(p); bc.push(colorFn(p, 1)); }
  const bb = B.addVerts(bp, bc);
  for (const [a, b, c] of tris) {
    const A = v2[a], Bv = v2[b], C = v2[c];
    const cross = (Bv.x - A.x) * (C.y - A.y) - (Bv.y - A.y) * (C.x - A.x);
    if (cross > 0) B.tri(bb + a, bb + b, bb + c); else B.tri(bb + a, bb + c, bb + b);
  }
  B.pieces++;
}
// rect + semicircular (or pointed) arch outline, CCW seen from the front
function archOutline(w, y0, spring, pointed = false, seg = 14) {
  const h = w / 2, o = [[-h, y0], [h, y0], [h, spring]];
  for (let i = 1; i < seg; i++) {
    const a = Math.PI * i / seg;
    if (!pointed) o.push([h * Math.cos(a), spring + h * Math.sin(a)]);
    else { // two arcs of radius w meeting at the apex (equilateral lancet)
      const left = i > seg / 2; const k = left ? (i - seg / 2) / (seg / 2) : i / (seg / 2);
      if (!left) { const ang = (Math.PI / 3) * k; o.push([-h + w * Math.cos(ang), spring + w * Math.sin(ang)]); }
      else { const ang = Math.PI / 3 * (1 - k); o.push([h - w * Math.cos(ang), spring + w * Math.sin(ang)]); }
    }
  }
  o.push([-h, spring]);
  return o;
}

// ---- shaped plate with a hole (lancet heads) -----------------------------------------
function plateWithHole(w, hgt, holeW, holeSpring, pointed, depth) {
  const sh = new THREE.Shape();
  sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, hgt); sh.lineTo(-w / 2, hgt); sh.lineTo(-w / 2, 0);
  const hole = new THREE.Path();
  const o = archOutline(holeW, -0.01, holeSpring, pointed, 16);
  hole.moveTo(o[0][0], o[0][1]); for (let i = 1; i < o.length; i++) hole.lineTo(o[i][0], o[i][1]);
  hole.lineTo(o[0][0], o[0][1]);
  sh.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1, curveSegments: 12 });
  g.translate(0, 0, -depth);
  return g;
}

// ---- band sweep: a moulded profile run around the tower ------------------------------
function sweep(B, profile, th0, th1, y0, rFn, side, colorFn, segPerM = 6) {
  const r0 = rFn(y0 + 0.2);
  const n = Math.max(2, Math.ceil(Math.abs(th1 - th0) * D2R * r0 * segPerM));
  const m = profile.length;
  const pts = [], cols = [];
  for (let i = 0; i <= n; i++) {
    const t = (th0 + (th1 - th0) * i / n) * D2R;
    for (let j = 0; j < m; j++) {
      const [dr, dy] = profile[j]; const y = y0 + dy; const r = rFn(y) + side * dr;
      const p = [r * Math.sin(t), y, r * Math.cos(t)]; pts.push(p); cols.push(colorFn(p, j));
    }
  }
  const base = B.addVerts(pts, cols);
  for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) {
    const a = base + i * m + j, b = a + m, c = b + 1, d = a + 1;
    if (side > 0) B.quad(a, b, c, d); else B.quad(a, d, c, b);
  }
  // end caps
  for (const i of [0, n]) {
    const P = [], C = [];
    const t = (th0 + (th1 - th0) * i / n) * D2R;
    for (let j = 0; j < m; j++) { const [dr, dy] = profile[j]; const y = y0 + dy; const r = rFn(y) + side * dr; P.push([r * Math.sin(t), y, r * Math.cos(t)]); C.push(colorFn(P[j], j)); }
    const b0 = B.addVerts(P, C);
    for (let j = 1; j < m - 1; j++) { if ((i === 0) === (side > 0)) B.tri(b0, b0 + j + 1, b0 + j); else B.tri(b0, b0 + j, b0 + j + 1); }
  }
  B.pieces++;
}
function bandProfile(H, out) {
  const p = [[-0.02, 0], [out - 0.04, 0]];
  const roll = (cy, a0, a1) => { for (let i = 0; i <= 6; i++) { const a = a0 + (a1 - a0) * i / 6; p.push([out - 0.04 + 0.04 * Math.cos(a), cy + 0.04 * Math.sin(a)]); } };
  roll(0.04, -Math.PI / 2, Math.PI / 2);
  p.push([out - 0.05, 0.085], [out - 0.05, H - 0.085]);
  roll(H - 0.04, -Math.PI / 2, Math.PI / 2);
  p.push([-0.02, H]);
  return p;
}
// medallion: ring + cross + boss (+ four pellets)
let MEDAL = null;
function medallion() {
  if (MEDAL) return MEDAL;
  const parts = [];
  const ring = new THREE.TorusGeometry(0.085, 0.016, 8, 28); parts.push(ring);
  const ring2 = new THREE.TorusGeometry(0.05, 0.009, 6, 20); ring2.translate(0, 0, 0.006); parts.push(ring2);
  const bar = new THREE.BoxGeometry(0.15, 0.018, 0.022); parts.push(bar.clone(), bar.clone().rotateZ(Math.PI / 2));
  const boss = new THREE.SphereGeometry(0.024, 10, 6); boss.scale(1, 1, 0.7); boss.translate(0, 0, 0.01); parts.push(boss);
  for (let k = 0; k < 4; k++) { const s = new THREE.SphereGeometry(0.011, 6, 4); const a = Math.PI / 4 + k * Math.PI / 2; s.translate(Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0.012); parts.push(s); }
  MEDAL = mergeGeometries(parts.map((g) => g.toNonIndexed()));
  return MEDAL;
}

// ---------------------------------------------------------------------------------------
export function buildDressings(Y) {
  bands(Y);
  door(Y);
  slits(Y);
  niche(Y);
}

function bands(Y) {
  const out = PLAN.bandOut, H = PLAN.bandH;
  const prof = bandProfile(H, out);
  const col = (p, j) => bronzeColor(p[0], p[1], p[2], j === 0 || j === prof.length - 1);
  const doorHalf = (DOOR.w / 2 + 0.55) / outerR(3.2) / D2R;
  for (const y0 of PLAN.bands) {
    const r = outerR(y0 + H / 2);
    const len = 0.66; const n = Math.round(2 * Math.PI * r / len); const step = 360 / n;
    for (let k = 0; k < n; k++) {
      const a = -180 + k * step + 2.5, b = a + step - 0.12;
      const c = (a + b) / 2;
      if (y0 + H > standingTop(c) - 0.02) { continue; }
      if (y0 < 4 && Math.abs(wrapDeg(c - DOOR.th)) < doorHalf + step / 2) continue;
      const B = Y.get('bandStones', 3, 'bronze');
      sweep(B, prof, a, b, y0, outerR, 1, col);
      Y.count('Carved band stones');
      // medallion on the frieze
      const F = frame(c); const rr = outerR(y0 + H / 2) + out - 0.045;
      const M = mat(F, 0, y0 + H / 2, rr);
      const MB = Y.get('medallions', 3, 'bronze');
      MB.addGeometry(medallion(), M, (v) => bronzeColor(v.x, v.y, v.z, false).map((x) => x * 1.12));
      Y.count('Medallions');
    }
  }
  // the inside band (rail of the stair hall)
  const yi = 9.65, ri = innerR(0);
  const prof2 = bandProfile(0.3, 0.07);
  const zs = [];
  for (const s of SLITS) if (yi < s.y1 + 0.42 && yi + 0.3 > s.y0 - 0.3) zs.push([s.th, halfDeg(1.0, ri)]);
  const n = Math.round(2 * Math.PI * ri / 0.6), step = 360 / n;
  for (let k = 0; k < n; k++) {
    const a = -180 + k * step, b = a + step - 0.15, c = (a + b) / 2;
    if (yi + 0.3 > standingTop(c) - 0.02) continue;
    if (zs.some(([zc, zh]) => Math.abs(wrapDeg(c - zc)) < zh + step / 2)) continue;
    // inside faces run the other way: pass angles reversed so caps face out
    sweep(Y.get('bandStones', 3, 'bronze'), prof2, b, a, yi, innerR, -1, (p, j) => bronzeColor(p[0], p[1], p[2], j === 0));
    Y.count('Carved band stones');
    const F = frame(c); const M = mat(F, 0, yi + 0.15, ri - 0.07 + 0.045).multiply(new THREE.Matrix4().makeRotationY(Math.PI)).scale(new V3(0.8, 0.8, 0.8));
    Y.get('medallions', 3, 'bronze').addGeometry(medallion(), M, (v) => bronzeColor(v.x, v.y, v.z, false));
    Y.count('Medallions');
  }
}

function door(Y) {
  const F = frame(DOOR.th);
  const S = Y.get('doorStones', 3, 'stone');
  const h = DOOR.w / 2, Rv = h, spring = DOOR.spring;
  const dOut = outerR(spring) + 0.0, dIn = innerR(0);
  // voussoirs: 13 wedges, keystone taller; set proud of the wall by 4 cm
  const nV = 13;
  for (let i = 0; i < nV; i++) {
    const f0 = Math.PI * i / nV, f1 = Math.PI * (i + 1) / nV, key = i === (nV - 1) / 2;
    const ext = key ? 0.52 : 0.4;
    const g = 0.012;
    const L = (a, b, c) => { const ph = f1 - g - (f1 - f0 - 2 * g) * (a / 1); const rr = Rv + b; return at(F, rr * Math.cos(ph), spring + rr * Math.sin(ph), dOut + 0.05 + c); };
    addBlock(S, L, 1, ext, 0.5, { seed: R(), nu: 7, nv: 5, bevel: 0.025, pillow: 0.012, rough: 0.008, chip: R() > 0.7, colorOpts: { lichen: 0.05 } });
  }
  Y.count('Arch voussoirs', nV);
  // jambs (a column of dressed stones each side) and the barrel soffit
  let y = DOOR.y0;
  while (y < spring - 0.05) {
    const hgt = Math.min(0.42, spring - y);
    for (const s of [-1, 1]) {
      const L = s < 0
        ? (a, b, c) => at(F, -h + c, y + b, dOut - 0.01 - a)
        : (a, b, c) => at(F, h - c, y + b, dIn + 0.01 + a);
      addBlock(S, L, dOut - dIn - 0.02, hgt - 0.02, 0.3, { seed: R(), nu: 9, nv: 5, bevel: 0.02, pillow: 0.01, rough: 0.008 });
    }
    y += hgt;
  }
  const nS = 9;
  for (let i = 0; i < nS; i++) {
    const f0 = Math.PI * i / nS + 0.01, f1 = Math.PI * (i + 1) / nS - 0.01;
    const L = (a, b, c) => { const ph = f0 + (f1 - f0) * b / 1; const rr = Rv - c; return at(F, rr * Math.cos(ph), spring + rr * Math.sin(ph), dIn + 0.01 + a); };
    addBlock(S, L, dOut - dIn - 0.02, 1, 0.3, { seed: R(), nu: 9, nv: 5, bevel: 0.02, pillow: 0.008, rough: 0.008 });
  }
  // inside arch ring (voussoirs on the inside face)
  for (let i = 0; i < 11; i++) {
    const f0 = Math.PI * i / 11, f1 = Math.PI * (i + 1) / 11;
    const L = (a, b, c) => { const ph = f0 + 0.012 + (f1 - f0 - 0.024) * a; const rr = Rv + b; return at(F, rr * Math.cos(ph), spring + rr * Math.sin(ph), dIn - 0.03 - c); };
    addBlock(S, L, 1, 0.36, 0.4, { seed: R(), nu: 7, nv: 5, bevel: 0.025, pillow: 0.01, rough: 0.008 });
  }
  // columns with base and capital either side
  const colX = h + 0.24;
  const shaft = new THREE.CylinderGeometry(0.12, 0.13, 1.9, 20, 6);
  const baseG = new THREE.CylinderGeometry(0.19, 0.21, 0.26, 20, 1); const cap = new THREE.CylinderGeometry(0.2, 0.14, 0.24, 20, 1);
  const ringG = new THREE.TorusGeometry(0.135, 0.025, 6, 20).rotateX(Math.PI / 2);
  for (const s of [-1, 1]) {
    const x = s * colX, d = outerR(1.5) + 0.12;
    const sc = (v) => stoneColor(v.x, v.y, v.z, 0, 0.8, false, { lichen: 0.1, moss: 0.05 });
    S.addGeometry(baseG, mat(F, x, DOOR.y0 + 0.13, d), sc);
    S.addGeometry(shaft, mat(F, x, DOOR.y0 + 0.26 + 0.95, d), sc);
    Y.get('doorBronze', 3, 'bronze').addGeometry(ringG, mat(F, x, DOOR.y0 + 1.25, d), (v) => bronzeColor(v.x, v.y, v.z, false));
    S.addGeometry(cap, mat(F, x, DOOR.y0 + 2.16 + 0.12, d - 0.01), sc);
    addRubble(S, mat(F, x, spring + 0.06, d - 0.05), 0.46, 0.12, 0.46, R(), { colorOpts: { lichen: 0.1 } });
  }
  Y.count('Door columns', 2);
  // bronze archivolt with a crowning medallion
  const BR = Y.get('doorBronze', 3, 'bronze');
  const arc = new THREE.TorusGeometry(Rv + 0.46, 0.045, 8, 40, Math.PI);
  BR.addGeometry(arc, mat(F, 0, spring, dOut + 0.11), (v) => bronzeColor(v.x, v.y, v.z, false));
  const arc2 = new THREE.TorusGeometry(Rv + 0.03, 0.03, 6, 40, Math.PI);
  BR.addGeometry(arc2, mat(F, 0, spring, dOut + 0.08), (v) => bronzeColor(v.x, v.y, v.z, false));
  BR.addGeometry(medallion(), mat(F, 0, spring + Rv + 0.62, dOut + 0.14).scale(new V3(2.1, 2.1, 2.1)), (v) => bronzeColor(v.x, v.y, v.z, false).map((x) => x * 1.15));
  const tip = new THREE.ConeGeometry(0.05, 0.16, 8); BR.addGeometry(tip, mat(F, 0, spring + Rv + 0.88, dOut + 0.12), (v) => bronzeColor(v.x, v.y, v.z, false));
  // oak door: two leaves of vertical planks set 0.32 m back in the reveal, arched head
  const W = Y.get('doorWood', 3, 'wood'), I = Y.get('doorIron', 3, 'iron');
  const nP = 8, pw = DOOR.w / nP, dDoor = dOut - 0.34;
  for (let i = 0; i < nP; i++) {
    const x0 = -h + i * pw + 0.006 + (i === nP / 2 ? 0.01 : 0), x1 = -h + (i + 1) * pw - 0.006 - (i === nP / 2 - 1 ? 0.01 : 0);
    const sh = new THREE.Shape(); sh.moveTo(x0, DOOR.y0); sh.lineTo(x1, DOOR.y0);
    const topY = (x) => spring + Math.sqrt(Math.max(0, h * h - x * x)) - 0.01;
    for (let k = 0; k <= 6; k++) { const x = x1 - (x1 - x0) * k / 6; sh.lineTo(x, topY(x)); }
    sh.lineTo(x0, DOOR.y0);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1, curveSegments: 6 });
    const tone = 0.85 + R() * 0.3;
    W.addGeometry(g, new THREE.Matrix4().makeBasis(F.t, F.u, F.n).setPosition(...at(F, 0, 0, dDoor - 0.08)), (v) => woodColor(v.x * 0.2, v.y, v.z * 0.2 + i, tone));
  }
  Y.count('Door planks', nP);
  // iron strap hinges with scrolled ends, studs, ring pulls
  for (const yy of [DOOR.y0 + 0.4, DOOR.y0 + 1.3, DOOR.y0 + 2.1]) for (const s of [-1, 1]) {
    const strap = new THREE.BoxGeometry(0.58, 0.07, 0.016);
    I.addGeometry(strap, mat(F, s * (h - 0.32), yy, dDoor + 0.01), (v) => ironColor(v.x, v.y, v.z));
    const curl = new THREE.TorusGeometry(0.05, 0.012, 5, 12, Math.PI * 1.5);
    I.addGeometry(curl, mat(F, s * 0.07, yy + 0.05, dDoor + 0.012).multiply(new THREE.Matrix4().makeRotationZ(s > 0 ? Math.PI : 0)), (v) => ironColor(v.x, v.y, v.z));
    I.addGeometry(curl, mat(F, s * 0.07, yy - 0.05, dDoor + 0.012).multiply(new THREE.Matrix4().makeRotationZ(s > 0 ? Math.PI / 2 : -Math.PI / 2)), (v) => ironColor(v.x, v.y, v.z));
    for (let k = 0; k < 5; k++) { const st = new THREE.SphereGeometry(0.016, 6, 4); I.addGeometry(st, mat(F, s * (h - 0.06 - k * 0.12), yy, dDoor + 0.02), (v) => ironColor(v.x, v.y, v.z)); }
  }
  for (const s of [-1, 1]) {
    const ring = new THREE.TorusGeometry(0.07, 0.012, 6, 18); I.addGeometry(ring, mat(F, s * 0.14, DOOR.y0 + 1.0, dDoor + 0.03), (v) => ironColor(v.x, v.y, v.z));
    const boss = new THREE.CylinderGeometry(0.035, 0.04, 0.02, 10).rotateX(Math.PI / 2); I.addGeometry(boss, mat(F, s * 0.14, DOOR.y0 + 1.07, dDoor + 0.015), (v) => ironColor(v.x, v.y, v.z));
  }
  // threshold and three worn steps
  const ST = Y.get('steps', 3, 'stone');
  addRubble(ST, mat(F, 0, DOOR.y0 - 0.08, dOut - 0.12), DOOR.w + 0.5, 0.16, 0.75, R(), { colorOpts: { moss: 0.05 } });
  for (let k = 0; k < 3; k++) {
    const w = 2.3 + k * 0.5, top = DOOR.y0 - 0.15 * (k + 1), hgt = top + 0.3;
    addRubble(ST, mat(F, 0, top - hgt / 2, dOut + 0.42 + k * 0.38), w, hgt, 0.42, R(), { colorOpts: { moss: 0.15 + k * 0.05 } });
  }
  Y.count('Steps', 3);
}

function slits(Y) {
  const G = Y.get('slitGlow', 3, 'glowWarm');
  const S = Y.get('slitDressings', 3, 'stone');
  const Rv = Y.get('slitReveals', 3, 'stone');
  for (const s of SLITS) {
    if (s.y1 + 0.4 > standingTop(s.th)) continue;
    const F = frame(s.th);
    const ro = outerR((s.y0 + s.y1) / 2), ri = innerR(0);
    const w = s.w, throat = ro - 0.28;
    // splayed reveal: outer straight part, then splay to the inside opening
    const outer = [[-w / 2, s.y0], [w / 2, s.y0], [w / 2, s.y1], [-w / 2, s.y1]];
    const inner = [[-0.43, s.y0 - 0.3], [0.43, s.y0 - 0.3], [0.43, s.y1 + 0.42], [-0.43, s.y1 + 0.42]];
    const loops = [[outer, ro + 0.02], [outer, throat], [inner, ri - 0.01]];
    const pts = [], cols = [];
    for (const [lp, d] of loops) for (let k = 0; k < 4; k++) {
      // subdivide each edge into 4 for shading variety
      const [x0, y0] = lp[k], [x1, y1] = lp[(k + 1) % 4];
      for (let q = 0; q < 4; q++) { const t = q / 4; const p = at(F, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, d); pts.push(p); cols.push(stoneColor(p[0], p[1], p[2], 0, 0.4, d === throat, { moss: 0.05 })); }
    }
    const base = Rv.addVerts(pts, cols); const n = 16;
    for (let L = 0; L < 2; L++) for (let k = 0; k < n; k++) {
      const k1 = (k + 1) % n; const a = base + L * n + k, b = base + L * n + k1, c = base + (L + 1) * n + k1, d = base + (L + 1) * n + k;
      Rv.quad(a, b, c, d);
    }
    Rv.pieces++;
    // light in the throat
    const glow = new THREE.PlaneGeometry(w + 0.02, s.y1 - s.y0 + 0.02);
    G.addGeometry(glow, mat(F, 0, (s.y0 + s.y1) / 2, throat - 0.04), [1, 1, 1]);
    // lancet head stones, outside and inside
    const head = plateWithHole(w + 0.0, 0.3, w - 0.02, 0.06, true, 0.26);
    S.addGeometry(head, mat(F, 0, s.y1 - 0.3, ro + 0.025), (v, nn) => stoneColor(v.x, v.y, v.z, nn.y, 0.3, false, { lichen: 0.05 }));
    const headIn = plateWithHole(0.86, 0.55, 0.8, 0.12, true, 0.3).rotateY(Math.PI);
    S.addGeometry(headIn, mat(F, 0, s.y1 + 0.42 - 0.55, ri - 0.025), (v, nn) => stoneColor(v.x, v.y, v.z, nn.y, 0.6, false, {}));
    // sills: a projecting weathered sill outside, a deep sill inside
    addRubble(S, mat(F, 0, s.y0 - 0.06, ro + 0.04), w + 0.3, 0.12, 0.2, R(), { colorOpts: { moss: 0.2 } });
    addRubble(S, mat(F, 0, s.y0 - 0.36, ri - 0.04), 1.0, 0.12, 0.26, R(), {});
    Y.count('Arrow slits');
  }
}

function niche(Y) {
  const F = frame(NICHE.th);
  const d = outerR(NICHE.y0 + 1) + 0.0;
  const S = Y.get('nicheStones', 3, 'stone');
  const out = archOutline(NICHE.w, NICHE.y0, NICHE.spring, false, 16);
  addHollow(S, F, out, d + 0.01, 0.48, (p, t) => stoneColor(p[0], p[1], p[2], 0, 0.15, false, { moss: -0.2, lichen: -0.2 }).map((x) => x * (1 - t * 0.35)));
  // floor slab projecting as a sill, columns, voussoir ring, archivolt
  addRubble(S, mat(F, 0, NICHE.y0 - 0.05, d + 0.02), NICHE.w + 0.5, 0.12, 0.6, R(), { colorOpts: { moss: 0.1 } });
  const h = NICHE.w / 2;
  for (let i = 0; i < 9; i++) {
    const f0 = Math.PI * i / 9, f1 = Math.PI * (i + 1) / 9;
    const L = (a, b, c) => { const ph = f1 - 0.012 - (f1 - f0 - 0.024) * a; const rr = h + b; return at(F, rr * Math.cos(ph), NICHE.spring + rr * Math.sin(ph), d + 0.05 + c); };
    addBlock(S, L, 1, 0.26, 0.35, { seed: R(), nu: 7, nv: 5, bevel: 0.02, pillow: 0.01, rough: 0.007 });
  }
  const shaft = new THREE.CylinderGeometry(0.06, 0.07, NICHE.spring - NICHE.y0 - 0.2, 14, 4);
  const BR = Y.get('nicheBronze', 3, 'bronze');
  for (const s of [-1, 1]) {
    const x = s * (h + 0.11);
    S.addGeometry(shaft, mat(F, x, (NICHE.y0 + NICHE.spring) / 2, d + 0.08), (v) => stoneColor(v.x, v.y, v.z, 0, 0.85, false, {}));
    addRubble(S, mat(F, x, NICHE.spring - 0.04, d + 0.06), 0.2, 0.1, 0.2, R(), {});
    addRubble(S, mat(F, x, NICHE.y0 + 0.05, d + 0.06), 0.2, 0.1, 0.2, R(), {});
  }
  BR.addGeometry(new THREE.TorusGeometry(h + 0.3, 0.035, 8, 32, Math.PI), mat(F, 0, NICHE.spring, d + 0.1), (v) => bronzeColor(v.x, v.y, v.z, false));
  BR.addGeometry(medallion(), mat(F, 0, NICHE.spring + h + 0.42, d + 0.12).scale(new V3(1.6, 1.6, 1.6)), (v) => bronzeColor(v.x, v.y, v.z, false).map((x) => x * 1.15));
  // bronze sighting bowl on a short pedestal, violet flame
  const prof = [[0, 0], [0.09, 0], [0.07, 0.03], [0.05, 0.2], [0.07, 0.24], [0.2, 0.3], [0.27, 0.4], [0.28, 0.43], [0.25, 0.42], [0.18, 0.34], [0, 0.32]].map(([x, y]) => new THREE.Vector2(x, y));
  const bowl = new THREE.LatheGeometry(prof, 28);
  BR.addGeometry(bowl, mat(F, 0, NICHE.y0 + 0.02, d - 0.25), (v) => bronzeColor(v.x, v.y, v.z, false).map((x) => x * 1.2));
  const FL = Y.get('flame', 3, 'glowViolet');
  for (let k = 0; k < 5; k++) {
    const g = new THREE.ConeGeometry(0.12 - k * 0.015, 0.7 - k * 0.08, 10, 6, true);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) + 0.35; const tw = y * 2.2 + k; const x = pos.getX(i), z = pos.getZ(i); pos.setX(i, x * Math.cos(tw) - z * Math.sin(tw) + Math.sin(y * 6 + k) * 0.03 * y); pos.setZ(i, x * Math.sin(tw) + z * Math.cos(tw)); }
    FL.addGeometry(g, mat(F, (k - 2) * 0.03, NICHE.y0 + 0.36 + 0.33 - k * 0.03, d - 0.25 + (k % 2) * 0.03), [1, 1, 1]);
  }
  const pl = new THREE.PointLight(0xb070ff, 7, 7, 1.6);
  const p = at(F, 0, NICHE.y0 + 0.9, d + 0.3); pl.position.set(...p);
  (Y.lights || (Y.lights = [])).push(pl);
  Y.count('Shrine niche');
}
