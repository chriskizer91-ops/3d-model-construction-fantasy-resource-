# Export every kit piece as a .glb whose materials point at the ONE shared texture folder,
# plus an all-pieces file and the assembled castle (textures embedded once in each of those).
import base64, json, os, sys
from playwright.sync_api import sync_playwright
from pygltflib import GLTF2, Image as GImage, Texture, Sampler, TextureInfo, NormalMaterialTexture, BufferView
ROOT = '/home/claude/kit'; OUT = sys.argv[1] if len(sys.argv) > 1 else ROOT + '/export'
os.makedirs(OUT + '/pieces', exist_ok=True); os.makedirs(OUT + '/textures', exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--js-flags=--max-old-space-size=5000'])
    pg = b.new_page(viewport={'width': 600, 'height': 600})
    def serve(route):
        name = route.request.url.split('tower.local/')[-1] or 'index.html'; path = os.path.join(ROOT, 'out', name)
        route.fulfill(status=200, body=open(path, 'rb').read(), headers={'content-type': 'text/html'}) if os.path.isfile(path) else route.fulfill(status=404, body='')
    pg.route('http://tower.local/**', serve); pg.goto('http://tower.local/index.html')
    pg.wait_for_function('window.__twReady === true || window.__twError', timeout=300000)
    # the export is big: keep it in the page and bring it over one file at a time
    keys = pg.evaluate('async () => { window.__exp = await window.__tw.exportAll(); return Object.keys(window.__exp); }'); data = {}
    for k in keys:
        if pg.evaluate(f'() => typeof window.__exp[{k!r}] === "object" && window.__exp[{k!r}] !== null && !Array.isArray(window.__exp[{k!r}]) && Object.values(window.__exp[{k!r}]).every((v) => typeof v === "string" && v.length > 5000)'):
            data[k] = {}
            for j in pg.evaluate(f'() => Object.keys(window.__exp[{k!r}])'):
                data[k][j] = pg.evaluate(f'() => {{ const v = window.__exp[{k!r}][{j!r}]; delete window.__exp[{k!r}][{j!r}]; return v; }}')
        else: data[k] = pg.evaluate(f'() => {{ const v = window.__exp[{k!r}]; delete window.__exp[{k!r}]; return v; }}')
    b.close()

MAPS = {'stone': 'stone_wall', 'stoneIn': 'stone_wall_inside', 'dressed': 'stone_wall', 'flag': 'flagstones', 'rubble': 'rubble', 'wood': 'wood_planks',
        'beam': 'wood_beam', 'iron': 'iron', 'ground': 'ground_moss', 'thatch': 'thatch', 'ivy': 'ivy_cards', 'banner': 'banner', 'bark': 'bark', 'leaves': 'leaf_cards'}
CARDS = {'ivy': 'ivy_cards.png', 'banner': 'banner.png', 'leaves': 'leaf_cards.png', 'blossom': 'blossom_cards.png'}
TINT = {'dressed': [1.42, 1.36, 1.38, 1]}
FACTORS = {'thatch': (0, 1), 'stone': (0, .95), 'stoneIn': (0, .95), 'dressed': (0, .85), 'flag': (0, .95), 'rubble': (0, 1), 'wood': (0, .85), 'beam': (0, .85), 'bark': (0, .95), 'iron': (.7, .55), 'gold': (.8, .4), 'glow': (0, 1)}
def files_for(mat):
    if mat in CARDS: return [CARDS[mat], None]
    if mat in ('dressed',): return ['dressed_color.jpg', 'stone_wall_normal.jpg']   # pale trim has its own colour file
    if mat in ('foliage', 'needles', 'canopy'): return [f'{mat}_color.jpg', 'ground_moss_normal.jpg']   # trees: own colour per preset
    if mat in MAPS: return [MAPS[mat] + '_color.jpg', MAPS[mat] + '_normal.jpg']
    return [None, None]

def wire(path, mode, texdir_rel='../textures/'):
    g = GLTF2().load(path); blob = g.binary_blob() if mode == 'embed' else None
    g.samplers = [Sampler(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497), Sampler(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)]
    g.images, g.textures = [], []; idx = {}
    def tex(fname, clamp):
        if fname in idx: return idx[fname]
        if mode == 'external': g.images.append(GImage(uri=texdir_rel + fname))
        else:
            nonlocal blob
            raw = open(f'{OUT}/textures/{fname}', 'rb').read(); pad = (-len(blob)) % 4; blob += b'\0' * pad
            g.bufferViews.append(BufferView(buffer=0, byteOffset=len(blob), byteLength=len(raw))); blob += raw
            g.images.append(GImage(bufferView=len(g.bufferViews) - 1, mimeType='image/png' if fname.endswith('png') else 'image/jpeg'))
        g.textures.append(Texture(sampler=1 if clamp else 0, source=len(g.images) - 1)); idx[fname] = len(g.textures) - 1; return idx[fname]
    for m in g.materials:
        k = m.name; col, nrm = files_for(k); pbr = m.pbrMetallicRoughness
        met, rough = FACTORS.get(k, (0, .9)); pbr.metallicFactor, pbr.roughnessFactor = met, rough
        if col: pbr.baseColorTexture = TextureInfo(index=tex(col, k in CARDS))
        if nrm: m.normalTexture = NormalMaterialTexture(index=tex(nrm, False), scale=1.1)
        if k == 'gold': pbr.baseColorFactor = [0.79, 0.64, 0.35, 1]
        if k == 'enamel': pbr.baseColorFactor = [0.48, 0.06, 0.19, 1]; pbr.roughnessFactor = 0.35
        if k == 'glow': m.emissiveFactor = [1, 0.48, 0.17]; pbr.baseColorFactor = [1, 0.6, 0.3, 1]
        GL = {'glowWitch': [0.76, 0.26, 1.0], 'glowBrew': [0.32, 1.0, 0.39], 'glowMush': [0.24, 0.83, 1.0], 'rune': [0.13, 0.42, 0.55], 'runeWitch': [0.5, 0.14, 0.62]}
        if k in GL: m.emissiveFactor = GL[k]; pbr.baseColorFactor = GL[k] + [1]
        if k in ('foliage', 'thatch', 'bark', 'shroomCap', 'flesh'): m.doubleSided = True
        # the corruption: fixed colours and glow, the same in every preset
        CORR = {'glowBlight': ([1.0, 0.1, 0.88], [1.0, 0.1, 0.88]), 'gills': ([0.5, 0.17, 1.0], [0.5, 0.17, 1.0]), 'crystal': ([0.75, 0.38, 0.88], [0.55, 0.05, 0.6]),
                'blossomCore': ([0.23, 0.06, 0.28], [0.05, 0.0, 0.07]), 'shroomCap': ([0.54, 0.23, 0.66], None), 'flesh': ([0.89, 0.83, 0.93], None), 'vine': ([0.24, 0.17, 0.29], None)}
        if k in CORR: pbr.baseColorFactor = CORR[k][0] + [1]; m.emissiveFactor = CORR[k][1] or [0, 0, 0]
        if k == 'crystal': pbr.roughnessFactor, pbr.metallicFactor = 0.18, 0.15
        if k == 'blossom': m.emissiveTexture = TextureInfo(index=pbr.baseColorTexture.index); m.emissiveFactor = [0.42, 0.42, 0.42]
        if k in CARDS: m.alphaMode, m.alphaCutoff, m.doubleSided = 'MASK', 0.45, True
        if k == 'thatch': m.doubleSided = True
    if mode == 'embed': g.buffers[0].byteLength = len(blob); g.set_binary_blob(blob)
    g.save(path)

import subprocess
GT = ROOT + '/node_modules/.bin/gltf-transform'
def shrink(f):
    # merge shared corners, store positions/normals/colours in small numbers (KHR_mesh_quantization)
    for step in (['weld'], ['quantize']):
        subprocess.run([GT, *step, f, f], check=True, capture_output=True)
subprocess.run(['python3', ROOT + '/tools/export_presets.py', OUT], check=True)
sizes = {}
for k, b64 in data['pieces'].items():
    f = f'{OUT}/pieces/{k}.glb'; open(f, 'wb').write(base64.b64decode(b64)); shrink(f); wire(f, 'external'); sizes[k] = os.path.getsize(f)
for k in ['all', 'castle', 'village', 'wilds', 'ruins', 'forest', 'blight', 'colossus', 'altars']:
    f = f'{OUT}/' + {'all': 'RuinKit_AllPieces.glb', 'castle': 'RuinKit_Castle_demo.glb', 'village': 'RuinKit_Village_demo.glb', 'wilds': 'RuinKit_Wilds_demo.glb', 'ruins': 'RuinKit_FallenCrown_demo.glb', 'forest': 'RuinKit_OldGrowth_demo.glb', 'blight': 'RuinKit_CorruptedOldGrowth_demo.glb', 'colossus': 'RuinKit_Colossus_demo.glb', 'altars': 'RuinKit_Altars_demo.glb'}[k]
    open(f, 'wb').write(base64.b64decode(data[k])); shrink(f); wire(f, 'embed'); sizes[os.path.basename(f)] = os.path.getsize(f)
json.dump({'layout': data['layout'], 'snaps': data['snaps'], 'grid_m': 1, 'wall_walk_m': 9.0}, open(f'{OUT}/castle_layout.json', 'w'), indent=1)
json.dump(data['wildsLayout'], open(f'{OUT}/wilds_layout.json', 'w'), indent=1)
json.dump(data['ruinsLayout'], open(f'{OUT}/fallen_crown_layout.json', 'w'), indent=1)
json.dump(data['forestLayout'], open(f'{OUT}/old_growth_layout.json', 'w'), indent=1)
json.dump(data['blightLayout'], open(f'{OUT}/corrupted_old_growth_layout.json', 'w'), indent=1)
json.dump(data['colossusLayout'], open(f'{OUT}/colossus_layout.json', 'w'), indent=1)
json.dump(data['altarsLayout'], open(f'{OUT}/altars_layout.json', 'w'), indent=1)
json.dump({'layout': data['villageLayout'], 'snaps': data['snaps'], 'grid_m': 1, 'wall_walk_m': 9.0}, open(f'{OUT}/village_layout.json', 'w'), indent=1)
tex = sum(os.path.getsize(f'{OUT}/textures/{f}') for f in os.listdir(OUT + '/textures'))
print(json.dumps({k: round(v / 1024, 1) for k, v in sizes.items()}, indent=0)); print('shared textures KB', round(tex / 1024))
