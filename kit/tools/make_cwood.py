# THE COLOSSUS WOOD — lifts spot B of the Aethermoor map (atlas 1092, 942: between Northwood and Dawnroost) out of
# the map's own height and ground pictures, at true scale, and writes src/cwood_data.js:
#   heights every 10 m over 3.4 x 2.8 km (metres above the lowest point of the play area, smoothed between the map's
#   40 m samples), the ground kind every 10 m (pine, leafy, grass, farm, river ...), and the river's middle line.
# Usage: python3 tools/make_cwood.py [path to coven-map-of-aethermoor.html]
#   Without a path it uses tools/aethermoor_B.npz, the window of the map saved the first time (so the repo
#   can rebuild without the Coven repo).
import base64, io, json, re, sys, pathlib
import numpy as np
from scipy import ndimage

here = pathlib.Path(__file__).resolve().parent.parent
NPZ = here / 'tools' / 'aethermoor_B.npz'
AX, AY = 1092, 942                 # the middle of the place, in atlas pixels (10 m each; the data pictures are 40 m a pixel)
CX, CY = AX / 4, AY / 4
WIN = 60                           # data pixels each side kept in the saved window (2.4 km)

if len(sys.argv) > 1:
    from PIL import Image
    html = open(sys.argv[1], encoding='utf-8').read()
    grab = lambda key: re.search(key + r': "data:image/png;base64,([A-Za-z0-9+/=]+)"', html).group(1)
    hp = np.array(Image.open(io.BytesIO(base64.b64decode(grab('height')))).convert('RGB')).astype(np.int32)
    kp = np.array(Image.open(io.BytesIO(base64.b64decode(grab('kinds')))).convert('RGB')).astype(np.int32)
    H = (hp[:, :, 0] * 256 + hp[:, :, 1]) / 10 - 100      # map height units (10 m)
    K = kp[:, :, 0]
    r0, c0 = int(CY) - WIN, int(CX) - WIN
    np.savez_compressed(NPZ, H=H[r0:r0 + 2 * WIN, c0:c0 + 2 * WIN], K=K[r0:r0 + 2 * WIN, c0:c0 + 2 * WIN], r0=r0, c0=c0)
w = np.load(NPZ); H, K, r0, c0 = w['H'] * 10.0, w['K'], int(w['r0']), int(w['c0'])   # heights now in metres

STEP, X0, X1, Z0, Z1 = 10, -1700, 1700, -1400, 1400
xs, zs = np.arange(X0, X1 + 1, STEP), np.arange(Z0, Z1 + 1, STEP)
X, Z = np.meshgrid(xs, zs)
col = CX + X / 40 - 0.5 - c0; row = CY + Z / 40 - 0.5 - r0          # x east, z south (the map's rows run south)
h = ndimage.map_coordinates(H, [row, col], order=3, mode='nearest')
h = ndimage.gaussian_filter(h, 1.6)                                    # soften the 40 m steps of the map
k = ndimage.map_coordinates(K.astype(float), [row, col], order=0, mode='nearest').astype(np.uint8)
play = (np.abs(X) <= 1200) & (np.abs(Z) <= 900)
BASE = float(h[play].min())
hr = np.round((h - BASE) * 10).astype(np.int16)                         # decimetres above the play area's lowest point

# the river's middle line: the map's river cells, column by column west to east, smoothed
riv = (k == 1)
lab, n = ndimage.label(riv); sizes = ndimage.sum(riv, lab, range(1, n + 1)); main = lab == (1 + int(np.argmax(sizes)))
line = []
for i, x in enumerate(xs):
    js = np.nonzero(main[:, i])[0]
    if len(js): line.append([float(x), float(zs[js].mean()), float(len(js) * STEP)])
line = np.array(line)
for c in (1, 2): line[:, c] = ndimage.gaussian_filter1d(line[:, c], 6)
river = [[round(a, 1), round(b, 1), round(w_, 1)] for a, b, w_ in line[::2]]

out = {'x0': X0, 'z0': Z0, 'step': STEP, 'nx': len(xs), 'nz': len(zs), 'base': round(BASE, 2), 'atlas': [AX, AY],
       'h': base64.b64encode(hr.tobytes()).decode(), 'kind': base64.b64encode(k.astype(np.uint8).tobytes()).decode(), 'river': river,
       'kinds': {'0': 'sea', '1': 'river', '2': 'lake', '3': 'pine', '4': 'leafy', '5': 'grass', '6': 'farm', '7': 'fen', '11': 'rock'}}
(here / 'src' / 'cwood_data.js').write_text('// made by tools/make_cwood.py from the Aethermoor map (spot B) — do not edit by hand\nexport const CWD = ' + json.dumps(out) + ';\n')
print('grid', len(xs), 'x', len(zs), 'base', round(BASE, 1), 'm; play heights 0 -', round(float(h[play].max() - BASE), 1), 'm; river points', len(river))
