# Instructions for a new conversation: Christopher's 3D game assets

Give this whole document to a new conversation in the "Actual Work With Ai" project. It says where everything is,
how the work is done, what has been learned the hard way, and what to make next. Written Dec 10, 2026 by the
conversation that built the watchtower, the gatehouse and the Ruin Kit.

---

## 1. Start here (do these in order)

1. Read this document to the end, then `kit/docs/WHAT_TO_MODEL.md` (the list of what to make next).
2. Attach and clone the repos (section 3), set up the workspace, and rebuild the viewer once to prove it works.
3. Open the live viewer and look at the three scenes before changing anything.
4. Ask Christopher which items from the list to start on, unless he has already said.

## 2. Who you're working for, and how

- **Christopher** builds games entirely by talking with Claude. He doesn't code. He's a handyman contractor (decks,
  fences), so he knows real building: real sizes, real joints, what holds up what.
- **Plain words.** No code talk in replies. Prove every step with screenshots and simple numbers (triangles, file
  sizes, metres, heights the walk test measured).
- **He uses a Pixel 7a.** Everything he looks at must be uncluttered on a phone: one row of buttons, scrolling sideways
  if needed, never three rows.
- **What he wants from this work:** "digital Legos": separate 3D pieces at real size that snap together to build
  towns, castles and wilds for his games, small enough that 15 buildings and 20 lanterns in one scene don't waste
  storage. Starting with ruins, because the game he's building now uses ruins.
- **His standing rules for models:**
  - Keep the **high-detail original and every lighter (baked) version** of everything.
  - A **prop** (one-of-a-kind object) is sculpted at a million triangles or more, baked onto a light game model, and
    painted from **his own picture**. The helper that models props is **Opus 5.5 at high or extra-high effort**.
  - **Don't model a picture he hasn't named.**
  - Everything walkable is built for a **2 m tall person** (eye 1.86 m), with doors a person really fits through.
- **He compares results** across AI models, and prefers these code-built models because he can direct changes.
  Keep them editable.

## 3. Where everything is

| What | Where |
|---|---|
| **This work's repo** (the watchtower, the gatehouse, the Ruin Kit) | GitHub `chriskizer91-ops/3d-model-construction-fantasy-resource-`, branch `main` |
| Ruin Kit: code, textures, pieces, scenes, presets | `kit/` in that repo (its `README.md` lists every piece with triangles and file sizes) |
| The kit's to-do list | `kit/docs/WHAT_TO_MODEL.md` |
| Watchtower (stone by stone + 40k and 10k game versions) | `watchtower/` |
| Castle Gatehouse (stone by stone, walkable) | `gatehouse/` |
| His paintings used as references | `references/`, `kit/references/colour_presets/` (the eight preset paintings) |
| **His item repo** (his pictures, props, weapons, tents, ruin pictures) | GitHub `chriskizer91-ops/Fantasy-item-modeling-resource-`. Read its `CLAUDE.md` and `docs/HANDOFF.md` before touching it |
| Props already modeled (the three lanterns) | item repo, branch `claude/happy-brahmagupta-ro93nm`, `collections/altar-pieces-and-places/models/props/` |
| Tents and ruin buildings (another conversation) | item repo, branch `claude/ecstatic-gauss-9phwpg` |
| The ruin pictures (U1 to U5) and their prop pictures | item repo, `collections/altar-pieces-and-places/art/` and `art/refs/u1-...` to `u5-...` |
| Every item in the item repo, in one list | item repo `index.json`, and each collection's `catalog.csv` |
| **Live pages** (private to him) | Ruin Kit: https://claude.ai/artifact/NpLQL3HFYRVbeAkGcnrxNb (slug `b0abd37a-76f0-446e-8aaf-56eccbb52e38`). Broken Watchtower: https://claude.ai/artifact/1h4uCHM2wb5yNmKjjua2b9. Castle Gatehouse: https://claude.ai/artifact/19xeQ1QdAKPfkDkWXFpbWr |
| The item repo's pages | Fantasy Weapons: https://claude.ai/artifact/TE6EG6Ew1HQwuDXPRZn5PH. Objects/lanterns: https://claude.ai/artifact/KvzBoi9xLn1HXCSrzLjkyT |
| This document and the list, in the project | `ruin-kit/Instructions_for_a_new_conversation.md`, `ruin-kit/What_to_model.md` |

