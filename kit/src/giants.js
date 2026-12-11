// GIANT TREES — the old-growth forest. Every giant is at least as tall as the great hall (17.9 m).
// Built like real trees: a trunk that flares into buttress roots and sinks below the ground, limbs that
// fork and taper, leafy ends made of a solid core (so the crown isn't see-through) wrapped in cut-out
// leaf sprays. Bark is ONE shared texture (2.5 m round × 4 m up); each kind tints it with its own colours.
// Every giant has a NEAR version (full detail) and a FAR version (about a tenth of the triangles) for
// use beyond about 150 m. The near version also carries a small collision shell (trunk, roots, hollows).
import * as THREE from 'three';
import { Kit } from './kitgeo.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V3(0, 1, 0);
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hash3(x, y, z) { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi, f = (t) => t * t * (3 - 2 * t); let v = 0;
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) v += hash3(xi + a, yi + b, zi + c) * (a ? f(xf) : 1 - f(xf)) * (b ? f(yf) : 1 - f(yf)) * (c ? f(zf) : 1 - f(zf));
  return v;
}
const BARK_U = 2.5, BARK_V = 4.0;

// ---- a tube along a path of rings {p, r}. prof(theta, i, s) multiplies the radius (buttresses, fluting).
// arc: [j0, j1] keeps only part of the ring (for doorways in hollow trunks). inward: faces point inside.
// Smooth normals; texture runs round and up the tube in metres.
function tube(K, mat, path, seg, o = {}) {
  const n = path.length, T = [], N = [], B = [];
  for (let i = 0; i < n; i++) T.push(path[Math.min(n - 1, i + 1)].p.clone().sub(path[Math.max(0, i - 1)].p).normalize());
  let nrm = Math.abs(T[0].y) < 0.9 ? new THREE.Vector3().crossVectors(T[0], UP).normalize() : V3(1, 0, 0);
  for (let i = 0; i < n; i++) {
    if (i) { const ax = new THREE.Vector3().crossVectors(T[i - 1], T[i]), s = ax.length(); if (s > 1e-6) nrm.applyAxisAngle(ax.normalize(), Math.asin(Math.min(1, s))); }
    if (o.fixedFrame) nrm = o.fixedFrame.clone();
    N.push(nrm.clone()); B.push(new THREE.Vector3().crossVectors(T[i], nrm).normalize());
  }
  const j0 = o.arc ? o.arc[0] : 0, j1 = o.arc ? o.arc[1] : seg, cols = j1 - j0 + 1;
  const rRef = o.rRef || path[0].r, around = Math.max(1, Math.round(2 * Math.PI * rRef / BARK_U));
  const pos = [], uv = []; let len = o.v0 || 0;
  for (let i = 0; i < n; i++) {
    if (i) len += path[i].p.distanceTo(path[i - 1].p);
    for (let j = j0; j <= j1; j++) {
      const th = (j / seg) * Math.PI * 2 + (o.twist || 0) * i, c = Math.cos(th), s = Math.sin(th);
      const r = path[i].r * (o.prof ? o.prof(th, i, i / (n - 1)) : 1);
      pos.push(path[i].p.x + (N[i].x * c + B[i].x * s) * r, path[i].p.y + (N[i].y * c + B[i].y * s) * r, path[i].p.z + (N[i].z * c + B[i].z * s) * r);
      uv.push((j / seg) * around, len / BARK_V);
    }
  }
  const idx = [];
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < cols - 1; j++) {
    const a = i * cols + j, b = a + 1, c = a + cols, d = c + 1;
    if (o.inward) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  if (!o.arc) { // the seam: share one normal between the first and last column
    const nn = g.attributes.normal; for (let i = 0; i < n; i++) { const a = i * cols, b = a + cols - 1, v = V3(nn.getX(a) + nn.getX(b), nn.getY(a) + nn.getY(b), nn.getZ(a) + nn.getZ(b)).normalize(); nn.setXYZ(a, v.x, v.y, v.z); nn.setXYZ(b, v.x, v.y, v.z); }
  }
  // caps: the start of a limb (so it never shows as an open pipe) and a broken end (a ragged fan)
  const caps = []; if (o.capStart !== false) caps.push([0, -1]); if (o.capEnd) caps.push([n - 1, 1]);
  if (caps.length) {
    for (const [ri, sgn] of caps) {
      const base = ri * cols, c = path[ri].p.clone().addScaledVector(T[ri], sgn * path[ri].r * 0.25), ci = pos.length / 3;
      pos.push(c.x, c.y, c.z); uv.push(0.5, 0);
      for (let j = 0; j < cols - 1; j++) { if ((sgn > 0) !== !!o.inward) idx.push(base + j, base + j + 1, ci); else idx.push(base + j + 1, base + j, ci); }
    }
    const keep = g.attributes.normal.array.slice();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    g.deleteAttribute('normal'); g.computeVertexNormals(); g.attributes.normal.array.set(keep);
    // cap triangles keep their own flat normals: give each cap's centre point the tube's axis direction
    caps.forEach(([ri, sgn], q) => { const ci = n * cols + q, t = T[ri].clone().multiplyScalar(sgn); g.attributes.normal.setXYZ(ci, t.x, t.y, t.z); });
  }
  const ng = g.toNonIndexed(); K.addRaw(mat, ng); return { geo: ng, T, N, B, len };
}

