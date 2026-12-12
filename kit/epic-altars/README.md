# The ten epic altars

Ten altars in the Eleven Altars style, one for each land of Thariea. Each one is a very detailed carved model
baked onto a light game model (a few thousand triangles, one 2048 px texture atlas).

| # | Altar | File |
|---|---|---|
| 1 | The Lovers' Bower | `glb/01-lovers-bower.glb` |
| 2 | Moonmere Mirror | `glb/02-moonmere-mirror.glb` |
| 3 | Bell of Vows | `glb/03-bell-of-vows.glb` |
| 4 | Hourglass Reliquary | `glb/04-hourglass-reliquary.glb` |
| 5 | Sun Shrine of the Mesas | `glb/05-sun-shrine-of-the-mesas.glb` |
| 6 | Reaping Hearth | `glb/06-reaping-hearth.glb` |
| 7 | Frostcrown Oracle | `glb/07-frostcrown-oracle.glb` |
| 8 | Wrecklight Shrine | `glb/08-wrecklight-shrine.glb` |
| 9 | Midnight Rookery | `glb/09-midnight-rookery.glb` |
| 10 | Drowned Lamp of the Fen | `glb/10-drowned-lamp-of-the-fen.glb` |

Altars 1 to 5 are the second versions, rebuilt to match Chris's own pictures (`refs-from-chris/`). The
`pictures/A0N-*-before-after.jpg` and `*-compare.jpg` files show the change. Altars 6 to 10 are the first versions.

The map in `../viewer/index.html` uses smaller copies of these files (`../props/epic/`, 1024 px textures, 12 MB for all ten).

## Folders

| Folder | What is in it |
|---|---|
| `glb/` | The newest full-size altar of each, plus a picture of altars 1 to 5 |
| `pictures/` | Day, night close and night far pictures of every altar |
| `refs-from-chris/` | Chris's pictures that altars 1 to 5 were rebuilt from |
| `plan/altars.json` | The ten ideas: land, mood, shape, things on the altar, light, stone |
| `prompts/` | The picture prompts page for making more reference pictures |
| `source/` | The code that builds them. `source/GUIDE.md` explains the method step by step |

## Rebuilding

The altar code runs inside the Eleven Altars game (repo `io-and-kore-lighting-the-alters-`, folder `game/src/epic/`),
because the candles, smoke and glow use that game's shaders. Copy `source/` there as `game/src/epic/` and follow
`source/GUIDE.md`. For altars 1 to 5, `source/bake/` and `source/altars/` hold the second versions, but
`source/baked/` still holds the first bake; run the bake and pack steps in the guide to bring it up to date.
