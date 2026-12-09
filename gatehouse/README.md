# U4 · The Castle Gatehouse

Two round towers flanking a gate block with a pointed-arch passage, ruined curtain walls running back from each tower,
built stone by stone with the same logic as the watchtower, and walkable as a 2 m person.

## What's here

| Folder | What it is |
|---|---|
| `viewer/castle-gatehouse.html` | Open in a browser: orbit, front/rear/left/right/passage views, **Walk around**, piece count |
| `models/Castle-Gatehouse-U4_full-detail.glb` | Full model, about 2.8 million triangles (compressed with meshopt) |
| `screenshots/` | Model next to the reference art; walk-mode views |
| `src/`, `tools/` | The code that builds it, and the walk tests |

## Sizes (metres)

* 21 m across the towers, towers 7 m wide and 17 m to the merlon tops
* Gate passage 4.6 m wide, vault springs at 6 m, 10 m to the apex
* Tower doorways from the passage: 1.25 m wide, 3.2 m to the point of the arch
* Left tower: 60-step spiral stair (rise 0.236 m) to a roof platform at 14.2 m, through a hatch sized for a 2 m person
* Right tower: roof gone, parapet broken, stair broken off at step 25

## Ruin rules

* A stone stays up only if there is stone under at least half of it; a lone stone left on a broken edge with fallen
  stones on both sides falls too. No floating stones.
* Fallen stones are dropped one at a time onto a height map: each lands on what is already there, slides off anything
  steeper than about 35° (rubble's angle of repose) and tilts to what it rests on.
* The side walls run out sideways from the towers, windows to the front, as in the hero picture
  (`collections/altar-pieces-and-places/art/u4-out-the-castle-gatehouse.png` in the Fantasy Item Modeling Resource repo).
* The full-detail `.glb` in `models/` is from before these rules; re-export from the viewer's code to update it.

## Walk mode

You walk as a 2 m person: eyes at 1.86 m, 0.64 m wide at the shoulders, able to step up 0.5 m.
Every stone that was laid also left a collision box (about 8,000 of them), so you bump into real stonework,
climb the real stair treads and fit only where a person fits.

* Phone: stick at the bottom left to walk (push past the edge to run), drag anywhere else to look
* Laptop: W A S D or arrow keys, drag to look, Shift to run
* Jump-to buttons: Road, Tower room, Tower roof

Tested: from the road through the gate (15 m), left through the doorway into the tower room (floor 0.15 m),
up all 60 steps to the roof (14.2 m).
