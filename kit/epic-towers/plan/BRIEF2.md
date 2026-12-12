# Pass 2: make your tower a real building you can walk into, full of magic

You already know (or must read first) `/mnt/project-files/epic-towers/plan/BRIEF.md` (the pass-1 brief: tools, where you
write, budgets, picture names) and `/home/user/repos/eleven/game/src/epic/GUIDE.md`. Everything there still holds unless
this page changes it. Your tower's pass-1 files are `src/epic/bake/<key>.js`, `src/epic/altars/<key>.js` (a copy of all
six is kept in `/mnt/project-files/epic-towers/src-pass1/`). Its pass-1 pictures are in
`/mnt/project-files/epic-towers/shots/T0N-<key>-*.png`. Keep what is good about the outside (the silhouette Chris liked),
and rebuild it so it is a real building inside.

## What Chris asked for (his words)
"So like fantasy versions of these" (his own two building files, described below), "But I mean floating rune stones and
purple foxglove glow and all kinds of things", "Neither of these used references photos this is just design and I want
you to have free control to change things outside of what a image suggests". So: design freely. No pictures to match.

## What his two files are (so you know the standard he means)
Chris (a handyman) made two single-file 3D building plans: "The Starwatch Tower" and a "dream home". They are real
constructions: footings, block walls with rebar, stone veneer, stone arches over doors and windows, floor framing with
2x12 joists, glulam beams, an oak centre column, framed walls, roof framing with hip rafters into a hub, slate roof,
copper spire. The Starwatch Tower is a 24 ft (7.3 m) octagon: stone ground floor (kitchen), library, bedchamber with bath,
oriel window and balcony, glazed observatory at the top with a wraparound balcony on knee brackets, a 10 ft stair turret
with a spiral that turns once per floor (15 risers about 0.215 m, 0.9 m clear), a small kit spiral up into the
observatory, bell-cast slate roof, copper spire, crescent-and-star weathervane, brass armillary on the south face. You can
walk through it: up the front path, through doors, up both spirals, onto balconies, bumping into the real pieces.
Make your tower the fantasy wizard or witch version of that: a building a builder would believe, then soaked in magic.

