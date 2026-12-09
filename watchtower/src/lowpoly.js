// LOW-POLY SHELLS for baking. Built from the same plan as the full model, so the breach,
// merlons, door, niche, alcove, stair and mound sit exactly where the stones are.
// Every face is one quad of wall: present cells are wall, missing cells are ruin or openings.
import * as THREE from 'three';
import { PLAN, D2R, outerR, innerR, DOOR, NICHE, SHELF, STAIR, stairY, stairTh, standingTop, wrapDeg } from './plan.js';
import { WALL } from './walls.js';
import { GROUND, terrainY } from './ground.js';
import { TREES } from './plants.js';
import { BEAMS } from './inside.js';

const V3 = THREE.Vector3;
class Mesh {
  constructor(name) { this.name = name; this.p = []; this.f = []; }
  v(x, y, z) { this.p.push([x, y, z]); return this.p.length; }   // 1-based for OBJ
  quad(a, b, c, d) { this.f.push([a, b, c], [a, c, d]); }
  tri(a, b, c) { this.f.push([a, b, c]); }
  get tris() { return this.f.length; }
}
const P = (th, r, y) => [r * Math.sin(th * D2R), y, r * Math.cos(th * D2R)];

function inArch(o, x, y, extraW = 0) {
  const h = o.w / 2 + extraW;
  if (Math.abs(x) > h || y < o.y0) return false;
  if (y <= o.spring) return true;
  return (y - o.spring) ** 2 + x * x <= h * h;
}

