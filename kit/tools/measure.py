# usage: measure.py  -> triangles per piece, per scene, and draw calls; saves a wilds screenshot
import sys, json, os, mimetypes
from playwright.sync_api import sync_playwright
OUT='/home/claude/kit/out'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 412, 'height': 915})
    def serve(route):
        name = route.request.url.split('tower.local/')[-1].split('?')[0] or 'index.html'
        path = os.path.join(OUT, name)
        if os.path.isfile(path): route.fulfill(status=200, body=open(path,'rb').read(), headers={'content-type': 'text/html' if name.endswith('.html') else mimetypes.guess_type(path)[0] or 'application/octet-stream'})
        else: route.fulfill(status=404, body='nf')
    pg.route('http://tower.local/**', serve)
    pg.goto('http://tower.local/index.html')
    pg.wait_for_function('window.__twReady === true || window.__twError', timeout=300000)
    r = pg.evaluate("""() => { const V = window.__tw, R = V.renderer; const res = { pieces: V.stats.pieces, scenes: {} };
      for (const [m, v] of [['castle','three'],['village','vthree'],['wilds','wthree']]) { V.setMode(m); V.setView(v); R.info.autoReset = false; R.info.reset(); V.render(); 
        res.scenes[m] = { ...V.stats.scene(m), calls_frame: R.info.render.calls, tris_drawn_frame: R.info.render.triangles }; }
      return res; }""")
    for s in ('castle','village','wilds'):
        pg.evaluate(f"() => {{ const V = window.__tw; for (const id of ['ui','ttl']) {{ const e=document.getElementById(id); if(e) e.style.display='none'; }} V.setMode('{s}'); V.setView('{ {'castle':'three','village':'vthree','wilds':'wthree'}[s] }'); V.render(); V.render(); }}")
        pg.screenshot(path=f'/home/claude/work/now_{s}.png')
    b.close()
print(json.dumps(r, indent=1))