## The building (must have)
- Hollow walls with real thickness (0.5-1.0 m stone; or timber/plaster for a witch's upper floors), built as stone
  charts. Real openings: the front door and every window is a HOLE through the wall with a stone frame, lintel or arch,
  a sill about 0.8-1.0 m above the floor inside. Glass panes go in the dressing (warm glow at night, seen from inside and
  out). The door leaf is dressing, standing ajar so a person can walk through.
- Floors: one per storey (storeys about 3.5-4.5 m floor to floor), as stone charts (flagstone, or plank floors using a
  second palette, see below). Show the construction where you can see it: joists and beams under timber floors,
  a centre column or posts, corbels, roof rafters into a hub seen from the top room, arches and lintels.
- Stairs a person can climb: a spiral (in a turret or round a centre column), stairs along the wall, or an outside stair.
  Tread rise 0.17-0.23 m, run at least 0.26 m at the walking line, clear width at least 0.9 m, headroom at least 2.1 m
  everywhere along it, which means a real HOLE in each floor above the stair (stairwell). Guard rails (about 1.0 m) at
  stairwell holes, balconies and roof walks.
- Every floor is a room with a purpose and furnished to suit this tower (examples: potion kitchen with hearth and
  cauldron, library with shelves and a reading desk, bedchamber, scrying room, workshop/forge, herb-drying loft,
  star room or lantern room at the top). Doors to balconies where there are balconies. Make the top reachable.
- Human scale: a person is 2 m, doors at least 1.0 m wide inside / 1.4 m front, 2.2 m+ tall.
- Ground floor at about y = 0.0-0.6 (a few steps up to the door is fine). Everything a person walks on (paths, steps,
  floors, stair treads, landings, balconies, roof walks) and every wall/rail that should stop them MUST be in the stone
  charts, because the viewer's walk mode collides only against the game stone model. Furniture and magic are dressing.

## The magic (must have, lots, inside and out)
Floating rune stones (slowly orbiting or bobbing, carved runes glowing), purple foxglove glowing (in pots, window boxes,
growing up the walls and round the door, spikes of bell flowers with violet glow), drifting wisps/fireflies, glowing
crystals, floating books and candles in the library, a bubbling cauldron with glow, sigils/rune circles glowing on floors,
a turning armillary or orrery, star maps, hanging herbs and bottles that glow, a familiar's perch, moon or star motifs.
Make each tower's magic its own (frost wizard, sun wizard, storm wizard, rose witch, moon witch, bog witch), but every
tower gets some floating rune stones and some glowing purple foxglove because Chris named them. Use
`KIT.movingPart(...)` for things that turn or float (see BRIEF.md). Rooms must be lit: glowing things, candles
(candle groups count toward the 4), up to 6 LOOK.lights placed inside rooms where they help most.

## Walk-mode data (new, required): `LOOK.walk` in `altars/<key>.js`
```
walk: {
  start: [x, y, z, yaw],               // where you stand on arrival: outside on the path, facing the door (yaw 0 = looking toward -z)
  floors: [                            // one per level, bottom to top, for the viewer's "jump to floor" buttons
    { name: 'Potion kitchen', at: [x, y, z, yaw] },   // y = the floor's walking height; a clear spot inside that room
    ...
  ],
  solid: [ [x0,y0,z0, x1,y1,z1], ... ] // optional: boxes the walker bumps into for big dressing (tables, cauldron, bed)
}
```
yaw is in radians around +y, the walker looks along (-sin(yaw), 0, -cos(yaw)). Check every `at` point: it must be on a
floor (not in a wall, not over the stairwell hole) with 2.1 m headroom.

## Budgets for pass 2 (these replace the pass-1 numbers)
- Game stone model: up to about 45,000 triangles (walls, floors, stairs are now real). Detailed model >= 1,000,000.
- Atlas still 2048 x 2048. Share texels hard: one stair tread chart reused with `inst` for every tread, one floor chart
  per kind, one wall storey reused, inside faces can use coarser texels than the outside.
- Palettes: `pal: 1` (second entry of LOOK.pals) is a good way to make timber (floors, beams, joists, stair treads,
  shutters) or plaster from the same carving tools; up to 12 palettes are supported.
- Dressing under about 350,000 triangles. Footprint and height as in towers.json (you may grow it a little if a
  stair turret or balcony needs it; keep inside foot + 4 m).

## Proof pictures (look at every one with Read; shrink big ones)
`tools/render.py` now has `--target x,y,z`, `--view az,el,dist` around that target, `--fov deg` and `--cut z` (hides all
with world z > z, so `--cut 0` with the camera at +z shows the building cut in half like an architect's section).
Final pictures into `/mnt/project-files/epic-towers/shots2/` (make the folder), full bake, ID like T03:
- `<ID>-<key>-night-far.png` 1400x1050, `<ID>-<key>-day.png` 1400x1050 (--day), `<ID>-<key>-tall.png` 1050x1400,
  `<ID>-<key>-door.png` 1400x1050 (a few metres in front of the door, looking through it into the lit room),
- `<ID>-<key>-section.png` 1050x1400 (--cut through the middle, whole height, every floor, room and stair visible),
- `<ID>-<key>-room-1.png`, `-room-2.png`, `-room-3.png`... one per floor, 1400x1050, camera INSIDE the room at standing
  eye height (about floor + 1.7 m, small dist like 0.3-2 m, fov 70-80) looking at the best wall: no --cut, so it's what
  you see standing there. Check the windows are real holes you can see out of.
- `<ID>-<key>-stair.png` 1050x1400, inside, looking up the stair.

## Self-check before you report (walk it in your head, then by numbers)
Write a small node script under /tmp/<key>/ that loads the packed stone mesh (`src/epic/baked/<key>.js`, the game
stone geometry) and, for the start point and each floor `at`, raycasts down to find the floor (must be within 0.6 m
of the `at` y) and up for headroom (>= 2.1 m); then walks the stair line in 0.25 m steps checking each step up is
<= 0.45 m and headroom >= 2.1 m. Report the result. Fix anything that fails.

## Time and report
Aim for about two hours. A finished, walkable, magical tower beats an unfinished perfect one: get the shell, floors,
stairs and openings walkable first (quick bakes), then rooms, then magic, then the full bake and pictures.
Report (plain text, short): name, the rooms floor by floor (one line each), the stair, the magic (3-4 lines), triangle
counts (stone, dressing, detailed), mm per texel, footprint and height, LOOK.walk floor list, the self-check result,
the picture paths, and anything unfinished.
