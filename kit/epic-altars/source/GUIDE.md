# Building an epic altar (how A01 "The Lovers' Bower" was made, and how to make the next one)

Everything lives in `game/src/epic/` of the Eleven Altars clone at
`/home/claude/chriskizer91-ops/io-and-kore-lighting-the-alters-/game` (run every command below from that `game/` folder).
The ten concepts are in `/mnt/project-files/epic-altars/plan/altars.json` (key, name, land, region, mood, form, things,
light, stone). Worked example, read it first: `src/epic/bake/bower.js` (the stone) and `src/epic/altars/bower.js` (look and
dressing). Finished pictures of it: `/mnt/project-files/epic-altars/shots/A01-bower-*.png`.

An altar is two files that only you write:

1. `src/epic/bake/<key>.js` — the carved stone, made of flat and curved "charts". It is baked into a detailed model
   (millions of triangles at ~2.8 mm) and its depth, normals, AO, tone, metal (gold inlay), moss and glow are baked into a
   2048² texture atlas laid over a light game model (a few thousand triangles). This is Chris's wanted look: very high
   detail baked onto a simple model.
2. `src/epic/altars/<key>.js` — `LOOK` (palette, lights, sky, camera) and `dress(A, meta)`: every non-stone thing
   (candles, flowers, metalwork, skulls, cloth, water, bells...) built with the altar kit, so it shares the game's
   candle, smoke and galaxy shaders.

Do not edit shared files (`shapes.js`, `dress/common.js`, `altars10.js`, `tools/*`, `run.mjs`, `pack.py`, the game's own
files). If you need a helper, put it in your own altar file. Never `git commit` or push anything.

## Commands

```bash
node src/epic/bake/run.mjs <key> /tmp/epicbake/<key> --quick        # fast check bake (~5 s)
node src/epic/bake/run.mjs <key> /tmp/epicbake/<key>                # full bake (~15-40 s)
python3 src/epic/bake/pack.py <key> /tmp/epicbake/<key> --preview /tmp/prev_<key>   # -> src/epic/baked/<key>.js; atlas pictures
node src/epic/tools/export.mjs /tmp/scn/<key> epic:<key>            # builds the dressed altar, writes the scene
xvfb-run -a python3 src/epic/tools/render.py /tmp/scn/<key> /tmp/<key>.png --w 1200 --h 900            # night, close
xvfb-run -a python3 src/epic/tools/render.py /tmp/scn/<key> /tmp/<key>_far.png --view far --w 1200 --h 900
xvfb-run -a python3 src/epic/tools/render.py /tmp/scn/<key> /tmp/<key>_day.png --day --w 1200 --h 900
# any angle: --view <azimuth deg>,<elevation deg>,<distance m>
```
Look at the pictures with the Read tool (they are PNGs) and iterate. `/tmp/prev_<key>/<key>_lit.png` shows the baked atlas
(shrink it with PIL before reading). The renderer is a close stand-in for the game's three.js look (ACES, bloom, fog,
moon shadow, candle point lights). Final shots go to `/mnt/project-files/epic-altars/shots/` named
`A0N-<key>-night-close.png`, `A0N-<key>-night-far.png`, `A0N-<key>-day.png` at `--w 1400 --h 1050`.

## The stone: `bake/<key>.js`

Must export: `charts()` (array of charts), `SIZE = [2048, 2048]`, `GROUND = 0`, `AO_FAR` (~2.4), `HI_STEP = 0.0028`
(detailed model must come out >= 1,000,000 triangles; run.mjs prints it), and `META` (plain numbers/arrays your dressing
needs: table top y and radius, floor y, arch points, niche spots, corners...). Ground is y = 0; +z faces the viewer.
Keep the game model under ~12,000 triangles and the atlas cover ~45-70 % (run.mjs prints both; it scales texel
density to fit). Keep the stone roughly 4-6 m across and up to ~5 m tall so the cameras frame it.

