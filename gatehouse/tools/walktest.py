import json, os, mimetypes
from playwright.sync_api import sync_playwright
OUT = '/home/claude/gate/shots'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1000, 'height': 700})
    def serve(route):
        name = route.request.url.split('tower.local/')[-1] or 'index.html'
        path = os.path.join('/home/claude/gate/out', name)
        route.fulfill(status=200, body=open(path,'rb').read(), headers={'content-type': 'text/html'}) if os.path.isfile(path) else route.fulfill(status=404, body='')
    pg.route('http://tower.local/**', serve)
    pg.goto('http://tower.local/index.html')
    pg.wait_for_function('window.__twReady === true || window.__twError', timeout=300000)
    pg.evaluate("() => { for (const id of ['ui','ttl']) document.getElementById(id).style.display='none'; window.__tw.setWalk(true, 'road'); }")
    # walk script: list of (yaw or 'stair', seconds)
    log = pg.evaluate("""() => {
      const V = window.__tw, W = V.walker, out = [];
      const snap = (tag) => out.push({ tag, x: +W.p.x.toFixed(2), y: +W.p.y.toFixed(2), z: +W.p.z.toFixed(2) });
      const go = (yaw, secs) => { W.yaw = yaw; W.keys.KeyW = true; for (let t = 0; t < secs; t += 0.05) W.update(0.05); W.keys.KeyW = false; };
      snap('start on the road');
      go(0, 10.0); snap('walked 10 s: under the gate, beside the tower doorways');
      go(Math.PI / 2, 4.5); snap('turned left and walked 4.5 s through the doorway');
      return out; }""")
    for l in log: print(l)
    def shot(name, js):
        pg.evaluate("() => { const W = window.__tw.walker; " + js + "; W.update(0); window.__tw.render(); window.__tw.render(); }")
        pg.screenshot(path=f'{OUT}/{name}.png')
    shot('w1_road', "W.place(0, 0, 13, 0); W.pitch = 0.12")
    shot('w2_passage', "W.place(0.4, 0, 1.6, Math.PI * 0.5); W.pitch = 0.05")
    shot('w3_room', "W.yaw = Math.PI / 2 + 0.5; W.pitch = 0.25")
    # climb the stair: steer toward each tread in turn
    log2 = pg.evaluate("""() => {
      const V = window.__tw, W = V.walker, G = { TX: 7.0 }; const out = [];
      W.place(-7.0 + 0.9, 0.15, 0.6, 0);
      const cx = -7.0, cz = 0.0, rm = 2.15 - 0.55;
      let th = 58;   // degrees, first tread centre direction
      for (let i = 0; i < 70; i++) {
        const target = { x: cx + rm * Math.sin(th * Math.PI / 180), z: cz + rm * Math.cos(th * Math.PI / 180) };
        for (let k = 0; k < 30; k++) {
          const dx = target.x - W.p.x, dz = target.z - W.p.z; if (Math.hypot(dx, dz) < 0.12) break;
          W.yaw = Math.atan2(-dx, -dz); W.keys.KeyW = true; W.update(0.04);
        }
        th -= 12.5;
        if (i % 10 === 9) out.push({ step: i + 1, y: +W.p.y.toFixed(2) });
      }
      W.keys.KeyW = false; return out; }""")
    for l in log2: print(l)
    shot('w4_stair_top', "W.pitch = 0.3")
    shot('w5_roof', "W.place(-6.4, 14.2, 2.2, 0.6); W.pitch = -0.15")
    shot('w6_roof_view', "W.place(-5.2, 14.2, 2.2, -0.9); W.pitch = -0.2")
    b.close()
