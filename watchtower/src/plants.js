// OVERGROWTH — ivy grown as real stems that climb the stone (leaves and flowers placed
// along each stem), moss on the broken tops, plants in the rubble, and the two blossom
// trees: one rooted in the broken wall-top, one climbing the right side from the ground.
import * as THREE from 'three';
import { rng, fbm, noise3, hex, mix3, clamp, smooth } from './util.js';
import { PLAN, D2R, outerR, innerR, standingTop, wrapDeg, BREACH } from './plan.js';
import { WALL } from './walls.js';
import { GROUND, terrainY } from './ground.js';

const R = rng(31337);
export const TREES = { branches: [], clusters: [] };   // kept for the low-poly versions
const V3 = THREE.Vector3;

// ---- shared shapes ---------------------------------------------------------------
function leafGeo() {
  // ivy leaf: three soft lobes, cupped
  const s = new THREE.Shape();
  const pts = [];
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI * 2 * i / 14;
    const lobe = 0.62 + 0.38 * Math.pow(Math.abs(Math.cos(1.5 * (a - Math.PI / 2))), 0.7);
    const r = 0.5 * lobe * (a > Math.PI * 1.25 && a < Math.PI * 1.75 ? 0.75 : 1);
    pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r + 0.42));
  }
  s.setFromPoints(pts);
  const g = new THREE.ShapeGeometry(s, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.35 * x * x - 0.12 * (y - 0.4) * (y - 0.4)); }
  g.computeVertexNormals();
  return g;
}
function flowerGeo() {
  // five rounded petals around a small raised centre; colour by vertex radius
  const s = new THREE.Shape(); const pts = [];
  for (let i = 0; i <= 20; i++) { const a = Math.PI * 2 * i / 20; const r = 0.22 + 0.28 * Math.pow(Math.abs(Math.cos(2.5 * a)), 0.6); pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)); }
  s.setFromPoints(pts);
  const g = new THREE.ShapeGeometry(s, 1);
  const p = g.attributes.position; const rad = [];
  for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); rad.push(r); p.setZ(i, 0.12 * r * r + (r < 0.08 ? 0.03 : 0)); }
  g.computeVertexNormals();
  g.userData.rad = rad;
  return g;
}
const LEAF = leafGeo(), FLOWER = flowerGeo();
const IVY_COL = [hex(0x4a1226), hex(0x6a1a34), hex(0x3e0e22), hex(0x7a2a36), hex(0x4a5420), hex(0x2f4018), hex(0x5e6224)];
const BLOOM_COL = [hex(0xe6a8f0), hex(0xc98ae0), hex(0xf2c8f6), hex(0xb878d8), hex(0xd99be8)];

function basisFrom(normal, up) {
  const z = normal.clone().normalize();
  let x = new V3().crossVectors(up, z); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize();
  const y = new V3().crossVectors(z, x);
  return new THREE.Matrix4().makeBasis(x, y, z);
}
function addLeaf(B, pos, normal, upHint, size, col) {
  const m = basisFrom(normal, upHint);
  m.scale(new V3(size, size, size)); m.setPosition(pos);
  const k = 0.8 + R() * 0.35;
  B.addGeometry(LEAF, m, (v, n, i) => { const t = 0.85 + 0.25 * noise3(v.x * 40, v.y * 40, v.z * 40); return [col[0] * k * t, col[1] * k * t, col[2] * k * t]; });
}
function addFlower(B, pos, normal, size, petal, center = hex(0xf2d070)) {
  const m = basisFrom(normal, new V3(R() - 0.5, 1, R() - 0.5)); m.scale(new V3(size, size, size)); m.setPosition(pos);
  const rad = FLOWER.userData.rad;
  B.addGeometry(FLOWER, m, (v, n, i) => (rad[i] < 0.07 ? center : rad[i] < 0.14 ? mix3(petal, hex(0x7a3a8a), 0.45) : petal));
}
// tube along a path (parallel-transport frames)
function tube(B, path, radius, seg, colorFn) {
  const n = path.length; if (n < 2) return;
  const T = [], N = [], Bn = [];
  for (let i = 0; i < n; i++) { const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)]; T.push(b.clone().sub(a).normalize()); }
  let nn = new V3().crossVectors(T[0], Math.abs(T[0].y) < 0.9 ? new V3(0, 1, 0) : new V3(1, 0, 0)).normalize();
  for (let i = 0; i < n; i++) {
    if (i > 0) { const ax = new V3().crossVectors(T[i - 1], T[i]); const l = ax.length(); if (l > 1e-6) nn.applyAxisAngle(ax.normalize(), Math.asin(Math.min(1, l))); }
    N.push(nn.clone()); Bn.push(new V3().crossVectors(T[i], nn).normalize());
  }
  const pts = [], cols = [];
  for (let i = 0; i < n; i++) {
    const r = typeof radius === 'function' ? radius(i / (n - 1)) : radius;
    for (let k = 0; k < seg; k++) {
      const a = k / seg * Math.PI * 2;
      const p = path[i].clone().addScaledVector(N[i], Math.cos(a) * r).addScaledVector(Bn[i], Math.sin(a) * r);
      pts.push([p.x, p.y, p.z]); cols.push(colorFn(p, i / (n - 1), a));
    }
  }
  const base = B.addVerts(pts, cols);
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < seg; k++) {
    const k1 = (k + 1) % seg; const a = base + i * seg + k, b = base + i * seg + k1, c = base + (i + 1) * seg + k1, d = base + (i + 1) * seg + k;
    B.quad(a, b, c, d);
  }
  B.pieces++;
}
const barkCol = (p, t) => { const g = fbm(p.x * 9, p.y * 3, p.z * 9, 3); return mix3(hex(0x3a2418), hex(0x7a5236), clamp(0.45 + g * 1.5, 0, 1)); };
const vineCol = (p) => { const g = noise3(p.x * 12, p.y * 12, p.z * 12); return mix3(hex(0x2e1a16), hex(0x5a3424), 0.5 + g * 0.5); };

