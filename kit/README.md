# The Ruin Kit — castle pieces that snap together

Digital Legos for building ruined castles, keeps and towns. Every piece is modelled at real size on a
1 m grid, with standard heights, so pieces join without gaps. Every piece uses the same small texture
pack, so 20 towers cost hardly more storage than one.

**For a new conversation:** start with `docs/INSTRUCTIONS_FOR_A_NEW_CONVERSATION.md`, then `docs/WHAT_TO_MODEL.md`.

**Viewer:** `viewer/index.html` (orbit the castle, look at each piece on its own, or walk through at 2 m tall).
It opens on **The Colossus Wood**: the whole map at its real place on the Aethermoor continent (see below).
**The Map** (one land joining every scene, with the ten epic altars along its road) is the next button.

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

## The altars (Eleven Altars' altars, grown to the size of this world)

`src/altars.js` and `src/altarbits.js`. Same family as the altars in Eleven Altars, bigger. Their shared bones come from
Chris's art (copies in `references/Altars-from-Eleven-Altars/`: the wayside star stone and the observatory's great
star floor):

- a ten-sided stone dais you can walk up from any side (0.25 m steps)
- a darker ten-pointed star set into its floor, edged in gold, with a gold rim and faint blue rings
- a central altar with a gold band, a moon phase on each of its ten faces, and a small gold star on top
- a scrying basin of glowing water, candles, and iron lamps

| Piece | What it is | Size | Triangles near / far |
|---|---|---|---|
| `altar_great` | A town's great altar. Two pillars 26 m tall, banded with moons, joined by a pointed arch with a gold star medallion at its peak, 49 m up. Red and gold threads with bells strung between the pillars, ten lamps, about 80 candles. | dais 39 m across | 27,496 / 6,408 |
| `altar_dome` | The other town's altar, after "the greatest". Ten ribs in five stone colours rise from the star floor to an open crown ring 31 m up, which has ten gold spikes. A ring beam banded with moons runs round at 16 m, gold stars run up the ribs' inner faces, and a great lantern hangs on chains over the altar. | dais 41 m across, 35 m tall | 34,447 / 11,133 |
| `altar_grove` | An old great altar swallowed by a giant oak (1.25 times the giant oak's size, 63 m tall). Its trunk grows through the back of the dais and eleven roots run over the steps and across the star floor. One pillar is broken high, one low, and its drums lie fallen. There is rubble, ivy, and old candle stubs, a few still lit. | dais 28 m across | 58,313 / 14,622 |
| `altar_blight` | The same old altar where the corruption is deepest. A corrupted weeping giant grows through it with magenta veins along its roots. Crystal breaks up through the floor and steps, glowing cracks run out from the crystal and along the star, blossom lies on the floor, there are glowing mushrooms, and every candle burns purple. | dais 28 m across | 75,975 / 17,712 |

**The crown altar on the Colossus** (built into `blight_colossus`) replaces the plain landing at the top of the stair
vine. It's a ten-sided floor of dark wood 17 m across, grown out of the trunk where the great limbs part, 80 m up:

- a star of magenta light set into a dark floor
- the altar block of dark wood with a crystal slab, under a double-pointed crystal heart that floats 3.6 m above it, held by five glowing tendrils
- purple-flamed candles
- crystal standing round the open edge and hanging beneath it like corbels, with four great roots of the trunk holding it up
- a vine rail along the open edge

The Colossus is now 131,516 triangles near and 37,116 far.

**The Altars scene** (mode *Altars*, which the viewer now opens on): the four altars on a meadow, the town altars in
front and the forest altars behind, with a few giants round them. The ground darkens round the corrupted one.
Views: great altar, domed altar, under the dome, grove altar, corrupted altar.

Game files: `models/pieces/altar_great.glb` 2.1 MB (far 0.4 MB), `altar_dome.glb` 2.7 MB (far 0.8 MB),
`altar_grove.glb` 2.3 MB (far 0.7 MB), `altar_blight.glb` 3.4 MB (far 0.9 MB); the scene `models/RuinKit_Altars_demo.glb`
18.5 MB. Drawing the Altars scene (1280 × 800, per frame, shadows included) costs 128–135 draws and 0.19–0.53 million
triangles; standing on the crown altar on the Colossus costs 106 draws and 2.88 million.

Walk test (`tools/walktest_altars.py`; a 2 m person walks in from 28 m in front of each altar):

| Altar | Heights walked up (m) | Stopped by the central altar at (m from its middle) | Walked round to its side |
|---|---|---|---|
| Great | 0 → 0.25 → 0.5 → 0.75 → 1.02 (floor) | 3.31 | yes, floor 1.02 m |
| Domed | 0 → 0.25 → 0.5 → 0.75 → 1.02 (floor) | 3.05 | yes, floor 1.02 m |
| Grove | 0 → 0.25 → 0.5 → 0.77 (floor), over a root at 1.36 | 2.68 | yes |
| Corrupted | 0 → 0.25 → 0.5 → 0.77 (floor) | 2.68 | yes |

The Colossus climb test now goes on from the top of the stair onto the crown altar's floor (80.0 m above the valley
floor). Walking at the altar stops you 2.7 m from its middle, and walking at the open edge stops you at 7.7 m, at the
rail (the floor reaches 8.5 m to its corners). All 320 steps were walked with feet exactly on each step.