export function buildLow(opt) {
  const meshes = [];
  // ---- rows: course boundaries (every `rowStep`-th), angles: N segments ----------
  const ys = [0];
  WALL.courses.forEach((c, i) => { if (c.y1 < 21 && (i % opt.rowStep === opt.rowStep - 1 || c.y0 >= PLAN.wallTop - 0.01 || Math.abs(c.y1 - PLAN.wallTop) < 0.02)) ys.push(c.y1); });
  const N = opt.N, ths = [...Array(N + 1).keys()].map((i) => -180 + 360 * i / N);
  const nJ = ys.length - 1;
  const ro = (y) => outerR(y), ri = () => innerR(0);
  const pitch = PLAN.merlonW + PLAN.crenelW;
  const isCrenel = (th, y) => {
    if (y < PLAN.wallTop) return false;
    const t = wrapDeg(th); if (t > 42 && t < 68) return false;
    const circ = 2 * Math.PI * outerR(19), n = Math.round(circ / pitch), step = 360 / n;
    const u = (((t + 180 - 4) % step) + step) % step / step;   // 0..1 within one merlon+crenel pitch
    return u > PLAN.merlonW / pitch;
  };
  const cell = (i, j) => {
    if (j < 0 || j >= nJ) return false;
    i = (i + N) % N;
    const th = (ths[i] + ths[i + 1]) / 2, y0 = ys[j], y1 = ys[j + 1], yc = (y0 + y1) / 2;
    if (y1 > standingTop(th) + 0.05) return false;
    if (isCrenel(th, yc)) return false;
    const x = (wrapDeg(th - DOOR.th)) * D2R * outerR(yc);
    if (inArch(DOOR, x, yc)) return false;
    return true;
  };
  const recess = (face, i, j) => {      // face-only openings: shrine niche outside, shelf alcove inside
    const th = (ths[i] + ths[i + 1]) / 2, yc = (ys[j] + ys[j + 1]) / 2;
    if (face > 0) return inArch(NICHE, wrapDeg(th - NICHE.th) * D2R * outerR(yc), yc) ? 0.46 : 0;
    return inArch(SHELF, wrapDeg(th - SHELF.th) * D2R * innerR(0), yc) ? 0.55 : 0;
  };
  const W = new Mesh('wall');
  // shared grid vertices for each face
  const vo = [], vi = [];
  for (let j = 0; j <= nJ; j++) { vo.push([]); vi.push([]); for (let i = 0; i < N; i++) { vo[j].push(W.v(...P(ths[i], ro(ys[j]), ys[j]))); vi[j].push(W.v(...P(ths[i], ri(), ys[j]))); } }
  const O = (i, j) => vo[j][(i + N) % N], I = (i, j) => vi[j][(i + N) % N];
  for (let j = 0; j < nJ; j++) for (let i = 0; i < N; i++) {
    if (!cell(i, j)) continue;
    const i1 = i + 1;
    for (const face of [1, -1]) {
      const d = recess(face, i, j);
      const G = face > 0 ? O : I;
      if (!d) { if (face > 0) W.quad(G(i, j), G(i1, j), G(i1, j + 1), G(i, j + 1)); else W.quad(G(i, j), G(i, j + 1), G(i1, j + 1), G(i1, j)); continue; }
      // recess: back face at depth, and walls where the neighbour is not recessed
      const r0 = face > 0 ? ro : ri;
      const rb = (y) => r0(y) - face * d;
      const b = (ii, jj) => W.v(...P(ths[(ii + N) % N] + (ii >= N ? 360 : 0), rb(ys[jj]), ys[jj]));
      const b00 = b(i, j), b10 = b(i1, j), b11 = b(i1, j + 1), b01 = b(i, j + 1);
      if (face > 0) W.quad(b00, b10, b11, b01); else W.quad(b00, b01, b11, b10);
      const edge = (ok, A, B, bA, bB) => { if (!ok) { if (face > 0) W.quad(A, B, bB, bA); else W.quad(A, bA, bB, B); } };
      edge(recess(face, (i + N - 1) % N, j) && cell(i - 1, j), G(i, j + 1), G(i, j), b01, b00);      // left
      edge(recess(face, (i + 1) % N, j) && cell(i + 1, j), G(i1, j), G(i1, j + 1), b10, b11);         // right
      edge(j > 0 && recess(face, i, j - 1) && cell(i, j - 1), G(i, j), G(i1, j), b00, b10);          // floor of recess
      edge(j < nJ - 1 && recess(face, i, j + 1) && cell(i, j + 1), G(i1, j + 1), G(i, j + 1), b11, b01); // head
    }
    // caps across the wall thickness where the neighbouring cell is gone
    if (!cell(i, j + 1)) W.quad(O(i, j + 1), O(i1, j + 1), I(i1, j + 1), I(i, j + 1));
    if (j > 0 && !cell(i, j - 1)) W.quad(O(i, j), I(i, j), I(i1, j), O(i1, j));
    if (!cell(i - 1, j)) W.quad(O(i, j), O(i, j + 1), I(i, j + 1), I(i, j));
    if (!cell(i + 1, j)) W.quad(O(i1, j), I(i1, j), I(i1, j + 1), O(i1, j + 1));
  }
  meshes.push(W);
  // door leaf set back in the opening (both sides)
  {
    const D = new Mesh('door'); const F = DOOR; const dOut = outerR(F.spring) - 0.34;
    const pts = [[-F.w / 2, F.y0], [F.w / 2, F.y0]];
    for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8; pts.push([F.w / 2 * Math.cos(a), F.spring + F.w / 2 * Math.sin(a)]); }
    const t = new V3(Math.cos(F.th * D2R), 0, -Math.sin(F.th * D2R)), n = new V3(Math.sin(F.th * D2R), 0, Math.cos(F.th * D2R));
    for (const [dd, s] of [[dOut, 1], [dOut - 0.1, -1]]) {
      const ids = pts.map(([x, y]) => D.v(t.x * x + n.x * dd, y, t.z * x + n.z * dd));
      for (let k = 2; k < ids.length - 1; k++) { if (s > 0) D.tri(ids[0], ids[k], ids[k + 1]); else D.tri(ids[0], ids[k + 1], ids[k]); }
      if (s > 0) D.tri(ids[0], ids[1], ids[2]); else D.tri(ids[0], ids[2], ids[1]);
    }
    // three steps and the threshold, as boxes
    const box = (cx, cy, cd, w, h, dep) => addBox(D, t, n, cx, cy, cd, w, h, dep);
    const dO = outerR(F.spring);
    box(0, F.y0 - 0.08, dO - 0.12, F.w + 0.5, 0.16, 0.75);
    for (let k = 0; k < 3; k++) { const w = 2.3 + k * 0.5, top = F.y0 - 0.15 * (k + 1), hg = top + 0.3; box(0, top - hg / 2, dO + 0.42 + k * 0.38, w, hg, 0.42); }
    meshes.push(D);
  }
  // ---- floor and mound from the rubble height field --------------------------------
  const H = GROUND.field, C = GROUND.cell, HF = GROUND.half, NN = GROUND.n;
  const hAt = (x, z, rad = 1) => {
    const i0 = Math.floor((x + HF) / C), j0 = Math.floor((z + HF) / C); let m = -9, s = 0, k = 0;
    for (let a = -rad; a <= rad; a++) for (let b = -rad; b <= rad; b++) { const i = i0 + a, j = j0 + b; if (i < 0 || j < 0 || i >= NN || j >= NN) continue; const v = H[i * NN + j]; if (v > 50) continue; m = Math.max(m, v); s += v; k++; }
    return k ? m * 0.6 + (s / k) * 0.4 : terrainY(x, z);
  };
  const G = new Mesh('ground');
  const rings = [];
  const r0 = outerR(0) - 0.12;
  for (let k = 0; k <= opt.moundRings; k++) rings.push(r0 + 0.27 + (9.6 - r0 - 0.27) * Math.pow(k / opt.moundRings, 1.35));
  rings.unshift(r0);
  rings.push(12.5, 17);
  const M = opt.moundSeg;
  const gv = rings.map((r, k) => [...Array(M).keys()].map((q) => {
    const t = q / M * Math.PI * 2, x = r * Math.sin(t), z = r * Math.cos(t);
    let y = r > 9.7 ? terrainY(x, z) - (r > 13 ? 0.3 : 0) : hAt(x, z, opt.moundBlur);
    if (k === 0) { const x1 = rings[1] * Math.sin(t), z1 = rings[1] * Math.cos(t); y = hAt(x1, z1, opt.moundBlur) - 0.05; }
    return G.v(x, y, z);
  }));
  for (let k = 0; k < rings.length - 1; k++) for (let q = 0; q < M; q++) { const q1 = (q + 1) % M; G.quad(gv[k][q], gv[k + 1][q], gv[k + 1][q1], gv[k][q1]); }
  // inside floor (flags + the few stones that fell in)
  const fr = [0.35, 0.95, 1.5, 2.0, 2.4, innerR(0) + 0.05];
  const FM = opt.floorSeg;
  const fc = G.v(0, PLAN.floorY + 0.01, 0);
  const fv = fr.map((r) => [...Array(FM).keys()].map((q) => { const t = q / FM * Math.PI * 2, x = r * Math.sin(t), z = r * Math.cos(t); return G.v(x, Math.max(PLAN.floorY + 0.01, r > 1.6 ? hAt(x, z, 0) : PLAN.floorY + 0.01), z); }));
  for (let q = 0; q < FM; q++) G.tri(fc, fv[0][q], fv[0][(q + 1) % FM]);
  for (let k = 0; k < fr.length - 1; k++) for (let q = 0; q < FM; q++) { const q1 = (q + 1) % FM; G.quad(fv[k][q], fv[k + 1][q], fv[k + 1][q1], fv[k][q1]); }
  meshes.push(G);
  // ---- stair treads ---------------------------------------------------------------
  const S = new Mesh('stair');
  for (let i = 0; i < STAIR.lostFrom; i++) {
    const top = stairY(i), bot = top - 0.36, ri0 = innerR(0);
    const width = i === STAIR.lostFrom - 1 ? 0.62 : i === STAIR.lostFrom - 2 ? 0.9 : STAIR.width;
    const rIn = ri0 - width, a = stairTh(i), b = stairTh(i) + STAIR.dth;
    const v = (th, r, y) => S.v(...P(th, r, y));
    const t1 = v(a, rIn, top), t2 = v(a, ri0, top), t3 = v(b, ri0, top), t4 = v(b, rIn, top);
    const b1 = v(a, rIn, bot), b2 = v(a, ri0, bot), b3 = v(b, ri0, bot), b4 = v(b, rIn, bot);
    S.quad(t1, t4, t3, t2); S.quad(b1, b2, b3, b4); S.quad(t1, b1, b4, t4); S.quad(t1, t2, b2, b1); S.quad(t4, b4, b3, t3);
  }
  meshes.push(S);
  // ---- fallen timbers ----------------------------------------------------------------
  const T = new Mesh('timbers');
  for (const B of BEAMS) {
    const d = B.b.clone().sub(B.a); const len = d.length(); d.normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new V3(1, 0, 0), d).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), B.seed));
    const m = new THREE.Matrix4().compose(B.a.clone().add(B.b).multiplyScalar(0.5), q, new V3(len, B.h, B.w));
    const cs = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].map((c) => { const p = new V3(c[0] / 2, c[1] / 2, c[2] / 2).applyMatrix4(m); return T.v(p.x, p.y, p.z); });
    boxFaces(T, cs);
  }
  meshes.push(T);
  // ---- trees: branches as low tubes, blossom clouds as low spheres -------------------
  const TR = new Mesh('trees');
  for (const br of TREES.branches) {
    if (br.depth > opt.treeDepth) continue;
    const path = br.path.filter((_, k) => k % opt.pathStep === 0 || k === br.path.length - 1);
    tubeLow(TR, path, br.r0 * 1.15, br.r1 * 1.15, opt.tubeSides);
  }
  for (const c of TREES.clusters) {
    const det = c.size > opt.bigCluster ? 1 : 0;
    const g = new THREE.IcosahedronGeometry(1, det);
    const pos = g.attributes.position; const base = TR.p.length;
    const s = c.size * 0.95;
    for (let k = 0; k < pos.count; k++) TR.v(c.c.x + pos.getX(k) * s, c.c.y + pos.getY(k) * s * 0.72, c.c.z + pos.getZ(k) * s);
    for (let k = 0; k < pos.count; k += 3) TR.tri(base + k + 1, base + k + 2, base + k + 3);
  }
  meshes.push(TR);
  return meshes;
}