// a path for a limb: starts at `a` heading `dir`, curving toward `pull` (up for oaks, down then up for conifers), wandering a little
function limbPath(r, a, dir, len, r0, r1, steps, pull, wander) {
  const P = []; let p = a.clone(), d = dir.clone().normalize();
  for (let k = 0; k <= steps; k++) {
    const t = k / steps; P.push({ p: p.clone(), r: r0 + (r1 - r0) * Math.pow(t, 0.85) });
    d.addScaledVector(pull, 1 / steps).add(V3(r() - 0.5, (r() - 0.5) * 0.6, r() - 0.5).multiplyScalar(wander / steps)).normalize();
    p.addScaledVector(d, len / steps);
  }
  return P;
}
const thin = (path, near) => near ? path : path.filter((q, i) => i % 2 === 0 || i === path.length - 1);   // far versions: every other ring
const segFor = (rad, near) => near ? Math.max(5, Math.min(14, Math.round(rad * 12 + 4))) : Math.max(4, Math.min(8, Math.round(rad * 5 + 3)));

// ---- leafy ends: a solid core blob plus cut-out sprays around it. kind: 'broad' or 'needle'
function leafCluster(K, r, c, R, kind, near, cards = 7) {
  // the core: a lumpy ball with soft (round) shading, so it reads as shadowed leaves inside the crown, not as a rock
  const core = new THREE.IcosahedronGeometry(R * (kind === 'needle' ? 0.4 : kind === 'blossom' ? 0.42 : 0.58), 1);
  const p = core.attributes.position, nr = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const v = V3(p.getX(i), p.getY(i), p.getZ(i)), n = v.clone().normalize(); const k = 0.82 + 0.36 * hash3(Math.round(v.x * 9), Math.round(v.y * 9), Math.round(v.z * 9));
    p.setXYZ(i, c.x + v.x * k, c.y + v.y * k * (kind === 'needle' ? 0.55 : 0.75), c.z + v.z * k); nr.set([n.x, n.y * 0.8 + 0.2, n.z], i * 3); }
  core.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); core.deleteAttribute('uv');
  K.addRaw(kind === 'needle' ? 'needles' : kind === 'blossom' ? 'blossomCore' : 'canopy', core);
  const cell = kind === 'needle' ? 0.5 : 0, n = near ? cards : Math.max(2, Math.round(cards / 2.5)), cardMat = kind === 'blossom' ? 'blossom' : 'leaves';
  for (let k = 0; k < n; k++) {
    let u = V3(r() * 2 - 1, r() * 1.4 - 0.35, r() * 2 - 1); if (u.lengthSq() < 0.01) u.set(0, 1, 0); u.normalize();
    const ctr = c.clone().addScaledVector(u, R * 0.6), s = R * (near ? 1.3 : 1.7) * (0.85 + r() * 0.3);
    // the card stands across u with its stalk toward the core
    const side = new THREE.Vector3().crossVectors(u, Math.abs(u.y) > 0.9 ? V3(1, 0, 0) : UP).normalize().applyAxisAngle(u, (r() - 0.5) * 1.2);
    const upv = u.clone().multiplyScalar(0.55).add(new THREE.Vector3().crossVectors(side, u).multiplyScalar(0.84)).normalize();
    const h = s / 2, P0 = ctr.clone().addScaledVector(side, -h).addScaledVector(upv, -h), P1 = ctr.clone().addScaledVector(side, h).addScaledVector(upv, -h);
    const P2 = ctr.clone().addScaledVector(side, h).addScaledVector(upv, h), P3 = ctr.clone().addScaledVector(side, -h).addScaledVector(upv, h);
    const v0 = r() < 0.5 ? 0 : 0.5;
    K.card(cardMat, [P0.toArray(), P1.toArray(), P2.toArray(), P3.toArray()], [[cell, v0], [cell + 0.5, v0], [cell + 0.5, v0 + 0.5], [cell, v0 + 0.5]]);
  }
}

