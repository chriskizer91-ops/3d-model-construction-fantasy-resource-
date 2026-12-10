import sys, os, json
from playwright.sync_api import sync_playwright
ROOT = '/home/claude/kit'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    for f, out in zip(sys.argv[1::2], sys.argv[2::2]):
        pg = b.new_page(viewport={'width': 800, 'height': 600})
        def serve(route):
            path = route.request.url.split('t.local/')[-1].split('?')[0]
            full = os.path.join(ROOT, 'check', path) if path in ('index.html', 'app.js') else os.path.normpath(os.path.join(ROOT, 'export', path))
            route.fulfill(status=200, body=open(full, 'rb').read()) if os.path.isfile(full) else route.fulfill(status=404, body='')
        pg.route('http://t.local/**', serve); pg.goto(f'http://t.local/index.html?f={f}')
        pg.wait_for_function('window.__done', timeout=120000); print(f, json.dumps(pg.evaluate('window.__done'))); pg.screenshot(path=out); pg.close()
    b.close()
