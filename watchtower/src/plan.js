// THE PLAN — every size in metres, measured off the reference turnarounds.
// Scale: reference tower is ~830 px tall → 19.5 m to the top of the tallest merlon.
// Axes: +Y up, front (door) faces +Z, tower's right is +X, left is −X.
// Azimuth θ (degrees): 0 = front, +90 = right, ±180 = rear, −90 = left.
import { fbm, noise3, clamp } from './util.js';

export const D2R = Math.PI / 180;

export const PLAN = {
  footingDepth: 1.0,          // footing below grade
  footingProject: 0.35,       // footing sticks out past the base course
  floorY: 0.45,               // inside floor = door sill (three steps up)
  course: 0.42,               // typical course height
  courseVar: 0.06,            // courses vary a little, like real ashlar
  joint: 0.017,               // half a mortar joint
  innerR: 2.75,               // inside face is plumb; the outside is battered
  wallTop: 18.2,              // top of the wall-walk under the merlons
  merlonH: 1.15, merlonW: 0.95, crenelW: 0.62, parapetT: 0.62,
  bands: [3.05, 10.5, 14.3],  // carved bronze-stone string courses (bottom of band)
  bandH: 0.38, bandOut: 0.11,
  innerBand: 7.2,             // carved band on the inside face
  floorSockets: [7.0, 13.1],  // rows of beam pockets where old timber floors were
};

// Outside radius: battered (leaning in) with a flared skirt at the foot.
export function outerR(y) {
  return 4.35 - 0.045 * y + 0.5 * Math.exp(-Math.max(y, 0) / 1.6);
}
export const innerR = (y) => PLAN.innerR;

// ---- Openings, in (θ centre, width in metres at the outer face, sill y, head y, kind)
export const SLITS = [
  // front column (right of the door) and its pair
  { th: 27, y0: 5.0, y1: 5.95 }, { th: 27, y0: 6.6, y1: 7.55 }, { th: 27, y0: 11.0, y1: 12.1 },
  // rear-left (in the fragment that carries the tree)
  { th: -122, y0: 5.4, y1: 6.4 }, { th: -122, y0: 11.3, y1: 12.4 },
  // right side
  { th: 108, y0: 4.6, y1: 5.6 }, { th: 108, y0: 7.6, y1: 8.7 }, { th: 108, y0: 11.0, y1: 12.1 }, { th: 108, y0: 15.6, y1: 16.6 },
  // rear
  { th: 178, y0: 4.9, y1: 5.9 }, { th: 178, y0: 7.9, y1: 9.0 }, { th: 178, y0: 11.3, y1: 12.4 }, { th: 178, y0: 15.6, y1: 16.6 },
  // rear-right and rear-left (light the stair)
  { th: 142, y0: 2.0, y1: 2.9 }, { th: -160, y0: 9.0, y1: 10.0 },
].map((s) => ({ ...s, w: 0.2, kind: 'slit' }));

export const DOOR = { th: 13, w: 1.5, y0: PLAN.floorY, spring: PLAN.floorY + 2.35, kind: 'door' };
DOOR.y1 = DOOR.spring + DOOR.w / 2;            // semicircular arch
export const NICHE = { th: 30, w: 1.15, y0: 14.3 + PLAN.bandH + 0.06, kind: 'niche' }; // shrine niche on the top band
NICHE.spring = NICHE.y0 + 1.55; NICHE.y1 = NICHE.spring + NICHE.w / 2 + 0.05;
export const SHELF = { th: 90, w: 2.3, y0: PLAN.floorY + 0.0, spring: PLAN.floorY + 2.75, depth: 0.55, kind: 'shelf' }; // inside only
SHELF.y1 = SHELF.spring + SHELF.w / 2;

// angular half-width (deg) of a w-metre opening at radius r
export const halfDeg = (w, r) => (w / 2 / r) / D2R;

// ---- THE RUIN ----------------------------------------------------------------
// How high the wall still stands at azimuth θ (deg). Everything above is gone.
// Built from the reference silhouettes: breach on the left, fragment with the tree
// behind it, a tall broken corner at front-right, crenellations elsewhere.
const BREACH = { a: -94, b: -7 };      // the great breach (left side)
export function wrapDeg(t) { t = ((t + 180) % 360 + 360) % 360 - 180; return t; }
export function standingTop(th) {
  th = wrapDeg(th);
  const n = fbm(th * 0.05, 3.1, 0.7, 3);
  const top = PLAN.wallTop + PLAN.merlonH;
  // tall broken corner (front-right)
  if (th > 46 && th < 64) return 20.1 + 0.6 * n;
  // the breach: floor of the breach ~1.6 m at its lowest, stepping up to both sides
  if (th > BREACH.a && th < BREACH.b) {
    const u = (th - BREACH.a) / (BREACH.b - BREACH.a);         // 0..1 across
    // steep sides, a stepped floor ~1.7 m up (the stair shows through it)
    const e = clamp((Math.abs(u - 0.47) - 0.24) / 0.25, 0, 1);
    return 1.75 + Math.pow(e, 1.25) * 14.2 + 1.5 * n * (0.4 + e);
  }
  // fragment behind the breach that carries the tree
  if (th >= -138 && th <= BREACH.a) return 15.4 + 1.1 * n;
  // rear-left: broken lower, stepping up toward the rear
  if (th < -140 || th > 172) { const u = th < 0 ? (th + 180) / 40 : 0; return 15.8 + (1 - u) * 2.0 + 1.1 * n; }
  // front-left beside the breach: ragged, falls toward the breach
  if (th >= BREACH.b && th < 0) { const u = (th - BREACH.b) / (0 - BREACH.b); return 16.0 + u * 2.6 + 0.9 * n; }
  // everything else: wall-walk with merlons, a few merlons lost
  return top + 0.35 * n;
}
export function inBreach(th) { th = wrapDeg(th); return th > BREACH.a && th < BREACH.b; }
export { BREACH };

// Damage noise: blocks close to the broken top get knocked loose / tilted / lost.
export function damage(th, y) {
  const top = standingTop(th);
  const d = top - y;                         // metres below the broken edge
  const n = noise3(th * 0.11, y * 0.9, 5.5) * 0.5 + 0.5;
  return { d, n, lost: d < 0, loose: d >= 0 && d < 0.9 && n > 0.55 };
}

// Courses: heights jitter a bit (thicker courses near the foot, like real towers)
export function makeCourses(r) {
  const out = []; let y = 0.0;
  // base course (plinth) — big chamfered stones
  out.push({ y0: 0, y1: 0.55, plinth: true }); y = 0.55;
  while (y < 21) {
    const h = PLAN.course * (y < 3 ? 1.1 : 1) + (r() - 0.5) * PLAN.courseVar;
    out.push({ y0: y, y1: y + h }); y += h;
  }
  return out;
}

// Stair: 52 cantilevered treads keyed into the inside wall, rising anticlockwise
// (seen from above) from beside the door; treads 45+ have fallen.
export const STAIR = { th0: -16, dth: -11.2, rise: 0.252, n: 52, width: 1.08, keyIn: 0.32, lostFrom: 38 };
export const stairY = (i) => PLAN.floorY + (i + 1) * STAIR.rise;
export const stairTh = (i) => STAIR.th0 + i * STAIR.dth;

export const clampTop = (th, y) => Math.min(y, standingTop(th));
export { clamp };