// ---- the bark's colours: each kind's tint, lighter worn ridges, moss low down and on top surfaces,
// charred wood inside hollows, bleached silver for dead wood
const KINDS = {
  oak: { tint: [0.92, 0.86, 0.78], moss: 0.55 }, redwood: { tint: [1.16, 0.74, 0.56], moss: 0.35 }, sequoia: { tint: [1.3, 0.72, 0.48], moss: 0.25 },
  deadoak: { tint: [1.05, 1.02, 0.98], moss: 0.3, bleach: 0.45 }, snag: { tint: [1.0, 0.86, 0.76], moss: 0.3, bleach: 0.3 },
  log: { tint: [0.9, 0.8, 0.7], moss: 0.9 }, blight: { tint: [0.42, 0.28, 0.5], moss: 0.12 }, blightDead: { tint: [0.3, 0.24, 0.36], moss: 0.05 }, stump: { tint: [1.08, 0.76, 0.6], moss: 0.7, inner: 0.6 },
};
function colourBark(mesh, kind, hollow) {
  const K = KINDS[kind], pos = mesh.attributes.position, nor = mesh.attributes.normal, col = mesh.attributes.color;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), ny = nor.getY(i), nz = nor.getZ(i);
    let c = [col.getX(i) * K.tint[0], col.getY(i) * K.tint[1], col.getZ(i) * K.tint[2]];
    if (K.bleach) { const b = K.bleach * (0.6 + 0.4 * vnoise(x * 0.3, y * 0.15, z * 0.3)); c = c.map((v) => v * (1 - b) + 0.86 * b); }
    const low = Math.max(0, 1 - Math.max(0, y) / 6) * (0.5 + 0.5 * Math.max(0, -nz));        // moss climbs the north side near the ground
    const top = Math.max(0, ny - 0.35) * 1.4 * (vnoise(x * 0.5, y * 0.5, z * 0.5) > 0.4 ? 1 : 0.35);
    const m = Math.min(1, (low * 0.8 + top) * K.moss * (0.6 + 0.8 * vnoise(x * 0.7 + 3, y * 0.4, z * 0.7)));
    c = [c[0] * (1 - m * 0.6) + 0.30 * m * 0.6, c[1] * (1 - m * 0.6) + 0.40 * m * 0.6, c[2] * (1 - m * 0.6) + 0.14 * m * 0.6];
    if (hollow && hollow(x, y, z)) c = c.map((v) => v * (K.inner || 0.28));
    col.setXYZ(i, c[0], c[1], c[2]);
  }
}
// the collision shell: bark triangles low enough to walk into (the canopy and high limbs are left out)
function collisionShell(mesh, maxY) {
  const p = mesh.attributes.position, out = [];
  for (let t = 0; t < p.count; t += 3) { const top = Math.max(p.getY(t), p.getY(t + 1), p.getY(t + 2)); if (top < maxY) for (let k = 0; k < 3; k++) out.push(p.getX(t + k), p.getY(t + k), p.getZ(t + k)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); return g;
}
function finish(K, kind, near, seed, opts = {}) {
  const B = K.finish(seed);
  if (B.meshes.bark) colourBark(B.meshes.bark, kind, opts.hollow);
  for (const m of ['canopy', 'needles']) if (B.meshes[m]) { const c = B.meshes[m].attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * 0.55, c.getY(i) * 0.6, c.getZ(i) * 0.55); }
  const cm = B.meshes[opts.collideMat || 'bark'];
  if (near && cm) B.collide = collisionShell(cm, opts.collideY || 9);
  B.giant = { kind, near, height: opts.height, far: opts.far || null };
  return B;
}

// ---- the trunk of a broadleaf giant: flared base with buttress roots, sinking 2 m below ground
function flaredTrunk(K, r0, near, H, rBase, rTop, flare, lobes, lean, seed) {
  const r = rng(seed * 3 + 1);
  const steps = near ? 26 : 9, P = [];
  for (let k = 0; k <= steps; k++) {
    const t = k / steps, h = -2 + (H + 2) * Math.pow(t, 1.25);
    const rr = rTop + (rBase - rTop) * Math.pow(1 - Math.max(0, h) / H, 1.3) + flare * Math.exp(-Math.max(0, h) / 2.4);
    P.push({ p: V3(lean[0] * h * h / H + Math.sin(h * 0.21 + seed) * 0.25, h, lean[1] * h * h / H + Math.cos(h * 0.17 + seed) * 0.25), r: rr });
  }
  const ph = r() * 6.28;
  const prof = (th, i) => { const h = P[i].p.y; const lobe = Math.pow(Math.max(0, Math.cos(lobes * th + ph + 0.4 * Math.sin(3 * th))), 3);
    return 1 + 0.42 * Math.exp(-Math.max(0, h) / 3.2) * lobe - 0.12 * Math.exp(-Math.max(0, h) / 3.2) + 0.05 * (vnoise(th * 2.2, h * 0.35, seed) - 0.5); };
  tube(K, 'bark', P, near ? 30 : 10, { prof, rRef: rBase, capStart: false, capEnd: true });
  P.prof = prof;
  // surface roots running out from the buttresses and diving into the ground
  if (near) for (let k = 0; k < lobes; k++) {
    const a = (k / lobes) * Math.PI * 2 - ph / lobes, d = V3(Math.cos(a), 0, Math.sin(a)), r = rng(seed * 7 + k);
    const RP = [];
    for (let s = 0; s <= 6; s++) { const t = s / 6, R = rBase * 0.7 + t * (rBase * 2.0 + r() * 2); RP.push({ p: V3(d.x * R, 0.2 - t * 1.2 - (t > 0.7 ? (t - 0.7) * 3 : 0), d.z * R), r: rBase * 0.42 * (1 - t * 0.6) }); }
    tube(K, 'bark', RP, 8, { rRef: 0.6 });
  }
  return P;
}

