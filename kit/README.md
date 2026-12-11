# The Ruin Kit — castle pieces that snap together

Digital Legos for building ruined castles, keeps and towns. Every piece is modelled at real size on a
1 m grid, with standard heights, so pieces join without gaps. Every piece uses the same small texture
pack, so 20 towers cost hardly more storage than one.

**For a new conversation:** start with `docs/INSTRUCTIONS_FOR_A_NEW_CONVERSATION.md`, then `docs/WHAT_TO_MODEL.md`.

**Viewer:** `viewer/index.html` (orbit the castle, look at each piece on its own, or walk through at 2 m tall).

## The pieces

| Piece | Triangles | File (KB) | What it is |
|---|---:|---:|---|
| `wall_4m` | 86 | 12.5 | Straight curtain wall, 4 m long, 2.4 m thick, wall walk at 9 m, crenellated parapet |
| `wall_8m` | 136 | 16.1 | Same, 8 m long |
| `wall_broken_8m` | 568 | 52.3 | 8 m wall with a breach down to about 2 m, rubble piled both sides |
| `wall_16m` | 648 | 50.1 | Long run: buttresses outside every 8 m, a 36-step stone stair up the inside to the wall walk |
| `wall_24m` | 1,108 | 79.2 | Long run: buttresses, inside stair, a small arched side door (postern) right through the wall |
| `wall_32m` | 1,328 | 94.5 | Long run: buttresses, inside stair, side door |
| `wall_ruin_24m` | 1,280 | 106.6 | Long run with two breaches, rubble spilled both sides, battlements only where it still stands |
| `wall_end_ruin` | 322 | 32.6 | 4 m piece that ends a run without a tower: falls away course by course to a stump |
| `wall_corner` | 84 | 11.6 | Square pier that turns a wall 90° |
| `tower` | 7,204 | 466 | Round tower, 8 m across. Ground door on one side, wall-walk doors on the two sides at 9 m, spiral stair (53 steps), timber floor at 9 m, roof at 13.5 m, crenels to 17 m |
| `tower_corner` | 7,204 | 468 | Same tower with its wall-walk doors 90° apart, for corners |
| `tower_ruin` | 5,648 | 380 | Corner tower broken open on its outer side, stair gone above step 26, floor fallen in, rubble |
| `gate_block` | 2,794 | 193 | 8 m wide, 6 m deep. Pointed gate arch 4.6 m wide, vaulted passage, raised portcullis, roof walk at 9 m |
| `keep_great_hall` | 3,688 | 247 | The great hall from your inside picture: entry arch, tall windows, fireplace, dais with steps, roof trusses, roof half fallen in |
| `hut_round` | 1,520 | 96.5 | Round stone hut, thatched cone roof (eaves 2.3 m, so a 2 m person passes under), open door, hearth, rafters, lit window |
| `hut_long` | 704 | 60.5 | Stone cottage 8 × 5 m: thatched gable roof, chimney, open door, hearth, table, lit windows |
| `hut_ruin` | 1,080 | 94.1 | The cottage roofless and broken down, fallen roof beams, rubble, ivy |
| `hut_farm` | 8,044 | 653 | The lonely farmer's homestead: plank cottage on a stone footing, thatch, chimney, porch, woodshed with stacked logs, well, haystack, split-rail fence round a garden of crops, scarecrow |
| `hut_witch` | 4,350 | 369 | The witch's hut: crooked leaning plank walls on a stone plinth (three steps up), a tall bent roof shaped like a witch's hat with a crimson band and gold buckle, crooked chimney, violet windows, shelves of glowing bottles, broom, a cauldron of green brew, lanterns on crooked posts, a ring of glowing mushrooms, hanging charms |
| `tree_oak` / `tree_pine` / `tree_dead` | 616 / 124 / 630 | 57 / 12 / 57 | Woods. Leafy trees take each colour preset's blossom colour |
| `wall_slope_16m_up2m`, `wall_slope_16m_up4m` | 310 / 470 | 28 / 39 | Wall that climbs 2 or 4 m over 16 m; the wall walk climbs in steps a person can walk (about 0.25 m each); turn it round to go downhill |
| `wall_joint_pier` | small | 9 | Round pier that joins two wall stretches at any angle |
| `tower_footing` | small | 10 | Stone footing that goes 4 m down under a tower standing on uneven ground |
| `prop_banner` | 176 | 15.7 | Hanging banner on a gold pole |

