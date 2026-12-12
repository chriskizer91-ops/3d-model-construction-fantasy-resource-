# Six epic wizard and witch towers

Six walk-in towers for Thariea, three wizard and three witch, built the same way as the ten epic altars: a very
detailed carved model baked onto a light game model with one 2048 px texture atlas, plus props and magic. Each one is a
real building: hollow stone walls, real door and window openings, a floor per storey with joists and beams, stairs a
2 m person can climb, a furnished room on every floor, floating rune stones and glowing purple foxglove throughout.

| # | Tower | Kind | Rooms, bottom to top | File |
|---|---|---|---|---|
| T01 | Rosewild Tower | Witch | potion kitchen, herb room and glass greenhouse, library, star room and bedchamber | `glb/rosewild.glb` |
| T02 | The Star-Reader's Spire | Wizard | frost kitchen, library, bedchamber, scrying room, observatory and balcony | `glb/starspire.glb` |
| T03 | The Moonmere Tower | Witch | potion kitchen, library, bedchamber, moon terrace on the roof | `glb/moonmere.glb` |
| T04 | The Sunforge Spire | Wizard | forge hall, library, bedchamber, star room, roof under the great fire | `glb/sunforge.glb` |
| T05 | The Stormwall Beacon | Wizard | keeper's cottage, brine kitchen, library, bedchamber, storm-scrying room, orrery workshop, lantern room | `glb/stormbeacon.glb` |
| T06 | The Hag's Tower of Bogmire | Witch | potion kitchen, library, bedchamber, scrying room, herb garret | `glb/bogmire.glb` |

Same scale as the Ruin Kit: 1 unit is 1 metre, y is up, ground at y = 0, the front door faces +z. Footprints are
8 to 14 m across and heights 21 to 31 m.

## Look at them

Open `epic-towers.html` (one file, 13.8 MB) in Chrome on a phone or computer. Pick a tower, tap **Walk in** to walk
through the front door and up the stairs (joystick bottom-left, drag to look, chips at the top jump to each floor), and
tap **Cut** to slice the tower in half and see every floor at once.

## Folders

| Folder | What is in it |
|---|---|
| `glb/` | One full-size GLB per tower (stone with baked textures, all props, glowing parts, lights) |
| `pictures/` | Per tower: night far, day, tall, door, section (cut in half), every room, and the stair. `all-six-*.jpg` are overview sheets |
| `plan/` | `towers.json` (the six ideas) and the two builder briefs (`BRIEF.md` outside, `BRIEF2.md` walk-in rebuild) |
| `prompts/` | The picture prompts page for making reference pictures in ChatGPT |
| `source/` | `bake/` and `altars/` build each tower, `baked/` is the packed game stone, `towerviewer/` is the viewer with walk mode and cut, `render.py` makes the proof pictures |

## Rebuilding

Like the altars, the tower code runs inside the Eleven Altars game (folder `game/src/epic/`). Copy `source/bake`,
`source/altars` and `source/baked` into it, `source/towerviewer` as `game/src/epic/towerviewer`, and `render.py` into
`game/src/epic/tools/`, then follow `../epic-altars/source/GUIDE.md`. Walk-mode data for each tower is `LOOK.walk` in
`source/altars/<key>.js` (start point, one spot per floor, solid boxes for big furniture).