// ---------------------------------------------------------------- the living broadleaf giant (oak-like)
export function giantOak(seed = 301, near = true, o = {}) {
  const K = new Kit(o.name || 'giant_oak'); const r = rng(seed);
  const H = o.forkH || 13, rBase = o.rBase || 2.1, lean = o.lean || [0.03, -0.02];
  const P = flaredTrunk(K, r, near, H + 2, rBase, rBase * 0.78, o.flare || 1.8, 6, lean, seed);
  const top = P[P.length - 1].p, rT = P[P.length - 1].r, tips = [];
  // main limbs: one leader up the middle, the rest spread wide and climb
  const nLimbs = o.limbs || 6, reach = o.reach || 17;
  // each limb draws its own random numbers from its own seed, so the far version (which stops forking
  // sooner) grows exactly the same big limbs as the near one
  const grow = (a, dir, len, r0, depth, maxD, ls) => {
    const r = rng(ls), steps = Math.max(3, 8 - depth * 2);
    const pull = V3(0, depth === 0 ? (o.pull ?? 0.35) : 0.5, 0);
    const path = limbPath(r, a, dir, len, r0, r0 * 0.55, steps, pull, 1.1);
    if (near || r0 > 0.32) tube(K, 'bark', thin(path, near), segFor(r0, near), { rRef: 0.4 });
    if (depth >= maxD) { tips.push({ p: path[path.length - 1].p, d: dir, depth }); return; }
    const kids = depth === 0 ? 4 : 3;
    for (let k = 0; k < kids; k++) {
      const t = 0.3 + 0.7 * (k + r() * 0.6) / kids, at = path[Math.min(path.length - 1, Math.round(t * (path.length - 1)))];
      const az = r() * 6.28, out = V3(Math.cos(az), 0, Math.sin(az));
      const d2 = dir.clone().multiplyScalar(0.55).add(out.multiplyScalar(0.75)).add(V3(0, 0.25 + r() * 0.35, 0)).normalize();
      grow(at.p, d2, len * (0.55 + r() * 0.15), at.r * 0.72, depth + 1, maxD, ls * 5 + k + 1);
    }
    tips.push({ p: path[path.length - 1].p, d: dir, depth, end: true });
  };
  const maxD = near ? 3 : 2, el0 = o.el || [0.4, 0.45];
  for (let i = 0; i < nLimbs; i++) {
    const leader = i === 0 && !o.noLeader, az = (i / nLimbs) * 6.28 + r() * 0.5, el = leader ? 1.3 : el0[0] + r() * el0[1];
    const dir = V3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    const at = top.clone().add(V3(0, -r() * 2.5, 0)).addScaledVector(V3(dir.x, 0, dir.z), rT * 0.4);
    grow(at, dir, (leader ? 0.8 : 1) * reach * (0.85 + r() * 0.3), rT * (leader ? 0.62 : o.limbR || 0.55), 0, maxD, seed * 100 + i);
  }
  const rl = rng(seed * 13 + 5);
  // leafy ends. Near: at every twig end. Far: big clusters at the ends of the first forks.
  for (const t of tips) {
    if (t.end && t.depth < maxD - 1) continue;
    const R = near ? (t.depth >= 3 ? 2.6 + rl() * 0.9 : 3.3 + rl()) : (t.depth >= 2 ? 4.4 + rl() : 5.5 + rl());
    leafCluster(K, rl, t.p.clone().add(V3(0, R * 0.25, 0)), R, 'broad', near, 10);
  }
  K.snaps.push({ at: [0, 0, 0], facing: [0, 1, 0], kind: 'trunk base (the trunk runs 2 m below the ground; set it on the ground)' });
  return finish(K, 'oak', near, seed, { height: 0 });
}