function addBox(Mh, t, n, cx, cy, cd, w, h, dep) {
  const cs = [];
  for (const [sx, sy, sz] of [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]) {
    const x = cx + sx * w / 2, d = cd + sz * dep / 2, y = cy + sy * h / 2;
    cs.push(Mh.v(t.x * x + n.x * d, y, t.z * x + n.z * d));
  }
  boxFaces(Mh, cs);
}
function boxFaces(Mh, c) {
  const [a, b, cc, d, e, f, g, h] = c;
  Mh.quad(a, d, cc, b); Mh.quad(e, f, g, h); Mh.quad(a, b, f, e); Mh.quad(d, h, g, cc); Mh.quad(a, e, h, d); Mh.quad(b, cc, g, f);
}
function tubeLow(Mh, path, r0, r1, sides) {
  const n = path.length; if (n < 2) return;
  let nn = null; const rings = [];
  for (let i = 0; i < n; i++) {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)];
    const t = b.clone().sub(a).normalize();
    if (!nn) nn = new V3().crossVectors(t, Math.abs(t.y) < 0.9 ? new V3(0, 1, 0) : new V3(1, 0, 0)).normalize();
    nn = nn.clone().sub(t.clone().multiplyScalar(nn.dot(t))).normalize();
    const bn = new V3().crossVectors(t, nn);
    const r = r0 + (r1 - r0) * i / (n - 1);
    rings.push([...Array(sides).keys()].map((k) => { const ang = k / sides * Math.PI * 2; const p = path[i].clone().addScaledVector(nn, Math.cos(ang) * r).addScaledVector(bn, Math.sin(ang) * r); return Mh.v(p.x, p.y, p.z); }));
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) { const k1 = (k + 1) % sides; Mh.quad(rings[i][k], rings[i][k1], rings[i + 1][k1], rings[i + 1][k]); }
}

export function toOBJ(meshes) {
  let out = '', off = 0;
  for (const m of meshes) {
    out += `o ${m.name}\n`;
    for (const p of m.p) out += `v ${p[0].toFixed(4)} ${p[1].toFixed(4)} ${p[2].toFixed(4)}\n`;
    for (const f of m.f) out += `f ${f[0] + off} ${f[1] + off} ${f[2] + off}\n`;
    off += m.p.length;
  }
  return out;
}
