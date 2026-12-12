// T06 · The Hag's Tower of Bogmire (Bogmire Fen, the creepiest), pass 2: a bog-witch's house you can walk into.
// The stone (bake/bogmire.js) is the crooked shell: five leaning storeys with real door and window openings, level
// floors, one stone stair winding up along the inside of the wall, and the hat's boarded cone over the garret.
// Here, outside: the black water and the peat bank, gnarled roots, a rotten jetty to the door, the door standing ajar
// on a green-lit kitchen, crooked shutters and open casements, foxglove glowing purple round the door and in window
// boxes, cages, antlers and skulls, braces under the overhangs, a bubbling cauldron, green smoke from the finger
// chimney, dead trees, rush-lights, wisps. Inside, a room a floor: the potion kitchen (hearth with the great cauldron,
// work table, jars, a glowing rune circle with stones floating over it), the library (shelves, a lectern, books and
// candles floating), the bedchamber (a curtained bed under a starry canopy, the raven's perch), the scrying room (a
// basin of green water ringed by orbiting rune stones, a turning armillary, star maps, crystals, caged wisps), and the
// herb garret under the hat (rafters into the hub hung with herbs, a turning orrery, the one red candle in the window).
import { KIT, P, V3, THREE, TAU, DEG, WAX, IRON, BRASS, tube, lathe, ell, mix, n3, sst, floatCandle } from '../dress/common.js';
const { sin, cos, PI, hypot, abs, max, min, sqrt, atan2, pow, floor } = Math;

// ------------------------------------------------------------------ the storeys' frames (as the bake makes them:
// META.st[i].m), here as numbers so the lights and the walk can be written down: floor y, centre, lean, twist
const FR6 = [[0.45, 0, 0, -0.05, 0.012, 0], [4.35, -0.095, 0.067, 0.058, -0.015, 0.24], [7.95, 0.034, 0.013, -0.06, 0.02, -0.18],
  [11.45, -0.076, 0.063, 0.055, -0.012, 0.32], [14.95, 0.056, 0.051, -0.05, 0.015, -0.1]];
const wpt = (i, x, y, z) => { const [F, cx, cz, kx, kz, tw] = FR6[i], c = cos(tw), s = sin(tw), X = x * c + z * s, Z = -x * s + z * c; return [cx + X + kx * y, F + y, cz + Z + kz * y].map(v => +v.toFixed(3)); };
const pol = (i, a, r, y = 0) => wpt(i, sin(a * DEG) * r, y, cos(a * DEG) * r);
// a piece of furniture's footprint (centred at local angle a, radius r; hw along the wall, hd across), as a world box
const sbox = (i, a, r, hw, hd, h, y0 = 0) => {
  const P8 = []; for (const u of [-hw, hw]) for (const v of [-hd, hd]) for (const y of [y0, y0 + h]) P8.push(wpt(i, u * cos(a * DEG) + (r + v) * sin(a * DEG), y, -u * sin(a * DEG) + (r + v) * cos(a * DEG)));
  return [0, 1, 2].map(j => min(...P8.map(p => p[j]))).concat([0, 1, 2].map(j => max(...P8.map(p => p[j])))).map(v => +v.toFixed(2));
};
// where the big pieces stand: [storey, angle (deg, the storey's own), radius, half-width, half-depth, height]
export const ROOM = {
  hearth: [0, 108, 2.24, 0.88, 0.36, 1.55], table: [0, 62, 1.22, 0.66, 0.36, 0.84], shelf0: [0, 72, 2.4, 0.55, 0.18, 1.9], barrels: [0, 300, 2.05, 0.5, 0.3, 0.8],
  desk: [1, 124, 2.15, 0.6, 0.3, 0.8], lectern: [1, 0, 0, 0.25, 0.25, 1.2], shelves1: [1, [72, 108, 144, 288]],
  bed: [2, 324, 1.4, 0.74, 0.98, 0.7], wardrobe: [2, 272, 2.08, 0.5, 0.27, 2.0], perch: [2, 112, 1.75, 0.2, 0.2, 1.6],
  basin: [3, 0, 0, 0.45, 0.45, 0.95], armillary: [3, 78, 2.05, 0.35, 0.35, 1.7], crystals: [3, 244, 2.2, 0.3, 0.3, 0.6],
  bench: [4, 108, 1.98, 0.75, 0.3, 0.9], telescope: [4, 214, 1.5, 0.3, 0.3, 1.6], chest: [4, 268, 1.9, 0.45, 0.28, 0.6],
};
const R6 = k => { const [i, a, r, hw, hd, h] = ROOM[k]; return sbox(i, a, r, hw, hd, h); };
const lookAt = (i, a) => +(((a * DEG + FR6[i][5] + PI) % TAU + TAU) % TAU).toFixed(3);   // yaw that looks along local angle a
const at4 = (i, a, r, la) => [...pol(i, a, r, 0), lookAt(i, la)];

export const LOOK = {
  name: "The Hag's Tower of Bogmire", land: 'Bogmire Fen', mood: 'Creepiest', kind: 'Witch', height: 23, seed: 606,
  pals: [{ dark: '#130e09', light: '#7c6446', metal: '#8a7444', moss: '#42602a', glow: '#a8ff6a' },
    { dark: '#0c0b0b', light: '#4e4840', metal: '#8a7444', moss: '#4a6228', glow: '#a8ff6a' },
    { dark: '#160e08', light: '#7a5634', metal: '#8a7444', moss: '#3a4a22', glow: '#c88aff' },     // timber: floors, stair, cone
    { dark: '#2a261e', light: '#a89c82', metal: '#8a7444', moss: '#4a5a30', glow: '#b890ff' }],    // limewash inside
  glowGain: 0.95, self: 0.14, wet: 0.4,
  candle: { color: '#ffd8a0', n: 4, dist: 5, k: 0.4, cell: 1.6 },
  lights: [
    { p: pol(0, 108, 1.75, 0.75), c: '#7cff4a', i: 2.6, d: 6.5, flick: 0.14 },     // the kitchen hearth under the green cauldron
    { p: pol(1, 0, 0.2, 2.4), c: '#ffc890', i: 2.0, d: 6.5, flick: 0.1 },          // the library: floating candles
    { p: pol(2, 330, 0.9, 2.0), c: '#b87aff', i: 2.0, d: 6, flick: 0.08 },         // the bedchamber, under the starry canopy
    { p: pol(3, 0, 0, 1.6), c: '#5affc8', i: 2.4, d: 6.5, flick: 0.12 },           // the scrying basin
    { p: pol(4, 0, 2.05, 1.1), c: '#ff2a18', i: 2.0, d: 5, flick: 0.16 },          // the single red candle in the garret window
    { p: pol(4, 200, 0.4, 2.6), c: '#c08aff', i: 1.6, d: 6, flick: 0.1 },          // the orrery's sun under the hat
    { p: [-2.75, 1.2, 3.25], c: '#8cff5a', i: 2.0, d: 6, flick: 0.18 },             // the cauldron outside
  ],
  sky: { noGround: true, hemi: '#2a4430', ground: '#040604', moon: '#8cae96', moonI: 1.45, hemiI: 0.95, fog: '#17261b', fogD: 0.0055, top: '#010302', horizon: '#18261a',
    grass: '#1c2612', grass2: '#2c2814', dayGrass: '#4c5028', dayGrass2: '#6a5832', groundY: 0 },
  view: { target: [0, 10.5, 0], close: [24, 8, 30], far: [30, 9, 46], fov: 45 },
  walk: {
    start: [0.12, 0.24, 7.1, 0],
    floors: [
      { name: 'Potion kitchen', at: at4(0, 143, 0.5, 100) },
      { name: 'Library', at: at4(1, 100, 1.0, 150) },
      { name: 'Bedchamber', at: at4(2, 135, 0.45, 320) },
      { name: 'Scrying room', at: at4(3, 95, 1.3, 270) },
      { name: 'Herb garret', at: at4(4, 200, 0.85, 30) },
    ],
    solid: ['hearth', 'table', 'barrels', 'desk', 'lectern', 'wardrobe', 'basin', 'armillary', 'bench', 'chest'].map(R6)
      .concat([-0.37, 0.37].flatMap(u => [-0.735, -0.245, 0.245, 0.735].map(v => { const [i, a, r] = ROOM.bed; return sbox(i, a + u / r / DEG, r + v, 0.37, 0.245, 0.7); }))),
  },
};
const MX = a => new THREE.Matrix4().fromArray(a);
const W = (M, x, y, z) => V3(x, y, z).applyMatrix4(M);
const LEAN = [0.5 * sin(20 * DEG), 0.5 * cos(20 * DEG)];
const BONE = ['#8a7c5c', '#d8ccaa'], RUST = ['#2a120a', '#8a4422', '#b8763a'], ROOT = ['#0e0a08', '#2c231c', '#4e4234'], DRIFT = ['#1a140e', '#3e3326', '#665640'];
const WOOD = ['#140e0a', '#3a2c20', '#5a4a38'], FOX = '#b4f45e', FOX2 = '#6ef0b8';
const boneCol = v => [mix(BONE[0], BONE[1], 0.55 + 0.45 * n3(v.x * 40, v.y * 40, v.z * 40)), 0.05];
const rustCol = v => { const k = n3(v.x * 30, v.y * 30, v.z * 30); return [k > 0.35 ? mix('#2e5a44', '#5a8a6a', k) : mix(RUST[0], RUST[2], 0.45 + 0.5 * n3(v.x * 70, v.y * 70, v.z * 70)), -0.05]; };
const woodCol = (glow = 0) => v => [mix(mix(WOOD[0], WOOD[2], 0.35 + 0.4 * n3(v.x * 3, v.y * 22, v.z * 3)), '#2c3a1a', 0.3 * sst(0.3, 0.8, n3(v.x * 5 + 3, v.y * 5, v.z * 5))), glow];

