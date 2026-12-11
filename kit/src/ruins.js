// THE FALLEN CROWN — a ruined hill-city built from the kit.
// Three rings of wall: the outer town wall on the plain (with the gatehouse), then two terrace walls,
// each holding up a level 9 m higher than the one below, so the top of each wall IS the next street.
// You climb from level to level up the towers' spiral stairs. The great hall stands on the crown,
// and a giant dead tree on the middle terrace is hung with his three lanterns.
// Everything stands on the 1 m grid at real size for a 2 m person; every house is a kit piece copy.
import { STD } from './pieces.js';

const D = Math.PI / 180;
const gauss = (dx, dz, s) => Math.exp(-(dx * dx + dz * dz) / (2 * s * s));
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---- the three walls ---------------------------------------------------------------------------
// A ring's corners go round clockwise seen from above, so each stretch's outside face (+z) looks outward.
export const OUTER = { R: 74, seg: 32, towersAt: [8, 16, 24], ruinTower: 24, ruins: [5, 12, 13, 20, 27, 28] };
export const TIER1 = { R: 46, N: 20, y: STD.walk, towers: [0, 5, 10, 15] };          // the middle terrace, 9 m up
export const TIER2 = { R: 24, N: 12, y: STD.walk * 2, towers: [0, 3, 6, 9] };        // the crown, 18 m up
const ang = (T, k) => (90 - k * 360 / T.N) * D;                                       // corner k; k = 0 is due south (+z)
// Each wall runs 6.5 m straight out of a tower along the tower's own line before turning, so the tower's
// wall-walk doors open square onto the wall top (a ring this tight would otherwise meet the door at a slant).
export function tierPoints(T, base) {
  const P = [];
  for (let k = 0; k < T.N; k++) {
    const a = ang(T, k), x = T.R * Math.cos(a), z = T.R * Math.sin(a);
    if (!T.towers.includes(k)) { P.push({ x, z, y: base }); continue; }
    const tx = Math.sin(a), tz = -Math.cos(a), L = 6.5;
    P.push({ x: x - tx * L, z: z - tz * L, y: base }, { x, z, y: base, tower: true }, { x: x + tx * L, z: z + tz * L, y: base });
  }
  // start and finish at the first tower, so no joint is drawn twice
  const i0 = P.findIndex((q) => q.tower), ring = [...P.slice(i0), ...P.slice(0, i0)];
  return [...ring, { ...ring[0] }];
}
// the tower at each tower corner, turned so its ground door faces DOWNHILL (outward) and its two
// wall-walk doors open along the wall top, which is the street of the level above
export function tierTowers(T, base) {
  return T.towers.map((k) => { const a = ang(T, k); return { x: T.R * Math.cos(a), z: T.R * Math.sin(a), y: base, r: Math.atan2(Math.cos(a), Math.sin(a)) + Math.PI }; });
}
// the outer wall: from the east gate tower right round to the west gate tower
export function outerPoints() {
  const a0 = Math.atan2(74, 8), a1 = Math.atan2(74, -8) - 2 * Math.PI, P = [];
  for (let i = 0; i <= OUTER.seg; i++) {
    const a = a0 + (a1 - a0) * i / OUTER.seg, tw = i === 0 || i === OUTER.seg || OUTER.towersAt.includes(i);
    const R = i === 0 || i === OUTER.seg ? Math.hypot(8, 74) : OUTER.R;
    P.push({ x: i === 0 ? 8 : i === OUTER.seg ? -8 : R * Math.cos(a), z: i === 0 || i === OUTER.seg ? 74 : R * Math.sin(a), y: 0, tower: tw });
  }
  return P;
}

// ---- the ground --------------------------------------------------------------------------------
// Flat inside the outer wall (the lower town is level 0); rolling hills and woods outside.
export const FARM = { x: -40, z: 128, rot: 160 }, WITCH = { x: 112, z: -96, rot: 225 };
const ROAD = (z) => -16 * Math.sin((z - 80) / 34) * smooth(80, 100, z);               // the road south from the gate
function hills(x, z) {
  return 13 * gauss(x + 130, z + 40, 38) + 16 * gauss(x - 120, z + 110, 40) + 9 * gauss(x - 140, z - 70, 30) + 10 * gauss(x + 90, z + 150, 34)
    + 7 * gauss(x + 150, z - 110, 30) + 6 * gauss(x - 60, z - 160, 30) + 1.4 * (Math.sin(x * 0.06 + 1) * Math.cos(z * 0.05) + 1) + 0.5 * Math.sin(x * 0.19 + z * 0.15);
}
const PADS = [{ x: FARM.x, z: FARM.z, r: 16 }, { x: WITCH.x, z: WITCH.z, r: 13 }];
for (const p of PADS) p.h = hills(p.x, p.z) * smooth(86, 120, Math.hypot(p.x, p.z));
export function ground(x, z) {
  let h = hills(x, z) * smooth(86, 120, Math.hypot(x, z));
  // the road is cut level across the slope
  if (z > 74) { const m = 1 - smooth(4, 10, Math.abs(x - ROAD(z))); h = h * (1 - m * 0.75); }
  for (const p of PADS) { const m = 1 - smooth(p.r, p.r + 9, Math.hypot(x - p.x, z - p.z)); h = h * (1 - m) + p.h * m; }
  return h;
}
export const roadPath = () => { const P = []; for (let z = 77; z <= 182; z += 3) P.push({ x: ROAD(z), z }); return P; };