## The Colossus (one tree on a crystal mountain)

`blight_colossus` (in `src/blight.js`): one corrupted giant about two and a half times the Heart, standing on a mountain
of magenta crystal that has burst up out of the ground. **216 m tall; the crown is about 260 m across; the crystal
reaches about 70 m out from the middle.** The crystal is built at its true size: a plateau of ten great shafts (5–8.5 m
thick) under the tree at 44 m, a ring of thirty shafts thrusting up and out (the longest over 80 m), forty-four shards
breaking the ground round them, and a black heaved-up mound beneath. Sixteen roots, 8 to 12 m thick where they leave the trunk, pour from the foot
of the trunk off the plateau and sprawl into the ground like roots over a boulder, each with a glowing vein along it.
The tree on top is the Heart's kind of tree grown three times over (so its blossom is three times size too; nobody sees
it up close at 150 m up). Near version 95,910 triangles, far version 20,409.

**The Colossus scene** (`src/colossus.js`; the viewer now opens on it): a 560 m corrupted valley with the Colossus in
the middle. Round it at 130 m and beyond stand ordinary corrupted giants (blossom giants, weeping giants, mushrooms,
black snags, dead oaks: 40 to 50 m tall, small beside it), 34 fields of crystal shards, 150 dead trees, 20 veins of
light running out from the crystal mountain, motes of light and a path in from the south. Giants switch to their far
versions beyond 260 m here, so the Colossus is drawn whole from anywhere in its valley.

| Measured (viewer, 1280 × 800, per frame, shadows included) | Draws | Triangles drawn |
|---|---|---|
| ¾ view | 87 | 1.06 million |
| From the path | 111 | 1.72 million |
| At the foot of the crystal | 111 | 2.56 million |
| The vines | 111 | 2.26 million |
| Walking, at the foot of the stair vine | 111 | 2.66 million |
| Walking, on the top landing (80 m up) | 100 | 2.97 million |

Game files (with the vines and the crown altar): `models/pieces/blight_colossus.glb` 5.2 MB (far version 1.6 MB); the valley `models/RuinKit_Colossus_demo.glb` 18.0 MB.

Walk test (`tools/walktest_colossus.py`): feet within 0.06 m of the path over 215 m; walking straight at the trunk
from the end of the path, the crystal and roots stop you 57 m from it.

### The stair vine and the vines all round it

**The stair vine** is the Colossus's way up. One great vine (2.4 m thick) leaves the ground at the end of the path,
74 m out from the middle, winds round the crystal mountain onto the plateau at 44 m, then goes once round the trunk to a
wide landing where the great limbs part, **80 m up**. Its top is grown into **320 dark-wood steps**, each 2.8 m wide,
0.25 m higher than the last and 0.6 m on from it (an easy climb for a 2 m person). A thin vine runs along the outer side
as a handrail, tied down by vine posts every few metres, and a small glowing spot sits on the outer edge of every fourth
step. Where the vine runs high over the mountain, aerial roots hang from it to the ground. Crystal that was in its way
was left out, and the walking shape has head-room cleared over every step; an unseen edge on each side stops you
walking off. **Thirty more vines** (0.6 to 1.7 m thick) climb from the ground all round, over the crystal and roots and
up round the trunk to between 46 and 116 m, hung with glowing blossom.

