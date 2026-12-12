# What to model next: filling a little town, a little castle and the wilds around them

Written Dec 10, 2026. A working list, not a promise: Christopher picks what gets made and in what order.

## How to read this list

Every row says how the thing should be made:

- **Kit** — built in code from the Ruin Kit's shared texture pack (`kit/`). Real size, on the 1 m grid where it joins
  other pieces, walkable at 2 m tall, cheap (a few hundred to a few thousand triangles), and it changes with the
  colour presets. Right for buildings, walls, paving, fences, anything made of stone, timber, thatch or plain iron, and
  anything that repeats a lot.
- **Prop** — sculpted at a million triangles or more and baked onto a light game model (about 5,000 to 15,000), painted
  from Christopher's own picture. Made in the Fantasy Item repo by its rules. Right for hand-made, one-of-a-kind
  objects with painted detail: lanterns, furniture you look at up close, pots, books, signs, statues.
- **Pic** — `has` means his picture already exists (the id is its catalog row in the Fantasy Item repo); `needs` means
  someone writes him a picture prompt first, and he makes the picture.

A prop is never modeled until he names it. Kit pieces can be proposed and built, then shown to him.

## Already made

| Made | Where |
|---|---|
| Broken Watchtower (stone by stone, plus 40k and 10k game versions); Castle Gatehouse (stone by stone, walkable) | this repo, `watchtower/`, `gatehouse/` |
| Kit walls: 4, 8, 16, 24, 32 m; broken 8 m; ruined 24 m; ruined end; corner; slope walls (+2 m, +4 m over 16 m); joint pier; walls that follow any ground (`wallRun`) | `kit/` |
| Kit towers: round, corner, ruined; tower footing; gate block; keep (great hall) | `kit/` |
| Kit huts: round hut, cottage, ruined cottage, farmstead, witch's hut | `kit/` |
| Kit trees: oak, pine, dead tree; banner | `kit/` |
| Giant trees (Dec 11): sequoia, redwood, twin-top redwood, domed oak, spreading oak, dead oak, snag with walk-in fire hollow, walk-in hollow stump, fallen giant; each with a far version. The Old Growth forest map | `kit/src/giants.js`, `kit/src/forest.js` |
| Corrupted giants (Dec 11): blossom giant, weeping giant, the Heart, corrupted dead giant, giant mushroom and cluster, crystal spires; each with a far version. The Corrupted Old Growth map | `kit/src/blight.js`, `kit/src/blightwood.js` |
| The Colossus (Dec 11): one corrupted tree 216 m tall on a mountain of crystal, and its valley | `kit/src/blight.js`, `kit/src/colossus.js` |
| The Colossus stair vine (Dec 11): one vine grown into 320 climbable steps up to 80 m, plus thirty vines all round | `kit/src/blight.js` |
| The altars (Dec 11): great altar and domed altar for the two towns, the grove and corrupted altars swallowed by giants, the crown altar on the Colossus | `kit/src/altars.js`, `kit/src/altarbits.js` |
| The Colossus Wood (Dec 11): the whole map at spot B of the Aethermoor map, on its real ground, with walking and flying | `kit/src/cwood.js`, `kit/tools/make_cwood.py` |
| Props: Signal, Foxfire and Faire lanterns (the Faire Lantern lights the farm cottage) | Fantasy Item repo, branch `claude/happy-brahmagupta-ro93nm` |
| Props with pictures, not yet modeled: 24 (see Props, below) | Fantasy Item repo, `collections/altar-pieces-and-places/` |
| Tents N1 to N4 and ruin buildings U1 to U5 (another conversation; the Fortune Tent is done) | Fantasy Item repo, branch `claude/ecstatic-gauss-9phwpg` |

## Tier 1 — makes the scenes we have feel lived in (do these first)

The castle, village and wilds are built but empty. These fill them fastest and cost the least.