// ---- each terrace's level ground: the ring of wall stepped in by 1 m, with a round notch at every
// tower of that ring so the terrace never cuts through a tower's inside. Shape points are (x, z).
export function terraceOutline(T) {
  const P = tierPoints(T, 0).slice(0, -1), n = P.length, towers = tierTowers(T, 0), NOTCH = 4.1, OFF = 1.0, out = [];
  // the wall line stepped in by 1 m (each corner moved along the bisector so both sides stay 1 m in)
  const inward = (A, B) => { let nx = -(B.z - A.z), nz = B.x - A.x; const L = Math.hypot(nx, nz); nx /= L; nz /= L; const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2; if (nx * -mx + nz * -mz < 0) { nx = -nx; nz = -nz; } return [nx, nz]; };
  const Q = P.map((V, i) => { const A = P[(i - 1 + n) % n], B = P[(i + 1) % n], n1 = inward(A, V), n2 = inward(V, B);
    let bx = n1[0] + n2[0], bz = n1[1] + n2[1]; const L = Math.hypot(bx, bz); bx /= L; bz /= L; const k = OFF / (bx * n1[0] + bz * n1[1]); return [V.x + bx * k, V.z + bz * k]; });
  for (let i = 0; i < n; i++) {
    const A = Q[i], B = Q[(i + 1) % n], L = Math.hypot(B[0] - A[0], B[1] - A[1]), m = Math.max(1, Math.ceil(L / 0.5));
    for (let j = 0; j < m; j++) {
      let x = A[0] + (B[0] - A[0]) * j / m, z = A[1] + (B[1] - A[1]) * j / m;
      for (const t of towers) { const dx = x - t.x, dz = z - t.z, d = Math.hypot(dx, dz); if (d < NOTCH) { x = t.x + dx / d * NOTCH; z = t.z + dz / d * NOTCH; } }
      out.push([x, z]);
    }
  }
  return out;
}