The Colossus with its vines: near version 119,653 triangles, far version 33,919. The tree was turned so the stair's
foot faces the path. Walk chips: *Stair vine* (its foot) and *Top of the stair*; view chip: *The vines*.

Climb test (`tools/walktest_colossus.py`, after the path): walked step by step from the foot to the top, 320 steps;
reached the plateau at 44.0 m above the valley floor and the landing at **80.0 m**; feet never more than 0.25 m (one
step) off the step being walked to.

## The corrupted giants and the Corrupted Old Growth (forest map)

Giant versions of what grows where the corruption is deepest in his games (Eleven Altars and Altars of Thariea, whose
`curseAt` look is near-black ground, magenta veins of light (1.0, 0.12, 0.9) and purple plants). Built in
`src/blight.js`, each with a near and a far version; the corruption keeps its own colours in every colour preset.

| Piece | What it is | Size | Triangles near / far |
|---|---|---|---|
| `blight_giant` | Corrupted blossom giant: black twisted limbs, a domed crown of glowing purple-pink blossom, magenta veins up the trunk | 44 m tall, 46 m across | 50,396 / 10,013 |
| `blight_weeping` | Weeping version: limbs arch and bow, strands of blossom hang from every end | 41 m tall, 52 m across | 51,450 / 10,173 |
| `blight_heart` | The Heart: the biggest corrupted giant, crystals breaking out round its foot (the map uses it at 1.5 times: 79 m) | 53 m | 74,326 / 16,059 |
| `blight_snag` | Corrupted dead giant: black, split, glowing cracks, crystals at its foot | 42 m | 10,281 / 1,190 |
| `giant_mushroom` | Pale stalk with a skirt, purple cap with glowing cyan spots, violet glowing gills underneath (radial ridges, dark by the stalk, bright at the rim) | 31 m tall, cap 26 m across | 4,260 / 504 |
| `giant_mushroom_cluster` | Three mushrooms of 18, 11 and 7 m leaning apart, crystals beside them | 23 m | 12,996 / 1,584 |
| `blight_crystals` | Magenta crystal spires breaking out of the ground | 21 m | 756 / 216 |

New texture: **blossom cards** (`textures_master/blossom_cards.png`, game copy 512 px): two round sprays of five-petal
blossom (pink, violet) and one long weeping cascade; the blossom glows from its own colours. New materials `blossom`,
`blossomCore`, `glowBlight`, `gills`, `crystal`, `shroomCap`, `flesh` have fixed colours, like the banner.

**The Corrupted Old Growth** (`src/blightwood.js`): 420 m, the corruption deepest at
the Heart in the middle and fading out toward the edges. At the edges the old growth is still itself (redwoods, oaks,
dead giants); going in come blackened snags with glowing cracks, then the glowing blossom giants, weeping giants,
giant mushrooms and crystals. 16 veins of light spread out from the Heart across the ground and branch (80 strands in all); 1,165 motes
of light drift, thickest near the Heart; the ground goes near-black toward the middle; an old path, half swallowed,
leads in from the south. 136 giants and 260 smaller trees (living near the edges, dead going in, none near the Heart).

| Measured (viewer, 1280 × 800, per frame, shadows included) | Draws | Triangles drawn | Giants near / far |
|---|---|---|---|
| ¾ view | 99 | 1.21 million | 1 / 135 |
| On the path in | 126 | 1.52 million | 15 / 121 |
| In the deep, facing the Heart | 148 | 2.29 million | 43 / 93 |

The corrupted giants swap to their far versions at 120 m (their blossom makes them heavier than the old growth's,
which swap at 160 m). All 136 giants in full would be 2.54 million triangles on their own.

Walk test (`tools/walktest_blight.py`): feet within 0.02 m of the path from the edge (corruption 0) to under the
Heart's crown (corruption 1), passing corruption 0.11 at 160 m, 0.59 at 120 m and 0.96 at 80 m; at the Heart's foot;
under a 25 m giant mushroom's cap.

## Giant trees and the Old Growth (forest map)

Giants are kit pieces built in code (`src/giants.js`), every one taller than the great hall (17.9 m). Each has a
**near version** (full detail) and a **far version** (`_far`, about a tenth of the triangles) for use beyond 160 m,
grown from the same skeleton so nothing changes shape when they swap. Each also carries a light collision shell
(trunk, roots and hollow walls below about 10 m); its flared foot can't be climbed.

