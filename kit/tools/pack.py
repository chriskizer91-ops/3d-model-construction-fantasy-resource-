# Makes the game-size texture pack (what pieces and the viewer use) and embeds it in the viewer.
# The full-size masters stay in tex/ ; the game pack goes in tex_game/.
import base64, json, os, shutil
from PIL import Image
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src, dst = os.path.join(root, 'tex'), os.path.join(root, 'tex_game')
os.makedirs(dst, exist_ok=True)
for f in sorted(os.listdir(src)):
    a, b = os.path.join(src, f), os.path.join(dst, f)
    if f == 'banner.png':
        im = Image.open(a).resize((256, 512), Image.LANCZOS)
        im.quantize(colors=96, method=Image.FASTOCTREE).convert('RGBA').save(b, optimize=True)
        # keep alpha crisp: re-apply the original alpha
        q = Image.open(b).convert('RGBA'); q.putalpha(im.split()[3]); q.save(b, optimize=True)
    else: shutil.copy(a, b)
out = {}
for f in sorted(os.listdir(dst)):
    if f.endswith('.json'): continue
    mime = 'image/png' if f.endswith('.png') else 'image/jpeg'
    out[f.rsplit('.', 1)[0]] = f'data:{mime};base64,' + base64.b64encode(open(os.path.join(dst, f), 'rb').read()).decode()
open(os.path.join(root, 'src/tex_data.js'), 'w').write('export const TEX = ' + json.dumps(out) + ';\n')
tot = sum(os.path.getsize(os.path.join(dst, f)) for f in os.listdir(dst))
print('game pack', len(out), 'images', round(tot / 1024), 'KB')

# real props from his item repo (kept in props/), embedded for the viewer
props = {'FAIRE_LANTERN': 'n1-p3-faire-lantern.glb', 'SIGNAL_LANTERN': 'u1-p3-signal-lantern.glb', 'FOXFIRE_LANTERN': 'u5-p3-foxfire-lantern.glb'}
with open(os.path.join(root, 'src/props_data.js'), 'w') as f:
    for k, fn in props.items():
        f.write(f'export const {k} = "' + base64.b64encode(open(os.path.join(root, 'props', fn), 'rb').read()).decode() + '";\n')
print('props embedded', list(props))