// ---------------------------------------------------------------- the living conifer giant (redwood-like)
export function giantRedwood(seed = 401, near = true, o = {}) {
  const K = new Kit(o.name || 'giant_redwood'); const r = rng(seed);
  const H = o.H || 72, rBase = o.rBase || 2.3, crown0 = H * (o.crown || 0.42), twin = o.twin || 0;
  const steps = near ? 34 : 10, P = [];
  for (let k = 0; k <= steps; k++) {
    const t = k / steps, h = -2 + (H + 2) * t, rel = Math.max(0, h) / H;
    P.push({ p: V3(Math.sin(h * 0.05 + seed) * 0.4 * rel, h, Math.cos(h * 0.04 + seed) * 0.4 * rel), r: Math.max(0.12, rBase * Math.pow(1 - rel, o.taper || 0.85) + 0.1 + (o.flare || 2.3) * Math.exp(-Math.max(0, h) / 3.2)) });
  }
  const ph = r() * 6.28, prof = (th, i) => { const h = P[i].p.y, e = Math.exp(-Math.max(0, h) / 4);
    return 1 + 0.28 * e * Math.pow(Math.max(0, Math.cos(5 * th + ph)), 2) - 0.08 * e + 0.035 * Math.cos(17 * th) * (1 - 0.6 * e) + 0.04 * (vnoise(th * 2, h * 0.3, seed) - 0.5); };
  const trunkTop = twin ? Math.round(steps * twin) : steps;
  tube(K, 'bark', P.slice(0, trunkTop + 1), near ? 30 : 10, { prof, rRef: rBase, capEnd: !!twin });
  if (twin) for (const s of [-1, 1]) { // two leaders from the fork
    const at = P[trunkTop].p, rr = P[trunkTop].r * 0.72, path = limbPath(rng(seed + s + 40), at, V3(s * 0.28, 1, s * 0.12), H * (1 - twin) * (s > 0 ? 1.05 : 0.92), rr, 0.12, 12, V3(0, 0.3, 0), 0.15);
    tube(K, 'bark', thin(path, near), segFor(rr, near), { rRef: 1 });
    for (let k = 3; k < path.length; k++) { const p = path[k].p, rel = k / path.length; for (let q = 0; q < 2; q++) { const az = r() * 6.28; if (near || q === 0) branch(p, az, 2.5 + 5 * (1 - rel), (near ? 1 : 1.5) * (1.4 + 1.2 * (1 - rel)), seed * 2000 + s * 100 + k * 2 + q); } }
  }
  if (near) for (const p of [P.slice(0, 1)[0]]) { // surface roots
    for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.28 + ph / 5, d = V3(Math.cos(a), 0, Math.sin(a)), RP = [];
      for (let s = 0; s <= 6; s++) { const t = s / 6, R = rBase * 1.3 + t * (rBase * 2 + r() * 2.5); RP.push({ p: V3(d.x * R, 0.6 - t * 1.8, d.z * R), r: rBase * 0.35 * (1 - t * 0.75) }); }
      tube(K, 'bark', RP, 8, { rRef: 0.6 }); }
  }
  // branches: in a spiral up the crown, longest low down, drooping then turning up at the tips; dead stubs below
  function branch(at, az, len, R, ls) {
    const r = rng(ls), dir = V3(Math.cos(az), (o.dome ? 0.15 : -0.15) + r() * 0.3, Math.sin(az)).normalize(), rr = (0.1 + len * 0.032) * (o.limbR || 1);
    const path = limbPath(r, at, dir, len, rr, rr * 0.35, 4, V3(0, 0.45, 0), 0.4);
    if (near || len > 5) tube(K, 'bark', thin(path, near), near ? 6 : 4, { rRef: 0.3 });
    const per = near ? Math.max(1, Math.round(len / 2.2)) : 1;
    for (let q = 0; q < per; q++) { const s = near ? (q + 1) / per : 0.8, pt = path[Math.min(path.length - 1, Math.round(s * (path.length - 1)))].p;
      leafCluster(K, r, pt.clone().add(V3(0, R * 0.2, 0)), R * (0.8 + r() * 0.35), 'needle', near, 7); }
  }
  const top = twin ? H * twin : H, rb = rng(seed * 17 + 3);
  for (let h = crown0, i = 0; h < top - 1; h += (o.gap || 0.95) * (0.8 + rb() * 0.4), i++) {
    const rel = (h - crown0) / (H - crown0), az = i * 2.39996 + rb() * 0.5;
    // a redwood's crown narrows to a spire; a sequoia's is a rounded dome of heavy limbs
    const len = (o.dome ? 4 + 13 * Math.sin(Math.PI * Math.min(1, 0.15 + rel * 0.9)) * (1 - rel * 0.5) : 2.5 + 9.5 * Math.pow(1 - rel, 0.8)) * (0.75 + rb() * 0.5);
    if (!near && i % 2) continue;
    const yy = Math.min(H, h), at = V3(Math.sin(yy * 0.05 + seed) * 0.4 * yy / H, yy, Math.cos(yy * 0.04 + seed) * 0.4 * yy / H);
    branch(at, az, len, (o.leafR || 1) * (near ? 1.8 + 1.8 * (1 - rel) : 2.9 + 2.4 * (1 - rel)), seed * 1000 + i);
  }
  if (!twin) leafCluster(K, r, V3(P[steps].p.x, H - 0.5, P[steps].p.z), near ? 2.2 : 3.2, 'needle', near, 6);
  if (near) for (let h = 10; h < crown0 - 2; h += 4 + r() * 5) { // broken stubs of old lower branches
    const az = r() * 6.28, at = P[Math.round((h + 2) / (H + 2) * steps)].p, rr = 0.18 + r() * 0.15;
    tube(K, 'bark', limbPath(r, at, V3(Math.cos(az), -0.1, Math.sin(az)), P[Math.round((h + 2) / (H + 2) * steps)].r + 0.6 + r() * 1.6, rr, rr * 0.7, 2, V3(0, 0, 0), 0.2), 6, { rRef: 0.3, capEnd: true });
  }
  return finish(K, o.kind || 'redwood', near, seed, { height: H });
}

// ---------------------------------------------------------------- the dead broadleaf giant
export function giantDeadOak(seed = 501, near = true) {
  const K = new Kit('giant_dead_oak'); const r = rng(seed);
  const P = flaredTrunk(K, r, near, 14, 2.4, 1.8, 2.2, 7, [0.05, 0.02], seed);
  const top = P[P.length - 1].p;
  const grow = (a, dir, len, r0, depth, ls) => {
    const r = rng(ls), broken = depth > 0 && r() < 0.35, L = broken ? len * (0.35 + r() * 0.3) : len;
    const path = limbPath(r, a, dir, L, r0, r0 * (broken ? 0.8 : 0.45), Math.max(3, 7 - depth * 2), V3(0, 0.25, 0), 1.8);
    if (near || r0 > 0.35) tube(K, 'bark', thin(path, near), segFor(r0, near), { rRef: 0.4, capEnd: broken });
    if (broken || depth >= (near ? 3 : 2)) return;
    for (let k = 0; k < 2 + (r() < 0.5 ? 1 : 0); k++) {
      const at = path[Math.min(path.length - 1, Math.round((0.5 + 0.5 * r()) * (path.length - 1)))], az = r() * 6.28;
      grow(at.p, dir.clone().multiplyScalar(0.5).add(V3(Math.cos(az), 0.4 + r() * 0.3, Math.sin(az))).normalize(), len * 0.6, at.r * 0.7, depth + 1, ls * 5 + k + 1);
    }
  };
  for (let i = 0; i < 7; i++) { const az = i * 0.9 + r(), el = i === 0 ? 1.2 : 0.25 + r() * 0.5;
    grow(top.clone().add(V3(0, -r() * 4, 0)), V3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)), 14 + r() * 6, 1.05, 0, seed * 100 + i); }
  // the leader snapped off: a jagged broken top
  tube(K, 'bark', limbPath(rng(seed + 9), top, V3(0.1, 1, 0), 4, P[P.length - 1].r * 0.8, P[P.length - 1].r * 0.7, 2, V3(0, 0, 0), 0.1), near ? 14 : 8, { rRef: 1.2, capEnd: true });
  return finish(K, 'deadoak', near, seed, {});
}

