// A10 · The Drowned Lamp of the Fen (Bogmire Fen). The creepiest of the ten: sickly green foxfire, one red candle,
// mist on black water. The stone (bake/fen.js): a ten-sided altar half-sunk and leaning in the fen, its drowned star
// dais tipped the other way, a leaning lamp stone with a round window, a fallen column drum, a broken stump and three
// sunk stepping stones. Here: the black water itself, the great horned skull, dark roots gripping the altar, a dead
// tree leaning over it hung with rusted bells, a fen-witch's bundles and grey moss; the drowned lamp burning green in
// the stone's window; a bowl of fen water with floating candles; the single red candle; bones, a ribcage and a
// drowned hand reaching out of the water; a rusted chain; rush-lights standing in the water; floating candles,
// foxfire mushrooms, will-o'-the-wisps, reeds and bulrushes, and eyes watching from the dark.
import { KIT, P, V3, THREE, TAU, DEG, WAX, BRASS, IRON, tube, lathe, ell, warp, mix, n3, sst, floatCandle, R2, pick } from '../dress/common.js';
const { sin, cos, PI, hypot, abs, max, min, sqrt, atan2, pow } = Math;

export const LOOK = {
  name: 'The Drowned Lamp of the Fen', land: 'Bogmire Fen', mood: 'Creepiest', seed: 101,
  pal: { dark: '#140f0a', light: '#7a6246', metal: '#9a7a42', moss: '#46622a', glow: '#a8ff6a' },
  glowGain: 0.9, self: 0.14, wet: 0.45,
  candle: { color: '#e4eca0', n: 7, dist: 4.5, k: 0.36, cell: 1.0 },
  lights: [
    { p: [-1.36, 1.8, -1.56], c: '#8cff5a', i: 2.2, d: 5.5, flick: 0.1 },   // the drowned lamp in the stone's window
    { p: [0.76, 1.36, 0.36], c: '#ff2a18', i: 1.5, d: 3.2, flick: 0.14 },   // the single red candle
    { p: [-1.7, 0.45, 0.9], c: '#7aff8a', i: 1.0, d: 3.6, flick: 0.2 },     // foxfire and a wisp, front left
    { p: [2.0, 0.6, -0.1], c: '#9cff6a', i: 0.9, d: 3.4, flick: 0.2 },      // foxfire on the fallen drum
    { p: [0.9, 2.3, -0.9], c: '#6aff9a', i: 0.5, d: 4, flick: 0.25 },       // the bracket fungi on the dead tree
  ],
  sky: { noGround: true, hemi: '#2c4630', ground: '#040604', moon: '#8cae96', moonI: 1.2, hemiI: 0.8, fog: '#18261a', top: '#010302', horizon: '#121c12',
    grass: '#1c2612', grass2: '#2c2814', dayGrass: '#4c5028', dayGrass2: '#6a5832', groundY: 0 },
  view: { target: [0, 1.05, 0], close: [19, 15, 8.0], far: [27, 20, 12.5], fov: 40 },
};