Shared textures (`models/textures/`): **1.1 MB** for the whole kit (thatch added).

## Walls that follow the ground (build on site)

`wallRun(points, { ground })` in `src/pieces.js` builds a wall along any line of points on the land:
`[{ x, z, y, tower }]` (y = ground height). Each stretch climbs or drops with the ground; the wall walk climbs in
walkable steps, the battlements step with it, the footing goes 2.2 m below the lowest ground under it so uneven ground
never shows a gap, and round piers fill each joint. Points marked `tower` leave room for a tower (place `tower` plus
`tower_footing` there). `ruins: [i]` breaks stretch i open. Your games are three.js like the viewer, so they can call it
directly. The Wilds scene's 224 m wall is built this way; its points are in `models/wilds_layout.json`.

## The Fallen Crown (demo map)

A ruined hill-city made only from kit pieces, his three lanterns and `wallRun`; the viewer opens on it.

- **Three rings of wall.** The outer town wall (74 m across from the middle, 32 stretches, the gatehouse on the south,
  three towers, one fallen, six stretches broken open). Inside it two terrace walls, each holding up a level 9 m above
  the one below: the top of each wall is the next street up. You climb from level to level by a tower's spiral stair:
  in at the bottom door, 37 steps, out at the top door onto the wall top, then step onto the street above.
  Terrace walls run 6.5 m straight out of each tower before they turn, so the tower's top doors open square onto them.
- **The lower town** (level 0): a ring street and the main street from the gate; 36 houses, most of them ruins.
- **The middle terrace** (9 m): a ring street, 12 houses, wild oaks, and **the Lantern Tree**: the dead tree at 5.5
  times size (56 m tall) hung with 29 of his lanterns (Faire, Signal and Foxfire in turn), 15 of them with a real light.
  The full lanterns are drawn only within 80 m of the tree; from further away only their glow shows (one draw for all).
- **The crown** (18 m): paved, four towers with banners, the great hall.
- **Outside**: rolling hills, 230 trees, the road south, the farmstead (its Faire Lantern lit) and the witch's hut.

| Measured (viewer, 1280 × 800) | |
|---|---|
| Things placed | 321 piece copies + 29 lanterns |
| Triangles in the whole map | 727,000 (346,000 without the lanterns; the lanterns are 12,000 to 15,000 each) |
| Draws per frame (shadows and glow included) | 187 to 214 |
| Game file `models/RuinKit_FallenCrown_demo.glb` | **6.4 MB**, textures included, 346,000 triangles; the lanterns are placed from `models/fallen_crown_layout.json` (`lanterns`: kind, hang point, turn, light) using the prop files in `models/props/` |

Walk test (`tools/walktest_ruins.py`): road 0.25 m, gate 0.01, lower town 0.04, terrace stair 1.66 … 9.25 m, terrace
street 9.02 m, crown stair 1.66 … 9.25 m above its floor, crown 17.98 m, inside the great hall 18.01 m.

## Colour presets

Shape and colour are kept apart, so one set of pieces can wear any colour scheme. A preset is a short list
of numbers (`tools/presets.json`): sky colours, fog, ambient light, sun or moon colour and angle, window
glow, and a target colour for each material (stone, trim, floor, rubble, wood, beams, thatch, moss, iron,
ivy leaves, ivy flowers). The viewer regrades the shared textures on the device, so 8 presets add about
3 KB to it.

| Preset | Colours taken from |
|---|---|
| Thariea Dusk | the castle gatehouse painting (the original look) |
| Sunset Compass | the compass terrace at sunset |
| Moonlit Observatory | the flooded observatory under the stars |
| Willow Falls | the willow terrace by the waterfalls |
| Orchard Evening | the apple orchard and sundial at golden hour |
| Brass Waterworks | the brass waterworks in daylight |
| Harbor Night | the rain-wet harbor square at night |
| Starlit Meadow | the two witches in the night meadow |