**Which repo for what:** kit pieces and scenes go in `3d-model-construction-fantasy-resource-`. Props are made in the
item repo, by that repo's own `CLAUDE.md`, on a branch of their own; the kit then copies the finished `.glb` unchanged
into `kit/props/` and `kit/models/props/` (with a line in `kit/models/props/README.md` saying where it came from).
Don't push to his other repos unless he says so. Million-triangle sculpts and scratch work stay out of every repo
(`/home/claude/work/`).

## 4. Setting up the workspace

Attach the repos with the session's `add_repo` tool (owner `chriskizer91-ops`; `access: "push"` for the kit repo,
`"read"` for the item repo), then:

```
cd /home/claude
git clone https://github.com/chriskizer91-ops/3d-model-construction-fantasy-resource-.git
cp -r 3d-model-construction-fantasy-resource-/kit /home/claude/kit     # the tools expect /home/claude/kit
cd /home/claude/kit && npm install                                       # three 0.171, three-mesh-bvh, esbuild, gltf-transform
pip install --break-system-packages pygltflib playwright numpy pillow opencv-python-headless
python3 tools/pack.py        # game textures + the lantern -> src/tex_data.js, src/props_data.js
python3 tools/build.py       # -> out/index.html (about 3.5 MB)
python3 tools/walktest_wilds.py    # should end: tower stair heights 1.66 ... 9.25, witch's hut at ground + 0.81
```

This exact sequence was tested from a clean folder on Dec 10 and gave the same viewer and the same walk numbers.

- **Screenshots** use headless Chrome (`/usr/bin/google-chrome`) through Python Playwright, with
  `--use-angle=swiftshader --enable-unsafe-swiftshader`. The page is served by `page.route('http://tower.local/**')`
  reading files from `out/`, because starting a local web server is not allowed here. `tools/shot.py`,
  `tools/walktest*.py` and `tools/presetsheet.py` all do this already. Copy them; don't start a server.
- **The machine is slow** (two cores, no graphics card). A full export takes a few minutes; run it on its own.
- **To regenerate the textures** (`tools/make_textures.py`, `tools/wall_from_painting.py`) you also need the item repo
  cloned to `/home/claude/chriskizer91-ops/fantasy-item-modeling-resource-/`: the stone is cut from his gatehouse painting.
  Normally you don't regenerate them; the game textures are in `kit/tex/` and the full-size masters in
  `kit/textures_master/`.

## 5. How the Ruin Kit works

### The files (`kit/`)

| File | What it does |
|---|---|
| `src/kitgeo.js` | The building helpers: `Kit` (collects geometry by material), metre-based UVs, colour variation (tint, moss, damp, lighter with height), `wallSlab`, `archRing`, `column`, arch outlines |
| `src/pieces.js` | Every piece, and the `PIECES` list. Also `wallRun` (walls along any ground) |
| `src/wilds.js` | The Wilds: the ground's height function, the wall's path, the farm and witch positions, where the trees go |
| `src/kitapp.js` | The viewer: materials, colour presets (regrades textures on the phone), the three scenes, the shelf, walk mode, export |
| `src/main.js` | The phone buttons |
| `src/walk.js` | Walk mode: a 2 m person, 0.32 m wide, steps up to 0.5 m, collision against the pieces |
| `tools/presets.json` | The eight colour presets |
| `tools/export.py`, `tools/export_presets.py` | Game files: one `.glb` per piece pointing at `../textures/`, the three scene files, a texture folder per preset |
| `tools/walktest*.py`, `tools/shot.py`, `tools/presetsheet.py` | Proof: walk tests with measured heights, screenshots, every preset side by side |

### The standards every piece keeps