// ---- a hollow trunk base: outer and inner walls, a doorway (arch) facing +z, walls meeting at the door's
// jambs and lintel; the hollow is closed above by a charred ceiling (snag) or open to the sky (stump)
function hollowBase(K, near, o) {
  // the doorway is sized on the INSIDE face (the narrow end), so a person really fits through
  const seg = near ? 36 : 14, gapHalf = Math.max(1, Math.ceil(o.doorW / o.rIn(0) / 2 / (2 * Math.PI / seg)));
  const jA = gapHalf, jB = seg - gapHalf;                  // the wall runs from jA round to jB; the door is the gap through θ = 0 (+z)
  const ring = (y) => ({ p: V3(0, y, 0), r: 1 });
  const ys = [], yy = []; for (let y = -1.5; y < o.doorH; y += near ? 0.6 : 1.5) ys.push(y); ys.push(o.doorH);
  for (let y = o.doorH; y <= o.top + 1e-6; y += near ? 0.7 : 2) yy.push(y); if (yy[yy.length - 1] < o.top) yy.push(o.top);
  // tube() puts θ = 0 along its first frame vector; with a fixed frame of +z, θ = 0 points +z (the doorway)
  const fixed = V3(0, 0, 1);
  const wall = (Y, arc, inward, radius) => tube(K, 'bark', Y.map((y) => ring(y)), seg, { arc, inward, fixedFrame: fixed, rRef: o.rOut(0), prof: (th, i) => radius(Y[i], th), capStart: false });
  wall(ys, [jA, jB], false, (y, th) => o.rOut(y, th)); wall(ys, [jA, jB], true, (y, th) => o.rIn(y, th));
  wall(yy, null, false, (y, th) => o.rOut(y, th)); wall(yy, null, true, (y, th) => o.rIn(y, th));
  // door jambs (between outer and inner wall at each side of the gap) and the lintel
  const at = (j, y, rf) => { const th = (j / seg) * Math.PI * 2, R = rf(y, th); return [Math.sin(th) * R, y, Math.cos(th) * R]; };
  // tube's ring: x = N cosθ + B sinθ with N = +z, B = T × N = y × z = +x → point = (sinθ·R, y, cosθ·R)
  for (const [j, flip] of [[jA, false], [jB, true]]) for (let i = 0; i < ys.length - 1; i++) {
    const a = at(j, ys[i], o.rOut), b = at(j, ys[i + 1], o.rOut), c = at(j, ys[i + 1], o.rIn), d = at(j, ys[i], o.rIn);
    K.card('bark', flip ? [a, b, c, d] : [d, c, b, a], [[0, 0], [0, 1], [0.4, 1], [0.4, 0]]);
  }
  for (let j = -gapHalf; j < gapHalf; j++) { const y = o.doorH; const a = at(j, y, o.rOut), b = at(j + 1, y, o.rOut), c = at(j + 1, y, o.rIn), d = at(j, y, o.rIn); K.card('bark', [a, b, c, d], [[0, 0], [0.3, 0], [0.3, 0.4], [0, 0.4]]); }
  return { seg };
}

// ---------------------------------------------------------------- the dead conifer giant (snag) with a walk-in fire hollow
export function giantSnag(seed = 601, near = true) {
  const K = new Kit('giant_snag'); const r = rng(seed);
  const H = 48, rBase = 2.5, HOL = 7.0;
  const rOut = (y, th = 0) => Math.max(0.3, rBase * Math.pow(1 - Math.max(0, y) / (H * 1.12), 1.15) + 0.15 + 2.2 * Math.exp(-Math.max(0, y) / 3.2)) * (1 + 0.2 * Math.exp(-Math.max(0, y) / 4) * Math.pow(Math.max(0, Math.cos(5 * th + 1)), 2) + 0.04 * (vnoise(th * 2, y * 0.3, seed) - 0.5));
  const rIn = (y, th = 0) => Math.max(0.5, Math.min(rOut(y, th) - 0.55, 2.3 - 0.9 * Math.max(0, y - 4) / 3)) * (1 + 0.08 * (vnoise(th * 3, y * 0.5, 7) - 0.5));
  hollowBase(K, near, { rOut, rIn, doorW: 1.6, doorH: 2.9, top: HOL });
  // charred ceiling of the hollow: a cone closing the inner wall
  { const seg = near ? 36 : 14, ring = []; for (let j = 0; j <= seg; j++) { const th = j / seg * 6.283, R = rIn(HOL, th); ring.push([Math.sin(th) * R, HOL, Math.cos(th) * R]); }
    const tri = []; for (let j = 0; j < seg; j++) tri.push(...ring[j], 0, HOL + 2.2, 0, ...ring[j + 1]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); K.add('bark', g); }
  // the solid trunk above the hollow, a jagged broken crown on top
  const steps = near ? 24 : 8, P = [];
  for (let k = 0; k <= steps; k++) { const y = HOL + (H - HOL) * k / steps; P.push({ p: V3(1.2 * Math.pow(y / H, 2), y, 0), r: 1 }); }
  // the top snapped off long ago: the last 7 m split into a leaning shard on one side
  const fixed = V3(0, 0, 1), shard = (th, y) => { const up = Math.max(0, (y - (H - 7)) / 7); return up > 0 ? Math.max(0.15, 1 - up * (0.4 + 0.6 * (0.5 + 0.5 * Math.cos(th - 2.2)))) : 1; };
  tube(K, 'bark', P, near ? 36 : 14, { fixedFrame: fixed, rRef: rOut(0), prof: (th, i) => rOut(P[i].p.y, th) * shard(th, P[i].p.y), capEnd: true, v0: HOL });
  // a few bleached broken limbs
  for (let h = 22; h < H - 4; h += 5 + r() * 6) { const az = r() * 6.28, rr = 0.25 + r() * 0.2; tube(K, 'bark', limbPath(r, V3(0, h, 0), V3(Math.cos(az), 0.1 + r() * 0.4, Math.sin(az)), rOut(h) + 1.5 + r() * 3.5, rr, rr * 0.6, 2, V3(0, 0.2, 0), 0.4), near ? 7 : 4, { rRef: 0.3, capEnd: true }); }
  const hollow = (x, y, z) => y < HOL + 2.3 && Math.hypot(x, z) < rIn(Math.min(y, HOL), Math.atan2(x, z)) + 0.08;
  K.snaps.push({ at: [0, 0, rOut(0) + 0.5], facing: [0, 0, 1], kind: 'doorway into the fire hollow (1.6 m wide, 2.9 m high)' });
  return finish(K, 'snag', near, seed, { hollow, collideY: 10 });
}

