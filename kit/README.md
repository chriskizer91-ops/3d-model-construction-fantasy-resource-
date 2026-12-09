# The Ruin Kit — castle pieces that snap together

Digital Legos for building ruined castles, keeps and towns. Every piece is modelled at real size on a
1 m grid, with standard heights, so pieces join without gaps. Every piece uses the same small texture
pack, so 20 towers cost hardly more storage than one.

**Viewer:** `viewer/index.html` (orbit the castle, look at each piece on its own, or walk through at 2 m tall).

## The pieces

| Piece | Triangles | File (KB) | What it is |
|---|---:|---:|---|
| `wall_4m` | 86 | 12.5 | Straight curtain wall, 4 m long, 2.4 m thick, wall walk at 9 m, crenellated parapet |
| `wall_8m` | 136 | 16.1 | Same, 8 m long |
| `wall_broken_8m` | 568 | 52.4 | 8 m wall with a breach down to about 2 m, rubble piled both sides |
| `wall_corner` | 84 | 11.6 | Square pier that turns a wall 90° |
| `tower` | 7,204 | 466 | Round tower, 8 m across. Ground door on one side, wall-walk doors on the two sides at 9 m, spiral stair (53 steps), timber floor at 9 m, roof at 13.5 m, crenels to 17 m |
| `tower_corner` | 7,204 | 468 | Same tower with its wall-walk doors 90° apart, for corners |
| `tower_ruin` | 5,648 | 380 | Corner tower broken open on its outer side, stair gone above step 26, floor fallen in, rubble |
| `gate_block` | 2,794 | 193 | 8 m wide, 6 m deep. Pointed gate arch 4.6 m wide, vaulted passage, raised portcullis, roof walk at 9 m |
| `keep_great_hall` | 3,688 | 247 | The great hall from your inside picture: entry arch, tall windows, fireplace, dais with steps, roof trusses, roof half fallen in |
| `prop_banner` | 176 | 15.7 | Hanging banner on a gold pole |

Shared textures (`models/textures/`): **959 KB** for the whole kit.

## How pieces join

- **Walls** run along +x from 0 to their length, outside face toward +z. Thickness 2.4 m, wall walk at 9.0 m.
- **Towers** are centred on their origin, radius 4 m. A wall starts 4 m from the tower centre, at a wall-walk door.
  Turn a tower in 90° steps to point its doors where the walls go.
- **Gatehouse** = `tower` at x = −8, `gate_block` at 0, `tower` at x = +8.
- **Keep** stands anywhere inside; its door faces +z.
- `models/castle_layout.json` lists the demo castle (23 copies of 7 pieces) and every piece's snap points.

## Files

| Folder | What is in it |
|---|---|
| `models/pieces/` | One game-ready `.glb` per piece. Materials point at `../textures/` (shared, not copied into each file) |
| `models/textures/` | The game texture pack: 512 px colour + normal maps, ivy and banner cut-outs |
| `models/RuinKit_AllPieces.glb` | Every piece in a row, textures included (one file to drop into Blender) |
| `models/RuinKit_Castle_demo.glb` | The assembled castle, textures included, pieces stored once and placed as copies: **2.6 MB** |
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
python3 tools/export.py          # piece .glb files + castle files
```