Import helpers from `./shapes.js`:
- Shapes: `nBlock({n, R | R0/R1, y0, y1, side, top, topTo, underTo, under, variants, id, tag, dens, topDens, topSub, place, off, pal})`,
  `steps({n, tiers:[{R, R1, y0, y1, side, top}], ...})`, `ngonFace({n, R, y, down, holes, field})`, `prismSides`, `ringFace`,
  `box({w, d, y0, y1, front, back, side, top, under, place})`, `lathe({profile:[[r,y]...], seg, field, place})` (turned:
  bowls, basins, columns, urns), `column({r, y0, y1, swell, taper})`, `arch({span, c, spring, w, d, z, front, under, over, half, place})`
  (pointed when c > 0; returns `{charts, top, inTop, pt(u,t), S_mid}`), `archFront(seed, S_mid, w, nStones, {points, star, stone})`,
  `pillar({bw, pw, cw, y0, yb, yc, y1, base, shaft, cap, ledge, place})`, `slab({outline:[[x,y]...] CCW, holes, z0, z1, front, back, side, smooth, place})`
  (any outline cut from a slab, e.g. a star, a crescent, an obelisk face with a star cut through it, a broken prow),
  `face({outer, holes, frame:{o,U,V}, field, inst})`, `strip({S, T, P:(s,t)=>[x,y,z], field})` (any curved sheet).