// distance from the axis of the outer stone surface at (θ, y): face + band projections
function surfR(th, y) {
  let r = outerR(y);
  for (const b of PLAN.bands) if (y > b - 0.04 && y < b + PLAN.bandH + 0.04) r += PLAN.bandOut;
  return r;
}

// ---------------------------------------------------------------------------------------
export function buildPlants(Y) {
  const V = Y.get('ivyStems', 6, 'bark');
  const L = Y.get('ivyLeaves', 6, 'plant');
  const F = Y.get('flowers', 6, 'plant');
  // outside strips: [θ, y0, y1, spread(m), density, direction]
  const strips = [
    [-4, 0.2, 18.5, 0.7, 1.4, 1], [-96, 0.3, 14.5, 0.6, 1.1, 1], [64, 0.1, 9.0, 0.45, 0.8, 1],
    [128, 0.1, 18.4, 0.7, 1.2, 1], [-150, 0.1, 15.4, 0.65, 1.1, 1], [-112, 15.3, 8.5, 0.55, 0.9, -1],
    [44, 19.6, 15.0, 0.4, 0.8, -1], [150, 18.4, 14.5, 0.35, 0.7, -1],
  ];
  for (const s of strips) growStrip(Y, V, L, F, s, 1);
  // inside: ivy hanging down the inner face from the broken top, and up the wall by the stair
  for (const s of [[-140, 15.0, 6.0, 0.45, 0.9, -1], [150, 16.8, 7.5, 0.45, 0.9, -1], [95, 17.8, 9.5, 0.4, 0.8, -1], [40, 17.6, 10.5, 0.45, 0.8, -1], [-170, 0.5, 6.0, 0.4, 0.7, 1], [130, 0.5, 4.5, 0.4, 0.7, 1]]) growStrip(Y, V, L, F, s, -1);
  moss(Y);
  groundPlants(Y, L, F, V);
  treeOnWall(Y);
  treeClimbing(Y);
}