// ---------------------------------------------------------------- the hollow stump you can walk into
export function giantStump(seed = 701, near = true) {
  const K = new Kit('giant_stump'); const r = rng(seed);
  const TOP = 6.0, jag = (th) => 1.4 * vnoise(th * 2.2, 3, seed) + 0.6 * Math.max(0, Math.sin(th * 3 + 1));
  const rOut = (y, th = 0) => (4.2 + 1.9 * Math.exp(-Math.max(0, y) / 2.2)) * (1 + 0.22 * Math.exp(-Math.max(0, y) / 3) * Math.pow(Math.max(0, Math.cos(6 * th + 2)), 2) + 0.04 * (vnoise(th * 2, y * 0.3, 3) - 0.5));
  const rIn = (y, th = 0) => (3.15 + 0.2 * (vnoise(th * 3, y * 0.4, 5) - 0.5));
  const { seg } = hollowBase(K, near, { rOut, rIn, doorW: 1.5, doorH: 2.5, top: TOP });
  // the ragged top rim, from the outer wall to the inner, rising and falling round the stump
  for (let j = 0; j < seg; j++) {
    const t0 = j / seg * 6.283, t1 = (j + 1) / seg * 6.283, y0 = TOP + jag(t0), y1 = TOP + jag(t1);
    const P = (th, R, y) => [Math.sin(th) * R, y, Math.cos(th) * R];
    K.card('bark', [P(t0, rOut(TOP, t0), TOP), P(t1, rOut(TOP, t1), TOP), P(t1, rOut(TOP, t1) - 0.3, y1), P(t0, rOut(TOP, t0) - 0.3, y0)], [[0, 0], [0.3, 0], [0.3, 0.4], [0, 0.4]]);
    K.card('bark', [P(t0, rOut(TOP, t0) - 0.3, y0), P(t1, rOut(TOP, t1) - 0.3, y1), P(t1, rIn(TOP, t1), TOP + 0.2), P(t0, rIn(TOP, t0), TOP + 0.2)], [[0, 0], [0.3, 0], [0.3, 0.4], [0, 0.4]]);
  }
  // roots spreading from the base
  if (near) for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.28 + 0.4, d = V3(Math.sin(a), 0, Math.cos(a)); if (Math.abs(a % 6.283) < 0.5 || Math.abs(a % 6.283 - 6.283) < 0.5) continue; const RP = [];
    for (let s = 0; s <= 6; s++) { const t = s / 6, R = 5 + t * (4 + r() * 3); RP.push({ p: V3(d.x * R, 0.4 - t * 1.6, d.z * R), r: 1.0 * (1 - t * 0.75) }); } tube(K, 'bark', RP, 9, { rRef: 0.6 }); }
  // ferns of moss growing on the rim: a few needle cards
  if (near) for (let k = 0; k < 10; k++) { const th = r() * 6.28, R = (rOut(TOP, th) + rIn(TOP, th)) / 2; leafCluster(K, r, V3(Math.sin(th) * R, TOP + jag(th) * 0.6 + 0.3, Math.cos(th) * R), 0.9, 'broad', near, 3); }
  const hollow = (x, y, z) => y < TOP + 2.5 && Math.hypot(x, z) < 3.3;
  K.snaps.push({ at: [0, 0, 6.6], facing: [0, 0, 1], kind: 'doorway into the stump (1.5 m wide, 2.5 m high); the inside is 6.3 m across' });
  return finish(K, 'stump', near, seed, { hollow, collideY: 9 });
}