| Standard | Value |
|---|---|
| Grid | 1 m; walls run along +x from 0, outside face toward +z |
| Wall thickness / wall-walk height | 2.4 m / 9.0 m (parapet 1.2 m, merlons 1.0 m) |
| Round tower | radius 4.0 m; wall-walk doors at 9 m on two sides; ground door; spiral stair (53 steps of about 0.25 m) to a floor at 9 m and on to the roof at 13.5 m |
| Gate block | 8 m wide, 6 m deep, passage 4.6 m wide; a gatehouse is tower, gate block, tower with towers at x = −8 and +8 |
| Doors | sized for a 2 m person; in round walls, sized on the **inside** face (the narrow end) |
| Stairs | rise 0.25 to 0.27 m per step (the walker steps up to 0.5 m) |
| Huts | door faces +z; huts may turn to any angle |
| Snap points | every piece lists its joining points (`snaps`) in the export's layout files |

### Materials and textures

Every piece is drawn with a short list of materials that all share **one texture pack** (512 px colour and normal maps,
about 1.3 MB for everything): `stone`, `stoneIn` (inside faces), `dressed` (pale trim: arches, merlon caps, string
courses), `flag` (floors and wall tops), `rubble`, `wood`, `beam`, `thatch`, `ground`, `iron`, `foliage` (leafy
trees), `needles` (pines and crops), `ivy` and `banner` (cut-out cards), and plain colours `gold`, `enamel` (crimson),
`glow` (warm windows, follows the preset), `glowWitch`, `glowBrew`, `glowMush` (fixed violet, green, cyan).
UVs are in metres, so a texture never stretches whatever the size of the piece. A copy of a piece costs only its
position: scenes draw copies as instances.

### Colour presets

`tools/presets.json` holds eight looks taken from his paintings: Thariea Dusk (the original), Sunset Compass, Moonlit
Observatory, Willow Falls, Orchard Evening, Brass Waterworks, Harbor Night, Starlit Meadow. Each sets the sky, fog,
ambient light, sun or moon colour and angle, window glow, and a target colour for each material. The viewer regrades
the textures on the phone (about 3 KB for all eight). For games, `export_presets.py` writes one ready texture folder
per preset (`models/presets/<name>/textures/`); the piece files never change, you swap the folder. **A new material
needs a grade entry in every preset**, or it stays its raw colour.

### The three scenes

- **Castle:** 23 copies of 7 pieces (gatehouse, corners, walls, keep).
- **Village:** 27 copies of 12 pieces (long walls with stairs and side doors, 12 huts).
- **Wilds:** 320 m of hills; a 224 m wall built by `wallRun` along the ground with 3 towers and 2 breaches; 190 trees;
  the farmstead (lit inside by his Faire Lantern) and the witch's hut.

### Walls on any ground: `wallRun`

`wallRun(points, { ground, ruins })` builds a wall along points `[{x, z, y, tower}]`. Each stretch climbs with the
ground; the wall walk climbs in walkable steps; the battlements step with it; the footing goes 2.2 m under the lowest
ground so no gap shows; round piers fill the joints at any angle; points marked `tower` leave room for a tower and
its footing. His games are three.js like the viewer, so they can call it directly. Make a `pathRun` for roads the
same way.

### Props inside the kit