function growStrip(Y, V, L, F, [th0, y0, y1, spread, dens, dir], side) {
  const nStems = Math.round(4 + spread * 7);
  for (let s = 0; s < nStems; s++) {
    let th = th0 + R.gauss() * spread * 0.6 / 3.6 / D2R;
    let y = y0 + (dir > 0 ? R() * 0.4 : -R() * 0.6);
    const yEnd = dir > 0 ? y1 - R() * (Math.abs(y1 - y0) * 0.25) : y1 + R() * (Math.abs(y1 - y0) * 0.35);
    const path = [];
    let k = 0;
    while (dir > 0 ? y < yEnd : y > yEnd) {
      const top = standingTop(th);
      if (y > top - 0.08) break;
      const r = side > 0 ? surfR(th, y) + 0.03 : innerR(0) - 0.03;
      const p = new V3(r * Math.sin(th * D2R), Math.max(y, terrainY(r * Math.sin(th * D2R), r * Math.cos(th * D2R)) + 0.02), r * Math.cos(th * D2R));
      path.push(p);
      th += noise3(s * 3.1 + th0, y * 0.7, 2.2) * 2.2 + (R() - 0.5) * 0.6;
      y += dir * (0.09 + R() * 0.05);
      k++;
    }
    if (path.length < 3) continue;
    tube(V, path, (t) => 0.024 * (1 - 0.55 * t) + 0.006, 5, vineCol);
    // leaves and flowers along the stem
    for (let i = 0; i < path.length; i++) {
      const p = path[i];
      const ang = Math.atan2(p.x, p.z);
      const out = new V3(Math.sin(ang), 0, Math.cos(ang)).multiplyScalar(side);
      const tan = new V3(Math.cos(ang), 0, -Math.sin(ang));
      const nl = Math.round(dens * (3.2 + R() * 2.4));
      for (let q = 0; q < nl; q++) {
        const lat = R.gauss() * spread * 0.6 * (0.7 + 0.3 * Math.sin(i * 0.3 + s));
        const pos = p.clone().addScaledVector(tan, lat).add(new V3(0, (R() - 0.5) * 0.1, 0));
        const pth = Math.atan2(pos.x, pos.z) / D2R;
        if (pos.y > standingTop(pth) - 0.02) continue;
        const rr = side > 0 ? surfR(pth, pos.y) + 0.02 + R() * 0.06 : innerR(0) - 0.02 - R() * 0.06;
        pos.set(rr * Math.sin(pth * D2R), pos.y, rr * Math.cos(pth * D2R));
        const nrm = out.clone().add(new V3((R() - 0.5) * 0.9, (R() - 0.2) * 0.9, (R() - 0.5) * 0.9)).normalize();
        const up = new V3((R() - 0.5) * 1.2, R() < 0.3 ? -1 : 1, (R() - 0.5) * 1.2);
        const ci = Math.floor(clamp(0.5 + fbm(pos.x * 0.6, pos.y * 0.35, pos.z * 0.6, 2) * 1.6 + (R() - 0.5) * 0.5, 0, 0.999) * IVY_COL.length);
        addLeaf(L, pos, nrm, up, 0.13 + R() * 0.12, IVY_COL[ci]);
        Y.count('Ivy leaves');
      }
      if (R() < 0.065 * dens) {
        const pos = p.clone().addScaledVector(tan, R.gauss() * spread * 0.45).addScaledVector(out, 0.1);
        addFlower(F, pos, out.clone().add(new V3(0, 0.3, 0)).normalize(), 0.12 + R() * 0.06, R() < 0.7 ? hex(0xe8d8f8) : hex(0xd0a8ec));
        Y.count('Flowers');
      }
    }
    Y.count('Ivy stems');
  }
}

function moss(Y) {
  const M = Y.get('moss', 6, 'plant');
  const ico = new THREE.IcosahedronGeometry(1, 1);
  for (const s of WALL.stones) {
    if (s.lost || s.top - s.y1 > 0.5 || R() > 0.55) continue;
    const r = s.face > 0 ? outerR(s.y1) - s.depth * 0.4 : innerR(0) + 0.15;
    const th = s.th + (R() - 0.5) * 3;
    const m = new THREE.Matrix4().makeRotationY(R() * 6.3).scale(new V3(0.12 + R() * 0.16, 0.04 + R() * 0.04, 0.1 + R() * 0.12));
    m.setPosition(r * Math.sin(th * D2R), s.y1 + 0.01, r * Math.cos(th * D2R));
    const c = mix3(hex(0x4a5a1c), hex(0x7a8a2a), R());
    M.addGeometry(ico, m, (v) => { const k = 0.75 + 0.45 * noise3(v.x * 30, v.y * 30, v.z * 30); return [c[0] * k, c[1] * k, c[2] * k]; });
    Y.count('Moss cushions');
  }
}

