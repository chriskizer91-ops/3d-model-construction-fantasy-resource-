// THE GATEHOUSE PLAN — metres. Front faces +Z, +X is the right as you face the front.
// Measured off the U4 reference: two round towers 7 m across, ~17 m to the merlon tops,
// a gate block between them with a pointed-arch passage 4.6 m wide and 10 m to the apex,
// ruined curtain walls running back from each tower.
import { fbm, noise3, clamp } from './util.js';
export const D2R = Math.PI / 180;

export const G = {
  course: 0.42, joint: 0.016,
  // passage
  PW: 4.6,            // clear width
  BX: 3.55,            // gate block half-width
  BZ: 2.6,            // gate block half-depth (front face at +BZ); the towers stand ~0.9 m proud of it
  spring: 6.0,        // vault springs here; pointed (equilateral) arch above
  walk: 13.0,         // wall-walk on top of the gate block
  ribs: [-1.25, 1.25],
  // towers
  TX: 7.0, TZ: 0.0,   // tower centres at x = ±TX, z = TZ (standing proud of the gate face)
  R: 3.5, Rin: 2.15,  // outside / inside radius of the shaft
  roof: 14.2,         // corbel ring top / roof platform (left tower)
  parapetOut: 0.3, parapetT: 0.62, merlon0: 15.9, merlonTop: 17.1,
  bands: [5.2, 10.2], bandH: 0.34, bandOut: 0.1,
  floor: 0.15,        // tower room floors
  // a person
  person: 2.0, eye: 1.86, radius: 0.32,
};
G.apex = G.spring + G.PW * Math.sin(Math.PI / 3);   // 9.98

// tower outer radius: flared plinth, then straight
export const towerR = (y) => G.R + 0.38 * Math.exp(-Math.max(y, 0) / 1.1);

// doorway from the passage into each tower: pointed arch, 1.25 m wide, 3.2 m to the apex
export const TDOOR = { w: 1.25, y0: 0, spring: 2.15, z: 0 };
TDOOR.apex = TDOOR.spring + TDOOR.w * Math.sin(Math.PI / 3);

export const TOWERS = [
  { name: 'left', side: -1, cx: -G.TX, cz: G.TZ, doorTh: 90, ruined: false },
  { name: 'right', side: 1, cx: G.TX, cz: G.TZ, doorTh: -90, ruined: true },
];

// tower windows (lancets with splays): azimuth about the tower centre, sill height
export const TWIN = [[-38, 5.0], [22, 5.0], [-38, 10.8], [22, 10.8], [160, 5.0], [160, 10.8], [-130, 7.9]];
export const winFor = (T) => TWIN.map(([th, y]) => ({ th: T.side < 0 ? th : -th, y0: y, y1: y + 1.45, w: 0.5, kind: 'lancet' }));

// how high a tower still stands at θ (deg about its own centre)
export function towerTop(T, th) {
  const n = fbm(th * 0.06 + (T.side > 0 ? 7 : 0), 1.3, 0.2, 3);
  if (!T.ruined) return G.merlonTop + 0.2 * n;
  // right tower: the parapet has broken away on the front and outer side
  const t = ((th + 540) % 360) - 180;
  let top = G.merlonTop + 0.3 * n;
  if (t > -50 && t < 100) top = 13.6 + 2.6 * Math.pow(clamp(Math.abs(t - 22) / 75, 0, 1), 1.5) + 0.9 * n;
  if (t > -8 && t < 10) top = 17.4 + 0.3 * n;              // one tall broken merlon stub
  return top;
}

// pointed arch test in a face's (u, y) coordinates; centre u = 0
export function inPointed(w, spring, u, y, y0 = -1) {
  const h = w / 2;
  if (Math.abs(u) > h || y < y0) return false;
  if (y <= spring) return true;
  // equilateral: two arcs of radius w centred at ±h on the spring line
  const cx = u >= 0 ? -h : h;
  return (u - cx) ** 2 + (y - spring) ** 2 <= w * w;
}
export function pointedHalfWidth(w, spring, y) {
  if (y <= spring) return w / 2;
  const dy = y - spring; if (dy >= w * Math.sin(Math.PI / 3)) return 0;
  return Math.sqrt(w * w - dy * dy) - w / 2;
}

// ruined curtain walls running back and out from each tower
export const CURTAIN = TOWERS.map((T) => {
  // they run out sideways from each tower (and a little back), windows facing the front, as in the hero picture
  const a = (T.side < 0 ? -100 : 100) * D2R;
  const x0 = T.cx + (G.R - 0.4) * Math.sin(a), z0 = T.cz + (G.R - 0.4) * Math.cos(a);
  const dir = [T.side * 0.93, -0.36]; const L = Math.hypot(...dir); dir[0] /= L; dir[1] /= L;
  return { T, x0, z0, dir, len: 6.8, thick: 1.2, win: { u: 3.4, w: 1.05, y0: 1.3, spring: 3.0 } };
});
export function curtainTop(C, u) {
  const n = fbm(u * 0.7 + C.T.side * 5, 2.2, 0.4, 3);
  const k = clamp(u / C.len, 0, 1);
  return 8.6 - 7.0 * Math.pow(k, 0.85) + 0.9 * n + (u > 2.2 && u < 4.6 ? 0.6 : 0);
}

export const wrapDeg = (t) => ((t + 540) % 360) - 180;