| Piece | What it is | Size | Triangles near / far |
|---|---|---|---|
| `giant_sequoia` | Massive cinnamon trunk bare for half its height, rounded crown of heavy limbs (the Elder is this at 1.35 times: 111 m) | 82 m tall, trunk 8.6 m across above the flare | 15,868 / 1,652 |
| `giant_redwood` | Tall fluted trunk, narrow crown of drooping branches and flat needle sprays, broken stubs below | 74 m | 19,920 / 2,692 |
| `giant_redwood_twin` | Redwood whose top split into two leaders | 62 m | 19,766 / 2,944 |
| `giant_oak` | Domed broadleaf giant, buttress roots, five great limbs | 45 m tall, 42 m across | 41,621 / 8,795 |
| `giant_oak_wide` | Vast ancient spreading oak, limbs out near level from a low fork | 50 m tall, 75 m across | 43,504 / 9,741 |
| `giant_dead_oak` | Bleached, gnarled, limbs snapped, leader broken off | 45 m | 8,754 / 1,262 |
| `giant_snag` | Dead redwood with a split top and a **walk-in fire hollow** (doorway 1.6 × 2.9 m, room 4.6 m across) | 48 m | 3,830 / 666 |
| `giant_stump` | **Walk-in hollow stump**, open to the sky (doorway 1.5 × 2.5 m, inside 6.3 m across) | 8 m tall, 12 m across | 3,358 / 328 |
| `giant_fallen` | Fallen giant lying along x with its root plate torn up at the −x end | 46 m long, 4.4 m thick, roots 11 m high | 3,760 / 376 |

New shared textures (`textures_master/` 1024 px, game pack 512 px): **bark** (deep furrows between corky ridges,
lichen; each kind tints it: redwood red-brown, sequoia cinnamon, oak grey-brown, dead wood bleached) and **leaf cards**
(two broadleaf sprays, two flat needle fronds). New materials `bark`, `leaves`, `canopy` have a grade in every preset.

**The Old Growth** (`src/forest.js`): 420 m of forest floor, an old flagstone path from
the south winding to a clearing where the Elder stands beside the hollow stump. 104 giants (32 redwoods, 23 twin-tops,
2 sequoias, 7 domed oaks, 3 spreading oaks, 9 dead oaks, 22 snags, 5 fallen, the stump) and 300 ordinary trees
growing under them as saplings, plus a ruined cottage by the path.

| Measured (viewer, 1280 × 800, per frame, shadows included) | Draws | Triangles drawn | Giants near / far |
|---|---|---|---|
| ¾ view | 90 | 0.93 million | 2 / 102 |
| On the path | 112 | 1.47 million | 24 / 80 |
| By the snag | 109 | 1.80 million | 37 / 67 |
| Clearing | 109 | 2.05 million | 47 / 57 |

If every giant were drawn in full they would be 1.73 million triangles on their own; from the ¾ view the near/far
switch draws them with 0.31 million. Game file `models/RuinKit_OldGrowth_demo.glb` (9.3 MB, textures included) is the
forest as seen from the clearing; `models/old_growth_layout.json` lists every piece with its far version for a game
to switch itself.

Walk test (`tools/walktest_forest.py`): feet stay within 0.12 m of the path over 76 m of it; in through the snag's
doorway to the middle of its hollow and out; in through the stump's doorway and out; walking at either from the
back is stopped by the wall (5.0 m and 7.8 m from the centre). The walker can't climb the giants' flared feet; every
other walk test gives the same numbers as before.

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

## The Colossus Wood (the whole map, on the Aethermoor continent)

The kit set down at a real place on the Aethermoor map: **spot B, atlas pixel 1092, 942**, in the western forest
between Northwood and Dawnroost (no game has claimed this land). The ground is the map's own. `tools/make_cwood.py`
lifts its heights, river and forest out of the map's height and ground pictures at true scale (the map's pixels are
40 m apart; heights are smoothed between them and read every 10 m). Over the 2.4 × 1.8 km you can walk, the land
rises from the river, 138 m above the sea, to a hill 351 m high in the north.

