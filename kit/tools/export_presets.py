# One texture folder per colour preset, graded exactly like the viewer does on the device:
# keep `sat` of the texture's own colour variation, then scale so its average lands on the target colour.
import json, os, shutil, sys
import numpy as np
from PIL import Image
ROOT = '/home/claude/kit'; OUT = sys.argv[1] if len(sys.argv) > 1 else ROOT + '/export'
P = json.load(open(ROOT + '/tools/presets.json'))
SRC = ROOT + '/tex_game'
COLOR = {'stone': 'stone_wall', 'stoneIn': 'stone_wall_inside', 'dressed': 'stone_wall', 'flag': 'flagstones', 'rubble': 'rubble', 'wood': 'wood_planks',
         'beam': 'wood_beam', 'thatch': 'thatch', 'ground': 'ground_moss', 'iron': 'iron', 'foliage': 'ground_moss', 'needles': 'ground_moss', 'canopy': 'ground_moss', 'bark': 'bark'}
OUTNAME = lambda mat: f'{mat}_color.jpg' if mat in ('dressed', 'foliage', 'needles', 'canopy') else COLOR[mat] + '_color.jpg'
ALIAS = {'canopy': 'leaves'}   # the giants' leafy cores take the giants' leaf colour
DRESSED_TINT = np.array([1.42, 1.36, 1.38])
hexrgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
def grade(a, g):
    lum = (a * [0.299, 0.587, 0.114]).sum(2, keepdims=True); M = a.reshape(-1, 3).mean(0); ml = (M * [0.299, 0.587, 0.114]).sum()
    T, sat = hexrgb(g[0]), g[1]; k = T / np.maximum(1, ml + (M - ml) * sat)
    return (lum + (a - lum) * sat) * k
def grade_ivy(a, alpha, g):
    fl = (a[..., 2] > a[..., 1] + 10) & (alpha > 128); lf = (~(a[..., 2] > a[..., 1] + 10)) & (alpha > 128); out = a.copy()
    for mask, h in ((lf, g['leaf']), (fl, g['flower'])):
        if mask.any(): out[mask] = a[mask] * (hexrgb(h) / np.maximum(1, a[mask].mean(0)))
    return out
def save_rgb(arr, path): Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).save(path, quality=85)
sizes = {}
for key, pre in P.items():
    d = f'{OUT}/presets/{key}/textures'; os.makedirs(d, exist_ok=True)
    for f in os.listdir(SRC):
        if f != 'pack.json': shutil.copy(f'{SRC}/{f}', f'{d}/{f}')
    g = pre['grade']
    for mat, base in COLOR.items():
        a = np.asarray(Image.open(f'{SRC}/{base}_color.jpg').convert('RGB')).astype(float)
        gm = (g.get(mat) or g.get(ALIAS.get(mat, ''))) if g else None
        if gm: a = grade(a, gm)
        elif mat == 'dressed': a = a * DRESSED_TINT
        save_rgb(a, f'{d}/{OUTNAME(mat)}')
    if g and g.get('ivy'):
        im = np.asarray(Image.open(f'{SRC}/ivy_cards.png').convert('RGBA')).astype(float)
        rgb = grade_ivy(im[..., :3], im[..., 3], g['ivy'])
        Image.fromarray(np.dstack([np.clip(rgb, 0, 255), im[..., 3]]).astype(np.uint8)).save(f'{d}/ivy_cards.png', optimize=True)
    if g and g.get('leaves'):   # the giants' leaf sprays: graded on their opaque pixels only
        im = np.asarray(Image.open(f'{SRC}/leaf_cards.png').convert('RGBA')).astype(float); a = im[..., 3] > 128
        T, sat = hexrgb(g['leaves'][0]), g['leaves'][1]; rgb = im[..., :3]; M = rgb[a].mean(0); ml = (M * [0.299, 0.587, 0.114]).sum()
        lum = (rgb * [0.299, 0.587, 0.114]).sum(2, keepdims=True); out = (lum + (rgb - lum) * sat) * (T / np.maximum(1, ml + (M - ml) * sat))
        Image.fromarray(np.dstack([np.clip(out, 0, 255), im[..., 3]]).astype(np.uint8)).save(f'{d}/leaf_cards.png', optimize=True)
    sizes[key] = round(sum(os.path.getsize(f'{d}/{f}') for f in os.listdir(d)) / 1024)
# the lighting half of each preset, for a game engine: sky colours, fog, ambient, sun/moon, glow
light = {k: {x: v for x, v in p.items() if x != 'grade'} for k, p in P.items()}
json.dump(light, open(f'{OUT}/presets/presets_lighting.json', 'w'), indent=1)
# the default pack the pieces point at = the original Thariea Dusk look
shutil.rmtree(f'{OUT}/textures', ignore_errors=True); shutil.copytree(f'{OUT}/presets/dusk/textures', f'{OUT}/textures')
print(json.dumps(sizes))