// ---------------------------------------------------------------- a fallen giant with its root plate torn up
export function giantFallen(seed = 801, near = true) {
  const K = new Kit('giant_fallen'); const r = rng(seed);
  const L = 46, steps = near ? 30 : 8, P = [];
  for (let k = 0; k <= steps; k++) { const t = k / steps, x = -20 + L * t, R = 2.2 - 1.1 * t + 0.9 * Math.exp(-t * 14); P.push({ p: V3(x, R - 0.45 + Math.sin(t * 5) * 0.12, Math.sin(t * 3.2 + seed) * 0.9), r: R }); }
  tube(K, 'bark', P, near ? 26 : 10, { rRef: 2.2, capEnd: true, prof: (th, i) => i === steps ? 0.5 + 0.5 * vnoise(th * 3, 0, 4) : 1 + 0.04 * (vnoise(th * 2, i * 0.3, 2) - 0.5) });
  // the root plate: a ragged disc of earth and stones standing on end, roots radiating across it
  const C = V3(-21.2, 4.4, 0), seg = near ? 28 : 12;
  // a ragged, lumpy outline: torn soil, not a wheel
  const rimR = (th) => 5.8 * (0.62 + 0.62 * vnoise(Math.cos(th) * 2.2 + 5, Math.sin(th) * 2.2, 1) + 0.12 * Math.sin(th * 3 + 1)) * (Math.sin(th) < -0.2 ? 0.85 : 1);
  for (const [sx, mat] of [[-0.9, 'rubble'], [0.7, 'rubble']]) for (let j = 0; j < seg; j++) {
    const a = j / seg * 6.283, b = (j + 1) / seg * 6.283, A = [C.x + sx, C.y + Math.sin(a) * rimR(a), C.z + Math.cos(a) * rimR(a)], Bp = [C.x + sx, C.y + Math.sin(b) * rimR(b), C.z + Math.cos(b) * rimR(b)];
    const ctr = [C.x + sx * 2.2, C.y - 0.4, C.z + 0.3];
    const pts = sx < 0 ? [ctr, A, Bp] : [ctr, Bp, A];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); K.add(mat, g);
  }
  for (let j = 0; j < seg; j++) { const a = j / seg * 6.283, b = (j + 1) / seg * 6.283; const p = (t, s) => [C.x + s, C.y + Math.sin(t) * rimR(t), C.z + Math.cos(t) * rimR(t)];
    K.card('ground', [p(a, -0.7), p(a, 0.7), p(b, 0.7), p(b, -0.7)], [[0, 0], [0.4, 0], [0.4, 0.4], [0, 0.4]]); }
  // torn roots: tangled, curling, drooping, some snapped short, some trailing well past the soil
  for (let k = 0; k < (near ? 26 : 8); k++) {
    const rr = rng(seed * 31 + k), a = rr() * 6.283, st = 0.1 + rr() * 0.5, start = V3(C.x - 0.7, C.y + Math.sin(a) * rimR(a) * st, C.z + Math.cos(a) * rimR(a) * st);
    const dir = V3(-0.35 - rr() * 0.4, Math.sin(a), Math.cos(a)).normalize(), len = rimR(a) * (0.5 + rr() * 0.9), r0 = 0.18 + rr() * 0.32;
    const path = limbPath(rr, start, dir, len, r0, 0.05, 5, V3(0, -0.5, 0), 2.2);
    if (near || r0 > 0.3) tube(K, 'bark', thin(path, near), near ? 6 : 4, { rRef: 0.3 });
  }
  // broken limbs pointing up off the log
  for (let k = 0; k < (near ? 5 : 2); k++) { const t = 0.35 + k * 0.12, at = P[Math.round(t * steps)], rr = 0.35 + r() * 0.2;
    tube(K, 'bark', limbPath(r, at.p, V3((r() - 0.5) * 0.6, 1, (r() - 0.5) * 1.2), at.r + 2 + r() * 3, rr, rr * 0.7, 3, V3(0, 0.2, 0), 0.5), near ? 8 : 4, { rRef: 0.4, capEnd: true }); }
  K.snaps.push({ at: [0, 0, 0], facing: [0, 1, 0], kind: 'lies along x on fairly flat ground; root plate at the −x end' });
  return finish(K, 'log', near, seed, { collideY: 14 });
}

// ---- the list: near and far versions of each giant
export const GIANTS = {
  giant_oak: (n) => giantOak(301, n, { name: 'giant_oak', limbs: 5, reach: 18, forkH: 12, rBase: 2.3, el: [0.5, 0.45], limbR: 0.62 }),
  giant_oak_wide: (n) => giantOak(311, n, { name: 'giant_oak_wide', limbs: 5, reach: 25, forkH: 6, rBase: 2.6, flare: 2.4, el: [0.15, 0.3], pull: 0.2, limbR: 0.7, noLeader: true, lean: [-0.02, 0.04] }),
  giant_redwood: (n) => giantRedwood(401, n, { name: 'giant_redwood' }),
  giant_redwood_twin: (n) => giantRedwood(411, n, { name: 'giant_redwood_twin', H: 60, rBase: 2.1, crown: 0.38, twin: 0.62 }),
  // the giant sequoia: a massive cinnamon column, bare for half its height, then a rounded crown of heavy limbs
  giant_sequoia: (n) => giantRedwood(421, n, { name: 'giant_sequoia', kind: 'sequoia', H: 82, rBase: 4.2, taper: 0.55, flare: 3.2, crown: 0.52, dome: true, gap: 1.5, limbR: 2.2, leafR: 1.35 }),
  giant_dead_oak: (n) => giantDeadOak(501, n),
  giant_snag: (n) => giantSnag(601, n),
  giant_stump: (n) => giantStump(701, n),
  giant_fallen: (n) => giantFallen(801, n),
};
export const GIANT_PIECES = {};
for (const [k, f] of Object.entries(GIANTS)) { GIANT_PIECES[k] = () => { const B = f(true); B.name = k; return B; }; GIANT_PIECES[k + '_far'] = () => { const B = f(false); B.name = k + '_far'; return B; }; }

export { tube, limbPath, thin, segFor, leafCluster, flaredTrunk, finish, rng, vnoise, hash3, V3, UP, collisionShell, colourBark };