| What | Where (x east, z south, from the middle) | Size |
|---|---|---|
| The Colossus, with its stair vine and crown altar | 100, −120, in a clearing 410 m across | 216 m tall |
| Corrupted Old Growth, a hexagon round it | out to 400 m from the Colossus, the edge ragged | about 280 giants: blossom, weeping and dead giants, mushrooms, crystal |
| Old Growth, a hexagon round that | out to 760 m | 640 giants: redwoods, sequoias, oaks, snags, stumps, fallen giants |
| Ordinary forest, past that and on past the map's edge | everywhere else the map has forest | 9,000 pines, oaks and dead trees, about 70 lone giants |
| West town: the Fallen Crown, on the slope above the river | −930, −430, its gate facing east | 148 m across |
| The great altar, beside the west road outside its gate | −745, −492 | 39 m across, 49 m tall |
| East town: the castle and the walled village, on the broad bench | 905, −20 and 905, 135, gates facing west | 80 m and 104 m |
| The domed altar, between them | 815, 60 | 41 m across |
| The grove altar, in the Old Growth | 600, −470 | |
| The corrupted altar, in the Corrupted Old Growth | −150, 70 | |
| The river, from the map: down the west and along the south | its water falls 32 m from east to west | 34 m wide |
| The west road (gate to the foot of the stair vine) | | 1,029 m, 4.4 m wide |
| The east road (castle gate to the foot of the stair vine) | | 808 m |
| A path from the east road down to the river | | 3 m wide |

The ten epic altars are out in the land, each on its own stone pad, each opened as you come near:

| # | Altar | Where |
|---|---|---|
| 1 | The Lovers' Bower | on the north bank of the river, in a meadow, at the end of the river path |
| 2 | Moonmere Mirror | beside the river where it widens, in the west |
| 3 | Bell of Vows | beside the east road, outside the town |
| 4 | Hourglass Reliquary | among the dead giants in the north-west of the Old Growth |
| 5 | Sun Shrine of the Mesas | on the high hill to the north, the highest ground of the map |
| 6 | Reaping Hearth | over the river, at the edge of the farmland to the south |
| 7 | Frostcrown Oracle | on the cold hill in the north-west |
| 8 | Wrecklight Shrine | on the bank where the river bends |
| 9 | Midnight Rookery | in the corrupted wood north of the Colossus |
| 10 | Drowned Lamp of the Fen | in the river's shallows in the east, half drowned |

**Getting about:** tap Colossus Wood to see the whole map (views: Whole map, From above, the Colossus, the Fallen Crown,
the castle town, the river). Tap Walk to walk at 2 m tall: the buttons put you at the foot of the Colossus, on its
stair vine, on its crown altar, on either road, at either town gate, at any altar or by the river. Tap **Fly** to fly
anywhere: you go where you look (look up and go forward to climb), at 14 m a second, or 70 m a second running (Shift
on a keyboard); Space rises and C sinks. You can't fly below the ground, and the map holds you 250 m past its edge.

**Walk test** (`tools/walktest_cwood.py`; a 2 m person, running):

| Walk | Result |
|---|---|
| The west road, the Fallen Crown's gate to the Colossus | 1,029 m, every one of its 177 points reached; from 74.9 m to 108.1 m up |
| The east road, the castle gate to the Colossus | 808 m, all 139 points reached; feet within 0.08 m of the ground all the way |
| The stair vine to the crown altar | all 320 steps, feet within 0.01 m of each step; on the crown floor, 80 m above the clearing |
| Up to the Sun Shrine (it opened as I came near) | stopped 2.5 m from its middle, standing on its pad |
| Flying 10 s looking up | climbed 67 m and went 123 m along |
| Flying 10 s running | 700 m |
| Diving at the ground | stopped 0.2 m above it; walking again, back on the ground |

**What the laptop draws** (1280 × 800, per frame, shadows included): 4.6 million triangles and 378 draws for the
whole map; 4.5 to 7.4 million walking (the most in the corrupted wood). To keep it that light:

- Giants and trees farther than 220 m are drawn as light copies. The ordinary trees got light copies of their own (`tree_oak_far` is 68 triangles, `tree_pine_far` 32, `tree_dead_far` 40).
- Only things near you cast shadows.
- The walking shapes of the forest are built in 160 m squares as you come near.

The map is built the first time you open it (about 0.7 s).

**Files:** `src/cwood.js` (the map: ground, river, roads, the hexagons, towns, altars, what stands where),
`src/cwood_data.js` (the map's heights, ground kinds and river line), `tools/make_cwood.py` (makes that from the
Aethermoor map; `tools/aethermoor_B.npz` keeps the window of the map it needs), `tools/cwood_layout.mjs` →
`models/colossus_wood_layout.json` (every piece, town, altar, road and the river, with heights).

