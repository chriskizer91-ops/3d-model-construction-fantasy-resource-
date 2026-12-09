# U1 · The Broken Watchtower

A ruined round watchtower from Thariea, built the way a real tower is built: footing, then stone courses,
then the openings and carving, then the floor and stair, then centuries of ruin and overgrowth.

## What's here

| Folder | What it is |
|---|---|
| `models/Broken-Watchtower-U1_full-detail.glb` | Full model, about 2.3 million triangles, colours painted on the mesh (compressed with meshopt) |
| `models/Watchtower_LOD40k.glb` | Game version: 35,748 triangles, 4096 × 4096 textures |
| `models/Watchtower_LOD10k.glb` | Game version: 8,830 triangles, 2048 × 2048 textures |
| `textures/` | The baked colour, normal and glow maps for both game versions |
| `viewer/broken-watchtower.html` | Open in a browser: orbit, front/rear/left/right/inside views, the six build stages, piece count |
| `screenshots/` | Model next to the reference art, build stages, inside, and full vs 40k vs 10k |
| `src/`, `tools/` | The code that builds everything (see below) |

Sizes are in metres: 20 m tall, 9.7 m across at the foot.

## How it's built (the Dream House logic)

* **Every stone is its own piece.** 2,583 standing wall stones and 797 that fell. Each has a bevelled edge,
  a chiselled face, a mortar joint, real sides and back, and a rubble core behind it, so a broken edge shows the true wall thickness.
* **Built whole, then ruined.** The tower is laid complete; stones above a break line are taken out. That's why the build stages
  show it intact first.
* **Rubble falls for real.** 439 fallen stones are dropped one at a time onto a height map; a stone that lands too steep slides down,
  so the piles settle like real rubble.
* **Plants grow as stems.** Ivy climbs as real vines with leaves and flowers placed along each stem.
* **Game versions are baked.** Low-poly shells are generated from the same plan, then Blender bakes colour, surface relief
  (normal map) and glow from the full model onto them. Normals that the bake recorded from inside a stone are flipped afterwards.

## Rebuilding

```
npm install
python3 tools/build.py                 # -> out/broken-watchtower.html
python3 tools/bake.py <full.glb> <low.obj> <name> <size> <outdir>   # needs Blender's bpy module
```
