# One browser, every preset: an overview of the village and a 2 m person's view down the lane.
import os, sys, json
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
ROOT = '/home/claude/kit'; keys = list(json.load(open(ROOT + '/tools/presets.json')).keys())
W, H = int(sys.argv[1]) if len(sys.argv) > 1 else 560, int(sys.argv[2]) if len(sys.argv) > 2 else 420
SCENE = sys.argv[3] if len(sys.argv) > 3 else 'village'; OUTF = sys.argv[4] if len(sys.argv) > 4 else '/tmp/presets_sheet.jpg'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': W, 'height': H})
    def serve(route):
        name = route.request.url.split('tower.local/')[-1] or 'index.html'; path = os.path.join(ROOT, 'out', name)
        route.fulfill(status=200, body=open(path, 'rb').read(), headers={'content-type': 'text/html'}) if os.path.isfile(path) else route.fulfill(status=404, body='')
    pg.route('http://tower.local/**', serve); pg.goto('http://tower.local/index.html')
    pg.wait_for_function('window.__twReady === true || window.__twError', timeout=300000)
    pg.wait_for_function('!window.__waitLod || window.__lodReady', timeout=180000)
    pg.evaluate("async () => { for (const id of ['ui','ttl','numBtn']) document.getElementById(id).style.display='none'; await window.__tw.ready; }")
    tiles = []
    for k in keys:
        pg.evaluate(f"async () => {{ const V = window.__tw; await V.applyPreset('{k}'); V.setWalk(false); V.setMode(SCENE); V.setView(SCENE === 'wilds' ? 'wwitch' : SCENE === 'ruins' ? 'rthree' : SCENE === 'forest' ? 'fpath' : SCENE === 'blight' ? 'bheart' : 'vthree'); V.render(); V.render(); }}".replace('SCENE', repr(SCENE)))
        pg.screenshot(timeout=240000, path=f'/tmp/ps_{k}_a.png')
        pg.evaluate({'wilds': "() => { const V = window.__tw; V.setWalk(false); V.setView('wfarm'); V.render(); V.render(); }",
                     'ruins': "() => { const V = window.__tw; V.setWalk(true, 'rgate'); V.walker.place(-3, V.RU.ground(-3, 104), 104, 0.05); V.walker.pitch = 0.18; V.render(); V.render(); }",
                     'forest': "() => { const V = window.__tw; V.setWalk(false); V.setView('fclear'); V.render(); V.render(); }",
                     'blight': "() => { const V = window.__tw; V.setWalk(false); V.setView('bpath'); V.render(); }"}.get(SCENE,
                    "() => { const V = window.__tw; V.setWalk(true, 'lane'); V.walker.place(-3, 0, -8, 0.45); V.walker.pitch = 0.06; V.render(); V.render(); }"))
        pg.screenshot(timeout=240000, path=f'/tmp/ps_{k}_b.png')
        tiles.append(k)
    b.close()
names = json.load(open(ROOT + '/tools/presets.json'))
sheet = Image.new('RGB', (W * 2 * 2, H * 4), (0, 0, 0)); d = ImageDraw.Draw(sheet)
try: f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22)
except Exception: f = None
for i, k in enumerate(tiles):
    x, y = (i % 2) * W * 2, (i // 2) * H
    sheet.paste(Image.open(f'/tmp/ps_{k}_a.png'), (x, y)); sheet.paste(Image.open(f'/tmp/ps_{k}_b.png'), (x + W, y))
    d.rectangle([x, y, x + 12 + len(names[k]['name']) * 13, y + 34], fill=(0, 0, 0)); d.text((x + 8, y + 5), names[k]['name'], fill=(255, 240, 220), font=f)
sheet.save(OUTF, quality=82); print('ok', len(tiles))