| Thing | Method | Pic | Notes |
|---|---|---|---|
| Rocks and boulders, 5 sizes (fist to car-sized) | Kit | — | Stone texture; sink into the ground; scatter at wall bases and in the woods |
| Rock outcrop / small cliff | Kit | — | For hillsides in the wilds; walkable top |
| Bushes, ferns, tall grass tufts, wildflower patches (foxglove, lilac, wisteria) | Kit | — | Leaf cards; foliage colour follows the presets |
| Fallen log, stump (one with an axe in it) | Kit | — | |
| Field stone wall (dry-stone, knee to hip high) and its ruined version | Kit | — | Follows the ground like `wallRun`; divides fields |
| Wattle hurdle fence and picket fence (the split-rail fence exists in the farmstead; make it a piece too) | Kit | — | Fence posts every 2.4 m like the farmstead |
| Footpath and cobbled road that follow the ground (`pathRun`, like `wallRun`) | Kit | — | Flagstones and worn earth; links gate, farm, witch, town |
| Barrel, crate, sack, basket, bucket | Prop | needs | The most-used props in any town; a cluster of each |
| Cart (two-wheeled) and wheelbarrow, plus a broken cart for ruins | Kit | — | Timber and iron |
| Firewood stack, hay bale, peat stack | Kit | — | Peat fits the Peat-Cutter's Hut |
| Well for the town square (bigger than the farm's, with a little roof) | Kit | — | |
| Signpost and milestone | Kit + Prop | needs | Post is kit; the painted sign board is a prop |
| Wall torch, standing brazier | Prop | has: N2-p1 Coal Brazier | Torches need a picture; real light like the cottage lantern |
| Gravestones and a lychgate (small churchyard) | Kit | — | Gravestones can be kit (carved shapes); a carved angel would be a prop |

## Tier 2 — the little town's buildings (kit)

Each one walkable inside at 2 m tall, with a ruined version where it makes sense (roof gone, upper floor fallen in).

| Building | Notes |
|---|---|
| Two-storey townhouse, timber-framed upper floor that juts out over the street | The town's main repeating house; 2 or 3 widths so a street isn't one house copied |
| Row of three narrow houses sharing walls | Fills a street quickly |
| Inn / tavern | Big hearth, bar counter, upstairs rooms, hanging sign (sign board is a prop) |
| Smithy | Open front, forge with bellows, anvil (prop), quench trough |
| Chapel | His Bell Chapel picture (U2) is the reference; kit version with a bell cote |
| Market hall | Open arches below, a room above |
| Market stalls | Timber frame with cloth awning in the preset colours; goods on them are props |
| Watermill and wheel; windmill | Big landmarks; the wheel and sails can turn |
| Bakehouse with a domed bread oven | |
| Stable | Stalls, hay loft |
| Granary / storehouse on staddle stones | |
| Shrine at a crossroads | Small stone niche; the statue inside is a prop |
| Town gate (smaller than the castle gate) and town wall | Reuse wall pieces at lower height: needs a "town wall" height (about 5 m) as a second standard |
| Stone bridge over a stream; plank footbridge | Arch bridge follows the ground at both ends |
| Steps and retaining walls for slopes | So town streets can climb hills |

## Tier 3 — castle additions (kit)

| Piece | Notes |
|---|---|
| Gate block for the hill wall | So the long wall over the hills can be walked through; sits on uneven ground |
| Square tower and D-shaped tower | Variety; same doors at 9 m |
| Conical roof cap for towers | Slate or shingle; fits the witch-hat look |
| Free-standing stone stair up to a wall walk; wooden ladder | |
| Wooden hoarding (covered gallery hung off the top of a wall) and its burned-ruin version | |
| Drawbridge and moat / dry ditch segment | Ditch follows the ground |
| Barracks, castle kitchen, chapel inside the walls | |
| Square keep / tower house (3 floors) | Second keep choice beside the great hall |
| Dungeon entrance with grate, cellar stairs | |
| Training yard: straw targets, practice dummies, weapon rack | Targets kit; rack and dummy props |

## Tier 4 — nature and landscape (kit)

| Thing | Notes |
|---|---|
| Blossom trees (apple, cherry), willow, lilac tree | His paintings are full of them: Orchard, Willow Falls, Starlit Meadow |
| Stream and pond pieces with banks; waterfall step | Water surface plus banks that follow the ground |
| Standing stones and a stone circle | Fits the witch's woods |
| More mushrooms (glowing and plain), toadstool rings | The witch's ring is built into her hut; make them a piece |
| Ivy and wisteria clusters for walls (3D, not flat cards) | |

## Tier 5 — props for inside the buildings, by room

All of these are props from his pictures. The ones with pictures already come first.

**Has a picture (24 left to model, in the Fantasy Item repo):**
Brass Sighting Bowl, Observation Ledger (U1); Altar Candlestick, Broken Oak Pew, Wildflower Vase (U2); Cracked Slipware
Plate, Hearth Kettle, Ladderback Chair (U3); Dais Chair, Feasting Ewer, Torn Castle Banner (U4); Bog Herb Jar, Fen Witch
Ward (U5); Velvet Crescent Stool, Stall Ledger (N1); Coal Brazier, Crystal Ball, Star Cushion (N2); Painted Chest, Tent
Stove, Hanging Cradle (N3); Painted Water Jar, Brass Coffee Pot, Woven Floor Cushion (N4).

**Needs a picture:**

| Room | Props |
|---|---|
| Cottage and farm | Straw bed and box bed, trestle table and benches, stool, shelf with crocks, cooking pot on a hearth crane, butter churn, spinning wheel, loom, cradle |
| Farmyard | Beehive skeps, chicken coop, trough, scythe, pitchfork, rake, hoe, plough, milking stool, laundry line with washing |
| Inn | Bar counter barrels, tankards, jugs, plates of food, hanging inn sign, candles on tables, a stuffed trophy over the hearth |
| Smithy | Anvil, bellows, tongs and hammers rack, grindstone, horseshoes |
| Market | Produce crates (apples, cabbages), fish basket, bread on boards, bolts of cloth, pottery, scales |
| Witch's hut (more) | Herb bundles hanging from the beams, a skull candle, spell book on a stand (books K1 to K5 have prompts), mortar and pestle, jars of eyes (in his altar style) |
| Castle | Throne (his Dais Chair is close), long feasting table, tapestries, weapon rack, armour stand, training dummy, chandelier, banners (more designs) |
| Chapel | Altar, pews (the Broken Oak Pew has a picture), bell, candle stands (C1 to C6 have prompts) |
| Lighting | Wall torch in a bracket, candle lantern for tables, chandelier, street lamp post (the three lanterns can hang from it) |

## Tier 6 — ruin dressing (mostly kit)

Fallen columns and column stumps, broken statue (prop), scattered dressed stones, collapsed roof beams, a broken cart,
rubble piles in three sizes (they exist inside pieces; make them pieces of their own), burned timbers, a toppled bell,
skulls and bones in his altar style (prop).

## A suggested first batch

Small enough for one conversation, and the scenes improve the most:

1. Rocks and boulders, 5 sizes (kit)
2. Bushes, ferns, grass tufts, flower patches (kit)
3. Footpath and road that follow the ground, `pathRun` (kit)
4. Field stone wall and wattle fence (kit)
5. Cart, firewood stack, hay bale (kit)
6. Town well (kit)
7. Two-storey townhouse, with a ruined version (kit)
8. Gate block for the hill wall (kit)
9. Prompts written for him for: barrel, crate, sack, basket, wall torch, anvil, straw bed, trestle table (props, after he makes the pictures)