function groundPlants(Y, L, F, V) {
  for (let i = 0; i < 120; i++) {
    let th = R() * 360 - 180;
    if (R() < 0.35) th = (BREACH.a + BREACH.b) / 2 + R.gauss() * 40;
    if (Math.abs(wrapDeg(th - 13)) < 12) continue;            // keep the steps clear
    const r = outerR(0) + 0.15 + Math.abs(R.gauss()) * 1.6;
    const x = r * Math.sin(th * D2R), z = r * Math.cos(th * D2R);
    const i0 = Math.floor((x + GROUND.half) / GROUND.cell), j0 = Math.floor((z + GROUND.half) / GROUND.cell);
    const y = Math.min(GROUND.field[i0 * GROUND.n + j0], 3);
    const red = R() < 0.6;
    const n = 10 + Math.floor(R() * 18);
    for (let k = 0; k < n; k++) {
      const a = R() * Math.PI * 2, d = R() * 0.35;
      const pos = new V3(x + Math.cos(a) * d, y + 0.02 + R() * 0.25, z + Math.sin(a) * d);
      const nrm = new V3(Math.cos(a) * 0.7, 1, Math.sin(a) * 0.7).normalize();
      const col = red ? IVY_COL[Math.floor(R() * 4)] : IVY_COL[4 + Math.floor(R() * 3)];
      addLeaf(L, pos, nrm, new V3(Math.cos(a), 0.5, Math.sin(a)), 0.1 + R() * 0.1, col);
      Y.count('Ground leaves');
    }
    if (R() < 0.6) for (let k = 0; k < 3 + R() * 6; k++) {
      const a = R() * 6.3, d = R() * 0.3;
      addFlower(F, new V3(x + Math.cos(a) * d, y + 0.15 + R() * 0.2, z + Math.sin(a) * d), new V3(R() - 0.5, 1.5, R() - 0.5).normalize(), 0.08 + R() * 0.04, R() < 0.5 ? hex(0xd8b0f0) : hex(0xeedcff));
      Y.count('Flowers');
    }
  }
}

// ---- trees ----------------------------------------------------------------------------
function branch(Y, B, P, start, dir, len, rad, depth, maxDepth, bias) {
  const path = [start.clone()]; let p = start.clone(); const d = dir.clone();
  const steps = Math.max(4, Math.round(len / 0.12));
  for (let i = 0; i < steps; i++) {
    d.add(new V3(noise3(p.x * 1.3, p.y * 1.3, depth * 7.1) * 0.35, (bias.flat ? 0.0 : 0.06) + bias.y, noise3(p.z * 1.3, p.x * 1.3, depth * 3.3) * 0.35).add(new V3(bias.x, 0, bias.z))).normalize();
    p = p.clone().addScaledVector(d, len / steps); path.push(p);
  }
  tube(B, path, (t) => rad * (1 - 0.35 * t), depth < 2 ? 9 : 6, barkCol);
  TREES.branches.push({ path: path.map((q) => q.clone()), r0: rad, r1: rad * 0.65, depth });
  Y.count('Tree branches');
  if (depth >= maxDepth) { blossom(Y, P, p, (0.42 + R() * 0.22) * (bias.big || 1)); return; }
  const kids = depth === 0 ? 3 : 2 + (R() < 0.4 ? 1 : 0);
  for (let k = 0; k < kids; k++) {
    const nd = d.clone().add(new V3(R.gauss() * 0.9, R() * 0.4, R.gauss() * 0.9)).normalize();
    if (bias.flat) { nd.y = nd.y * 0.5 + 0.15; nd.normalize(); }
    branch(Y, B, P, p, nd, len * (0.66 + R() * 0.2), rad * 0.64, depth + 1, maxDepth, bias);
  }
  if (depth >= 1 && R() < 0.55) blossom(Y, P, path[Math.floor(path.length * 0.6)], (0.38 + R() * 0.2) * (bias.big || 1));
}
function blossom(Y, P, c, size) {
  TREES.clusters.push({ c: c.clone().add(new V3(0, size * 0.15, 0)), size });
  // a flattened cloud of flowers, densest on top (like the reference trees)
  const n = Math.round(150 * Math.pow(size / 0.5, 1.6));
  for (let i = 0; i < n; i++) {
    const u = R() * Math.PI * 2, v = Math.acos(1 - 2 * Math.pow(R(), 0.8)) * 0.85;
    const rr = size * (0.6 + 0.4 * Math.cbrt(R()));
    const dir = new V3(Math.sin(v) * Math.cos(u), Math.cos(v) * 0.72, Math.sin(v) * Math.sin(u));
    const pos = c.clone().addScaledVector(dir, rr).add(new V3(0, size * 0.15, 0));
    addFlower(P, pos, dir.clone().add(new V3(0, 0.4, 0)).normalize(), 0.09 + R() * 0.06, BLOOM_COL[Math.floor(R() * BLOOM_COL.length)], hex(0xf0c060));
  }
  for (let i = 0; i < n * 0.25; i++) {
    const u = R() * 6.3; const pos = c.clone().add(new V3(Math.cos(u) * size * 0.8, -size * 0.05 + R() * 0.1, Math.sin(u) * size * 0.8));
    addLeaf(Y.get('treeLeaves', 6, 'plant'), pos, new V3(Math.cos(u), 0.6, Math.sin(u)).normalize(), new V3(Math.cos(u), 0.2, Math.sin(u)), 0.07 + R() * 0.04, hex(0x6a7a2a));
  }
  Y.count('Blossom flowers', n);
}