- Placement: `at(x,y,z)`, `rotY(a)`, `rotX`, `rotZ`, `sc(...)`, `mirX`, `mirZ` (THREE.Matrix4; combine with `.clone().multiply()`). `place` puts a whole shape.
- 2-D helpers: `ngonPts`, `circlePts`, `heartPts`, `heartD`, `ngonInside(n, R, s, t)` (distance inside an n-gon).
- Fields (the carving painted into a chart; `(f, ctx)` with `ctx.s, ctx.t` in metres on the face, `ctx.p` the 3-D point):
  `plain(seed, {tone, var, pits, cracks, wear, moss, mossOpen, margin, course, cuts, tool})`, `all(...fields)`,
  `goldStar(cs, ct, R, r, {w, ring})` (the game's ten-pointed gold star), `moonBand(t0, H, seed)`, `runeBand(t0, h, seed)`,
  `goldLine(t)`, `cutLine(t)`, `grounded(y0, h)` (earth and moss creeping up), and the raw stonefx `FX`:
  `FX.stone, FX.inlay(f, dist, w, glow)` (gold), `FX.engrave(f, dist, w, depth, glow)`, `FX.carve(f, sdf, depth, ink, glow)`,
  `FX.relief(f, sdf, h)` (raised), `FX.joint(f, dist, w, moss, p)`, `FX.starD(x, y, R, r, n, rot)`, `FX.polyD(x, y, pts)`,
  `FX.segD`, `FX.frieze`, `FX.runes`, `FX.fbm`, `FX.noise`, `FX.sst`. `f.glow` makes a carving glow in the palette's glow colour
  (use for runes or the star that should shine), `f.metal` is gold inlay, `f.moss`, `f.tone` lighter/darker.
- Every chart's `id` must be unique. `pal: 1` on a chart picks the second palette in LOOK.pals (e.g. a different stone).
- The Eleven Altars style: ten-sided forms, a flat side facing +z, gold ten-pointed stars, moon-phase friezes, rune bands,
  worn dressed stone with tool marks and moss in the joints, carved emblems. Make each altar's FORM clearly its own.

## The look and dressing: `altars/<key>.js`

```js
import { KIT, P, V3, THREE, tube, lathe, ell, warp, TAU, DEG, WAX, GOLD, BRASS, SILVER, IRON, metalFn, mix, n3, sst,
  candleCluster, dishCandle, floatCandle, rose, roseBush, wisteria, petals, flowerRing, goblet, letter, heartGalaxy,
  loversKnot, hangingOrb, lantern, vine, R2, pick } from '../dress/common.js';
export const LOOK = { name, land, mood, seed, pal: {dark, light, metal, moss, glow} (or pals: [..]), glowGain, self,
  candle: { color, n, dist, k }, lights: [{ p:[x,y,z], c, i, d, flick }], sky: { hemi, ground, moon, fog, top, horizon, grass, grass2, dayGrass, dayGrass2 },
  view: { target:[x,y,z], close:[az, el, dist], far:[az, el, dist], fov } };
export function dress(A, M) { ... }   // M = your bake's META
```
- Builder: `A.add(geometry, colour | v => colour | v => [colour, glow], glow, [x,y,z], [rx,ry,rz], [sx,sy,sz])` for solids,
  `A.addThin(...)` for double-sided sheets (cloth, petals, paper), `A.soup.tri/quad(V3..., colour, glow)` for loose leaves,
  `A.galaxy(geometry, [cx,cy,cz], radius)` for star-filled glass, `A.flames.push(KIT.flameGeo(x, y, z, size))` for a bare flame,
  `A.R()` seeded random, `A.sec('name')` to label parts. Glow: positive = always lit, negative = glows only when kindled.
  The game's palette constants: `KIT.WAX.{lilac,bone,plum,green}`, `KIT.CAP.{green,teal,pink,violet}`, `KIT.BRONZE`, `KIT.CELADON`, `KIT.SLATE`...
- Kit pieces: `KIT.candle(A, x, y, z, h, r, wax, {smoke, drips})` (returns flame point), `KIT.glowcap / glowcapCluster` (glowing
  mushrooms), `KIT.flower`, `KIT.fern`, `KIT.meadow`, `KIT.bough(A, pts, rad, seed, tub, radial, {pal, moss})` (roots, branches),
  `KIT.groundRoots`, `KIT.briar` (with roses), `KIT.leavesAlong`, `KIT.vessel(A, x, y, z, s, 'jar'|'pot')` (galaxy jar),
  `KIT.runner` (table cloth), `KIT.moonPhases`, `KIT.runeRow`, `KIT.placeSkull(A, x, y, z, S, yaw)` (the game's horned skull),
  `KIT.crescent(R)`, `KIT.star5(R, depth, n, inner)`, `KIT.wire(pts, r, col, glow, seg, rad)`, `KIT.bellGeo(s)`, `KIT.rock`,
  `KIT.block`, `KIT.oathLamp`, `KIT.medallion`, `KIT.movingPart`. Props: `P.lantern`, `P.lilacBush`, `P.threads(A, a, b, sag, bells)`
  (Kore's red and gold thread with bells), `P.skyRing`, `P.roots` (dark roots), `P.TOUCH.{lilies, rushlights, acorns, feathers,
  sheaves, shells, icicles, turquoise, astrolabes}(A, spots)`. Geometry helpers: `tube(pts, rad, tub, radial)`,
  `lathe([[r,y]...], seg)`, `ell(rx, ry, rz)`, any `THREE.*Geometry`.
- Lights: candle flames get point lights automatically (`LOOK.candle`: colour, how many, reach, strength k ~0.4).
  Add a few `LOOK.lights` for glowing features (the renderer allows 24 lights in all; keep extra lights to 2-5).
  Big candle clusters blow out to white: prefer several small clusters with 3-5 candles, keep k around 0.4, smoke on 1-2 candles only.
- Keep the whole dressed altar under ~250,000 triangles (export prints it). Octahedra florets and tubes add up fast.
- Mood matters most. Chris: "Lights like romantic, creepy is about the vibe." Use the concept's light, the region's
  feel, lots of meaningful accoutrements on the table, steps and ground, and a sky/fog/hemisphere that sets the mood
  (creepy = sickly green or ember with deep fog; cold = pale blue; fierce = orange fire and teal).
