# usage: shot.py out.png view stage [w h] [extra js]
import sys, time, json
from playwright.sync_api import sync_playwright
html = '/home/claude/tower/out/index.html'
outp, view, stage = sys.argv[1], sys.argv[2], int(sys.argv[3])
w = int(sys.argv[4]) if len(sys.argv) > 4 else 900; h = int(sys.argv[5]) if len(sys.argv) > 5 else 1200
extra = sys.argv[6] if len(sys.argv) > 6 else ''
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': w, 'height': h})
    logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text))
    pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)))
    t0 = time.time()
    import os, mimetypes
    def serve(route):
        name = route.request.url.split('tower.local/')[-1].split('?')[0] or 'index.html'
        name = {'_blob/b05538d8fbcc775ef0ff7cd8c023d0ad': 'Watchtower_LOD40k.glb', '_blob/1a04d8be162e802f1a23aefff460a599': 'Watchtower_LOD10k.glb'}.get(name, name)
        path = os.path.join('/home/claude/tower/out', name)
        if os.path.isfile(path):
            ctype = 'text/html' if name.endswith('.html') else ('model/gltf-binary' if name.endswith('.glb') else mimetypes.guess_type(path)[0] or 'application/octet-stream')
            route.fulfill(status=200, body=open(path, 'rb').read(), headers={'content-type': ctype})
        else: route.fulfill(status=404, body='nf')
    pg.route('http://tower.local/**', serve)
    pg.goto('http://tower.local/index.html')
    pg.wait_for_function('window.__twReady === true || window.__twError', timeout=300000)
    err = pg.evaluate('window.__twError || null')
    if err: print('ERROR', err); [print(l) for l in logs[:10]]; b.close(); sys.exit(1)
    tb = time.time() - t0
    info = pg.evaluate(f"""() => {{ const V = window.__tw; if (!window.__keepUI) for (const id of ['ui','ttl']) {{ const e = document.getElementById(id); if (e) e.style.display='none'; }} V.setStage({stage}); V.setView('{view}'); {extra}; V.render(); V.render();
      return {{ tris: Math.round(V.T.tris), ms: Math.round(V.T.ms), counts: V.T.counts }}; }}""")
    pg.wait_for_function('!window.__waitLod || window.__lodReady', timeout=180000)
    pg.evaluate('() => { window.__tw.render(); window.__tw.render(); }')
    pg.screenshot(path=outp)
    b.close()
print(json.dumps({'load_s': round(tb,1), **info}))
for l in logs[:15]: print(l)