// ---- from the Drowned Lamp of the Fen (the same fen): bones, skulls, chains, bells, bundles, rush-lights, reeds, moss, fungus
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
  const WL = M.WL, SIDE = TAU / 10, CF = cos(PI / 10);
  const ST = M.st.map(s => ({ ...s, M: MX(s.m) })), MS = ST.map(s => s.M);
  const rY = a => new THREE.Matrix4().makeRotationY(a), T3 = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
  const SF = (i, k) => MS[i].clone().multiply(rY(k * SIDE));                 // side k of storey i: x along, z out
  const WM = (i, a, r, y = 0) => MS[i].clone().multiply(rY(a * DEG)).multiply(T3(0, y, r));   // at local angle a (deg), radius r
  const Lp = (Mx, x, y, z) => V3(x, y, z).applyMatrix4(Mx);
  // put a geometry in a frame: rotate (z, x, y), move to p, then the frame
  const put = (g, col, glow, Mx, p = [0, 0, 0], ry = 0, rx = 0, rz = 0) => { if (rz) g.rotateZ(rz); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(p[0], p[1], p[2]); g.applyMatrix4(Mx); return A.add(g, col, glow); };
  const putThin = (g, col, glow, Mx, p = [0, 0, 0], ry = 0, rx = 0, rz = 0) => { if (rz) g.rotateZ(rz); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(p[0], p[1], p[2]); g.applyMatrix4(Mx); return A.addThin(g, col, glow); };
  const bx = (Mx, w, h, d, p, col, glow = 0, ry = 0, rx = 0, rz = 0) => put(new THREE.BoxGeometry(w, h, d), col, glow, Mx, p, ry, rx, rz);
  const onFace = (i, k, x, y, out = 0) => Lp(SF(i, k), x, y, ST[i].ao + out);
  const faceBasis = (i, k) => { const F = SF(i, k), o = Lp(F, 0, 0, 0), X = Lp(F, 1, 0, 0).sub(o).normalize(), Y = Lp(F, 0, 1, 0).sub(o).normalize(), Z = X.clone().cross(Y).normalize(); return { X, Y, Z }; };
  const H1 = n => { const x = sin(n * 91.7 + 13.1) * 43758.5453; return x - floor(x); };
  const R = () => A.R();
  const WD = woodCol(), WD2 = v => [mix(mix('#1a100a', '#6a4a2c', 0.4 + 0.4 * n3(v.x * 6, v.y * 30, v.z * 6)), '#2a1a10', 0.2), 0];
  const STONE = v => [mix(mix('#1c140c', '#5a4a36', 0.4 + 0.45 * n3(v.x * 9, v.y * 9, v.z * 9)), '#2a3a18', 0.25 * sst(0.4, 0.9, n3(v.x * 3, v.y * 3 + 5, v.z * 3))), 0];
  const IRONC = v => [mix('#0c0c0e', '#3a3836', 0.4 + 0.5 * n3(v.x * 30, v.y * 30, v.z * 30)), 0];
  const VIOLET = ['#5a1a7a', '#a04ad0', '#e0a0ff'];

  // ---------------------------------------------------------------- little makers that need A
  // a foxglove spike: leaves at the foot, a curved stem, violet bells hanging down one side, glowing
  const foxglove = (b, h, s = 1, lean = [0, 0], glow = 0.75) => {
    const yaw = R() * TAU, top = b.clone().add(V3(lean[0] * h, h, lean[1] * h)), pts = [b, b.clone().lerp(top, 0.45).add(V3(lean[0] * h * 0.1, 0, lean[1] * h * 0.1)), top];
    A.add(tube(pts, u => 0.007 * s * (1 - u * 0.6), 8, 4), '#2e4a1c', 0.02);
    for (let k = 0; k < 5; k++) { const a = yaw + k * 1.3, L = (0.12 + R() * 0.08) * s * (0.6 + h), w = 0.035 * s, c = V3(b.x + sin(a) * L, b.y + 0.04, b.z + cos(a) * L), m = b.clone().lerp(c, 0.5).add(V3(cos(a) * w, 0.05, -sin(a) * w)), m2 = b.clone().lerp(c, 0.5).add(V3(-cos(a) * w, 0.05, sin(a) * w));
      A.soup.tri(b, m, c, '#2c4a1a', 0.03); A.soup.tri(b, c, m2, '#3a5a22', 0.03); }
    const curve = new THREE.CatmullRomCurve3(pts), nb = Math.round(9 + 10 * h * s);
    for (let q = 0; q < nb; q++) {
      const u = 0.4 + 0.58 * q / nb, p = curve.getPointAt(u), a = yaw + q * 2.4 * 0.35 + (R() - 0.5) * 0.6, sz = s * (0.6 + 0.4 * (1 - u)) * (u > 0.93 ? 0.6 : 1);
      const g = new THREE.CylinderGeometry(0.004 * sz, 0.02 * sz, 0.05 * sz, 6, 1, true).translate(0, -0.025 * sz, 0);
      g.rotateX(-0.9); g.rotateY(a); g.translate(p.x + sin(a) * 0.012 * sz, p.y, p.z + cos(a) * 0.012 * sz);
      const c = q % 3 === 0 ? VIOLET[2] : VIOLET[1]; A.add(g, v => [mix(c, VIOLET[0], 0.5 * sst(p.y + 0.01, p.y - 0.04, v.y)), glow * (u > 0.93 ? 0.6 : 1)], 0);
    }
  };
  const foxClump = (p, n, h, s = 1) => { for (let k = 0; k < n; k++) { const a = R() * TAU, d = R() * 0.12 * s; foxglove(p.clone().add(V3(sin(a) * d, 0, cos(a) * d)), h * (0.6 + 0.5 * R()), s, [(R() - 0.5) * 0.15, (R() - 0.5) * 0.15]); } };
  // a clay pot of foxglove at a world point
  const foxPot = (p, s = 1, n = 3) => {
    A.add(lathe([[0.001, 0], [0.08 * s, 0], [0.1 * s, 0.03 * s], [0.12 * s, 0.17 * s], [0.135 * s, 0.19 * s], [0.12 * s, 0.2 * s], [0.001, 0.18 * s]], 12), v => [mix('#3a1c10', '#8a4a2a', 0.4 + 0.4 * n3(v.x * 30, v.y * 30, v.z * 30)), 0], 0, [p.x, p.y, p.z]);
    foxClump(p.clone().add(V3(0, 0.18 * s, 0)), n, 0.45 * s + 0.15, s * 0.9);
  };
  // a rune stone: a rough pebble with glowing violet strokes on the face that looks along +z of frame Mx
  const runeStone = (Mx, s, seed, col = '#d8a0ff', glow = 1.6) => {
    put(KIT.rock(0.11 * s, 0.15 * s, 0.06 * s, seed, 2.6, 0.12, 10, 8), v => [mix('#3a362c', '#8a8270', 0.35 + 0.5 * n3(v.x * 20, v.y * 20, v.z * 20)), 0.04], 0, Mx);
    const nS = 3 + (seed % 3);
    for (let q = 0; q < nS; q++) { const yy = (H1(seed + q) - 0.5) * 0.15 * s, an = (H1(seed * 3 + q) - 0.5) * 2.2, len = (0.06 + 0.06 * H1(seed + q * 7)) * s;
      for (const zs of [1, -1]) bx(Mx, q === 0 ? 0.014 * s : len, q === 0 ? 0.18 * s : 0.014 * s, 0.012, [q === 0 ? 0 : (H1(q + seed * 5) - 0.5) * 0.04 * s, q === 0 ? 0 : yy, zs * 0.066 * s], col, glow, 0, 0, q === 0 ? 0 : an); }
  };
  // a ring of rune stones turning slowly about a world point
  const runeRing = (c, r, n, s, speed, y0 = 0, seed = 1) => KIT.movingPart(A, [c.x, c.y, c.z], { axis: 'y', speed }, () => {
    for (let k = 0; k < n; k++) { const a = k / n * TAU + seed, dy = y0 + 0.12 * sin(k * 2.1 + seed); runeStone(new THREE.Matrix4().makeRotationY(a).premultiply(T3(c.x + sin(a) * r, c.y + dy, c.z + cos(a) * r)).multiply(new THREE.Matrix4().makeRotationZ((H1(k + seed) - 0.5) * 0.6)), s * (0.8 + 0.4 * H1(k * 5 + seed)), 900 + seed * 20 + k); }
  });
  const wisp = (p, r = 0.035, col = '#5aff6a') => { A.add(new THREE.IcosahedronGeometry(r * 0.8, 2), '#e8ffb8', 3.0, [p.x, p.y, p.z]); A.add(new THREE.IcosahedronGeometry(r * 2.2, 1), col, 0.45, [p.x, p.y, p.z]); };
  const crystal = (p, h, r, yaw, tilt, col = '#b070ff') => { const g = new THREE.OctahedronGeometry(1, 0).scale(r, h / 2, r).translate(0, h * 0.4, 0); A.add(g, v => [mix(col, '#ffffff', 0.35 * sst(p.y, p.y + h, v.y)), 1.1], 0, [p.x, p.y, p.z], [tilt, yaw, tilt * 0.5]); };
  const crystals = (p, n, s = 1, col) => { for (let k = 0; k < n; k++) { const a = k * 2.4 + R(), d = k ? 0.04 + R() * 0.08 * s : 0; crystal(p.clone().add(V3(sin(a) * d, 0, cos(a) * d)), (0.1 + R() * 0.2) * s * (k ? 0.8 : 1.4), (0.018 + R() * 0.02) * s, R() * TAU, k ? (R() - 0.2) * 0.6 : 0, col); } };
  const jar = (p, h, r, col, glow = 0.6) => { A.add(lathe([[0.001, 0], [r, 0], [r * 1.05, h * 0.7], [r * 0.6, h * 0.82], [r * 0.55, h], [0.001, h]], 10), v => [mix(col, '#ffffff', 0.25 * sst(h * 0.5, h, v.y - p.y)), glow], 0, [p.x, p.y, p.z]); A.add(new THREE.CylinderGeometry(r * 0.6, r * 0.6, 0.02, 8), '#3a2210', 0, [p.x, p.y + h + 0.01, p.z]); };
  const herbs = (top, L) => { A.add(KIT.wire([top, top.clone().add(V3(0.005, -0.12, 0))], 0.003, '#6a5a3a', 0, 3, 3), null); witchBundle(A, top.clone().add(V3(0, -0.1, 0)), top.clone().add(V3(0.02 * (R() - 0.5), -0.1 - L, 0.02 * (R() - 0.5))), 1.2 + R() * 0.5); };
  const hangBottle = (top, L, col) => { const q = top.clone().add(V3(0, -L, 0)); A.add(KIT.wire([top, q.clone().add(V3(0, 0.1, 0))], 0.002, '#4a3a2a', 0, 3, 3), null); jar(q.clone().add(V3(0, -0.02, 0)), 0.12, 0.04, col, 1.0); };
  const book = (Mx, p, w, h, d, ry = 0, rz = 0) => { const c = mix(['#3a0e14', '#1e2a14', '#14203a', '#3a2a10', '#2a1030', '#4a3a28'][(R() * 6) | 0], '#000000', R() * 0.3); bx(Mx, w, h, d, p, c, 0, ry, 0, rz); bx(Mx, w * 0.8, h * 0.94, 0.004, [p[0], p[1], p[2] - d / 2 - 0.001], '#c8b890', 0, ry, 0, rz); };
  const openBook = (Mx, s = 1, glow = 0.4) => {   // an open book in frame Mx, spine along x at the origin, pages up
    for (const sd of [-1, 1]) { bx(Mx, 0.16 * s, 0.006, 0.22 * s, [sd * 0.08 * s * cos(0.15), 0.012 * s, 0], '#3a1010', 0, 0, 0, sd * -0.15); bx(Mx, 0.15 * s, 0.02 * s, 0.205 * s, [sd * 0.077 * s, 0.022 * s, 0], v => ['#e8dcb4', glow], 0, 0, 0, sd * -0.12); }
    for (let q = 0; q < 5; q++) bx(Mx, 0.08 * s, 0.003, 0.006, [(q % 2 ? 1 : -1) * 0.08 * s, 0.034 * s, -0.06 * s + q * 0.03 * s], '#9a50ff', 1.6);
  };
  // a cauldron pot at world point c (feet at c.y), brew glowing
  const cauldron = (c, s, brew = '#4cff2a') => {
    const pot = lathe([[0.001, -0.02], [0.22, 0.0], [0.42, 0.12], [0.5, 0.3], [0.49, 0.48], [0.42, 0.58], [0.44, 0.62], [0.47, 0.63], [0.45, 0.66], [0.4, 0.63], [0.38, 0.58], [0.001, 0.56]].map(([r, y]) => [r * s, y * s]), 24);
    A.add(pot, v => [mix('#0c0c0c', '#2e2a26', 0.4 + 0.4 * n3(v.x * 20, v.y * 20, v.z * 20)), 0.02], 0, [c.x, c.y + 0.12 * s, c.z]);
    for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; A.add(new THREE.CylinderGeometry(0.035 * s, 0.02 * s, 0.16 * s, 6), '#0c0c0c', 0, [c.x + sin(a) * 0.3 * s, c.y + 0.08 * s, c.z + cos(a) * 0.3 * s]); }
    const by = c.y + 0.12 * s;
    A.add(new THREE.CircleGeometry(0.38 * s, 24).rotateX(-PI / 2), v => [mix(brew, '#e0ffa0', sst(0.3 * s, 0, hypot(v.x - c.x, v.z - c.z)) * 0.5), 1.8], 0, [c.x, by + 0.565 * s, c.z]);
    for (let k = 0; k < 12; k++) { const a = R() * TAU, r = R() * 0.32 * s, z = 0.02 + R() * 0.05; A.add(new THREE.SphereGeometry(z * s, 8, 4, 0, TAU, 0, PI / 2), '#b8ff7a', 2.0, [c.x + cos(a) * r, by + 0.565 * s, c.z + sin(a) * r]); }
    return by + 0.62 * s;
  };
  const nailAntlers = (p, X, Y, Z, s = 1) => {
    // a stag's antlers on a bit of skull, nailed to the wall: two beams sweeping up and out, tines along them
    A.add(ell(0.07 * s, 0.05 * s, 0.05 * s, 10, 7), boneCol, 0, [p.x + Z.x * 0.04, p.y + Z.y * 0.04, p.z + Z.z * 0.04]);
    for (const sd of [-1, 1]) {
      const pts = [], at_ = (u, v, w) => p.clone().addScaledVector(X, u * s).addScaledVector(Y, v * s).addScaledVector(Z, w * s);
      for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push(at_(sd * (0.05 + 0.42 * sin(t * 1.4)), 0.02 + 0.55 * t + 0.08 * sin(t * 5), 0.06 + 0.18 * sin(t * PI))); }
      A.add(tube(pts, u => 0.018 * s * (1 - u * 0.6), 18, 5), v => [mix('#5a4630', '#d8c8a0', 0.3 + 0.6 * n3(v.x * 30, v.y * 30, v.z * 30)), 0], 0);
      const c = new THREE.CatmullRomCurve3(pts);
      for (const [u, L, up] of [[0.3, 0.2, 0.7], [0.55, 0.24, 0.9], [0.8, 0.17, 1.0]]) { const q = c.getPointAt(u), d = at_(sd * 0.25, up * 0.3, 0.12).sub(p).normalize(); A.add(tube([q, q.clone().addScaledVector(d, L * 0.5 * s).addScaledVector(Y, 0.04 * s), q.clone().addScaledVector(d, L * s).addScaledVector(Y, 0.1 * s)], u2 => 0.012 * s * (1 - u2 * 0.8), 8, 4), v => [mix('#6a5638', '#e0d4b0', 0.5 + 0.4 * n3(v.x * 30, v.y * 30, v.z * 30)), 0], 0); }
    }
    A.add(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 5).rotateX(PI / 2), RUST[0], 0, [p.x + Z.x * 0.1, p.y + Z.y * 0.1, p.z + Z.z * 0.1], [0, atan2(Z.x, Z.z), 0]);
  };
  // an iron gibbet cage: two rings, bulging bars, a hook and a chain up to `top`
  const cage = (top, drop, r, h, what, yaw = 0) => {
    const c = top.clone().add(V3(0, -drop - h, 0));
    chain(A, top, c.clone().add(V3(0, h + 0.18, 0)), 0.02, 0.06);
    A.add(new THREE.TorusGeometry(0.05, 0.012, 5, 10), rustCol, 0, [c.x, c.y + h + 0.16, c.z], [0, yaw, 0]);
    for (const [y, rr] of [[0, r * 0.85], [h * 0.5, r], [h, r * 0.7]]) A.add(new THREE.TorusGeometry(rr, 0.012, 5, 22).rotateX(PI / 2), rustCol, 0, [c.x, c.y + y, c.z]);
    for (let k = 0; k < 10; k++) { const a = yaw + k / 10 * TAU, pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6, rr = r * (0.85 + 0.15 * sin(t * PI)) * (t > 0.95 ? 0.75 : 1) * (1 - 0.3 * sst(0.75, 1, t)); pts.push(V3(c.x + sin(a) * rr, c.y + t * h, c.z + cos(a) * rr)); }
      pts.push(V3(c.x, c.y + h + 0.14, c.z)); A.add(tube(pts, 0.009, 14, 4), rustCol, 0); }
    A.add(new THREE.CylinderGeometry(r * 0.85, r * 0.8, 0.02, 14), rustCol, 0, [c.x, c.y + 0.01, c.z]);
    if (what === 'bones') { // a prisoner, long dead: a skull slumped forward, ribs, an arm through the bars
      smallSkull(A, c.x + 0.04, c.y + 0.02, c.z + 0.05, 1.1, yaw + 0.4, 0.5);
      const sp = []; for (let i = 0; i <= 5; i++) sp.push(V3(c.x - 0.05 + 0.01 * i, c.y + 0.05 + i * 0.07, c.z - 0.08 - 0.01 * sin(i)));
      A.add(tube(sp, 0.012, 12, 5), boneCol, 0);
      for (let i = 1; i < 5; i++) for (const s of [-1, 1]) { const b = sp[i], pts = [b]; for (let k = 1; k <= 4; k++) { const t = k / 4, an = t * PI * 0.7; pts.push(b.clone().add(V3(s * sin(an) * 0.12, -0.04 * t, (1 - cos(an)) * 0.1))); } A.add(tube(pts, 0.006, 8, 4), boneCol, 0); }
      bone(A, V3(c.x + 0.1, c.y + 0.28, c.z + 0.02), V3(c.x + r * 1.15, c.y + 0.12, c.z + 0.12), 0.011); bone(A, V3(c.x + r * 1.15, c.y + 0.12, c.z + 0.12), V3(c.x + r * 1.5, c.y - 0.15, c.z + 0.16), 0.009);
      for (let k = 0; k < 4; k++) bone(A, V3(c.x - 0.12 + k * 0.06, c.y + 0.03, c.z + 0.08), V3(c.x - 0.02 + k * 0.05, c.y + 0.03, c.z - 0.12 + k * 0.03), 0.01);
    } else if (what === 'wisp') { // a trapped will-o'-the-wisp, burning green
      A.add(new THREE.IcosahedronGeometry(0.09, 2), '#e4ffb0', 3.0, [c.x, c.y + h * 0.48, c.z]); A.add(new THREE.IcosahedronGeometry(0.15, 2), '#7aff4a', 0.8, [c.x, c.y + h * 0.48, c.z]);
    } else if (what === 'open') { // its door hangs open, the prisoner gone
      const g = new THREE.PlaneGeometry(r * 0.9, h * 0.6, 4, 4); A.addThin(KIT.wire([V3(c.x + r, c.y + 0.1, c.z), V3(c.x + r + 0.3, c.y + 0.05, c.z + 0.25), V3(c.x + r + 0.35, c.y + h * 0.55, c.z + 0.3), V3(c.x + r, c.y + h * 0.6, c.z)], 0.01, RUST[1], 0, 16, 4), null); void g;
    }
  };
  // green smoke: soft glowing puffs drifting up from a point and bending with the wind
  const greenSmoke = (p, n, s, rise, drift) => {
    // three thin wisps twisting round each other as they rise and lean with the wind, glowing less as they thin out,
    // and a few soft puffs where they leave the pot or the flue
    for (let w = 0; w < 5; w++) {
      const ph = w * TAU / 5 + A.R(), pts = [], N = 26;
      for (let i = 0; i <= N; i++) { const t = i / N, r = s * (0.05 + 0.5 * t) * (0.7 + 0.3 * sin(t * 9 + w)), a = ph + t * (5 + w); pts.push(p.clone().add(V3(drift[0] * t * t + cos(a) * r, rise * t * (0.75 + 0.25 * w / 4), drift[1] * t * t + sin(a) * r))); }
      A.add(tube(pts, u => s * (0.014 + 0.045 * u) * (0.6 + 0.4 * sin(u * 23 + w * 2)), 60, 5), v => { const t = sst(p.y, p.y + rise, v.y); return [mix('#5ad83a', '#16300e', t), 1.0 * (1 - t) + 0.06]; }, 0);
    }
    for (let k = 0; k < n; k++) { const t = 0.05 + 0.4 * k / n, q = p.clone().add(V3(drift[0] * t * t + (A.R() - 0.5) * 0.3 * s, rise * t, drift[1] * t * t + (A.R() - 0.5) * 0.3 * s)), r = s * (0.05 + 0.12 * A.R());
      A.add(new THREE.IcosahedronGeometry(r, 1), '#8aff5a', 1.4 * (1 - t), [q.x, q.y, q.z]); }
  };
  const fox = (x, y, z, n, s, col) => { for (let k = 0; k < n; k++) { const a = A.R() * TAU, d = A.R() * 0.16 * s; KIT.glowcap(A, x + cos(a) * d, y, z + sin(a) * d, (0.05 + A.R() * 0.12) * s, (0.022 + A.R() * 0.035) * s, col || (A.R() < 0.75 ? FOX : FOX2), [(A.R() - 0.5) * 0.05 * s, (A.R() - 0.5) * 0.05 * s], { glow: 1.3 }); } };
  A.sec('water');
  const rim = a => 4.55 + 0.32 * sin(a * 3 + 1) + 0.2 * sin(a * 7 + 2) + 0.12 * sin(a * 13);
  {
    const NR = 40, NS = 160, pos = [0, 0, 0], idx = [];
    for (let i = 1; i <= NR; i++) for (let j = 0; j < NS; j++) { const a = j / NS * TAU, r = rim(a) * pow(i / NR, 0.8); pos.push(sin(a) * r, 0, cos(a) * r); }
    for (let j = 0; j < NS; j++) idx.push(0, 1 + j, 1 + (j + 1) % NS);
    for (let i = 1; i < NR; i++) for (let j = 0; j < NS; j++) { const a = 1 + (i - 1) * NS + j, b = 1 + (i - 1) * NS + (j + 1) % NS, c = a + NS, d = b + NS; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    { const nr = new Float32Array(pos.length); for (let i = 0; i < pos.length; i += 3) { const x = pos[i], z = pos[i + 2], q = sst(0.25, 0.75, n3(x * 0.9 + 4, 2, z * 0.9)), rx = (0.06 + 0.22 * q) * sin(x * 9.1 + z * 3.3) + 0.08 * sin(z * 13.3 - x * 4.7), rz = (0.06 + 0.22 * q) * sin(z * 8.7 - x * 3.9) + 0.08 * sin(x * 12.1 + z * 5.1);
      const nx = LEAN[0] + rx, nz = LEAN[1] + rz, l = hypot(nx, 1, nz); nr[i] = nx / l; nr[i + 1] = 1 / l; nr[i + 2] = nz / l; } g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); }
    const glows = [[0, 3.2, '#3a7a20', 1.6, 0.45], [-2.6, 3.6, '#2a6a1a', 1.4, 0.5], [-3.2, 1.0, '#2a5a2a', 1.3, 0.25], [2.8, 2.4, '#2a5a3a', 1.2, 0.3]];
    A.add(g, v => {
      const r = hypot(v.x, v.z), a = atan2(v.x, v.z), edge = sst(rim(a) - 0.8, rim(a), r), scum = sst(0.15, 0.55, n3(v.x * 1.6, 3, v.z * 1.6)) * (0.3 + 0.7 * edge) + 0.4 * sst(0.3, 0.6, n3(v.x * 7, 1, v.z * 7)) * edge;
      let c = mix('#030507', '#0a0e0c', 0.5 + 0.5 * n3(v.x * 3, 7, v.z * 3)); c = c.lerp(new THREE.Color('#2c4416'), min(1, scum) * 0.7).lerp(new THREE.Color('#1a140c'), edge * 0.6);
      let gl = 0.02; for (const [x, z, col, rr, k] of glows) { const q = sst(rr, 0, hypot(v.x - x, v.z - z)); if (q > 0) { c.lerp(new THREE.Color(col), q * 0.55); gl += k * q * q; } }
      return [c, gl];
    }, 0, [0, WL, 0]);
    const NB = 10, bp = [], bi = [];
    for (let i = 0; i <= NB; i++) for (let j = 0; j < NS; j++) { const a = j / NS * TAU, u = min(1, i / 6), r = rim(a) - 0.2 + u * (1.2 + 0.4 * sin(a * 5 + 1)) + (i > 6 ? [0, 2, 6, 12, 40][i - 6] : 0);
      const h = i > 6 ? -0.05 - 0.04 * min(3, i - 6) : WL - 0.03 + 0.2 * sst(0, 0.5, u) * (0.7 + 0.5 * n3(sin(a) * 4, u * 3, cos(a) * 4)) - 0.14 * sst(0.75, 1, u); bp.push(sin(a) * r, h, cos(a) * r); }
    for (let i = 0; i < NB; i++) for (let j = 0; j < NS; j++) { const a = i * NS + j, b = i * NS + (j + 1) % NS, c = a + NS, d = b + NS; bi.push(a, c, b, b, c, d); }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setIndex(bi); bg.computeVertexNormals();
    { const nr = bg.attributes.normal; for (let i = 0; i < nr.count; i++) { const nx = nr.getX(i) + LEAN[0] * 1.2, nz = nr.getZ(i) + LEAN[1] * 1.2, l = hypot(nx, nr.getY(i), nz); nr.setXYZ(i, nx / l, nr.getY(i) / l, nz / l); } }
    A.add(bg, v => { const k = n3(v.x * 2.2, 5, v.z * 2.2), m = n3(v.x * 9, 2, v.z * 9); const far = sst(7, 10, hypot(v.x, v.z)); return [mix(mix(mix('#1a140a', '#3a2c16', 0.5 + 0.5 * k), mix('#3a4a1c', '#66702e', 0.5 + 0.5 * m), sst(-0.1, 0.4, k + 0.3 * m) * sst(0.06, 0.16, v.y)), '#161a0c', far), 0]; }, 0);
  }


  const S0 = MS[0], a00 = ST[0].ao;
  // ---------------------------------------------------------------- gnarled roots gripping the footing and the first storey
  A.sec('roots');
  for (const [a0, y1, reach, th] of [[-150, 2.2, 1.3, 0.2], [-118, 1.4, 1.0, 0.16], [-95, 2.6, 1.5, 0.22], [-52, 0.7, 0.9, 0.13], [-28, 0.6, 1.1, 0.12], [56, 1.5, 1.2, 0.15], [74, 2.5, 1.4, 0.2], [95, 1.2, 1.1, 0.14], [128, 2.0, 1.3, 0.19], [162, 1.5, 1.0, 0.16], [-178, 2.6, 1.2, 0.18]]) {
    const a = a0 * DEG, tw = (R() - 0.5) * 0.25, onW = (y, da = 0, out = 0) => W(S0, sin(a + da) * (a00 + th * 0.55 + out), y, cos(a + da) * (a00 + th * 0.55 + out));
    const out = M.FR * CF, pts = [onW(y1, tw * 1.6), onW(y1 * 0.6, tw), onW(y1 * 0.25 + 0.1, tw * 0.5, 0.05), W(S0, sin(a) * (out - 0.05), -0.4, cos(a) * (out - 0.05)).add(V3(0, 0.1 + th * 0.6, 0)),
      V3(sin(a) * (out + 0.25), WL + 0.12, cos(a) * (out + 0.25)), V3(sin(a + tw) * (out + 0.5 + reach * 0.5), WL - 0.05, cos(a + tw) * (out + 0.5 + reach * 0.5)), V3(sin(a + tw * 2) * (out + 0.6 + reach), WL - 0.4, cos(a + tw * 2) * (out + 0.6 + reach))];
    KIT.bough(A, pts, u => th * (0.55 + 0.75 * sst(0, 0.55, u)) * (1 - 0.45 * sst(0.7, 1, u)) * (1 + 0.25 * sin(u * 29 + a0) + 0.12 * sin(u * 71 + a0)), a0, 50, 8, { pal: ROOT, moss: 0.55 });
    const c = new THREE.CatmullRomCurve3(pts);
    for (let k = 0; k < 2; k++) { const u = 0.2 + 0.3 * k + R() * 0.1, m = c.getPointAt(u), b = a + (k % 2 ? 0.5 : -0.5) + (R() - 0.5) * 0.3, l = 0.35 + R() * 0.4;
      KIT.bough(A, [m, V3(m.x + sin(b) * l * 0.5, m.y - 0.15, m.z + cos(b) * l * 0.5), V3(m.x + sin(b + 0.3) * l, max(WL - 0.3, m.y - 0.5 - R() * 0.4), m.z + cos(b + 0.3) * l)], u2 => th * 0.42 * (1 - u2 * 0.7), a0 + k * 7, 12, 5, { pal: ROOT, moss: 0.3 }); }
    { const e = pts[0]; for (let k = 0; k < 3; k++) { const b = a + (k - 1) * 0.12, l = 0.25 + R() * 0.3; KIT.bough(A, [e, W(S0, sin(b) * (a00 + 0.06), y1 + 0.15 + l * 0.5, cos(b) * (a00 + 0.06)), W(S0, sin(b + 0.03) * (a00 + 0.04), y1 + 0.3 + l, cos(b + 0.03) * (a00 + 0.04))], u2 => th * 0.28 * (1 - u2 * 0.8), a0 + 50 + k, 10, 4, { pal: ROOT }); } }
    if (R() < 0.75) fox(pts[4].x, pts[4].y + th * 0.5, pts[4].z, 3 + ((R() * 4) | 0), 1.1);
  }

  // ---------------------------------------------------------------- the rotten jetty: crooked posts, one sagging rail
  A.sec('jetty');
  {
    const x0 = -0.56, x1 = 0.8, zs = [4.35, 5.5, 6.55, 7.4];
    for (const [j, z] of zs.entries()) for (const [s, x] of [[-1, x0], [1, x1]]) {
      const h = (s < 0 ? 1.15 : 0.7) - j * 0.06 + R() * 0.15, b = V3(x, WL - 0.5, z), t = V3(x + s * 0.05 + (R() - 0.5) * 0.06, 0.24 + h, z + (R() - 0.5) * 0.06);
      KIT.bough(A, [b, b.clone().lerp(t, 0.5).add(V3(s * 0.03, 0, 0)), t], u => 0.075 * (1 - u * 0.25), 300 + j * 2 + s, 12, 6, { pal: DRIFT, moss: 0.5 });
      ripples(A, x, z, WL, 0.1, 2);
      if (j === 3 && s < 0) rushlight(A, x - 0.25, z + 0.1, 1.3, 0.05, 0.3, WL);
      if (j === 1 && s > 0) { A.add(KIT.wire([t, t.clone().add(V3(0.01, -0.35, 0))], 0.003, '#6a1010', -0.1, 3, 3), null); smallSkull(A, t.x, t.y - 0.5, t.z, 0.8, PI / 2, 0.1); }
    }
    // a sagging rail along the left (the right one fell in long ago: one plank floats by the posts)
    for (let j = 0; j < 3; j++) { const a = V3(x0 - 0.06, 1.12 - j * 0.06, zs[j]), b = V3(x0 - 0.06, 1.12 - (j + 1) * 0.06, zs[j + 1]); A.add(tube([a, a.clone().lerp(b, 0.5).add(V3(0, -0.05, 0)), b], 0.03, 10, 5), WD, 0); }
    A.add(new THREE.BoxGeometry(0.14, 0.04, 1.4), WD, 0, [1.25, WL + 0.01, 5.9], [0.02, 0.3, 0.04]);
    // foxglove in pots on the step and at the jetty's end, and a lantern on a hook
    foxPot(V3(-0.75, 0.33, 3.85), 1.2, 4); foxPot(V3(0.95, 0.33, 3.88), 1.1, 4); foxPot(V3(0.6, 0.24, 6.9), 0.9, 3);
    { const p = V3(x1 + 0.05, 1.05, zs[2]); A.add(KIT.wire([p, p.clone().add(V3(0.15, 0.05, 0)), p.clone().add(V3(0.22, -0.1, 0))], 0.008, RUST[0], 0, 6, 3), null); KIT.candle(A, p.x + 0.22, p.y - 0.32, p.z, 0.09, 0.02, WAX.green, { drips: 3 }); A.add(new THREE.CylinderGeometry(0.06, 0.07, 0.24, 6, 1, true), IRONC, 0, [p.x + 0.22, p.y - 0.24, p.z]); }
  }

  // ---------------------------------------------------------------- the door, ajar on a green-lit kitchen; a moon over it; foxglove round it
  A.sec('door');
  {
    const DW = M.door.w, DH = M.door.h, F = SF(0, 0), zi = ST[0].ai + 0.12;
    // the leaf: rough planks in a lancet, iron straps, hinged on the left inside the reveal and swung 72 degrees in
    const hw = DW / 2, Rr = DW * 0.9, c = Rr - hw, spring = DH - sqrt(Rr * Rr - c * c), a1 = atan2(DH - spring, c), sh = new THREE.Shape();
    sh.moveTo(0, 0); sh.lineTo(DW - 0.04, 0); for (let i = 0; i <= 10; i++) { const a = a1 * i / 10; sh.lineTo(hw - c + Rr * cos(a) - 0.02, spring + Rr * sin(a) - 0.03); }
    for (let i = 1; i <= 10; i++) { const a = PI - a1 + a1 * i / 10; sh.lineTo(hw + c + Rr * cos(a) + 0.02 - 0.04, spring + Rr * sin(a) - 0.03); } sh.closePath();
    const leaf = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -0.04); leaf.deleteAttribute('uv');
    const LM = F.clone().multiply(T3(-hw + 0.02, 0.015, zi)).multiply(rY(80 * DEG));
    put(leaf, v => [mix(mix('#1a1008', '#4a3420', 0.4 + 0.4 * n3(v.x * 3, v.y * 30, v.z * 3)), '#26381a', 0.3 * sst(0.4, 0.9, n3(v.x * 6, v.y * 2, v.z * 6))), 0], 0, LM);
    for (const y of [0.4, 1.5, 2.5]) { bx(LM, DW * 0.8, 0.07, 0.015, [DW * 0.42, y, 0.048], IRONC); bx(LM, DW * 0.8, 0.07, 0.015, [DW * 0.42, y, -0.048], IRONC); }
    { const g = new THREE.TorusGeometry(0.07, 0.012, 5, 14); put(g, IRONC, 0, LM, [DW - 0.22, 1.25, 0.06]); }
    // the moon over the door outside, and a horseshoe of iron nails under it
    { const p = onFace(0, 0, 0, DH + 0.42, 0.03), m = KIT.crescent(0.2, 0.04, 0.01); A.add(m, v => [mix('#d8ffb0', '#8aff5a', 0.5), 1.4], 0, [p.x, p.y, p.z], [0, 0, 0.5]); }
    // foxglove at both jambs on the footing, and a vine of bells up round the arch
    for (const sd of [-1, 1]) { foxClump(onFace(0, 0, sd * (hw + 0.42), -0.02, 0.22), 5, 0.95, 1.25); foxClump(onFace(0, 0, sd * (hw + 0.85), -0.02, 0.2), 3, 0.7, 1.0); }
    const arch = [], ro = Rr + 0.14, ap2 = [];
    for (let i = 0; i <= 6; i++) ap2.push([-hw - 0.14, spring * i / 6]);
    for (let i = 1; i <= 8; i++) { const a = PI - a1 * i / 8; ap2.push([c + ro * cos(a), spring + ro * sin(a)]); }
    for (let i = 7; i >= 0; i--) { const a = a1 * i / 8; ap2.push([-c + ro * cos(a), spring + ro * sin(a)]); }
    for (let i = 5; i >= 0; i--) ap2.push([hw + 0.14, spring * i / 6]);
    ap2.forEach(([x, y], i) => arch.push(onFace(0, 0, x + 0.03 * sin(i * 1.7), y, 0.08 + 0.03 * sin(i * 2.3))));
    A.add(tube(arch, 0.012, 60, 4), '#2e4a1c', 0.05);
    for (let i = 2; i < arch.length; i++) { const p = arch[i]; for (let q = 0; q < 2; q++) { const g = new THREE.CylinderGeometry(0.004, 0.019, 0.045, 6, 1, true).translate(0, -0.022, 0); A.add(g, (q + i) % 3 ? VIOLET[1] : VIOLET[2], 0.75, [p.x + (R() - 0.5) * 0.06, p.y - 0.02, p.z + 0.03], [-0.6, R() * TAU, 0]); } }
    // a broom by the door inside, and a horned skull over the inner side of the arch
    { const p = Lp(F, hw + 0.4, 0, ST[0].ai - 0.14); A.add(tube([p, p.clone().add(V3(0.05, 1.3, 0.04))], 0.016, 6, 5), WD, 0); for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; A.add(KIT.wire([p.clone().add(V3(0.01, 0.3, 0)), p.clone().add(V3(cos(a) * 0.08, 0.0, sin(a) * 0.05))], 0.006, '#6a5a2a', 0, 3, 3), null); } }
  }

  // ---------------------------------------------------------------- the windows: casements swung in, crooked shutters out, window boxes
  A.sec('windows');
  const windows = [];
  M.win.forEach((types, i) => types.forEach(Wt => Wt.sides.forEach(k => windows.push({ i, k, W: Wt, M: SF(i, k).multiply(T3(Wt.ds, Wt.sill, 0)).multiply(new THREE.Matrix4().makeRotationZ(Wt.rot || 0)) }))));
  for (const [n, w] of windows.entries()) {
    const { i, k, W: Wt, M: Fm } = w, ai = ST[i].ai, ao = ST[i].ao;
    if (Wt.kind === 'round') { // an iron star in the round window, glowing faintly
      const g = KIT.star5(Wt.h * 0.36, 0.015, 6, 0.3); put(g, v => ['#2a2a26', 0.05], 0, Fm, [0, Wt.h / 2, (ai + ao) / 2]); continue; }
    const hw = Wt.w / 2, hh = Wt.h * 0.7;
    // two leaded casements hinged at the inner face, open into the room
    for (const sd of [-1, 1]) {
      const LM = Fm.clone().multiply(T3(sd * (hw - 0.02), 0.02, ai + 0.06)).multiply(rY(-sd * (62 + 14 * H1(n * 3 + sd)) * DEG));
      const lw = hw - 0.03, ox = -sd * lw / 2;
      for (const [w2, h2, x, y] of [[lw, 0.03, ox, 0.015], [lw, 0.03, ox, hh], [0.03, hh, ox - lw / 2 + 0.015, hh / 2], [0.03, hh, ox + lw / 2 - 0.015, hh / 2], [0.012, hh, ox, hh / 2], [lw, 0.012, ox, hh * 0.5]]) bx(LM, w2, h2, 0.03, [x, y, 0], IRONC);
      putThin(new THREE.PlaneGeometry(lw - 0.03, hh - 0.03), v => ['#6a9a5a', 0.35], 0, LM, [ox, hh / 2, 0]);
    }
    // shutters outside on about half of them, hanging crooked, swung back against the wall
    if (H1(n * 7 + 1) < 0.6) for (const sd of [-1, 1]) {
      if (H1(n * 11 + sd) < 0.25) continue;
      const open = (100 + 50 * H1(n * 5 + sd)) * DEG, droop = (H1(n + sd * 3) - 0.3) * 0.25;
      const SM = Fm.clone().multiply(T3(sd * (hw + 0.07), 0.08, ao + 0.04)).multiply(rY(sd * open)).multiply(new THREE.Matrix4().makeRotationZ(sd * droop));
      const sw = hw + 0.06, sh2 = Wt.h * 0.82;
      bx(SM, sw, sh2, 0.04, [-sd * sw / 2, sh2 / 2, 0], v => [mix(mix('#1a1008', '#4a3420', 0.4 + 0.4 * n3(v.x * 40, v.y * 4, v.z * 40)), '#26381a', 0.25 * sst(0.4, 0.9, n3(v.x * 6, v.y * 6, 3))), 0]);
      for (const yy of [0.15, 0.65]) bx(SM, sw, 0.05, 0.015, [-sd * sw / 2, sh2 * yy, 0.03], rustCol);
    }
    // a window box of foxglove under some of them, a candle on some inner sills
    if ((i === 1 && (k === 0 || k === 9)) || (i === 2 && k === 0) || (i === 0 && k === 9) || (i === 3 && k === 0)) {
      const BM = Fm.clone(); bx(BM, Wt.w + 0.25, 0.17, 0.22, [0, -0.1, ao + 0.13], WD);
      for (let q = 0; q < 4; q++) foxglove(Lp(BM, -Wt.w / 2 + q * Wt.w / 3, -0.01, ao + 0.13 + (R() - 0.5) * 0.06), 0.4 + R() * 0.25, 0.9, [(R() - 0.5) * 0.2, 0.1]);
      for (let q = 0; q < 3; q++) { const p = Lp(BM, -Wt.w / 2 + 0.1 + q * 0.3, -0.02, ao + 0.24); hangMoss(A, p, 0.25 + R() * 0.25); }
    }
    if (H1(n * 13) < 0.35 && !(i === 4 && k === 0)) { const p = Lp(Fm, 0.12, 0.005, (ai + ao) / 2 - 0.1); KIT.candle(A, p.x, p.y, p.z, 0.12 + R() * 0.08, 0.022, WAX.bone, { drips: 4 }); }
  }
  // the one red candle, in the garret's front window
  { const Fm = windows.find(w => w.i === 4 && w.k === 0).M, p = Lp(Fm, 0, 0.004, ST[4].ai + 0.15); A.add(lathe([[0.001, 0], [0.06, 0], [0.065, 0.015], [0.03, 0.02], [0.001, 0.02]], 12), '#3a2a1a', 0, [p.x, p.y, p.z]); KIT.candle(A, p.x, p.y + 0.02, p.z, 0.24, 0.03, ['#4a0606', '#c81a10'], { drips: 6 }); }

  // ---------------------------------------------------------------- timber braces under the two jettied storeys
  A.sec('braces');
  for (const [i, ks] of [[1, [1, 3, 6, 8]], [3, [1, 3, 5, 7, 8]]]) {
    const up = ST[i], dn = ST[i - 1], Rk = up.ao - 0.1;
    for (const k of ks) {
      const a = (k + 0.5) * SIDE, top = W(up.M, sin(a) * Rk, -up.sink + 0.03, cos(a) * Rk);
      const loc = top.clone().applyMatrix4(dn.M.clone().invert()), r = hypot(loc.x, loc.z), ad = dn.ao + 0.02, foot = W(dn.M, loc.x / r * ad, dn.H - 1.25, loc.z / r * ad);
      const mid = top.clone().lerp(foot, 0.5).add(V3((R() - 0.5) * 0.08, 0, (R() - 0.5) * 0.08));
      KIT.bough(A, [foot, mid, top], u => 0.07 * (1 + 0.15 * sin(u * 13 + k)), 400 + i * 10 + k, 10, 5, { pal: WOOD, moss: 0.4 });
      if (H1(k + i * 7) < 0.4) hangMoss(A, mid, 0.4 + R() * 0.4);
    }
  }

  // ---------------------------------------------------------------- hanging cages, antlers, skulls, charms
  A.sec('cages');
  { const b = faceBasis(1, 8), p0 = onFace(1, 8, 0.25, 2.9, 0), p1 = p0.clone().addScaledVector(b.Z, 1.45).add(V3(0, 0.12, 0)), p2 = onFace(1, 8, 0.25, 1.6, 0);
    KIT.bough(A, [p0, p0.clone().lerp(p1, 0.5).add(V3(0, 0.05, 0)), p1], 0.075, 501, 10, 6, { pal: WOOD });
    KIT.bough(A, [p2, p2.clone().lerp(p1, 0.55).addScaledVector(b.Z, -0.1), p0.clone().lerp(p1, 0.6)], 0.05, 502, 10, 5, { pal: WOOD });
    cage(p1.clone().add(V3(0, -0.05, 0)), 0.45, 0.34, 0.95, 'bones', 0.3); }
  { const b = faceBasis(2, 1), p0 = onFace(2, 1, -0.3, 2.95, 0), p1 = p0.clone().addScaledVector(b.Z, 0.95);
    A.add(KIT.wire([p0, p0.clone().lerp(p1, 0.5).add(V3(0, 0.12, 0)), p1, p1.clone().add(V3(0, -0.1, 0))], 0.025, RUST[0], 0, 10, 5), null);
    cage(p1.clone().add(V3(0, -0.1, 0)), 0.35, 0.26, 0.72, 'wisp', 0.9); }
  { const t = MX(M.tur[0].m), p = W(t, 0, -1.75, 0); cage(p, 0.5, 0.3, 0.8, 'open', 0.2); }
  for (const [i, k, s, t, sz] of [[0, 2, 0.1, 3.0, 1.1], [0, 7, -0.1, 3.2, 1.2], [2, 5, 0.0, 2.6, 1.0], [1, 4, 0.1, 3.0, 1.0], [3, 7, 0.2, 2.2, 0.9]]) { const b = faceBasis(i, k), p = onFace(i, k, s, t, 0.02); nailAntlers(p, b.X, b.Y, b.Z, sz); }
  for (const [i, k, s, t] of [[0, 3, 0.1, 2.45], [0, 6, -0.2, 2.9], [2, 7, 0.1, 2.0], [1, 6, 0.0, 2.6], [3, 5, 0.1, 2.4]]) { const b = faceBasis(i, k), p = onFace(i, k, s, t, 0.06); smallSkull(A, p.x, p.y - 0.06, p.z, 1.3, atan2(b.Z.x, b.Z.z), -0.25); }
  for (const [i, k] of [[1, 0], [1, 3], [1, 6], [3, 2], [3, 6]]) {
    const st = ST[i], a = (k + 0.5) * SIDE, p = W(st.M, sin(a) * st.ao, -st.sink + 0.02, cos(a) * st.ao), L = 0.6 + R() * 0.6;
    A.add(KIT.wire([p, p.clone().add(V3(0.01, -L * 0.5, 0.01)), p.clone().add(V3(0, -L, 0))], 0.003, '#6a1010', -0.1, 6, 3), null);
    for (let q = 0; q < 3; q++) { const y = p.y - L * (0.35 + q * 0.25); bone(A, V3(p.x - 0.05, y, p.z), V3(p.x + 0.05, y - 0.04, p.z + 0.02), 0.007); }
    if (H1(k + i) < 0.5) smallSkull(A, p.x, p.y - L - 0.12, p.z, 0.6, a, 0.2); else rustBell(A, V3(p.x, p.y - L, p.z), 0.05, 0.07);
  }
  // foxglove growing on the ledges where a storey steps in, and foxfire
  for (const i of [1, 3]) { const st = ST[i], nx = ST[i + 1], inv = nx.M.clone().invert(); let n = 0;
    for (let k = 0; k < 40 && n < 7; k++) { const a = R() * TAU, r = st.ao + 0.02, p = W(st.M, sin(a) * r, st.H + 0.01, cos(a) * r), lp = p.clone().applyMatrix4(inv); if (hypot(lp.x, lp.z) < nx.R + 0.15) continue;
      const pin = W(st.M, sin(a) * (r - 0.12), st.H + 0.01, cos(a) * (r - 0.12)); foxClump(pin, 3, 0.6, 1.0); fox(pin.x, pin.y, pin.z, 2, 0.8); n++; } }
  // ---------------------------------------------------------------- the cauldron on its peat hummock, bubbling green
  A.sec('cauldron');
  {
    const c = V3(-2.75, WL, 3.25);
    A.add(KIT.rock(0.95, 0.32, 0.8, 61, 2.4, 0.3, 18, 9), v => [mix('#1a140a', '#3a3a18', 0.5 + 0.5 * n3(v.x * 4, v.y * 4, v.z * 4)), 0], 0, [c.x, c.y - 0.05, c.z]);
    const g0 = c.y + 0.24;
    // three crooked legs of a tripod, a hook and chain, the fire under it
    const top = V3(c.x, g0 + 1.75, c.z);
    for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.3, f = V3(c.x + sin(a) * 0.85, g0 - 0.05, c.z + cos(a) * 0.75); KIT.bough(A, [f, f.clone().lerp(top, 0.5).add(V3((A.R() - 0.5) * 0.08, 0, 0)), top.clone().add(V3(sin(a) * 0.05, 0.12, cos(a) * 0.05))], 0.045, 600 + k, 10, 5, { pal: DRIFT }); }
    const by = g0 + 0.32;
    chain(A, top, V3(c.x, by + 0.62, c.z), 0.0, 0.07);
    const pot = lathe([[0.001, -0.02], [0.22, 0.0], [0.42, 0.12], [0.5, 0.3], [0.49, 0.48], [0.42, 0.58], [0.44, 0.62], [0.47, 0.63], [0.45, 0.66], [0.4, 0.63], [0.38, 0.58], [0.001, 0.56]], 28);
    A.add(pot, v => [mix('#0c0c0c', '#2e2a26', 0.4 + 0.4 * n3(v.x * 20, v.y * 20, v.z * 20)), 0.02 + 0.25 * sst(0.4, 0.62, v.y) * sst(0.36, 0.45, hypot(v.x, v.z))], 0, [c.x, by, c.z]);
    for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; A.add(new THREE.CylinderGeometry(0.035, 0.02, 0.2, 6), '#0c0c0c', 0, [c.x + sin(a) * 0.3, by - 0.08, c.z + cos(a) * 0.3]); }
    A.add(new THREE.TorusGeometry(0.42, 0.014, 5, 24, PI).rotateY(PI / 2), RUST[0], 0, [c.x, by + 0.63, c.z], [0.6, 0, 0]);
    // the brew: a glowing green surface, bubbles breaking it, a ladle and a bone sticking out
    A.add(new THREE.CircleGeometry(0.38, 28).rotateX(-PI / 2), v => [mix('#4cff2a', '#e0ffa0', sst(0.3, 0, hypot(v.x, v.z)) * 0.5), 1.8], 0, [c.x, by + 0.565, c.z]);
    for (let k = 0; k < 14; k++) { const a = A.R() * TAU, r = A.R() * 0.32, s = 0.02 + A.R() * 0.05; A.add(new THREE.SphereGeometry(s, 8, 5, 0, TAU, 0, PI / 2), '#b8ff7a', 2.0, [c.x + cos(a) * r, by + 0.565, c.z + sin(a) * r]); }
    A.add(tube([V3(c.x + 0.1, by + 0.45, c.z), V3(c.x + 0.28, by + 0.8, c.z + 0.05), V3(c.x + 0.42, by + 1.05, c.z + 0.1)], 0.015, 8, 5), woodCol(), 0);
    bone(A, V3(c.x - 0.15, by + 0.5, c.z + 0.05), V3(c.x - 0.32, by + 0.82, c.z + 0.12), 0.016);
    // the fire: embers, burning sticks and a few flames
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + A.R(), r = 0.12 + A.R() * 0.12; A.add(tube([V3(c.x + cos(a) * r * 2, g0, c.z + sin(a) * r * 2), V3(c.x + cos(a) * 0.03, g0 + 0.1, c.z + sin(a) * 0.03)], 0.025, 4, 5), v => [mix('#1a0a04', '#ff6a1a', sst(0.15, 0.0, hypot(v.x - c.x, v.z - c.z))), sst(0.18, 0.0, hypot(v.x - c.x, v.z - c.z)) * 1.2], 0); }
    for (let k = 0; k < 4; k++) A.flames.push(KIT.flameGeo(c.x + (A.R() - 0.5) * 0.15, g0 + 0.04, c.z + (A.R() - 0.5) * 0.15, 1.8 + A.R()));
    greenSmoke(V3(c.x, by + 0.62, c.z), 7, 1.0, 3.2, [0.8, 0.4]);
    // jars, a skull and bones on the hummock
    for (const [dx, dz, h] of [[0.6, 0.3, 0.2], [0.7, 0.05, 0.14], [-0.55, 0.45, 0.17]]) A.add(lathe([[0.001, 0], [0.06, 0], [0.07, h * 0.7], [0.03, h * 0.85], [0.03, h], [0.001, h]], 10), dx > 0 ? '#3a7a3a' : '#5a3a5a', 0.3, [c.x + dx, g0 - 0.03, c.z + dz]);
    smallSkull(A, c.x - 0.6, g0 - 0.02, c.z - 0.25, 0.9, 1.2, 0.1); fox(c.x + 0.7, g0 - 0.04, c.z - 0.35, 5, 1.2);
  }

  // ---------------------------------------------------------------- the chimney's green smoke, the lantern on the hat's tip, the turrets' charms
  A.sec('top');
  {
    const CM = MX(M.ch.m), sp = M.ch.spine.map(p => V3(...p)), curve = new THREE.CatmullRomCurve3(sp, false, 'centripetal'), tip = curve.getPointAt(1).applyMatrix4(CM), dir = curve.getTangentAt(1).transformDirection(CM);
    // an iron cowl on the fingertip, like a long nail
    const cw = tip.clone().addScaledVector(dir, 0.08), cowl = new THREE.CylinderGeometry(0.22, 0.3, 0.3, 10, 1, true);
    cowl.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dir))); cowl.translate(cw.x, cw.y, cw.z); A.add(cowl, rustCol, 0);
    greenSmoke(tip.clone().addScaledVector(dir, 0.25), 8, 1.4, 4.0, [2.0, 0.9]);
    // the hat's bent tip: a little green lantern hangs off it
    const HM = MX(M.hat.m), u = 1, ht = V3(M.hat.bend * u * u, M.hat.Hc + M.hat.tipH * u - M.hat.bend * 0.35 * u ** 3, 0).applyMatrix4(HM);
    const q = ht.clone().add(V3(0, -0.6, 0)); A.add(KIT.wire([ht, ht.clone().lerp(q, 0.5).add(V3(0.02, 0, 0)), q.clone().add(V3(0, 0.12, 0))], 0.006, RUST[0], 0, 6, 3), null);
    A.add(new THREE.ConeGeometry(0.07, 0.07, 6), rustCol, 0, [q.x, q.y + 0.1, q.z]); A.add(new THREE.IcosahedronGeometry(0.045, 2), '#e8ffc0', 3.0, [q.x, q.y, q.z]); A.add(new THREE.IcosahedronGeometry(0.08, 1), '#6aff3a', 0.9, [q.x, q.y, q.z]);
    // foxfire on the ledges and the hat's brim
  }

  // ---------------------------------------------------------------- dead trees standing in the water
  A.sec('trees');
  const TP = ['#141008', '#3a3026', '#5e5244'];
  for (const [x, z, h, lean, s, rot] of [[-3.9, -2.6, 7.5, [0.6, 0.3], 61, 0.4], [3.85, 1.1, 5.6, [-0.4, 0.3], 71, 2.2], [-4.3, 1.7, 3.4, [0.2, -0.1], 81, 1.0]]) {
    const pts = [V3(x, -0.4, z), V3(x + lean[0] * 0.15, h * 0.3, z + lean[1] * 0.1), V3(x + lean[0] * 0.5, h * 0.62, z + lean[1] * 0.4), V3(x + lean[0], h, z + lean[1])];
    KIT.bough(A, pts, u => 0.24 * (h / 7) * (1 - u * 0.78) * (1 + 0.3 * sst(0.12, 0, u)), s, 40, 10, { pal: TP, moss: 0.35 });
    P.roots(A, x, WL - 0.03, z, 0.25, 6, 1.2, 0.08, s);
    const c = new THREE.CatmullRomCurve3(pts);
    for (let k = 0; k < 5; k++) { const u = 0.45 + k * 0.11, p = c.getPointAt(min(1, u)), a = rot + k * 2.3, L = (1.0 + A.R() * 1.2) * (h / 7);
      const br = [p, V3(p.x + cos(a) * L * 0.45, p.y + L * 0.25, p.z + sin(a) * L * 0.45), V3(p.x + cos(a + 0.4) * L * 0.8, p.y + L * 0.3 - 0.1, p.z + sin(a + 0.4) * L * 0.8), V3(p.x + cos(a + 0.7) * L, p.y + L * 0.5, p.z + sin(a + 0.7) * L)];
      KIT.bough(A, br, u2 => 0.06 * (h / 7) * (1 - u2 * 0.8), s + k, 18, 6, { pal: TP });
      const cb = new THREE.CatmullRomCurve3(br); for (let j = 0; j < 2; j++) { const q = cb.getPointAt(0.4 + j * 0.4), b = a + (A.R() - 0.5) * 2, l = 0.3 + A.R() * 0.3; KIT.bough(A, [q, V3(q.x + cos(b) * l * 0.5, q.y + 0.12, q.z + sin(b) * l * 0.5), V3(q.x + cos(b + 0.6) * l, q.y + 0.05 + A.R() * 0.2, q.z + sin(b + 0.6) * l)], v => 0.014 * (1 - v * 0.8), s + k * 3 + j, 8, 4, { pal: TP }); }
      hangMoss(A, cb.getPointAt(0.6), 0.5 + A.R() * 0.7);
    }
    for (const [y, r] of [[1.0, 0.16], [1.6, 0.12], [2.4, 0.1]]) { const p = c.getPointAt(min(1, y / h)); bracket(A, V3(p.x, p.y, p.z + 0.18 * (h / 7)), r, A.R() * TAU); }
    ripples(A, x, z, WL, 0.3, 3);
  }
  // the big tree's lowest branch holds a rope with a little effigy, and bells
  { const p = V3(-3.4, 4.4, -2.0); A.add(KIT.wire([p, p.clone().add(V3(0.02, -0.7, 0)), p.clone().add(V3(0, -1.2, 0))], 0.006, '#4a3a2a', 0, 6, 3), null); witchBundle(A, p.clone().add(V3(0, -1.2, 0)), p.clone().add(V3(0.04, -1.75, 0.03)), 1.6); rustBell(A, V3(-2.9, 4.7, -2.2), 0.6, 0.09); }

  // ---------------------------------------------------------------- the fen round it: rush-lights, floating candles, wisps, reeds, bones, eyes
  A.sec('fen');
  for (const [a, r, h] of [[-72, 4.25, 1.3], [-120, 4.3, 1.1], [150, 4.25, 1.4], [118, 4.35, 1.2], [70, 4.3, 1.15], [-160, 4.2, 1.3]]) { const an = a * DEG; rushlight(A, sin(an) * r, cos(an) * r, h, 0.05 + A.R() * 0.12, A.R() * TAU, WL); }
  for (let k = 0; k < 14; k++) { const a = A.R() * TAU, r = 4.0 + A.R() * 0.4, x = sin(a) * r, z = cos(a) * r; if (abs(x - 0.12) < 1.2 && z > 3) continue; if (hypot(x + 2.75, z - 3.25) < 1.1) continue;
    floatCandle(A, x, WL + 0.004, z, 0.03 + A.R() * 0.05, A.R() < 0.7 ? WAX.bone : WAX.green); ripples(A, x, z, WL, 0.065, 1, '#8a8a5a', 0.3); }
  for (const [x, y, z, r] of [[3.1, 1.2, 3.3, 0.04], [-3.7, 1.8, -0.5, 0.035], [0.8, 2.6, -4.3, 0.03], [-1.6, 1.0, 4.4, 0.03], [3.9, 2.4, -2.0, 0.035], [-2.2, 5.5, 3.0, 0.03]]) { A.add(new THREE.IcosahedronGeometry(r * 0.8, 2), '#e8ffb8', 3.2, [x, y, z]); A.add(new THREE.IcosahedronGeometry(r * 2.2, 1), '#5aff6a', 0.45, [x, y, z]); }
  for (let k = 0; k < 120; k++) { const a = A.R() * TAU, r = 4.5 + A.R() * 1.6, x = sin(a) * r, z = cos(a) * r; if (abs(x) > 4.95 || abs(z) > 4.95) continue; if (z > 3.6 && abs(x - 0.12) < 1.1) continue; reeds(A, x, 0.08, z, 12 + ((A.R() * 10) | 0), (0.8 + A.R() * 0.9) * (z < 0 ? 1.3 : 0.9), A.R() < 0.6 ? 3 : 0); }
  for (const [x, z] of [[-4.2, -0.4], [3.6, -2.6], [-2.2, -4.0], [1.8, -4.3], [4.3, 2.2], [-3.9, 2.8]]) reeds(A, x, WL, z, 16, 1.0, 3);
  for (let k = 0; k < 14; k++) { const a = A.R() * TAU, r = 4.7 + A.R() * 0.3; A.add(KIT.rock(0.22 + A.R() * 0.2, 0.12 + A.R() * 0.1, 0.22 + A.R() * 0.2, k + 30, 2.2, 0.35, 9, 6), v => [mix('#1c2410', '#4a4a24', 0.5 + 0.5 * n3(v.x * 12, v.y * 12, v.z * 12)), 0], 0, [sin(a) * r, 0.04, cos(a) * r]); }
  // bones on the footing's ledge and in the shallows, a ribcage by the cauldron
  for (let k = 0; k < 9; k++) { const a = (A.R() - 0.5) * 5.5 + PI, r = 3.35 + A.R() * 0.25, p = V3(sin(a) * r, M.Y0 + 0.012, cos(a) * r), b = A.R() * TAU; bone(A, p, p.clone().add(V3(cos(b) * 0.28, 0.0, sin(b) * 0.28)), 0.012); }
  for (const [a, r] of [[-40, 3.45], [140, 3.5], [-100, 3.4]]) { const p = V3(sin(a * DEG) * r, M.Y0 + 0.0, cos(a * DEG) * r); smallSkull(A, p.x, p.y, p.z, 0.9, a * DEG, 0); }
  { const c = V3(-1.9, WL + 0.02, 4.05), yaw = -0.4, ax = V3(sin(yaw), 0, cos(yaw)), sd = V3(cos(yaw), 0, -sin(yaw)), sp = []; for (let i = 0; i <= 6; i++) sp.push(c.clone().addScaledVector(ax, -0.25 + i * 0.08));
    A.add(tube(sp, 0.016, 18, 6), boneCol, 0);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const b = sp[i].clone(), pts = [b], rr = 0.15 - abs(i - 2.5) * 0.015; for (let k = 1; k <= 5; k++) { const t = k / 5, an = t * PI * 0.62; pts.push(b.clone().addScaledVector(sd, s * sin(an) * rr).add(V3(0, (1 - cos(an)) * rr * 1.1 - 0.03 * t, 0))); } A.add(tube(pts, 0.008, 12, 4), boneCol, 0); } }
  { const base = V3(1.7, WL - 0.15, 4.15), wrist = V3(1.78, WL + 0.4, 4.25); bone(A, base, wrist, 0.013); const up = wrist.clone().sub(base).normalize(), Z = V3(0.3, 0.15, 1).normalize(), X = up.clone().cross(Z).normalize(); boneHand(A, new THREE.Matrix4().makeBasis(X, up, X.clone().cross(up)).setPosition(wrist), 2.0, 0.6); ripples(A, base.x, base.z, WL, 0.06, 3, '#7a8a5a', 0.25); }
  for (const [x, z, n, s] of [[-3.3, -1.6, 6, 1.3], [3.5, -0.4, 5, 1.2], [-0.4, -4.4, 5, 1.1], [2.4, -3.6, 4, 1.0], [-3.8, 0.9, 5, 1.2], [3.7, 3.0, 4, 1.1]]) fox(x, WL + 0.02, z, n, s);
  // eyes watching from the reeds
  for (const [a, r, y] of [[-140, 4.9, 0.55], [115, 4.9, 0.45], [-75, 4.85, 0.7], [160, 4.8, 0.6], [55, 4.9, 0.5]]) { const an = a * DEG, x = sin(an) * r, z = cos(an) * r, sx = cos(an) * 0.055, sz = -sin(an) * 0.055;
    for (const s of [-1, 1]) A.add(ell(0.024, 0.014, 0.024, 8, 6), '#f0f070', 2.8, [x + s * sx, y, z + s * sz]); }

  // ---------------------------------------------------------------- grey moss hanging from every cornice, bats round the hat
  A.sec('moss');
  for (let i = 0; i < 5; i++) { const st = ST[i], Rc = st.ao + 0.2; for (let k = 0; k < 9; k++) { const a = A.R() * TAU, p = W(st.M, sin(a) * Rc, st.H - 0.38, cos(a) * Rc); hangMoss(A, p, 0.3 + A.R() * (i === 1 || i === 3 ? 0.9 : 0.5)); } }
  for (const t of M.tur) { const TM = MX(t.m); for (let k = 0; k < 4; k++) { const a = A.R() * TAU; hangMoss(A, W(TM, sin(a) * 1.0, t.H - 0.2, cos(a) * 1.0), 0.3 + A.R() * 0.4); } }
  A.sec('bats');
  for (const [x, y, z, s, yaw, flap] of [[2.6, 21.2, 3.4, 1.0, 0.4, 0.5], [-3.6, 20.0, 1.9, 0.8, -0.8, -0.3], [4.4, 18.6, 0.4, 0.9, 1.6, 0.2], [-1.4, 23.6, -1.2, 0.7, 2.6, 0.6], [0.6, 19.6, 4.5, 0.6, -0.2, -0.5]]) {
    const R = new THREE.Matrix4().makeRotationY(yaw), P0 = (u, v, w) => V3(u * s, v * s, w * s).applyMatrix4(R).add(V3(x, y, z)), col = '#060505';
    A.add(ell(0.035 * s, 0.03 * s, 0.07 * s, 8, 6), col, 0, [x, y, z], [0, yaw, 0]);
    for (const sd of [-1, 1]) { const f = flap * sd, wing = [[0.03, 0, 0.03], [0.16, 0.05 + f * 0.08, 0.05], [0.3, 0.02 + f * 0.15, 0.0], [0.24, -0.02 + f * 0.1, -0.05], [0.17, 0.0 + f * 0.05, -0.04], [0.1, -0.01, -0.06], [0.03, 0, -0.03]].map(([u, v, w]) => P0(u * sd, v, w));
      for (let k = 1; k < wing.length - 1; k++) A.soup.tri(wing[0], wing[k], wing[k + 1], col);
      for (let k = 1; k < wing.length - 1; k++) A.soup.tri(wing[0], wing[k + 1], wing[k], col); }
    for (const sd of [-1, 1]) A.add(new THREE.ConeGeometry(0.01 * s, 0.03 * s, 4), col, 0, [P0(sd * 0.018, 0.03, 0.05).x, P0(sd * 0.018, 0.03, 0.05).y, P0(sd * 0.018, 0.03, 0.05).z]);
  }

  // ================================================================ INSIDE
  const FLd = M.fl, PTW = M.PTW, metalFnB = v => mix('#5a3a14', '#d8b060', 0.55 + 0.35 * sin(v.y * 60 + v.x * 20));
  // is (x, z) of storey f.i over flight f's stair (its band from the parapet out, from its foot to its landing)?
  const inStair = (f, x, z, pad) => { const r = hypot(x, z); if (r < f.rIn - PTW - pad || r > f.rOut + pad) return false; const a = atan2(x, z), land = 0.95 / f.rW; const d = ((a - f.phi0) % TAU + TAU) % TAU; return d <= f.phiA - f.phi0 + land + pad / f.rW; };
  // a decagon room's extent along x at depth z
  const spanX = (ai, z) => { let lo = -9, hi = 9; for (let k = 0; k < 10; k++) { const a = k * SIDE, s = sin(a), c = cos(a); if (s > 1e-6) hi = min(hi, (ai - z * c) / s); else if (s < -1e-6) lo = max(lo, (ai - z * c) / s); } return [lo, hi]; };
  const taperBox = (w0, d0, w1, d1, h) => { const g = new THREE.BoxGeometry(1, 1, 1, 1, 1, 1), p = g.attributes.position; for (let q = 0; q < p.count; q++) { const top = p.getY(q) > 0, w = top ? w1 : w0, d = top ? d1 : d0; p.setXYZ(q, p.getX(q) * w, (p.getY(q) + 0.5) * h, -(0.5 - p.getZ(q)) * d); } g.computeVertexNormals(); return g; };

  A.sec('joists');
  const joistTops = [[], [], [], [], []];
  for (let i = 0; i < 4; i++) {
    const st = ST[i], f = FLd[i], yb = st.H - M.FT - 0.17, Mx = MS[i];
    for (let z = -st.ai + 0.35; z < st.ai - 0.3; z += 0.62) {
      const [x0, x1] = spanX(st.ai - 0.02, z); let run = null;
      for (let x = x0; x <= x1 + 1e-6; x += 0.05) {
        const ok = !inStair(f, x, z, 0.1) && x < x1 - 0.01;
        if (ok && run === null) run = x; else if (!ok && run !== null) { if (x - run > 0.3) { bx(Mx, x - run, 0.17, 0.12, [(x + run) / 2, yb + 0.085, z], WD2); joistTops[i].push([run, x, z]); } run = null; }
      }
      if (run !== null && x1 - run > 0.3) { bx(Mx, x1 - run, 0.17, 0.12, [(x1 + run) / 2, yb + 0.085, z], WD2); joistTops[i].push([run, x1, z]); }
    }
  }
  // a point under a joist of storey i near local (x, z), or null
  const underJoist = (i, x, z) => { let best = null, bd = 0.5; for (const [a, b, zz] of joistTops[i]) if (x > a + 0.05 && x < b - 0.05 && abs(zz - z) < bd) { bd = abs(zz - z); best = Lp(MS[i], x, ST[i].H - M.FT - 0.17, zz); } return best; };
  // the hat's cone: ten rafters up into the hub and two rings of purlins
  const HM = MX(M.hat.m), ri = ST[4].ai + 0.02, rt = M.hat.rT - 0.12, Hc = M.hat.Hc - 0.18;
  const prof = u => [rt + (ri - rt) * pow(1 - u, 1.55), -0.06 + Hc * u - 0.2 * sin(PI * u) * (1 - u * 0.3)];
  const purl = [];
  for (let k = 0; k < 10; k++) { const a = (k + 0.5) * SIDE, pts = []; for (let q = 0; q <= 10; q++) { const [r, y] = prof(q / 10); pts.push(Lp(HM, sin(a) * (r * CF - 0.08), y - 0.05, cos(a) * (r * CF - 0.08))); } A.add(tube(pts, 0.055, 20, 5), WD2, 0); }
  for (const u of [0.3, 0.62]) { const [r, y] = prof(u), rr = r * CF - 0.13, pts = []; for (let q = 0; q <= 40; q++) { const a = q / 40 * TAU; pts.push(Lp(HM, sin(a) * rr, y - 0.08, cos(a) * rr)); } A.add(tube(pts, 0.04, 80, 5), WD2, 0); purl.push([rr, y - 0.12]); }

  // a set of shelves against the wall (frame: x along the wall, z out to it, y up from the floor), filled
  const shelfUnit = (Mx, w, h, dep, n, seed, jars = 0.12) => {
    for (const sd of [-1, 1]) bx(Mx, 0.045, h, dep, [sd * (w / 2 - 0.022), h / 2, -dep / 2], WD2);
    bx(Mx, w, 0.05, dep + 0.03, [0, h, -dep / 2], WD2); bx(Mx, w, h, 0.02, [0, h / 2, -0.01], WD2);
    for (let q = 0; q < n; q++) {
      const y = 0.06 + q * (h - 0.12) / (n - 1); bx(Mx, w - 0.06, 0.035, dep, [0, y, -dep / 2], WD2);
      if (q === n - 1) continue;
      let x = -w / 2 + 0.06; const room = (h - 0.12) / (n - 1) - 0.06;
      while (x < w / 2 - 0.1) {
        const r = H1(seed + x * 37 + q * 11);
        if (r < jars) { const rr = 0.035 + 0.02 * H1(seed + x * 3), p = Lp(Mx, x + rr, y + 0.018, -dep / 2); jar(p, min(room, 0.12 + 0.1 * H1(seed + x)), rr, [FOX, '#a060f0', '#5af0c0', '#d0f070'][(H1(x * 7 + q) * 4) | 0], 0.8); x += rr * 2 + 0.03; }
        else if (r < jars + 0.04) { const p = Lp(Mx, x + 0.06, y + 0.018, -dep / 2); smallSkull(A, p.x, p.y, p.z, 0.9, 0, 0); x += 0.15; }
        else if (r < jars + 0.08) { const p = Lp(Mx, x + 0.05, y + 0.018, -dep / 2); crystals(p, 3, 0.6); x += 0.12; }
        else { const bw = 0.03 + 0.04 * H1(seed + x * 11 + q), bh = min(room, 0.16 + 0.14 * H1(seed + x * 5 + q * 3)), lean = H1(x * 13 + q) < 0.08 ? 0.25 : 0; book(Mx, [x + bw / 2 + lean * 0.05, y + 0.018 + bh / 2, -dep / 2 + 0.01], bw, bh, dep * 0.75, 0, lean); x += bw + 0.004 + lean * 0.08; }
      }
    }
  };
  const table = (Mx, w, d, h, col = WD2) => { bx(Mx, w, 0.06, d, [0, h - 0.03, 0], col); for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(Mx, 0.07, h - 0.06, 0.07, [sx * (w / 2 - 0.08), (h - 0.06) / 2, sz * (d / 2 - 0.08)], col); bx(Mx, w - 0.2, 0.05, 0.04, [0, 0.18, 0], col); };
  const stool = (p, h = 0.48) => { A.add(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 10), WD2, 0, [p.x, p.y + h, p.z]); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; A.add(tube([V3(p.x + sin(a) * 0.17, p.y, p.z + cos(a) * 0.17), V3(p.x + sin(a) * 0.1, p.y + h, p.z + cos(a) * 0.1)], 0.018, 3, 5), WD2, 0); } };
  const WMr = (k) => { const [i, a, r] = ROOM[k]; return WM(i, a, r); };

  // ---------------------------------------------------------------- the potion kitchen
  A.sec('kitchen');
  {
    // the hearth against side 3 (under the chimney's foot outside): stone jambs, a mantel, a hood up to the ceiling
    const F0 = WM(0, 108, ST[0].ai), H0 = ST[0].H - M.FT;
    for (const sd of [-1, 1]) bx(F0, 0.32, 1.3, 0.66, [sd * 0.74, 0.65, -0.33], STONE);
    bx(F0, 2.0, 0.22, 0.76, [0, 1.41, -0.36], STONE); bx(F0, 2.1, 0.06, 0.82, [0, 1.55, -0.38], STONE);
    put(taperBox(1.86, 0.7, 0.9, 0.42, H0 - 1.58), STONE, 0, F0, [0, 1.58, 0]);
    bx(F0, 1.2, 1.25, 0.04, [0, 0.62, -0.03], '#080605'); bx(F0, 1.9, 0.08, 0.95, [0, 0.04, -0.46], STONE);
    // the fire: logs and embers, flames, the great cauldron on its chain
    const fc = Lp(F0, 0, 0.08, -0.34);
    for (let k = 0; k < 5; k++) { const a = k / 5 * PI + R() * 0.3; A.add(tube([fc.clone().add(V3(cos(a) * 0.32, 0, sin(a) * 0.2)), fc.clone().add(V3(cos(a) * 0.03, 0.08, sin(a) * 0.02))], 0.035, 4, 6), v => [mix('#1a0a04', '#ff6a1a', sst(0.2, 0.0, hypot(v.x - fc.x, v.z - fc.z))), sst(0.22, 0.0, hypot(v.x - fc.x, v.z - fc.z)) * 1.3], 0); }
    for (let k = 0; k < 4; k++) A.flames.push(KIT.flameGeo(fc.x + (R() - 0.5) * 0.25, fc.y + 0.05, fc.z + (R() - 0.5) * 0.15, 2.0 + R()));
    const cp = Lp(F0, 0, 0.3, -0.36), top = cauldron(cp, 0.82);
    chain(A, Lp(F0, 0, 1.3, -0.36), V3(cp.x, top + 0.05, cp.z), 0.0, 0.07);
    A.add(new THREE.TorusGeometry(0.36, 0.013, 5, 20, PI), RUST[0], 0, [cp.x, top, cp.z], [0, 0.3, 0]);
    greenSmoke(V3(cp.x, top, cp.z), 4, 0.55, 1.4, [0.0, 0.0]);
    // on the mantel: skulls, jars, a candle; herbs hanging from it
    for (const [x, t] of [[-0.8, 's'], [-0.5, 'j'], [-0.25, 'j'], [0.15, 'c'], [0.45, 'j'], [0.8, 's']]) { const p = Lp(F0, x, 1.58, -0.4); if (t === 's') smallSkull(A, p.x, p.y, p.z, 1.1, 108 * DEG + PI, 0); else if (t === 'j') jar(p, 0.14 + R() * 0.1, 0.04 + R() * 0.02, R() < 0.5 ? FOX : '#a060f0', 0.8); else KIT.candle(A, p.x, p.y, p.z, 0.16, 0.025, WAX.bone, { drips: 5 }); }
    for (let k = 0; k < 6; k++) herbs(Lp(F0, -0.85 + k * 0.34, 1.3, -0.76), 0.25 + R() * 0.15);
    // the work table: an alembic bubbling green, mortar and pestle, an open book, roots and toadstools, a crystal ball
    const TM = WMr('table'); table(TM, 1.32, 0.72, 0.84);
    const tp = (x, z) => Lp(TM, x, 0.84, z);
    { const p = tp(-0.4, 0.05); A.add(lathe([[0.001, 0], [0.12, 0.01], [0.14, 0.1], [0.1, 0.19], [0.03, 0.24], [0.025, 0.36], [0.001, 0.36]], 14), v => [mix('#5aff3a', '#d0ffb0', sst(p.y, p.y + 0.3, v.y)), 0.9], 0, [p.x, p.y, p.z]);
      A.add(tube([p.clone().add(V3(0, 0.36, 0)), p.clone().add(V3(0.12, 0.42, 0.02)), p.clone().add(V3(0.3, 0.3, 0.05)), p.clone().add(V3(0.36, 0.1, 0.06))], 0.008, 16, 4), v => ['#a0ff80', 0.6], 0);
    }
    { const p = tp(0.1, 0.15); A.add(lathe([[0.001, 0], [0.07, 0], [0.08, 0.06], [0.075, 0.08], [0.06, 0.03], [0.001, 0.03]], 12), '#4a4438', 0, [p.x, p.y, p.z]); A.add(new THREE.CylinderGeometry(0.012, 0.018, 0.16, 6), '#6a6050', 0, [p.x + 0.03, p.y + 0.08, p.z], [0, 0, 0.5]); }
    openBook(TM.clone().multiply(T3(0.3, 0.84, -0.12)).multiply(rY(0.4)), 1.0, 0.25);
    { const p = tp(0.5, 0.15); A.add(new THREE.CylinderGeometry(0.05, 0.07, 0.05, 8), BRASS, 0, [p.x, p.y + 0.025, p.z]); A.add(new THREE.SphereGeometry(0.09, 16, 12), v => ['#a8ffd8', 1.2], 0, [p.x, p.y + 0.14, p.z]); }
    fox(tp(-0.05, -0.2).x, tp(0, 0).y, tp(-0.05, -0.2).z, 4, 0.6);
    for (let k = 0; k < 4; k++) { const p = tp(-0.6 + k * 0.1, -0.25); jar(p, 0.09 + R() * 0.08, 0.03, [FOX, '#a060f0', '#5af0c0'][k % 3], 0.9); }
    stool(Lp(TM, -0.3, 0, -0.65)); stool(Lp(TM, 0.4, 0, -0.62), 0.5);
    // shelves of jars beside the hearth, barrels and a sack under the landing
    shelfUnit(WM(0, 72, ST[0].ai), 1.1, 1.9, 0.34, 5, 11, 0.6);
    const BM = WMr('barrels');
    for (const x of [-0.27, 0.28]) { const p = Lp(BM, x, 0, 0); A.add(lathe([[0.001, 0], [0.22, 0], [0.26, 0.4], [0.22, 0.8], [0.001, 0.8]], 14), v => [mix(mix('#24160c', '#5a3a20', 0.5 + 0.4 * sin(atan2(v.x - p.x, v.z - p.z) * 14)), '#1a1a1a', sst(0.02, 0.0, abs(((v.y - p.y) % 0.27) - 0.13) - 0.1)), 0], 0, [p.x, p.y, p.z]); }
    { const p = Lp(BM, 0, 0.8, 0); fox(p.x - 0.25, p.y, p.z, 4, 0.7); jar(p.clone().add(V3(0.28, 0, 0)), 0.22, 0.07, '#a060f0', 0.9); }
    // the rune circle on the floor: candles round it, stones floating over it
    const rc = Lp(MS[0], -0.35, 0, 0.55);
    for (let k = 0; k < 5; k++) { const a = -0.3 + k / 5 * TAU, p = Lp(MS[0], -0.35 + sin(a) * 1.2, 0.005, 0.55 + cos(a) * 1.2); if (abs(sin(a) * 1.2 - 0.35) < 0.75 && cos(a) > 0.3) continue; KIT.candle(A, p.x, p.y, p.z, 0.14 + R() * 0.12, 0.028, WAX.green, { drips: 5 }); }
    runeRing(rc.clone().add(V3(0, 1.95, 0)), 0.8, 7, 1.25, 0.25, 0, 1);
    { const p = rc.clone().add(V3(0, 1.95, 0)); A.add(new THREE.IcosahedronGeometry(0.035, 2), '#e8c8ff', 3.0, [p.x, p.y, p.z]); A.add(new THREE.IcosahedronGeometry(0.07, 2), '#a060f0', 0.5, [p.x, p.y, p.z]); }
    // herbs and bottles under the joists, foxglove by the windows, a wisp at the stair's foot
    for (const [a, r] of [[30, 1.2], [60, 0.6], [80, 1.6], [130, 1.0], [10, 1.9], [340, 1.4], [320, 0.7], [100, 0.4]]) { const p = underJoist(0, sin(a * DEG) * r, cos(a * DEG) * r); if (!p) continue; if (R() < 0.6) herbs(p, 0.3 + R() * 0.25); else hangBottle(p, 0.2 + R() * 0.2, R() < 0.5 ? FOX : "#b070ff"); }
    for (const [a, r] of [[45, 2.25], [315, 2.2], [20, 2.3]]) foxPot(Lp(MS[0], sin(a * DEG) * r, 0, cos(a * DEG) * r), 1.0, 3);
    wisp(Lp(MS[0], sin(165 * DEG) * 1.6, 2.4, cos(165 * DEG) * 1.6), 0.03, '#b070ff');
  }

  // ---------------------------------------------------------------- the library
  A.sec('library');
  {
    for (const a of ROOM.shelves1[1]) shelfUnit(WM(1, a, ST[1].ai), 1.5, 2.45, 0.36, 6, a, 0.1);
    // the desk under a candle, a chair, books stacked, a skull, a quill, a star chart unrolled
    const DM = WMr('desk'); table(DM, 1.2, 0.6, 0.8);
    openBook(DM.clone().multiply(T3(-0.15, 0.8, 0)).multiply(rY(PI)), 1.1, 0.3);
    for (let k = 0; k < 5; k++) book(DM, [0.38, 0.8 + 0.025 + k * 0.05, 0.05], 0.24, 0.045, 0.17, R() * 0.4, 0);
    { const p = Lp(DM, -0.45, 0.8, 0.12); smallSkull(A, p.x, p.y, p.z, 1.0, 124 * DEG + PI, 0); KIT.candle(A, p.x, p.y + 0.17, p.z, 0.12, 0.024, WAX.bone, { drips: 6 }); }
    putThin(new THREE.PlaneGeometry(0.5, 0.36), v => ['#c8b888', 0.05], 0, DM, [0.1, 0.805, -0.15], 0, -PI / 2);
    { const p = Lp(DM, 0, 0, -0.62); A.add(new THREE.BoxGeometry(0.46, 0.05, 0.44), WD2, 0, [p.x, p.y + 0.46, p.z], [0, (124 + 180) * DEG, 0]); for (const [dx, dz] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]]) { const q = Lp(DM, dx, 0, -0.62 + dz); A.add(new THREE.BoxGeometry(0.05, 0.46, 0.05), WD2, 0, [q.x, 0.23 + q.y, q.z]); } const b = Lp(DM, 0, 0.75, -0.86); A.add(new THREE.BoxGeometry(0.46, 0.55, 0.05), WD2, 0, [b.x, b.y, b.z], [0, 124 * DEG, 0]); }
    // the lectern in the middle with the grimoire open and glowing; a ring of books floating round, open, turning
    const c = Lp(MS[1], 0, 0, 0);
    A.add(lathe([[0.001, 0], [0.24, 0], [0.24, 0.05], [0.08, 0.1], [0.06, 0.95], [0.12, 1.0], [0.001, 1.0]], 12), WD2, 0, [c.x, c.y, c.z]);
    { const LM = MS[1].clone().multiply(T3(0, 1.04, 0)).multiply(rY(PI * 0.6)).multiply(new THREE.Matrix4().makeRotationX(-0.35)); bx(LM, 0.5, 0.04, 0.38, [0, 0, 0], WD2); openBook(LM.clone().multiply(T3(0, 0.02, 0)), 1.35, 0.6); }
    KIT.movingPart(A, [c.x, c.y + 2.2, c.z], { axis: 'y', speed: 0.12 }, () => {
      for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, r = 1.05 + 0.2 * sin(k * 1.7), y = 2.0 + 0.35 * sin(k * 2.3), Mb = new THREE.Matrix4().makeRotationY(a + PI / 2).premultiply(T3(c.x + sin(a) * r, c.y + y, c.z + cos(a) * r)).multiply(new THREE.Matrix4().makeRotationX(0.3 * sin(k))); openBook(Mb, 0.9 + 0.3 * H1(k), 0.45); }
    });
    // floating candles over the room
    for (let k = 0; k < 11; k++) { const a = k * 2.4, r = 0.5 + (k % 4) * 0.35, p = Lp(MS[1], sin(a) * r, 2.45 + 0.4 * H1(k * 3), cos(a) * r); KIT.candle(A, p.x, p.y, p.z, 0.1 + 0.08 * H1(k), 0.02, WAX.bone, { drips: 3 }); }
    for (const [a, r] of [[200, 1.2], [60, 1.7], [320, 1.0]]) wisp(Lp(MS[1], sin(a * DEG) * r, 2.0 + R(), cos(a * DEG) * r), 0.028, '#b070ff');
    foxPot(Lp(MS[1], sin(160 * DEG) * 2.6, 0, cos(160 * DEG) * 2.6), 1.1, 4);
  }

  // ---------------------------------------------------------------- the bedchamber
  A.sec('bedchamber');
  {
    const BM = WMr('bed'), NIGHT = v => [mix('#0c0a22', '#1c1640', 0.5 + 0.5 * n3(v.x * 3, v.y * 3, v.z * 3)), 0];
    bx(BM, 1.5, 0.32, 1.96, [0, 0.24, 0], WD2); bx(BM, 1.4, 0.16, 1.86, [0, 0.48, 0], '#c8bca0');
    bx(BM, 1.52, 0.07, 1.25, [0, 0.58, -0.32], v => [mix('#3a1458', '#6a2a8a', 0.5 + 0.5 * n3(v.x * 8, v.y * 8, v.z * 8)), 0]);
    for (let k = 0; k < 14; k++) { const p = Lp(BM, (H1(k) - 0.5) * 1.3, 0.62, -0.9 + H1(k * 3) * 1.1); A.add(new THREE.OctahedronGeometry(0.018, 0), '#f0d8ff', 0.8, [p.x, p.y, p.z]); }
    for (const sd of [-1, 1]) { const p = Lp(BM, sd * 0.36, 0.64, 0.7); A.add(ell(0.3, 0.08, 0.16, 12, 6), '#d8ccb4', 0, [p.x, p.y, p.z], [0, (324 + FR6[2][5] / DEG) * DEG, 0]); }
    bx(BM, 1.56, 1.2, 0.08, [0, 0.95, 0.96], WD2);
    { const p = Lp(BM, 0, 1.25, 0.9); A.add(KIT.crescent(0.18, 0.03, 0.01), v => ['#e8d8ff', 1.2], 0, [p.x, p.y, p.z], [0, (324 + 180) * DEG + FR6[2][5], 0.4]); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(BM, 0.08, 2.3, 0.08, [sx * 0.74, 1.15, sz * 0.94], WD2);
    putThin(new THREE.PlaneGeometry(1.56, 2.0), NIGHT, 0, BM, [0, 2.3, 0], 0, PI / 2);
    for (let k = 0; k < 26; k++) { const p = Lp(BM, (H1(k + 50) - 0.5) * 1.4, 2.27, (H1(k * 7 + 50) - 0.5) * 1.85); A.add(new THREE.OctahedronGeometry(0.012 + 0.014 * H1(k), 0), '#f8f0ff', 2.0, [p.x, p.y, p.z]); }
    // curtains gathered at the four posts
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const g = new THREE.PlaneGeometry(0.4, 2.1, 8, 1), q = g.attributes.position; for (let j = 0; j < q.count; j++) q.setZ(j, 0.05 * sin(q.getX(j) * 40)); g.computeVertexNormals(); putThin(g, v => [mix('#2a0e3a', '#6a2a7a', 0.5 + 0.5 * sin(v.y * 3)), 0.02], 0, BM, [sx * 0.62, 1.2, sz * 0.92], sz > 0 ? 0 : PI); }
    // bedside tables: a candle and a crystal ball; a book
    for (const a of [298, 352]) { const TM = WM(2, a, 2.05); table(TM, 0.42, 0.38, 0.6); const p = Lp(TM, 0, 0.6, 0); if (a === 298) { KIT.candle(A, p.x - 0.08, p.y, p.z, 0.16, 0.024, WAX.plum, { drips: 5 }); book(TM, [0.08, 0.62, 0], 0.18, 0.04, 0.14); } else { A.add(new THREE.SphereGeometry(0.09, 14, 10), v => ['#c8a0ff', 1.2], 0, [p.x, p.y + 0.11, p.z]); A.add(new THREE.CylinderGeometry(0.06, 0.08, 0.04, 8), BRASS, 0, [p.x, p.y + 0.02, p.z]); } }
    // the wardrobe, with a moon on its doors
    { const WMx = WMr('wardrobe'); bx(WMx, 1.0, 2.0, 0.54, [0, 1.0, -0.27], WD2); bx(WMx, 0.02, 1.8, 0.01, [0, 1.0, -0.545], '#0a0604'); const p = Lp(WMx, 0, 1.55, -0.56); A.add(KIT.crescent(0.12, 0.02, 0.006), v => ['#b890ff', 0.9], 0, [p.x, p.y, p.z], [0, (272 + 180) * DEG + FR6[2][5], 0.3]); }
    // the raven's perch: a crooked T of wood, the raven on it with green eyes, bones and feathers under it
    { const p = Lp(WMr('perch'), 0, 0, 0), t = p.clone().add(V3(0.02, 1.45, 0)); A.add(tube([p, p.clone().add(V3(0.04, 0.7, 0)), t], 0.025, 8, 6), WD, 0); A.add(new THREE.CylinderGeometry(0.16, 0.2, 0.04, 10), WD2, 0, [p.x, p.y + 0.02, p.z]);
      const yaw = 112 * DEG + FR6[2][5] + PI, ax = V3(cos(yaw), 0, -sin(yaw)); A.add(tube([t.clone().addScaledVector(ax, -0.3), t, t.clone().addScaledVector(ax, 0.3)], 0.02, 8, 5), WD, 0);
      const b = t.clone().add(V3(0, 0.13, 0)), fw = V3(sin(yaw), 0, cos(yaw));
      A.add(ell(0.08, 0.1, 0.15, 12, 8), '#0a0a10', 0, [b.x, b.y, b.z], [0.5, yaw, 0]);
      const hd = b.clone().addScaledVector(fw, 0.1).add(V3(0, 0.1, 0)); A.add(ell(0.055, 0.055, 0.06, 10, 8), '#0a0a10', 0, [hd.x, hd.y, hd.z]);
      A.add(new THREE.ConeGeometry(0.018, 0.08, 6).rotateX(PI / 2), '#1a1a1a', 0, [hd.x + fw.x * 0.08, hd.y - 0.01, hd.z + fw.z * 0.08], [0, yaw, 0]);
      for (const sd of [-1, 1]) A.add(new THREE.SphereGeometry(0.011, 6, 4), '#9aff5a', 2.4, [hd.x + fw.x * 0.035 + ax.x * sd * 0.035, hd.y + 0.012, hd.z + fw.z * 0.035 + ax.z * sd * 0.035]);
      const tl = b.clone().addScaledVector(fw, -0.15); A.add(new THREE.ConeGeometry(0.06, 0.2, 4).rotateX(-PI / 2 - 0.6), '#0a0a10', 0, [tl.x, tl.y - 0.05, tl.z], [0, yaw, 0]);
      for (let k = 0; k < 4; k++) bone(A, p.clone().add(V3(0.2 + R() * 0.2, 0.01, (R() - 0.5) * 0.4)), p.clone().add(V3(0.3 + R() * 0.25, 0.01, (R() - 0.5) * 0.4)), 0.008); }
    // a rug, foxglove at the window, wisps
    putThin(new THREE.CircleGeometry(0.9, 24).scale(1, 0.7, 1), v => [mix('#2a1040', '#5a2a6a', 0.5 + 0.5 * sin(hypot(v.x, v.z) * 30)), 0.02], 0, MS[2], [0.05, 0.01, -0.05], 0.4, -PI / 2);
    foxPot(Lp(MS[2], sin(108 * DEG) * 2.05, 0, cos(108 * DEG) * 2.05), 1.1, 4);
    for (const [a, r] of [[200, 0.8], [40, 1.6]]) wisp(Lp(MS[2], sin(a * DEG) * r, 2.2 + R() * 0.5, cos(a * DEG) * r), 0.028, '#c080ff');
  }

  // ---------------------------------------------------------------- the scrying room
  A.sec('scrying');
  {
    const c = Lp(MS[3], 0, 0, 0);
    A.add(lathe([[0.001, 0], [0.4, 0], [0.4, 0.08], [0.2, 0.16], [0.16, 0.6], [0.3, 0.7], [0.5, 0.82], [0.52, 0.92], [0.46, 0.93], [0.42, 0.86], [0.001, 0.84]], 20), STONE, 0, [c.x, c.y, c.z]);
    A.add(new THREE.CircleGeometry(0.44, 28).rotateX(-PI / 2), v => [mix('#1affb0', '#d0fff0', sst(0.4, 0, hypot(v.x - c.x, v.z - c.z)) * 0.6), 1.7], 0, [c.x, c.y + 0.885, c.z]);
    for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; bx(MS[3], 0.05, 0.012, 0.012, [sin(a) * 0.5, 0.9, cos(a) * 0.5], '#5affc8', 1.6, a); }
    runeRing(c.clone().add(V3(0, 1.45, 0)), 0.88, 9, 1.15, 0.3, 0, 3);
    runeRing(c.clone().add(V3(0, 2.15, 0)), 0.55, 5, 0.9, -0.45, 0, 5);
    // the armillary: brass rings turning on a stand, a green world in the middle
    { const p = Lp(WMr('armillary'), 0, 0, 0), cy = p.y + 1.25;
      A.add(lathe([[0.001, 0], [0.25, 0], [0.22, 0.06], [0.06, 0.12], [0.04, 0.7], [0.08, 0.75], [0.001, 0.75]], 14), metalFnB, 0, [p.x, p.y, p.z]);
      A.add(new THREE.TorusGeometry(0.5, 0.016, 6, 40, PI * 1.6), metalFnB, 0, [p.x, cy, p.z], [0, 0.4, PI * 1.3]);
      KIT.movingPart(A, [p.x, cy, p.z], { axis: 'y', speed: 0.4 }, () => {
        for (const [r, rx, rz] of [[0.42, PI / 2, 0], [0.42, PI / 2 + 0.41, 0.2], [0.36, 0, 0], [0.32, 0.9, 0.6]]) A.add(new THREE.TorusGeometry(r, 0.012, 5, 36), metalFnB, 0.1, [p.x, cy, p.z], [rx, 0, rz]);
        A.add(new THREE.SphereGeometry(0.11, 16, 12), v => [mix('#2a7a4a', '#8aff9a', n3(v.x * 20, v.y * 20, v.z * 20)), 1.0], 0, [p.x, cy, p.z]);
        A.add(new THREE.CylinderGeometry(0.006, 0.006, 1.0, 5), metalFnB, 0, [p.x, cy, p.z], [0.41, 0, 0]);
        for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; A.add(new THREE.OctahedronGeometry(0.02, 0), '#f0e0ff', 1.8, [p.x + sin(a) * 0.36, cy, p.z + cos(a) * 0.36]); }
      }); }
    // star maps on the walls between the windows
    for (const [a, seed] of [[72, 1], [108, 2]]) {
      const SM = WM(3, a, ST[3].ai - 0.015);
      putThin(new THREE.PlaneGeometry(1.25, 0.95), v => [mix('#0a1030', '#1a2450', 0.4 + 0.4 * n3(v.x * 4, v.y * 4, v.z * 4)), 0.08], 0, SM, [0, 1.65, 0], PI);
      for (const [x, y] of [[-0.66, 1.65], [0.66, 1.65], [0, 2.15], [0, 1.15]]) bx(SM, x ? 0.04 : 1.36, x ? 1.0 : 0.04, 0.03, [x, y, -0.01], WD2);
      const st = []; for (let k = 0; k < 26; k++) { const x = (H1(k * 3 + seed * 41) - 0.5) * 1.1, y = 1.65 + (H1(k * 7 + seed * 13) - 0.5) * 0.82; st.push([x, y]); bx(SM, 0.018 + 0.014 * H1(k + seed), 0.018 + 0.014 * H1(k + seed), 0.006, [x, y, -0.008], '#f8f0c8', 2.2, 0, 0, PI / 4); }
      for (let k = 0; k < 9; k++) { const [x0, y0] = st[k], [x1, y1] = st[k + 1]; A.add(KIT.wire([Lp(SM, x0, y0, -0.006), Lp(SM, x1, y1, -0.006)], 0.0025, '#a8c8ff', 1.0, 2, 3), null); }
      { const p = Lp(SM, 0.38, 1.9, -0.01); A.add(KIT.crescent(0.09, 0.01, 0.003), v => ['#fff0c0', 1.6], 0, [p.x, p.y, p.z], [0, (a + 180) * DEG + FR6[3][5], 0.3]); }
    }
    // crystals growing up out of the floor, a caged wisp from the ceiling, candles, foxglove
    { const p = Lp(WMr('crystals'), 0, 0, 0); crystals(p, 9, 3.2, '#9a60ff'); crystals(p.clone().add(V3(0.25, 0, 0.1)), 5, 2.0, '#5af0d0'); }
    { const p = Lp(MS[3], sin(125 * DEG) * 1.5, ST[3].H - M.FT, cos(125 * DEG) * 1.5); cage(p, 0.35, 0.2, 0.5, 'wisp', 0.2); }
    for (const a of [100, 60]) { const p = Lp(MS[3], sin(a * DEG) * 2.55, 0, cos(a * DEG) * 2.55); KIT.candle(A, p.x, p.y, p.z, 0.3, 0.035, WAX.lilac, { drips: 8 }); }
    foxPot(Lp(MS[3], sin(30 * DEG) * 2.6, 0, cos(30 * DEG) * 2.6), 1.1, 4);
    for (const [a, r] of [[240, 1.4], [90, 1.0], [10, 1.6]]) wisp(Lp(MS[3], sin(a * DEG) * r, 2.3 + R() * 0.4, cos(a * DEG) * r), 0.03, '#5affc8');
  }

  // ---------------------------------------------------------------- the herb garret under the hat
  A.sec('garret');
  {
    const BM = WMr('bench'); table(BM, 1.5, 0.6, 0.88);
    for (const x of [-0.5, 0, 0.5]) foxPot(Lp(BM, x, 0.88, -0.05), 0.9, 3);
    { const p = Lp(BM, 0.0, 0.88, -0.22); fox(p.x, p.y, p.z, 5, 0.7); }
    for (let k = 0; k < 3; k++) { const p = Lp(BM, -0.6 + k * 0.2, 0.88, 0.18); jar(p, 0.12, 0.035, [FOX, '#b070ff', '#5af0c0'][k], 1.0); }
    shelfUnit(WM(4, 144, ST[4].ai), 1.2, 1.7, 0.3, 4, 77, 0.45);
    // the telescope at the back window, the chest, a stool
    { const p = Lp(WMr('telescope'), 0, 0, 0), yaw = 214 * DEG + FR6[4][5], d = V3(sin(yaw) * cos(0.35), sin(0.35), cos(yaw) * cos(0.35)), h = p.clone().add(V3(0, 1.25, 0));
      for (let k = 0; k < 3; k++) { const a = yaw + k / 3 * TAU + 0.5; A.add(tube([V3(p.x + sin(a) * 0.35, p.y, p.z + cos(a) * 0.35), h], 0.015, 3, 5), WD2, 0); }
      A.add(tube([h.clone().addScaledVector(d, -0.45), h.clone().addScaledVector(d, 0.6)], u => 0.04 + 0.02 * u, 6, 12), metalFnB, 0);
      { const e = h.clone().addScaledVector(d, 0.6); A.add(new THREE.SphereGeometry(0.045, 10, 6), '#a8d0ff', 1.0, [e.x, e.y, e.z]); } }
    { const CM = WMr('chest'); bx(CM, 0.9, 0.5, 0.55, [0, 0.25, -0.28], WD2); bx(CM, 0.92, 0.04, 0.57, [0, 0.52, -0.28], IRONC); const p = Lp(CM, 0.2, 0.54, -0.3); crystals(p, 5, 1.2); KIT.candle(A, p.x - 0.4, p.y, p.z, 0.2, 0.028, WAX.bone, { drips: 6 }); }
    // herbs and glowing bottles hanging from the purlins, wisps under the cone
    for (const [rr, y] of purl) for (let k = 0; k < 14; k++) { const a = (k + 0.5) / 14 * TAU + (R() - 0.5) * 0.15, p = Lp(HM, sin(a) * rr, y, cos(a) * rr); if (R() < 0.7) herbs(p, 0.35 + R() * 0.35); else hangBottle(p, 0.3 + R() * 0.3, R() < 0.5 ? FOX : '#c080ff'); }
    // the orrery hanging from the hub: a sun, planets on arms, turning
    { const top = Lp(HM, 0, prof(1)[1] - 0.05, 0), cc = Lp(HM, 0, 1.55, 0);
      A.add(KIT.wire([top, cc.clone().add(V3(0, 0.12, 0))], 0.012, '#6a5020', 0, 4, 5), null);
      A.add(new THREE.SphereGeometry(0.13, 18, 14), v => ['#ffe8a0', 2.0], 0, [cc.x, cc.y, cc.z]);
      KIT.movingPart(A, [cc.x, cc.y, cc.z], { axis: 'y', speed: 0.22 }, () => {
        for (const [k, r, s, col] of [[0, 0.35, 0.035, '#c08060'], [1, 0.6, 0.05, '#60a0ff'], [2, 0.85, 0.045, '#d06040'], [3, 1.15, 0.08, '#e8c890'], [4, 1.4, 0.06, '#b070ff']]) {
          const a = k * 2.3, p = cc.clone().add(V3(sin(a) * r, -0.08 - k * 0.03, cos(a) * r));
          A.add(tube([cc, cc.clone().add(V3(sin(a) * r * 0.5, -0.02, cos(a) * r * 0.5)), p.clone().add(V3(0, 0.05, 0))], 0.006, 6, 4), metalFnB, 0.1);
          A.add(new THREE.SphereGeometry(s, 12, 8), col, 0.6, [p.x, p.y, p.z]);
          if (k === 3) A.add(new THREE.TorusGeometry(s * 1.7, 0.006, 4, 24), metalFnB, 0.2, [p.x, p.y, p.z], [1.2, 0, 0]);
        }
      });
      runeRing(Lp(MS[4], 0, 2.25, 0), 1.25, 8, 1.1, -0.2, 0, 7); }
    for (const [a, r] of [[120, 1.2], [260, 1.0], [30, 1.6], [180, 1.5]]) wisp(Lp(MS[4], sin(a * DEG) * r, 2.0 + R() * 1.2, cos(a * DEG) * r), 0.03, R() < 0.5 ? '#5aff6a' : '#c080ff');
  }

  // ---------------------------------------------------------------- the stair: wisps to light the way, foxfire on the landings
  A.sec('stair');
  for (const f of FLd) for (const u of [0.25, 0.7]) { const a = f.phi0 + (f.phiA - f.phi0) * u, y = f.rise * (f.phiA - f.phi0) * u / f.dA + 2.1; wisp(Lp(MS[f.i], sin(a) * f.rW, y, cos(a) * f.rW), 0.026, u < 0.5 ? '#5aff6a' : '#b070ff'); }

  // (a check that the numbers above agree with the bake's frames, for the walk data)
  if (typeof process !== 'undefined' && process.env && process.env.BOG_DEBUG) {
    let worst = 0; for (let i = 0; i < 5; i++) { const a = Lp(MS[i], 1.3, 2.1, -0.7).toArray(), b = wpt(i, 1.3, 2.1, -0.7); worst = max(worst, ...a.map((v, j) => abs(v - b[j]))); }
    console.log('BOGDEBUG frames-vs-literal max err', worst.toFixed(4), JSON.stringify(LOOK.walk));
  }
}