## The Map

One walkable land built from the scenes above. The Colossus stands in the north, with the Fallen Crown and the Wilds
to the west, the Corrupted Old Growth and the Old Growth to the east, and the castle and the walled village by the
road through the middle. Groves of oak, pine and dead trees and roadside ruins fill the land between, and a ring of
mountains closes it in. One road and a lane into each place join it all, and the ten epic altars
(`epic-altars/`) stand along the road on stone pads.

- **Using it:** tap The Map, then Walk, then a place or an altar's name to stand there. Each altar loads as you come
  within about 180 m (three at a time) and is put away again behind you.
- **Phone load:** about 2.5 to 3.3 million triangles drawn at once. The viewer file is 23.7 MB.
- **Code:** `src/world.js` (layout, ground between the places, roads, altar spots, groves); `src/walk.js` walks
  across all the places at once; `tools/pack_epic.py` packs `props/epic/*.glb` into the viewer.
- **Pictures:** `screenshots/map/` (three views of the map, the crossroads, every altar on its pad, two phone views).

## Files

| Folder | What is in it |
|---|---|
| `models/pieces/` | One game-ready `.glb` per piece. Materials point at `../textures/` (shared, not copied into each file) |
| `models/textures/` | The game texture pack (Thariea Dusk): 512 px colour + normal maps, ivy and banner cut-outs |
| `models/presets/` | One texture folder per colour preset, plus the lighting numbers for each |
| `models/RuinKit_AllPieces.glb` | Every piece in a row, textures included (one file to drop into Blender) |
| `models/RuinKit_Castle_demo.glb` | The assembled castle, textures included, pieces stored once and placed as copies: **2.6 MB** |
| `models/RuinKit_Wilds_demo.glb` | The Wilds: 320 m of rolling hills, a 224 m wall that follows them with three towers and two breaches, 190 trees, the farmstead and the witch's hut: **4.3 MB** |
| `models/RuinKit_Colossus_demo.glb` | The Colossus in its valley. Every piece, the path and the ground veins in `models/colossus_layout.json` |
| `models/RuinKit_Altars_demo.glb` | The four altars on their meadow. Where everything stands, plus the crown altar's place on the Colossus, is in `models/altars_layout.json` |
| `models/RuinKit_CorruptedOldGrowth_demo.glb` | The Corrupted Old Growth seen from the Heart (near giants in full, far ones light). Every piece, the path and the ground veins in `models/corrupted_old_growth_layout.json` |
| `models/RuinKit_OldGrowth_demo.glb` | The Old Growth forest seen from its clearing (giants near it in full, far ones light): **9.3 MB**. Every piece and the path in `models/old_growth_layout.json` |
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
python3 tools/pack_epic.py       # the ten epic altars (props/epic/) into the viewer
python3 tools/make_cwood.py      # the Colossus Wood's ground from the Aethermoor map (or from tools/aethermoor_B.npz)
python3 tools/build.py           # viewer -> out/index.html
node tools/cwood_layout.mjs      # models/colossus_wood_layout.json
python3 tools/walktest_cwood.py  # walk test: both roads, the stair vine, an epic altar, flying
python3 tools/walktest.py        # walk test: road, gate, tower stair, wall walk
python3 tools/walktest_village.py  # walk test: lane, into a cottage and a round hut, up a wall stair, along the wall walk
python3 tools/walktest_wilds.py    # walk test: farm cottage, witch's hut steps, hill tower stair, wall walk over the hills
python3 tools/walktest_ruins.py    # walk test: the Fallen Crown, road to gate, both terrace stairs, into the great hall
python3 tools/walktest_forest.py   # walk test: the Old Growth path, into the snag and the stump, walls from behind
python3 tools/make_giant_textures.py  # bark and leaf-card textures for the giants
python3 tools/make_blight_textures.py # blossom cards for the corrupted giants
python3 tools/walktest_blight.py   # walk test: the Corrupted Old Growth, edge to the Heart
python3 tools/walktest_colossus.py # walk test: the path to the Colossus, up the stair vine, onto the crown altar
python3 tools/walktest_altars.py   # walk test: onto each of the four altars
python3 tools/export.py          # piece .glb files, castle and village files, a texture folder per colour preset
python3 tools/presetsheet.py     # renders every preset side by side
```