function treeOnWall(Y) {
  const B = Y.get('treeBark', 6, 'bark'), P = Y.get('blossom', 6, 'plant');
  const th = -103, top = standingTop(th);
  const rm = (outerR(top) + innerR(0)) / 2;
  const base = new V3(rm * Math.sin(th * D2R), top - 0.15, rm * Math.cos(th * D2R));
  const out = new V3(Math.sin(th * D2R), 0, Math.cos(th * D2R));
  // gnarled trunk leaning out over the left side, then a spreading bonsai crown
  const dir = out.clone().multiplyScalar(0.5).add(new V3(0, 1, 0)).normalize();
  const bias = new V3(out.x * 0.012, 0.0, out.z * 0.012); bias.big = 1.1; bias.flat = true;
  branch(Y, B, P, base, dir, 1.25, 0.28, 0, 4, bias);
  // roots: over the broken top and down the outer face
  for (let k = 0; k < 7; k++) {
    const t0 = th + (R() - 0.5) * 16; const path = []; let y = top - 0.05, t = t0;
    const side = k < 5 ? 1 : -1;
    for (let i = 0; i < 26; i++) {
      const r = side > 0 ? surfR(t, y) + 0.04 : innerR(0) - 0.04;
      path.push(new V3(r * Math.sin(t * D2R), y, r * Math.cos(t * D2R)));
      y -= 0.11 + R() * 0.05; t += (R() - 0.5) * 2;
      if (y < top - 3.5) break;
    }
    path.unshift(base.clone().add(new V3((R() - 0.5) * 0.3, 0.05, (R() - 0.5) * 0.3)));
    tube(B, path, (q) => 0.09 * (1 - 0.8 * q) + 0.015, 6, barkCol); TREES.branches.push({ path, r0: 0.1, r1: 0.02, depth: 2 });
    Y.count('Tree roots');
  }
}

function treeClimbing(Y) {
  const B = Y.get('treeBark', 6, 'bark'), P = Y.get('blossom', 6, 'plant');
  const th0 = 100, topY = 9.3;
  // twin trunks twisting round each other as they climb the wall
  const spine = [];
  for (let y = -0.1; y <= topY; y += 0.12) {
    const th = th0 + Math.sin(y * 0.5) * 3 - y * 0.6;
    const r = surfR(th, y) + 0.2 + 0.1 * Math.sin(y * 0.8);
    spine.push(new V3(r * Math.sin(th * D2R), y, r * Math.cos(th * D2R)));
  }
  for (const ph of [0, Math.PI]) {
    const path = spine.map((p, i) => { const a = ph + i * 0.16; const ang = Math.atan2(p.x, p.z); const t = new V3(Math.cos(ang), 0, -Math.sin(ang)), o = new V3(Math.sin(ang), 0, Math.cos(ang)); return p.clone().addScaledVector(t, Math.cos(a) * 0.09).addScaledVector(o, Math.sin(a) * 0.06); });
    tube(B, path, (t) => 0.15 * (1 - 0.45 * t) + 0.03, 9, barkCol); TREES.branches.push({ path, r0: 0.18, r1: 0.1, depth: 0 });
  }
  Y.count('Tree trunks', 2);
  const head = spine[spine.length - 1];
  const ang = Math.atan2(head.x, head.z); const out = new V3(Math.sin(ang), 0, Math.cos(ang));
  for (let k = 0; k < 4; k++) {
    const d = out.clone().multiplyScalar(1.1).add(new V3((R() - 0.5) * 1.6, 0.55, (R() - 0.5) * 1.6)).normalize();
    const bb = new V3(out.x * 0.03, -0.02, out.z * 0.03); bb.big = 1.15; bb.flat = true;
    branch(Y, B, P, head, d, 1.5 + R() * 0.5, 0.1, 1, 3, bb);
  }
  // a few side shoots lower down with small blossom clouds

  // roots spreading into the rubble
  for (let k = 0; k < 5; k++) {
    const a = (th0 + (R() - 0.5) * 40) * D2R; const path = [spine[1].clone()];
    for (let i = 1; i < 10; i++) { const r = outerR(0) + 0.2 + i * 0.12; const x = r * Math.sin(a + i * 0.02), z = r * Math.cos(a + i * 0.02); path.push(new V3(x, terrainY(x, z) + 0.03, z)); }
    tube(B, path, (q) => 0.06 * (1 - 0.8 * q) + 0.01, 6, barkCol); TREES.branches.push({ path, r0: 0.07, r1: 0.02, depth: 2 });
  }
}
