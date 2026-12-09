import os, sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 700, 'height': 500})
    def serve(route):
        name = route.request.url.split('tower.local/')[-1] or 'index.html'
        path = os.path.join('/home/claude/gate/out', name)
        route.fulfill(status=200, body=open(path,'rb').read(), headers={'content-type': 'text/html'}) if os.path.isfile(path) else route.fulfill(status=404, body='')
    pg.route('http://tower.local/**', serve)
    pg.goto('http://tower.local/index.html')
    pg.wait_for_function('window.__twReady === true || window.__twError', timeout=300000)
    pg.evaluate("() => { for (const id of ['ui','ttl']) document.getElementById(id).style.display='none'; window.__tw.setWalk(true, 'road'); }")
    for i, spec in enumerate(sys.argv[1:]):
        pg.evaluate("() => { const W = window.__tw.walker; " + spec + "; W.update(0); window.__tw.render(); window.__tw.render(); }")
        pg.screenshot(path=f'/home/claude/gate/shots/room_{i}.png')
    b.close()