`kit/props/` holds props copied unchanged from the item repo; `tools/pack.py` embeds them in the viewer
(`src/props_data.js`). The Faire Lantern hangs from the farmstead's `lantern hook` snap at (1.6, 2.25, −1.2), by its
own hang point (its origin), with a warm light (#ffd99a) at its globe centre 0.257 m lower. Use a piece's snap points
for every prop that belongs to it, and give lit props a real light.

## 6. Making a new kit piece (and proving it)

1. Write it in `src/pieces.js` from a plan: real sizes, the standards above, the shared materials. Build it the way
   it would really be built (footings, posts, beams, courses).
2. Add it to `PIECES` and give it a plain name in `NICE` in `src/main.js`.
3. `python3 tools/build.py`, then a **shelf screenshot**:
   `python3 tools/shot.py /tmp/p.png three 0 700 600 "V.setMode('shelf'); V.showPiece('<name>')"`. Look at it.
4. Put it in a scene (`castlePlan`, `villagePlan` in `kitapp.js`, or `wildsPlan` in `wilds.js`) and screenshot the scene.
5. If a person can enter or climb it, add steps to a walk test and **read the heights**: every doorway passed, every
   floor at the height planned, every stair step under 0.5 m.
6. Render it in every preset (`tools/presetsheet.py`).
7. Phone check at 412 × 915 with the buttons showing.
8. Export (`tools/export.py`), then reload the files in a plain glTF loader: build it once with
   `npx esbuild check/main.js --bundle --format=iife --outfile=check/app.js`, then
   `python3 check/shot.py pieces/<name>.glb /tmp/c.png` (paths are inside `export/`; it reports triangles and how many
   textures it found, and saves a picture). A colour that only exists in the viewer (like the
   crimson hat band) must be written into the file.
9. Update `kit/README.md` (the piece table with triangles and KB), copy everything into the repo (models, viewer,
   src without the generated `tex_data.js`/`props_data.js`, tools, screenshots), commit, push.
10. Republish the viewer: `get_artifact` the slug first for the current version, then `publish_files` with
    `slug` and `base_version`. Then tell him in plain words what changed, with the screenshots and numbers.

## 7. Getting a prop made

1. Check the item repo's `catalog.csv` for his picture. No picture? Write him a picture prompt in the style of that
   collection's `prompts.md`, and wait for his picture.
2. Only when he names it: model it in the item repo by its `CLAUDE.md` (scripts from `tools/props_01/`, the brief in
   `docs/modeling-brief.md`, a helper at Opus 5.5 high or extra-high, sculpt a million triangles or more, bake, paint
   from his picture, `REPORT.md` with his picture beside the model, sizes marked as proposals until he confirms).
3. Copy the finished `.glb` into `kit/props/` and `kit/models/props/`, add it to `tools/pack.py`'s `props` list, and
   place it at a snap point.

## 8. Lessons learned the hard way

- **A wall slab starts at the ground unless told otherwise.** The parapet once filled the gate arch because it was a
  full-height slab. Use `base:` for anything that starts higher.
- **Doorways in round walls narrow on the inside.** Size them on the inside face, or a person can't get through.
- **Bands and courses must stop at openings.** A string course once ran across a tower door at chest height.
- **Textures drawn into a canvas:** the first tiny placeholder sent to the graphics card stays that size. Throw it
  away (`texture.dispose()`) when the real image arrives, or everything renders black.
- **Pieces that touch need no coplanar faces.** Make one a few centimetres proud (the tower's wall stubs are 2.52 m
  wide where the wall is 2.4 m), or they flicker.
- **The camera has a distance limit** (`controls.maxDistance`) and a **fog** that must follow camera distance; both hid
  things before.
- **Views of huts on hills** must measure camera height from the ground (`groundAt`), not from zero.
- **gltf-transform pulls external textures into a file** if run after the textures are attached. Shrink first, attach
  the shared textures last.
- **Ruins look built, not exploded.** Every stone must sit on something; rubble settles at its natural slope. He
  called floating stones "an explosion frozen in time".
- **Don't trust a picture of a test you didn't look at.** Several of the bugs above showed up only in screenshots.

## 9. Where things stand (Dec 10, 2026)

- Ruin Kit: 27 pieces, three scenes, eight colour presets, the Faire Lantern lighting the farm cottage. Viewer about
  3.5 MB. The whole Wilds as one game file is 4.3 MB.
- Known gaps: kit walls are smooth slabs with painted stone (the hero models are stone by stone); the keep has no window
  tracery; ivy is flat cards; the wilds' ground texture repeats visibly from high up; the witch's lanterns and the
  cottage windows are kit glow, not his lantern models.
- Ideas he hasn't decided on: the Foxfire Lantern (green flame) at the witch's hut; a gatehouse in the hill wall; a
  footpath that follows the hills; putting the 10k watchtower into the Wilds.
- **Next:** `kit/docs/WHAT_TO_MODEL.md`, Tier 1, and its suggested first batch.