// ---- the plan: every copy of every piece -----------------------------------------------------------
export const TREE = { a: 140, x: 36.5 * Math.cos(140 * D), z: 36.5 * Math.sin(140 * D), y: TIER1.y, r: 10 * D, s: 5.5 };
export const KEEP = { x: 0, z: -3 };
export function ruinsPlan(outerTowers) {
  const P = [], r = rng(41);
  const put = (piece, x, z, rot, y = 0, s = 1) => P.push({ piece, x, z, y, r: rot, s });
  const facing = (ux, uz) => Math.atan2(ux, uz);                                     // turn a piece so its door (+z) points along (ux, uz)
  // gatehouse: tower, gate block, tower, on the south side
  put('gate_block', 0, 74, 0); put('tower', -8, 74, 0); put('tower', 8, 74, 0);
  // outer wall towers (one fallen)
  outerTowers.forEach((t, i) => put(OUTER.towersAt[i] === OUTER.ruinTower ? 'tower_ruin' : 'tower', t.x, t.z, t.r));
  // terrace towers: ground doors face downhill
  for (const t of tierTowers(TIER1, 0)) put('tower', t.x, t.z, t.r, 0);
  for (const t of tierTowers(TIER2, TIER1.y)) put('tower', t.x, t.z, t.r, TIER1.y);
  // the crown: the great hall, its door toward the south stair tower
  put('keep_great_hall', KEEP.x, KEEP.z, 0, TIER2.y);
  // the Lantern Tree
  put('tree_dead', TREE.x, TREE.z, TREE.r, TREE.y, TREE.s);

  // ---- the lower town: a ring street at 60 m, houses on both sides facing it; the main street runs north from the gate
  const angNear = (a, list, w) => list.some((b) => Math.abs(((a - b + 540) % 360) - 180) < w);
  const kinds = (q, ruinShare) => (q < ruinShare ? 'hut_ruin' : q < ruinShare + (1 - ruinShare) * 0.55 ? 'hut_long' : 'hut_round');
  const outerTowerAngles = [83.8, 96.2, ...outerTowers.map((t) => Math.atan2(t.z, t.x) / D)];
  const houses = { lower: 0, terrace: 0 };
  for (const [R, step, faceIn] of [[53, 13.5, false], [67.5, 10.6, true]]) {
    for (let a = 90 + step / 2; a < 450 - step / 2 + 0.01; a += step) {
      const A = ((a + 180) % 360) - 180;
      if (angNear(A, [90], 11)) continue;                                              // the main street
      if (!faceIn && angNear(A, [90, 0, -90, 180], 12)) continue;                      // terrace towers
      if (faceIn && angNear(A, outerTowerAngles, 10)) continue;                        // outer towers and gate
      if (faceIn && angNear(A, [83.8, 96.2], 16)) continue;
      if (r() < 0.16) continue;                                                        // an empty plot
      const j = (r() - 0.5) * 4, rad = A * D, x = R * Math.cos(rad), z = R * Math.sin(rad);
      const ux = faceIn ? -Math.cos(rad) : Math.cos(rad), uz = faceIn ? -Math.sin(rad) : Math.sin(rad);
      put(kinds(r(), 0.62), x, z, facing(ux, uz) + j * D); houses.lower++;
    }
  }
  // ---- the middle terrace: houses round a ring street at 32 m, the giant tree in a clearing
  for (let a = 90 + 8.5; a < 450 - 8.5 + 0.01; a += 17) {
    const A = ((a + 180) % 360) - 180;
    if (angNear(A, [90, 0, -90, 180], 13) || angNear(A, [TREE.a], 30)) continue;
    const R = 39.5, rad = A * D, x = R * Math.cos(rad), z = R * Math.sin(rad);
    put(kinds(r(), 0.45), x, z, facing(-Math.cos(rad), -Math.sin(rad)) + (r() - 0.5) * 6 * D, TIER1.y); houses.terrace++;
  }
  // ---- banners on the gate towers and the crown towers, hung on the outward face between windows
  const banner = (x, z, rot, y) => { const off = 28 * D, a = rot + off, ux = Math.sin(a), uz = Math.cos(a); put('prop_banner', x + ux * 4.08, z + uz * 4.08, a, y + 15.0); };
  banner(-8, 74, -56 * D, 0); banner(8, 74, 0, 0);
  for (const t of tierTowers(TIER2, TIER1.y)) banner(t.x, t.z, t.r + Math.PI - 14 * D, TIER1.y);
  // ---- trees: dead trees in the empty lower town, oaks gone wild on the terrace, woods outside the walls
  const inStreet = (x, z) => { const rr = Math.hypot(x, z); return Math.abs(rr - 60.5) < 4 || (Math.abs(x) < 6 && z > 44) || (z > 70 && Math.abs(x - ROAD(z)) < 9); };
  const clearOf = (x, z, d) => P.every((p) => p.piece.startsWith('tree') || Math.hypot(p.x - x, p.z - z) > d);
  for (let k = 0, n = 0; k < 600 && n < 14; k++) {
    const a = r() * 360 * D, R = 49 + r() * 22, x = R * Math.cos(a), z = R * Math.sin(a);
    if (inStreet(x, z) || !clearOf(x, z, 7.5)) continue; put('tree_dead', x, z, r() * 6.28, 0, 0.8 + r() * 0.5); n++;
  }
  for (let k = 0, n = 0; k < 400 && n < 5; k++) {
    const a = r() * 360 * D, R = 36 + r() * 6, x = R * Math.cos(a), z = R * Math.sin(a);
    if (Math.hypot(x - TREE.x, z - TREE.z) < 14 || !clearOf(x, z, 7.5) || angNear(a / D, [90, 0, -90, 180], 14)) continue; put('tree_oak', x, z, r() * 6.28, TIER1.y, 0.8 + r() * 0.3); n++;
  }
  put('hut_farm', FARM.x, FARM.z, FARM.rot * D, PADS[0].h); put('hut_witch', WITCH.x, WITCH.z, WITCH.rot * D, PADS[1].h);
  for (let k = 0, n = 0; k < 3000 && n < 230; k++) {
    const x = (r() * 2 - 1) * 172, z = (r() * 2 - 1) * 172, rr = Math.hypot(x, z);
    if (rr < 88 || rr > 172 || (z > 70 && Math.abs(x - ROAD(z)) < 9) || Math.hypot(x - FARM.x, z - FARM.z) < 26 || Math.hypot(x - WITCH.x, z - WITCH.z) < 10) continue;
    if (Math.hypot(x - (WITCH.x - 9), z - (WITCH.z + 9)) < 8) continue;                 // the way in to the witch's door
    const nearWitch = Math.hypot(x - WITCH.x, z - WITCH.z) < 36, q = r();
    if (!nearWitch && rr < 104 && r() < 0.6) continue;                                   // a cleared belt round the walls
    const kind = nearWitch ? (q < 0.45 ? 'tree_dead' : 'tree_pine') : q < 0.42 ? 'tree_oak' : q < 0.9 ? 'tree_pine' : 'tree_dead';
    put(kind, x, z, r() * 6.28, ground(x, z), 0.8 + r() * 0.5); n++;
  }
  P.houses = houses;
  return P;
}
export { STD };
