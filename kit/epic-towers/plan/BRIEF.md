# Building one epic tower (shared brief for the six tower builders)

Chris (handyman, can't code, plays on a Pixel 7a) asked for epic, clearly different wizard and witch towers for his
fantasy world Thareia. They are built exactly the way the ten epic altars were built, with the same tools, so read
`/home/user/repos/eleven/game/src/epic/GUIDE.md` first (all of it). Your tower's concept is one entry in
`/mnt/project-files/epic-towers/plan/towers.json` (form, things, light, stone, mood, foot, height).

Chris's wanted look: a very detailed carved model (1 million+ triangles) baked onto a light game model, painted from
pictures. No tower pictures exist yet (he is making them in ChatGPT); paint from his altar pictures in
`/mnt/project-files/epic-altars/refs-from-chris/` (A01-A05, PNG; shrink with PIL before reading) and the region's altar,
whose files are your best starting point for palette, sky, carving style and props:
rosewild <- bower, starspire <- frost, moonmere <- mirror, sunforge <- sunshrine, stormbeacon <- wreck, bogmire <- fen
(`src/epic/bake/<altar>.js`, `src/epic/altars/<altar>.js`, pictures in `/mnt/project-files/epic-altars/shots/`).

## Where and what you write
Run everything from `/home/user/repos/eleven/game`. Five other builders work in the same folder at the same time.
You write ONLY: `src/epic/bake/<key>.js`, `src/epic/altars/<key>.js`, scratch under `/tmp/<key>/`, `/tmp/epicbake/<key>`,
`/tmp/scn/<key>`, `/tmp/prev_<key>`, and your final pictures in `/mnt/project-files/epic-towers/shots/`.
`pack.py` writes `src/epic/baked/<key>.js` itself; that is fine. Do not edit any other file (shared helpers, tools,
other altars or towers). Helpers you need go in your own two files. Never use git, never push, never call any
`mcp__hearthbot__` tool. Do not install anything.

## Size and scale (so it can stand on his Ruin Kit map later)
- Ground is y = 0, the tower is centred on x = z = 0, its front (+z) faces the viewer and holds the front door.
- Whole footprint (base, steps, island, cottage...) fits inside a square of `foot` x `foot` metres round the origin;
  the top reaches about `height` metres. The Ruin Kit's castle towers are 4 m radius and 16 m tall; a person is 2 m.
- The door opening is at least 1.4 m wide and 3.2 m tall (a 2 m person fits), at ground level or up a few steps.
- Windows, balconies, stairs at believable human scale: storeys about 3.5-4.5 m.

## Budgets
- Game stone model: 6,000-20,000 triangles (run.mjs prints it). Detailed model >= 1,000,000 (set HI_STEP ~0.008-0.015).
- Atlas `SIZE = [2048, 2048]`, never bigger. A tower has far more surface than an altar, so share texels: build one
  storey's wall face as one chart and reuse it with `inst` copies (see `copies()` in bake/frost.js) and `variants`,
  so the carving stays sharp (aim for 8-14 mm texels on walls; run.mjs prints mm per texel).
- Dressing (altars/<key>.js): under ~300,000 triangles. Extra LOOK.lights: up to 6. Candle-light groups: up to 4.
- Put `kind` ('Wizard' or 'Witch') and `height` (metres, number) in LOOK as well as name, land, mood.
- LOOK.view must frame a tall thing: e.g. target [0, H*0.45, 0], close [20, 6, H*1.25], far [30, 12, H*2.1], fov 45.
  Set `sky.fogD` (fog density, default 0.012 is for small altars; towers want about 0.003-0.007).

## What makes it good
- The silhouette must be its own: Chris will see six towers side by side. Read the form in towers.json and make it
  unmistakable from far away, then rich up close (carving, inlay, moss, glowing windows, things at the door).
- Stone (charts) for everything carved: walls, plinths, steps, buttresses, roofs of slate or tile (a lathe or strip
  chart with a shingle/slate field written in your bake file), window frames and arches. Dressing for the rest: wood,
  glass, metal, plants, cloth, lanterns, glowing window panes, magic (glowing crystals, orbs, rings), water.
- Glowing windows at night: recess the window in the stone (or carve a dark opening) and put a warm emissive pane
  in the dressing behind it (`A.add(geo, colour, glow>0)` or negative glow = lit only when kindled).
- Turning parts (armillary rings, floating stones, weathervanes): build them in the dressing inside
  `KIT.movingPart(A, [px,py,pz], { axis: 'y', speed: 0.3 }, () => { ...A.add(...)... })` (see src/altars.js ~line 711).
- Keep the Thareia signs: ten-sided forms, the gold ten-pointed star, moon-phase bands, rune bands, worn dressed stone
  with tool marks and moss/rime/soot in the joints.
- Mood is everything. Use the sky (hemi, ground, moon, fog, fogD, top, horizon, grass) and lights to set it.

## Work loop
`--quick` bakes while iterating; look at every render with the Read tool (shrink big ones). Check: silhouette far,
detail close, day picture, and a tall portrait framing: `--view 18,4,<dist> --w 900 --h 1200`.
Finish with a FULL bake (no --quick) and pack, then final pictures at full size into
`/mnt/project-files/epic-towers/shots/`: `<ID>-<key>-night-far.png` (1400x1050, --view far),
`<ID>-<key>-night-close.png` (1400x1050), `<ID>-<key>-day.png` (1400x1050, --day --view far),
`<ID>-<key>-tall.png` (1050x1400, a portrait view showing base to tip). Also a door-level shot
`<ID>-<key>-door.png` (1400x1050, standing a few metres in front of the door looking up a little).
Budget your time: aim to be done in about 90 minutes of work; a finished, good-looking tower beats an unfinished
perfect one.

## Report back (plain text, short)
The tower's name, what you built (3-5 lines), triangle counts (game stone, dressing, detailed), atlas mm per texel,
footprint and height, the five picture paths, and anything that didn't work or that you'd do next.