// ------------------------------------------------------------------ little makers of this altar's own
const MX = a => new THREE.Matrix4().fromArray(a);
const W = (M, x, y, z) => V3(x, y, z).applyMatrix4(M);
const LEAN = [0.5 * sin(20 * DEG), 0.5 * cos(20 * DEG)];   // which way the water's and bank's shading normals lean
const BONE = ['#8a7c5c', '#d8ccaa'], RUST = ['#2a120a', '#8a4422', '#b8763a'], ROOT = ['#0e0a08', '#2c231c', '#4e4234'], DRIFT = ['#1a140e', '#3e3326', '#665640'];
const FOX = '#b4f45e', FOX2 = '#6ef0b8';
const boneCol = v => [mix(BONE[0], BONE[1], 0.55 + 0.45 * n3(v.x * 40, v.y * 40, v.z * 40)), 0.05];
const rustCol = v => { const k = n3(v.x * 30, v.y * 30, v.z * 30); return [k > 0.35 ? mix('#2e5a44', '#5a8a6a', k) : mix(RUST[0], RUST[2], 0.45 + 0.5 * n3(v.x * 70, v.y * 70, v.z * 70)), -0.05]; };
// a long bone between a and b: a shaft and knobbly ends
function bone(A, a, b, r) {
  A.add(tube([a, a.clone().lerp(b, 0.5), b], u => r * (0.75 + 0.6 * pow(abs(2 * u - 1), 6)), 8, 6), boneCol, 0);
  const d = b.clone().sub(a).normalize();
  for (const [p, s] of [[a, 1], [b, -1]]) { const q = p.clone().addScaledVector(d, s * r * 0.4); A.add(ell(r * 1.7, r * 1.35, r * 1.7, 8, 6), boneCol, 0, [q.x, q.y, q.z]); }
}
// a small plain skull (not the horned one) at (x, y, z), facing yaw
function smallSkull(A, x, y, z, s = 1, yaw = 0, tilt = 0) {
  const parts = [[ell(0.085, 0.078, 0.1, 12, 9), [0, 0.075, -0.01], BONE[1]], [ell(0.06, 0.05, 0.055, 10, 7), [0, 0.035, 0.065], BONE[1]],
    [ell(0.022, 0.024, 0.016, 8, 6), [-0.03, 0.062, 0.1], '#0a0806'], [ell(0.022, 0.024, 0.016, 8, 6), [0.03, 0.062, 0.1], '#0a0806'], [ell(0.012, 0.016, 0.01, 6, 5), [0, 0.03, 0.118], '#0a0806'],
    [ell(0.045, 0.014, 0.05, 8, 5), [0, 0.006, 0.07], BONE[0]]];
  for (const [g, o, c] of parts) { g.translate(o[0] * s, o[1] * s, o[2] * s); A.add(g, typeof c === 'string' && c[1] === '0' ? c : boneCol, 0, [x, y, z], [tilt, yaw, 0]); }
}
// a hand of bones in its own frame (palm towards +z, fingers up +y, curling forward), put by matrix M
function boneHand(A, M, s = 1, curl = 0.5) {
  const L = [];
  for (let f = 0; f < 5; f++) {
    const thumb = f === 0, sx = (f - 2) * 0.022 * s, base = thumb ? V3(-0.045 * s, 0.03 * s, 0.01 * s) : V3(sx, 0.075 * s, 0);
    L.push([V3(sx * 0.5, 0, 0), base, 0.006 * s]);
    let p = base, a = thumb ? -0.6 : (f - 2) * 0.08, pitch = 0; const seg = thumb ? [0.035, 0.028] : [0.045, 0.03, 0.022];
    for (const len of seg) { pitch += curl * (0.5 + 0.2 * f / 4); const d = V3(sin(a) * cos(pitch), cos(a) * cos(pitch), sin(pitch)), q = p.clone().addScaledVector(d, len * s * (f === 4 ? 0.8 : 1)); L.push([p, q, 0.0055 * s]); p = q; }
  }
  for (const [a, b, r] of L) bone(A, a.clone().applyMatrix4(M), b.clone().applyMatrix4(M), r);
}
// a chain of links from a to b, sagging
function chain(A, a, b, sag = 0.2, link = 0.05) {
  const n = max(4, Math.round(a.distanceTo(b) / (link * 0.78))), pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push(a.clone().lerp(b, t).add(V3(0, -sag * 4 * t * (1 - t), 0))); }
  for (let i = 0; i < n; i++) {
    const p = pts[i].clone().lerp(pts[i + 1], 0.5), X = pts[i + 1].clone().sub(pts[i]).normalize(), up = abs(X.y) > 0.9 ? V3(1, 0, 0) : V3(0, 1, 0);
    let Y = up.clone().cross(X).normalize(); if (i % 2) Y = X.clone().cross(Y).normalize(); const Z = X.clone().cross(Y);
    const g = new THREE.TorusGeometry(link * 0.32, link * 0.085, 4, 10).scale(1.45, 1, 1); pt(g, rustCol); g.applyMatrix4(new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(p)); A.add(g, null);
  }
}
function pt(g, fn) { const p = g.attributes.position, c = new Float32Array(p.count * 3), gl = new Float32Array(p.count), v = V3(), cc = new THREE.Color(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const [col, glw] = fn(v); cc.set(col); c.set([cc.r, cc.g, cc.b], i * 3); gl[i] = glw; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('glow', new THREE.BufferAttribute(gl, 1)); if (!g.attributes.normal) g.computeVertexNormals(); return g; }
// a rusted bell hanging on a cord from `top`
function rustBell(A, top, drop, s) {
  const by = top.y - drop;
  A.add(KIT.wire([top, V3(top.x + 0.01, top.y - drop * 0.5, top.z), V3(top.x, by + s * 1.15, top.z)], 0.004, '#3a2a1a', 0, 8, 3), null);
  A.add(KIT.bellGeo(s), rustCol, 0, [top.x, by, top.z], [0.08, A.R() * TAU, 0.06]);
  A.add(new THREE.SphereGeometry(0.16 * s, 8, 6), RUST[0], 0, [top.x, by + 0.05 * s, top.z]);
}
// a fen-witch's bundle: twigs bound with red thread, a little bone and a feather tied on. Lies along a -> b
function witchBundle(A, a, b, s = 1) {
  const d = b.clone().sub(a), L = d.length(); d.normalize(); const up = V3(0, 1, 0), side = up.clone().cross(d).normalize(), nrm = d.clone().cross(side).normalize();
  for (let k = 0; k < 11; k++) { const o = side.clone().multiplyScalar((A.R() - 0.5) * 0.05 * s).addScaledVector(nrm, (A.R() - 0.5) * 0.04 * s), e = d.clone().multiplyScalar(L * (0.85 + 0.3 * A.R()));
    A.add(KIT.wire([a.clone().add(o), a.clone().add(o).addScaledVector(d, L * 0.5).addScaledVector(side, (A.R() - 0.5) * 0.02), a.clone().add(o).add(e).addScaledVector(side, (A.R() - 0.5) * 0.06 * s)], 0.004 * s, mix(DRIFT[0], DRIFT[2], A.R()), 0, 6, 3), null); }
  for (const t of [0.25, 0.62]) { const p = a.clone().addScaledVector(d, L * t); const g = new THREE.TorusGeometry(0.03 * s, 0.006 * s, 4, 12); g.applyMatrix4(new THREE.Matrix4().makeBasis(side, nrm, d).setPosition(p)); A.add(g, '#9a1010', -0.15); }
  const p = a.clone().addScaledVector(d, L * 0.45).addScaledVector(nrm, 0.03 * s); bone(A, p.clone().addScaledVector(side, -0.06 * s), p.clone().addScaledVector(side, 0.06 * s).addScaledVector(d, 0.03 * s), 0.006 * s);
  const f = new THREE.PlaneGeometry(0.03 * s, 0.14 * s, 1, 3); A.addThin(f, v => [mix('#1a1410', '#5a5048', 0.5 + 0.5 * sin(v.y * 90)), 0], 0, [p.x, p.y + 0.02, p.z], [0.4, atan2(d.x, d.z), 0.6]);
}
// a rush-light: a crooked stick standing in the water, an iron nip at the top holding a burning rush
function rushlight(A, x, z, h, lean, yaw, WL) {
  const b = V3(x, WL - 0.25, z), t = V3(x + sin(yaw) * lean, WL + h, z + cos(yaw) * lean), m = b.clone().lerp(t, 0.55).add(V3((A.R() - 0.5) * 0.06, 0, (A.R() - 0.5) * 0.06));
  KIT.bough(A, [b, m, t], u => 0.02 * (1 - u * 0.45), 7 + x, 10, 5, { pal: DRIFT });
  for (const sd of [-1, 1]) A.add(KIT.wire([t, V3(t.x + sd * 0.022, t.y + 0.05, t.z), V3(t.x + sd * 0.008, t.y + 0.1, t.z)], 0.004, '#120c0a', 0, 4, 3), null);
  const e = V3(t.x + 0.05, t.y + 0.2, t.z + 0.01); A.add(KIT.wire([V3(t.x - 0.02, t.y + 0.02, t.z), t.clone().lerp(e, 0.5), e], 0.0055, '#c8b484', -0.2, 5, 4), null);
  A.flames.push(KIT.flameGeo(e.x, e.y + 0.005, e.z, 1.6));
  ripples(A, x, z, WL, 0.07, 2);
}
// rings on the water round something standing in it
function ripples(A, x, z, WL, r0 = 0.08, n = 2, col = '#6a7a5a', glow = 0.18) {
  for (let k = 0; k < n; k++) A.add(new THREE.TorusGeometry(r0 * (1 + k * 0.9), 0.0035, 3, 28).rotateX(PI / 2).scale(1, 1, 0.92), col, glow * (1 - k * 0.35), [x, WL + 0.004, z]);
}
// reeds and bulrushes: a clump of blades (loose triangles) with a few brown heads
function reeds(A, x, y, z, n = 12, h = 0.9, heads = 2) {
  for (let i = 0; i < n; i++) {
    const a = A.R() * TAU, r = A.R() * 0.12, bx = x + cos(a) * r, bz = z + sin(a) * r, hh = h * (0.5 + 0.7 * A.R()), la = A.R() * TAU, lean = 0.1 + 0.35 * A.R() * hh, w = 0.012 + 0.01 * A.R();
    const tip = V3(bx + cos(la) * lean, y + hh, bz + sin(la) * lean), mid = V3(bx + cos(la) * lean * 0.3, y + hh * 0.5, bz + sin(la) * lean * 0.3), px = -sin(la) * w, pz = cos(la) * w;
    const c0 = mix('#1c2410', '#3a4420', A.R()), c1 = mix('#4a4c26', '#8a7c48', A.R());
    A.soup.quad(V3(bx - px, y - 0.02, bz - pz), V3(bx + px, y - 0.02, bz + pz), V3(mid.x + px * 0.7, mid.y, mid.z + pz * 0.7), V3(mid.x - px * 0.7, mid.y, mid.z - pz * 0.7), c0);
    A.soup.tri(V3(mid.x - px * 0.7, mid.y, mid.z - pz * 0.7), V3(mid.x + px * 0.7, mid.y, mid.z + pz * 0.7), tip, c1);
  }
  for (let i = 0; i < heads; i++) { const a = A.R() * TAU, r = A.R() * 0.08, hh = h * (0.9 + 0.4 * A.R()), top = V3(x + cos(a) * r + (A.R() - 0.5) * 0.12, y + hh, z + sin(a) * r + (A.R() - 0.5) * 0.12);
    A.add(KIT.wire([V3(x + cos(a) * r, y - 0.02, z + sin(a) * r), V3((x + top.x) / 2, y + hh * 0.5, (z + top.z) / 2), top], 0.0035, '#3a3a1e', 0, 4, 3), null);
    A.add(new THREE.CylinderGeometry(0.016, 0.016, 0.11, 6), '#3a2412', 0, [top.x, top.y - 0.08, top.z]); }
}
// grey moss hanging from a point
function hangMoss(A, p, len) {
  for (let k = 0; k < 3; k++) { const o = V3((A.R() - 0.5) * 0.08, 0, (A.R() - 0.5) * 0.08), L = len * (0.5 + 0.6 * A.R()), pts = [];
    for (let i = 0; i <= 4; i++) { const t = i / 4; pts.push(V3(p.x + o.x * (1 + t) + sin(t * 5 + k) * 0.03, p.y - L * t, p.z + o.z * (1 + t) + cos(t * 4 + k) * 0.03)); }
    A.add(tube(pts, u => 0.008 * (1 - u * 0.7), 8, 3), v => [mix('#3a4434', '#7a8a6a', 0.4 + 0.4 * n3(v.x * 50, v.y * 50, v.z * 50)), 0.03], 0); }
}
// shelf fungus glowing on a trunk at p, facing yaw
function bracket(A, p, r, yaw, col = FOX) {
  const g = new THREE.SphereGeometry(1, 12, 5, 0, PI, 0, PI / 2).scale(r, r * 0.28, r * 0.75).rotateY(-PI / 2);
  A.add(g, v => [mix(col, '#f4ffd8', 0.35 * sst(0, r * 0.25, v.y)), 0.75], 0, [p.x, p.y, p.z], [0, yaw, 0]);
}

export function dress(A, M) {
  const WL = M.WL, MA = MX(M.mAlt), MS = MX(M.mStele), top = M.top.y1, TA = (x, z, dy = 0) => W(MA, x, top + dy, z);
  // ---------------------------------------------------------------- the black water
  A.sec('water');
  {
    const NR = 40, NS = 150, pos = [], idx = [], rim = a => 4.7 + 0.45 * sin(a * 3 + 1) + 0.3 * sin(a * 7 + 2) + 0.18 * sin(a * 13) + (cos(a) > 0.6 ? 0 : 0);
    pos.push(0, 0, 0);
    for (let i = 1; i <= NR; i++) for (let j = 0; j < NS; j++) { const a = j / NS * TAU, r = rim(a) * pow(i / NR, 0.8); pos.push(sin(a) * r, 0, cos(a) * r); }
    for (let j = 0; j < NS; j++) idx.push(0, 1 + j, 1 + (j + 1) % NS);
    for (let i = 1; i < NR; i++) for (let j = 0; j < NS; j++) { const a = 1 + (i - 1) * NS + j, b = 1 + (i - 1) * NS + (j + 1) % NS, c = a + NS, d = b + NS; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    // the water's normals lean a little towards the altar's front (where it is first seen from) with a slow ripple, so the
    // pool reads as black glossy water instead of catching the cool rim light as a flat sheet does at a low angle
    { const nr = new Float32Array(pos.length); for (let i = 0; i < pos.length; i += 3) { const x = pos[i], z = pos[i + 2], q = sst(0.25, 0.75, n3(x * 0.9 + 4, 2, z * 0.9)), rx = (0.06 + 0.22 * q) * sin(x * 9.1 + z * 3.3) + 0.08 * sin(z * 13.3 - x * 4.7), rz = (0.06 + 0.22 * q) * sin(z * 8.7 - x * 3.9) + 0.08 * sin(x * 12.1 + z * 5.1);
      const nx = LEAN[0] + rx, nz = LEAN[1] + rz, l = hypot(nx, 1, nz); nr[i] = nx / l; nr[i + 1] = 1 / l; nr[i + 2] = nz / l; } g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); }
    const glows = [[-0.6, -1.5, '#3a6a20', 1.6, 0.5], [0.6, 0.4, '#4a1008', 1.0, 0.45], [-1.7, 0.9, '#2a5a2a', 1.3, 0.22], [2.0, -0.1, '#2a5a1a', 1.1, 0.4]];
    A.add(g, v => {
      const r = hypot(v.x, v.z), a = atan2(v.x, v.z), edge = sst(rim(a) - 0.9, rim(a), r), back = sst(0.5, -2.5, v.z) * sst(1.6, 3.2, r), scum = sst(0.15, 0.55, n3(v.x * 1.6, 3, v.z * 1.6)) * (0.35 + 0.65 * max(edge, back)) + 0.4 * sst(0.3, 0.6, n3(v.x * 7, 1, v.z * 7)) * max(edge, back);
      let c = mix('#030507', '#0a0e0c', 0.5 + 0.5 * n3(v.x * 3, 7, v.z * 3)); c = c.lerp(new THREE.Color('#2c4416'), min(1, scum) * 0.7).lerp(new THREE.Color('#1a140c'), edge * 0.6);
      let gl = 0.02; for (const [x, z, col, rr, k] of glows) { const q = sst(rr, 0, hypot(v.x - x, v.z - z)); if (q > 0) { c.lerp(new THREE.Color(col), q * 0.6); gl += k * q * q; } }
      return [c, gl];
    }, 0, [0, WL, 0]);
    // the peat bank round the pool: a low ring of ground rising from the water's edge, mossy and wet
    { const NB = 10, bp = [], bi = []; for (let i = 0; i <= NB; i++) for (let j = 0; j < NS; j++) { const a = j / NS * TAU, u = min(1, i / 6), r = rim(a) - 0.25 + u * (3.6 + 0.8 * sin(a * 5 + 1)) + (i > 6 ? [0, 3, 7, 13, 45][i - 6] : 0);
        // beyond the bank an apron sinks just under the ground (y 0), so in the game the region's own ground covers it
        const h = i > 6 ? -0.05 - 0.04 * min(3, i - 6) : WL - 0.03 + 0.16 * sst(0, 0.35, u) * (0.7 + 0.5 * n3(sin(a) * 4, u * 3, cos(a) * 4)) - 0.1 * sst(0.7, 1, u); bp.push(sin(a) * r, h, cos(a) * r); }
      for (let i = 0; i < NB; i++) for (let j = 0; j < NS; j++) { const a = i * NS + j, b = i * NS + (j + 1) % NS, c = a + NS, d = b + NS; bi.push(a, c, b, b, c, d); }
      const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setIndex(bi); bg.computeVertexNormals();
      // the bank's normals lean the same way, so the bank reads as dark peat rather than a pale sheet
      { const nr = bg.attributes.normal; for (let i = 0; i < nr.count; i++) { const nx = nr.getX(i) + LEAN[0] * 1.2, nz = nr.getZ(i) + LEAN[1] * 1.2, l = hypot(nx, nr.getY(i), nz); nr.setXYZ(i, nx / l, nr.getY(i) / l, nz / l); } }
      A.add(bg, v => { const k = n3(v.x * 2.2, 5, v.z * 2.2), m = n3(v.x * 9, 2, v.z * 9); const far = sst(8.5, 11, hypot(v.x, v.z)); return [mix(mix(mix('#1a140a', '#3a2c16', 0.5 + 0.5 * k), mix('#3a4a1c', '#66702e', 0.5 + 0.5 * m), sst(-0.1, 0.4, k + 0.3 * m) * max(sst(0.06, 0.14, v.y), sst(7, 9, hypot(v.x, v.z)) * 0.6)), '#161a0c', far), 0]; }, 0); }
  }

  // duckweed and scum gathered round everything standing in the water
  const weed = (x, z, r0, r1, n) => { for (let k = 0; k < n; k++) { const a = A.R() * TAU, r = r0 + (r1 - r0) * pow(A.R(), 1.6), px = x + sin(a) * r, pz = z + cos(a) * r, s = 0.012 + A.R() * 0.014, b = A.R() * TAU;
    A.soup.tri(V3(px + cos(b) * s, WL + 0.004, pz + sin(b) * s), V3(px + cos(b + 2.1) * s, WL + 0.004, pz + sin(b + 2.1) * s), V3(px + cos(b + 4.2) * s, WL + 0.004, pz + sin(b + 4.2) * s), mix('#1e300c', '#46621c', A.R()), 0.02); } };
  { const c = W(MA, 0, 0, 0), st = W(MS, 0, 0, 0), dr = W(MX(M.mDrum), 0, 0, 0), su = W(MX(M.mStump), 0, 0, 0);
    weed(c.x, c.z, M.body.R * 0.95, M.body.R + 0.6, 420); weed(st.x, st.z, 0.3, 0.9, 200); weed(dr.x, dr.z, 0.3, 1.1, 220); weed(su.x, su.z, 0.25, 0.7, 140); weed(1.75, -2.15, 0.2, 0.9, 160);
    for (let k = 0; k < 8; k++) { const a = A.R() * TAU, r = 1.2 + A.R() * 2.8; weed(sin(a) * r, cos(a) * r, 0, 0.35, 60); } }

  // ---------------------------------------------------------------- on the altar top
  A.sec('table');
  const sk = KIT.placeSkull(A, TA(0.02, -0.22).x, TA(0.02, -0.22).y + 0.03, TA(0.02, -0.22).z, 1.4, -0.22);
  // a bowl of fen water with three floating candles
  { const p = TA(-0.5, 0.22, -0.01); A.add(lathe([[0.001, 0], [0.07, 0], [0.08, 0.025], [0.11, 0.035], [0.17, 0.075], [0.2, 0.115], [0.205, 0.125], [0.19, 0.122], [0.16, 0.085], [0.001, 0.065]], 30), rustCol, 0, [p.x, p.y, p.z], [0, 0, -0.1]);
    A.add(new THREE.CircleGeometry(0.182, 28).rotateX(-PI / 2), '#06120a', 0.25, [p.x, p.y + 0.108, p.z], [0, 0, -0.1]);
    for (const [dx, dz, h] of [[-0.06, 0.04, 0.05], [0.06, 0.05, 0.07], [0.0, -0.07, 0.04]]) floatCandle(A, p.x + dx, p.y + 0.11 + dx * 0.1, p.z + dz, h, WAX.bone); }
  // the single red candle, in a rusted dish, smoking
  { const p = TA(0.55, 0.3, -0.01); A.add(lathe([[0.001, 0], [0.07, 0], [0.08, 0.015], [0.07, 0.02], [0.04, 0.01], [0.001, 0.01]], 18), rustCol, 0, [p.x, p.y, p.z]);
    KIT.candle(A, p.x, p.y + 0.01, p.z, 0.4, 0.034, ['#3a0404', '#c82418'], { smoke: 1.5, drips: 7 });
    for (let k = 0; k < 6; k++) { const a = A.R() * TAU, r = 0.09 + A.R() * 0.12; A.add(ell(0.012 + A.R() * 0.012, 0.003, 0.012 + A.R() * 0.01, 8, 4), '#8a0c08', 0.05, [p.x + cos(a) * r, p.y + 0.003 - cos(a) * r * 0.15, p.z + sin(a) * r]); } }
  // stubs of old candles, black wax, burnt out and one still lit
  for (const [x, z, h, lit] of [[-0.62, -0.25, 0.09, 1], [-0.72, -0.05, 0.05, 0], [0.7, -0.12, 0.06, 1], [0.35, 0.55, 0.04, 0], [-0.2, 0.62, 0.07, 1]]) { const p = TA(x, z, -0.005);
    if (lit) KIT.candle(A, p.x, p.y, p.z, h, 0.024, ['#0e0c0a', '#5a5040'], { drips: 5 }); else { A.add(new THREE.CylinderGeometry(0.024, 0.027, h, 10), '#14100c', 0, [p.x, p.y + h / 2, p.z]); A.add(ell(0.045, 0.006, 0.04, 8, 4), '#3a3226', 0, [p.x, p.y + 0.003, p.z]); } }
  // the witch's bundle on the table, finger bones, a little skull
  witchBundle(A, TA(0.05, 0.62, 0.035), TA(0.62, 0.42, 0.035), 1.7);
  for (let k = 0; k < 7; k++) { const p = TA(-0.3 + A.R() * 0.5, 0.1 + A.R() * 0.35, 0.012), a = A.R() * TAU, L = 0.06 + A.R() * 0.08; bone(A, p, p.clone().add(V3(cos(a) * L, 0.004, sin(a) * L)), 0.009); }
  // dead leaves, duckweed and drowned weed left on the stone, as if the water had only just let it go
  for (let k = 0; k < 40; k++) { const a = A.R() * TAU, r = sqrt(A.R()) * 0.9, p = TA(sin(a) * r, cos(a) * r, 0.004), b = A.R() * TAU, L = 0.03 + A.R() * 0.03, w = L * 0.45;
    A.soup.quad(V3(p.x - cos(b) * L, p.y, p.z - sin(b) * L), V3(p.x - sin(b) * w, p.y + 0.004, p.z + cos(b) * w), V3(p.x + cos(b) * L, p.y, p.z + sin(b) * L), V3(p.x + sin(b) * w, p.y + 0.004, p.z - cos(b) * w), mix('#2a1c0c', '#6a4a22', A.R())); }
  for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU + A.R() * 0.3; if (cos(a) > 0.2 && abs(sin(a)) < 0.6 && k % 2) continue; const R0 = M.top.R * cos(PI / 10) - 0.15 * A.R(), L = 0.15 + A.R() * 0.35;
    const pts = [TA(sin(a) * (R0 - 0.12), cos(a) * (R0 - 0.12), 0.006), TA(sin(a) * (R0 + 0.02), cos(a) * (R0 + 0.02), 0.012), W(MA, sin(a) * (R0 + 0.05), top - 0.06, cos(a) * (R0 + 0.05)), W(MA, sin(a) * (R0 + 0.04 + 0.02 * A.R()), top - 0.06 - L, cos(a) * (R0 + 0.04))];
    A.add(tube(pts, u => 0.01 * (1 - u * 0.6), 12, 4), v => [mix('#16240c', '#4a5a1e', 0.5 + 0.5 * n3(v.x * 40, v.y * 40, v.z * 40)), 0.04], 0); }
  { const p = TA(-0.58, -0.45, 0); smallSkull(A, p.x, p.y, p.z, 0.75, 0.9, -0.1); }

  // ---------------------------------------------------------------- roots gripping the altar, out of the water
  A.sec('roots');
  const Rb = M.body.R, Rt = M.top.R;
  for (const [a0, reach, th] of [[-150, 0.55, 0.06], [-118, 0.75, 0.05], [-72, 0.5, 0.045], [160, 0.6, 0.055], [128, 0.4, 0.04], [-30, 0.3, 0.035], [62, 0.35, 0.04]]) {
    const a = a0 * DEG, dx = sin(a), dz = cos(a), sw = (A.R() - 0.5) * 0.5, L = (x, z, y) => W(MA, x, y, z), b0 = L(dx * (Rb + 0.12), dz * (Rb + 0.12), 0), tw = (A.R() - 0.5) * 0.35;
    const at_ = (r, y, da = 0) => L(sin(a + da) * r, cos(a + da) * r, y);
    const pts = [V3(b0.x + dx * 1.0, WL - 0.3, b0.z + dz * 1.0), V3(b0.x + dx * 0.45, WL - 0.03, b0.z + dz * 0.45), at_(Rb + th * 0.6, 0.12, tw * 0.3), at_(Rb + th * 0.7, 0.42, tw * 0.6), at_(Rb + th * 0.8, 0.7, tw),
      at_(Rt + th * 0.5, top - 0.09, tw), at_(Rt - 0.04, top + th * 0.55, tw), L(sin(a + tw + sw) * (Rt - reach), cos(a + tw + sw) * (Rt - reach), top + th * 0.4)];
    KIT.bough(A, pts, u => th * 1.25 * (1.6 - u * 1.25) * (1 + 0.22 * sin(u * 31 + a0) + 0.12 * sin(u * 73 + a0)), a0, 46, 8, { pal: ROOT, moss: 0.5 });
    { const c = new THREE.CatmullRomCurve3(pts), e = c.getPointAt(0.9); for (let k = 0; k < 3; k++) { const b = a + PI + (k - 1) * 0.5 + (A.R() - 0.5) * 0.3, l = 0.1 + A.R() * 0.12; KIT.bough(A, [e, V3(e.x + sin(b) * l * 0.5, e.y + 0.012, e.z + cos(b) * l * 0.5), V3(e.x + sin(b + 0.3) * l, e.y + 0.004, e.z + cos(b + 0.3) * l)], u => th * 0.35 * (1 - u * 0.7), a0 + k, 8, 4, { pal: ROOT }); } }
    if (A.R() < 0.7) { const c = new THREE.CatmullRomCurve3(pts), m = c.getPointAt(0.42), b = a + (A.R() > 0.5 ? 0.35 : -0.35); KIT.bough(A, [m, at_(Rb + th * 0.4, 0.15, b - a), at_(Rb + th * 0.4, -0.15, (b - a) * 1.6)], u => th * 0.55 * (1 - u * 0.6), a0 + 3, 14, 5, { pal: ROOT }); }
  }
  // roots spreading into the water from the stump and the dead tree
  P.roots(A, -2.0, WL - 0.03, -0.75, 0.3, 5, 0.9, 0.04, 3);

  // ---------------------------------------------------------------- the dead tree leaning over it, its bells and charms
  A.sec('tree');
  const TP = ['#141008', '#3a3026', '#5e5244'];
  const trunk = [V3(1.75, -0.3, -2.15), V3(1.82, 0.7, -2.1), V3(1.55, 1.7, -1.9), V3(1.62, 2.55, -1.75), V3(1.38, 3.3, -1.55), V3(1.1, 3.75, -1.35)];
  KIT.bough(A, trunk, u => 0.2 * (1 - u * 0.7) * (1 + 0.25 * sst(0.15, 0, u)), 61, 44, 11, { pal: TP, moss: 0.3 });
  const brA = [V3(1.55, 2.25, -1.85), V3(0.95, 2.7, -1.35), V3(0.2, 2.82, -0.9), V3(-0.5, 2.68, -0.55), V3(-1.15, 2.86, -0.25), V3(-1.6, 3.1, -0.1)];
  KIT.bough(A, brA, u => 0.085 * (1 - u * 0.82), 62, 36, 8, { pal: TP, moss: 0.25 });
  const brB = [V3(1.55, 2.95, -1.66), V3(2.15, 3.35, -1.3), V3(2.65, 3.45, -0.75), V3(2.9, 3.7, -0.4)];
  KIT.bough(A, brB, u => 0.06 * (1 - u * 0.8), 63, 24, 7, { pal: TP });
  const brC = [V3(1.45, 3.4, -1.5), V3(1.0, 3.95, -1.7), V3(0.75, 4.25, -2.1)];
  KIT.bough(A, brC, u => 0.05 * (1 - u * 0.8), 64, 18, 6, { pal: TP });
  const cA = new THREE.CatmullRomCurve3(brA), cB = new THREE.CatmullRomCurve3(brB), cC = new THREE.CatmullRomCurve3(brC);
  // twigs, crooked like fingers
  for (const [c, n] of [[cA, 7], [cB, 4], [cC, 3]]) for (let k = 0; k < n; k++) { const u = 0.3 + 0.7 * (k + A.R() * 0.5) / n, p = c.getPointAt(min(1, u)), a = A.R() * TAU, L = 0.25 + A.R() * 0.35;
    KIT.bough(A, [p, V3(p.x + cos(a) * L * 0.5, p.y + 0.1 + A.R() * 0.15, p.z + sin(a) * L * 0.5), V3(p.x + cos(a + 0.5) * L, p.y + 0.05 + A.R() * 0.3, p.z + sin(a + 0.5) * L)], v => 0.016 * (1 - v * 0.8), 70 + k, 10, 4, { pal: TP }); }
  // the tree's roots into the water
  P.roots(A, 1.75, WL - 0.03, -2.15, 0.2, 6, 1.1, 0.07, 9);
  // rusted bells and the witch's charms hanging from the branch over the altar
  for (const [u, drop, s] of [[0.14, 0.7, 0.1], [0.27, 0.45, 0.075], [0.74, 0.8, 0.085], [0.9, 0.55, 0.11]]) rustBell(A, cA.getPointAt(u).add(V3(0, -0.06, 0)), drop, s);
  for (const [u, drop] of [[0.6, 0.75], [0.4, 0.5]]) { const p = cA.getPointAt(u).add(V3(0, -0.05, 0)), q = V3(p.x + 0.02, p.y - drop, p.z);
    A.add(KIT.wire([p, p.clone().lerp(q, 0.5).add(V3(0.01, 0, 0)), q], 0.0035, '#8a1010', -0.1, 8, 3), null);
    witchBundle(A, V3(q.x, q.y, q.z), V3(q.x + 0.03, q.y - 0.3, q.z + 0.02), 0.9);
    for (let k = 0; k < 3; k++) bone(A, V3(q.x + (k - 1) * 0.03, q.y - 0.32, q.z), V3(q.x + (k - 1) * 0.04, q.y - 0.42 - k * 0.03, q.z + 0.01), 0.005); }
  for (const [c, n] of [[cA, 9], [cB, 5], [cC, 3]]) for (let k = 0; k < n; k++) hangMoss(A, c.getPointAt(0.15 + 0.85 * A.R()), 0.35 + A.R() * 0.55);
  for (const [y, yaw, r] of [[1.2, 0.3, 0.14], [1.45, -0.4, 0.11], [0.75, 0.6, 0.16], [2.0, 0.1, 0.09]]) { const c = new THREE.CatmullRomCurve3(trunk), p = c.getPointAt(min(1, y / 3.8)); bracket(A, V3(p.x - 0.16 * cos(yaw) * 0.9, p.y, p.z + 0.16), r, -PI / 2 + yaw + 0.9); }

  // ---------------------------------------------------------------- the drowned lamp in the stone's window
  A.sec('lamp');
  { const win = M.stele.win, c = W(MS, 0, win.y, 0), bx = W(MS, -win.r - 0.06, win.y + win.r * 0.6, 0), bx2 = W(MS, win.r + 0.06, win.y + win.r * 0.6, 0);
    A.add(KIT.wire([bx, bx.clone().lerp(bx2, 0.5).add(V3(0, -0.01, 0)), bx2], 0.011, RUST[0], 0, 6, 5), null);
    const hook = bx.clone().lerp(bx2, 0.5), lp = V3(c.x, c.y - 0.06, c.z);
    A.add(KIT.wire([hook, V3(lp.x, lp.y + 0.12, lp.z)], 0.004, RUST[0], 0, 4, 3), null);
    // an iron cage: a cap, ribs and a dish, a green fire inside
    A.add(new THREE.ConeGeometry(0.06, 0.05, 8), rustCol, 0, [lp.x, lp.y + 0.1, lp.z]);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; A.add(KIT.wire([V3(lp.x + cos(a) * 0.05, lp.y + 0.08, lp.z + sin(a) * 0.05), V3(lp.x + cos(a) * 0.065, lp.y, lp.z + sin(a) * 0.065), V3(lp.x + cos(a) * 0.045, lp.y - 0.075, lp.z + sin(a) * 0.045)], 0.004, RUST[1], 0, 5, 3), null); }
    A.add(lathe([[0.001, -0.09], [0.05, -0.085], [0.055, -0.07], [0.001, -0.07]], 12), rustCol, 0, [lp.x, lp.y, lp.z]);
    A.add(new THREE.IcosahedronGeometry(0.038, 2), '#d8ff9a', 2.4, [lp.x, lp.y - 0.01, lp.z]);
    A.add(new THREE.IcosahedronGeometry(0.055, 1), '#7aff4a', 0.9, [lp.x, lp.y - 0.015, lp.z]);
    // weed hanging from it, as if it had been dragged up out of the water
    for (let k = 0; k < 6; k++) { const a = A.R() * TAU, s = V3(lp.x + cos(a) * 0.05, lp.y - 0.08, lp.z + sin(a) * 0.05), L = 0.15 + A.R() * 0.3;
      A.add(tube([s, V3(s.x + (A.R() - 0.5) * 0.05, s.y - L * 0.5, s.z), V3(s.x + (A.R() - 0.5) * 0.08, s.y - L, s.z + 0.02)], u => 0.006 * (1 - u * 0.7), 8, 3), v => [mix('#14240e', '#3e5a22', n3(v.x * 40, v.y * 40, v.z * 40) * 0.5 + 0.5), 0.05], 0); }
    // an iron crook on the stone's shoulder with a bell
    const s0 = W(MS, 0.42, 2.08, 0.05), s1 = W(MS, 0.68, 2.25, 0.08), s2 = W(MS, 0.75, 2.12, 0.08);
    A.add(KIT.wire([s0, s1, s2], 0.012, RUST[0], 0, 10, 5), null); rustBell(A, s2, 0.25, 0.06);
  }

  // ---------------------------------------------------------------- bones, the ribcage, the drowned hand, the chain
  A.sec('bones');
  { // a ribcage half out of the water on the dais's broken edge, front left
    const c = V3(-1.55, WL + 0.02, 0.85), yaw = 0.6, ax = V3(sin(yaw), 0, cos(yaw)), sd = V3(cos(yaw), 0, -sin(yaw));
    const sp = []; for (let i = 0; i <= 6; i++) sp.push(c.clone().addScaledVector(ax, -0.25 + i * 0.08).add(V3(0, 0.02 * sin(i), 0)));
    A.add(tube(sp, 0.016, 18, 6), boneCol, 0);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const b = sp[i].clone(), pts = [b]; const rr = 0.15 - abs(i - 2.5) * 0.015;
      for (let k = 1; k <= 5; k++) { const t = k / 5, an = t * PI * 0.62; pts.push(b.clone().addScaledVector(sd, s * sin(an) * rr * 1.05).add(V3(0, (1 - cos(an)) * rr * 1.1 - 0.03 * t, 0)).addScaledVector(ax, -0.07 * t)); }
      if (i === 5 && s > 0) continue; A.add(tube(pts, u => 0.008 * (1 - u * 0.3), 12, 4), boneCol, 0); }
    smallSkull(A, -1.15, WL + 0.0, 1.35, 1.0, -0.7, 0.35);
    bone(A, V3(-1.95, WL + 0.02, 0.4), V3(-1.55, WL + 0.04, 0.15), 0.014);
  }
  { // the drowned hand reaching out of the water at the altar's front left
    const base = V3(-0.62, WL - 0.15, 1.22), wrist = V3(-0.55, WL + 0.42, 1.3);
    bone(A, base, wrist, 0.013); bone(A, base.clone().add(V3(0.03, 0, -0.02)), wrist.clone().add(V3(0.025, -0.01, -0.015)), 0.01);
    const up = wrist.clone().sub(base).normalize(), Z = V3(0.3, 0.15, 1).normalize(), X = up.clone().cross(Z).normalize(), Z2 = X.clone().cross(up);
    boneHand(A, new THREE.Matrix4().makeBasis(X, up, Z2).setPosition(wrist), 2.1, 0.6);
    ripples(A, base.x, base.z + 0.02, WL, 0.06, 3, '#7a8a5a', 0.25);
  }
  // bones on the stepping stones and in the water
  for (const [i, x, z] of [[0, 0.1, 0], [1, -0.08, 0.06], [2, 0.12, -0.05]]) { const s = M.steps[i], m = MX(M.mSteps[i]), p = W(m, x, 0.225, z);
    if (i === 1) smallSkull(A, p.x, p.y - 0.005, p.z, 0.8, 0.6, 0); else { bone(A, p.clone().add(V3(-0.12, 0.01, 0.02)), p.clone().add(V3(0.1, 0.012, -0.04)), 0.011); } void s; }
  for (let k = 0; k < 7; k++) { const a = A.R() * TAU, r = 1.3 + A.R() * 1.6, p = V3(sin(a) * r, WL + 0.005, cos(a) * r); if (p.z > 1.6 && abs(p.x) < 0.8) continue; const b = a + A.R() * 2; bone(A, p, p.clone().add(V3(cos(b) * 0.3, -0.02, sin(b) * 0.3)), 0.012); }
  // a rusted chain from an iron ring on the altar's side down into the water
  { const ring = W(MA, 0.62, 0.42, 0.36); A.add(new THREE.TorusGeometry(0.045, 0.01, 5, 14), rustCol, 0, [ring.x, ring.y, ring.z], [0, 0.6, 0]);
    chain(A, ring.clone().add(V3(0, -0.04, 0.01)), V3(1.15, WL - 0.08, 1.25), 0.12, 0.05); ripples(A, 1.13, 1.23, WL, 0.05, 2); }

  // ---------------------------------------------------------------- rush-lights, floating candles, foxfire and wisps
  A.sec('lights');
  for (const [a, r, h] of [[-62, 2.75, 1.25], [-112, 3.1, 1.05], [-160, 2.9, 1.4], [128, 3.35, 1.3], [78, 2.95, 1.1], [38, 3.0, 1.35], [-28, 3.05, 1.2]]) {
    const an = a * DEG; rushlight(A, sin(an) * r, cos(an) * r, h, 0.05 + A.R() * 0.12, A.R() * TAU, WL); }
  for (let k = 0; k < 11; k++) { const a = A.R() * TAU, r = 1.35 + A.R() * 2.6, x = sin(a) * r, z = cos(a) * r; if ((abs(x) < 0.7 && z > 1.8) || hypot(x - 2.25, z + 0.35) < 0.9 || hypot(x + 2.05, z + 0.75) < 0.5) continue;
    floatCandle(A, x, WL + 0.004, z, 0.03 + A.R() * 0.05, A.R() < 0.75 ? WAX.bone : WAX.green); ripples(A, x, z, WL, 0.065, 1, '#8a8a5a', 0.3); }
  // foxfire: little glowing mushrooms on the roots, the stones, the drum, the stump and the shore
  const fox = (x, y, z, n, s, col) => { for (let k = 0; k < n; k++) { const a = A.R() * TAU, d = A.R() * 0.16 * s; KIT.glowcap(A, x + cos(a) * d, y, z + sin(a) * d, (0.05 + A.R() * 0.12) * s, (0.022 + A.R() * 0.035) * s, col || (A.R() < 0.75 ? FOX : FOX2), [(A.R() - 0.5) * 0.05 * s, (A.R() - 0.5) * 0.05 * s], { glow: 1.3 }); } };
  { const d = MX(M.mDrum), st = MX(M.mStump), p1 = W(d, 0.27, -0.25, 0), p2 = W(d, 0.25, 0.3, 0.05), p3 = W(st, 0, M.stump.y1 + 0.01, 0);
    fox(p1.x, p1.y - 0.02, p1.z, 6, 1.1); fox(p2.x, p2.y - 0.02, p2.z, 4, 0.9); fox(p3.x, p3.y, p3.z, 7, 1.0); }
  for (const [x, z, n, s] of [[-1.65, 0.6, 6, 1.2], [-1.0, 1.55, 4, 1.0], [1.2, 1.6, 4, 0.9], [-2.4, -1.4, 6, 1.3], [2.6, 1.8, 5, 1.2], [-0.9, -2.7, 5, 1.1], [0.9, -3.0, 4, 1.0], [3.4, -1.4, 6, 1.4], [-3.4, 0.6, 6, 1.3]]) fox(x, (abs(x) > 3 || abs(z) > 2.6) ? WL + 0.02 : WL - 0.005, z, n, s);
  { const p = TA(-0.82, 0.12, -0.01); fox(p.x, p.y, p.z, 3, 0.6); const q = TA(0.1, -0.78, -0.01); fox(q.x, q.y, q.z, 3, 0.6); }
  // will-o'-the-wisps over the water
  for (const [x, y, z, r] of [[-1.8, 0.55, 1.05, 0.03], [-2.7, 0.95, -0.4, 0.025], [2.4, 1.15, 1.2, 0.028], [0.9, 0.75, -2.6, 0.022], [-0.6, 1.3, 2.4, 0.02]]) {
    A.add(new THREE.IcosahedronGeometry(r * 0.8, 2), '#e8ffb8', 3.2, [x, y, z]); }

  // ---------------------------------------------------------------- the fen round it: reeds, bulrushes, tussocks, dead stumps, eyes
  A.sec('fen');
  for (let k = 0; k < 150; k++) { const a = A.R() * TAU, r = 4.3 + A.R() * 4.2, x = sin(a) * r, z = cos(a) * r, back = z < 1 ? 1 : 0; if (z > 3.6 && abs(x) < 1.8) continue; if (!back && A.R() < 0.35) continue; reeds(A, x, 0.05, z, 12 + ((A.R() * 10) | 0), (0.8 + A.R() * 0.8) * (back ? 1.3 : 0.9), A.R() < 0.6 ? 3 : 0); }
  for (let k = 0; k < 70; k++) { const a = A.R() * TAU, r = 4.6 + A.R() * 4.0, x = sin(a) * r, z = cos(a) * r; reeds(A, x, 0.08, z, 18, 0.32 + A.R() * 0.15, 0); }
  for (const [x, z] of [[-2.6, 1.5], [2.9, 0.9], [-3.0, -1.2], [2.6, -2.4], [-1.6, -2.9], [3.3, 2.3], [-3.6, 2.1]]) reeds(A, x, WL, z, 14, 0.9, 3);
  for (let k = 0; k < 18; k++) { const a = A.R() * TAU, r = 5.2 + A.R() * 3.5; A.add(KIT.rock(0.22 + A.R() * 0.2, 0.12 + A.R() * 0.1, 0.22 + A.R() * 0.2, k + 30, 2.2, 0.35, 9, 6), v => [mix('#1c2410', '#4a4a24', 0.5 + 0.5 * n3(v.x * 12, v.y * 12, v.z * 12)), 0], 0, [sin(a) * r, 0.02, cos(a) * r]); }
  // two dead snags standing in the water at the back
  for (const [x, z, h, s] of [[-2.9, -2.4, 2.3, 61], [3.4, -0.6, 1.6, 64]]) { const pts = [V3(x, -0.2, z), V3(x + 0.08, h * 0.4, z + 0.05), V3(x - 0.06, h * 0.75, z), V3(x + 0.1, h, z - 0.05)]; KIT.bough(A, pts, u => 0.11 * (1 - u * 0.75), s, 24, 7, { pal: TP });
    const p = new THREE.CatmullRomCurve3(pts).getPointAt(0.7); KIT.bough(A, [p, V3(p.x + 0.3, p.y + 0.3, p.z + 0.1), V3(p.x + 0.45, p.y + 0.55, p.z + 0.25)], u => 0.03 * (1 - u * 0.8), s + 5, 10, 5, { pal: TP }); hangMoss(A, p, 0.6); }
  // eyes watching from the reeds
  for (const [a, r, y] of [[-140, 6.2, 0.55], [115, 6.6, 0.4], [-75, 7.0, 0.7], [-152, 5.2, 0.62], [148, 5.4, 0.5]]) { const an = a * DEG, x = sin(an) * r, z = cos(an) * r, sx = cos(an) * 0.055, sz = -sin(an) * 0.055;
    for (const s of [-1, 1]) A.add(ell(0.024, 0.014, 0.024, 8, 6), '#f0f070', 2.8, [x + s * sx, y, z + s * sz]); }
}
