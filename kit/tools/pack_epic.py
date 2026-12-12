# Packs the ten epic altars (already shrunk: 1024 px webp textures, half the triangles, meshopt) into src/epic_data.js
import base64, json, pathlib
here = pathlib.Path(__file__).resolve().parent.parent
names = {1: "The Lovers' Bower", 2: 'Moonmere Mirror', 3: 'Bell of Vows', 4: 'Hourglass Reliquary', 5: 'Sun Shrine of the Mesas',
         6: 'Reaping Hearth', 7: 'Frostcrown Oracle', 8: 'Wrecklight Shrine', 9: 'Midnight Rookery', 10: 'Drowned Lamp of the Fen'}
out = []
for f in sorted((here / 'props' / 'epic').glob('*.glb')):
    i = int(f.name[:2]); out.append({'id': i, 'name': names[i], 'file': f.name, 'b64': base64.b64encode(f.read_bytes()).decode()})
(here / 'src' / 'epic_data.js').write_text('export const EPIC = ' + json.dumps(out) + ';\n')
print(len(out), 'altars', sum(len(o['b64']) for o in out), 'base64 chars')