**In a game:** every piece file points at `../textures/`. Each preset has its own ready-made texture folder in
`models/presets/<name>/textures/` (about 1.2 MB each). Ship the folder for the look you want, or swap it,
and the pieces do not change. `models/presets/presets_lighting.json` holds each preset's sky, fog and light
colours for the engine. `models/textures/` is the Thariea Dusk folder.

## How pieces join

- **Walls** run along +x from 0 to their length, outside face toward +z. Thickness 2.4 m, wall walk at 9.0 m.
- **Towers** are centred on their origin, radius 4 m. A wall starts 4 m from the tower centre, at a wall-walk door.
  Turn a tower in 90° steps to point its doors where the walls go.
- **Gatehouse** = `tower` at x = −8, `gate_block` at 0, `tower` at x = +8.
- **Long walls** (16, 24, 32 m) join exactly like the short ones; their stair is on the inside face and its top step lands at 9.0 m.
  `wall_end_ruin` closes a run that has no tower.
- **Keep and huts** stand anywhere; their doors face +z. Huts are free to turn to any angle.
- `models/castle_layout.json` lists the demo castle (23 copies of 7 pieces); `models/village_layout.json` the walled village (27 copies of 12 pieces). Both list every piece's snap points.

## Files

| Folder | What is in it |
|---|---|
| `models/pieces/` | One game-ready `.glb` per piece. Materials point at `../textures/` (shared, not copied into each file) |
| `models/textures/` | The game texture pack (Thariea Dusk): 512 px colour + normal maps, ivy and banner cut-outs |
| `models/presets/` | One texture folder per colour preset, plus the lighting numbers for each |
| `models/RuinKit_AllPieces.glb` | Every piece in a row, textures included (one file to drop into Blender) |
| `models/RuinKit_Castle_demo.glb` | The assembled castle, textures included, pieces stored once and placed as copies: **2.6 MB** |
| `models/RuinKit_Wilds_demo.glb` | The Wilds: 320 m of rolling hills, a 224 m wall that follows them with three towers and two breaches, 190 trees, the farmstead and the witch's hut: **4.3 MB** |
| `models/RuinKit_FallenCrown_demo.glb` | The Fallen Crown: the ruined hill-city with three wall rings, 48 houses, the Lantern Tree, 230 trees: **6.4 MB**. Layout and lantern points in `models/fallen_crown_layout.json` |
| `models/RuinKit_Village_demo.glb` | The walled village: gatehouse, 136 m of long wall, four corner towers, 12 huts: **3.0 MB** |
| `textures_master/` | **High-detail originals**: every texture at full 1024 px as lossless PNG, with 16-bit height maps, plus the full banner from your picture |
| `src/`, `tools/` | The code that builds every piece and the textures. Re-running it rebuilds everything |
| `TEXTURE_PROMPTS_v2.md` | Prompts for generating a cleaner v2 texture pack |

Size check: the single stone-by-stone gatehouse model is 28.8 MB. The whole kit castle (two gatehouse towers,
four corner towers, fifteen wall sections, gate block and keep) is 2.6 MB.

## Rebuild

```
python3 tools/make_textures.py   # masters (1024 px) + game pack (512 px)
python3 tools/pack.py            # game pack into the viewer
python3 tools/build.py           # viewer -> out/index.html
python3 tools/walktest.py        # walk test: road, gate, tower stair, wall walk
python3 tools/walktest_village.py  # walk test: lane, into a cottage and a round hut, up a wall stair, along the wall walk
python3 tools/walktest_wilds.py    # walk test: farm cottage, witch's hut steps, hill tower stair, wall walk over the hills
python3 tools/walktest_ruins.py    # walk test: the Fallen Crown, road to gate, both terrace stairs, into the great hall
python3 tools/export.py          # piece .glb files, castle and village files, a texture folder per colour preset
python3 tools/presetsheet.py     # renders every preset side by side
```
