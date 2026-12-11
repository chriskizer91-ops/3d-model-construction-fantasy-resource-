# THE CORRUPTED OLD GROWTH walk test: the old path in from the healthy edge to the Heart; feet against the ground,
# how deep the corruption is at each stop, and a stop under a giant mushroom's cap.
import json, os, sys
from playwright.sync_api import sync_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/kit/shots'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800})
    def serve(route):
        name = route.request.url.split('tower.local/')[-1] or 'index.html'; path = os.path.join('/home/claude/kit/out', name)
        route.fulfill(status=200, body=open(path, 'rb').read(), headers={'content-type': 'text/html'}) if os.path.isfile(path) else route.fulfill(status=404, body='')
    pg.route('http://tower.local/**', serve); pg.goto('http://tower.local/index.html')
    pg.wait_for_function('window.__twReady === true || window.__twError', timeout=300000)
    pg.evaluate("async () => { for (const id of ['ui','ttl','numBtn']) document.getElementById(id).style.display='none'; await window.__tw.ready; window.__tw.setMode('blight'); window.__tw.setWalk(true, 'bpath'); }")
    log = pg.evaluate("""() => {
      const V = window.__tw, W = V.walker, BW = V.BW, out = [];
      const snap = (tag) => out.push({ tag, x: +W.p.x.toFixed(1), z: +W.p.z.toFixed(1), aboveGround: +(W.p.y - BW.ground(W.p.x, W.p.z)).toFixed(2), corruption: +BW.corruption(W.p.x, W.p.z).toFixed(2) });
      const to = (x, z, maxS = 80) => { for (let t = 0; t < maxS; t += 0.04) { const dx = x - W.p.x, dz = z - W.p.z; if (Math.hypot(dx, dz) < 0.15) break; W.yaw = Math.atan2(-dx, -dz); W.keys.KeyW = true; W.update(0.04); } W.keys.KeyW = false; };
      W.place(BW.pathX(205), BW.ground(BW.pathX(205), 205), 205, 0); snap('south end of the path (the healthy edge)');
      let worst = 0; for (let z = 200; z >= 28; z -= 6) { to(BW.pathX(z), z); worst = Math.max(worst, Math.abs(W.p.y - BW.ground(W.p.x, W.p.z) - 0.1)); if (z === 160 || z === 120 || z === 80) snap('on the path at ' + z + ' m'); }
      out.push({ tag: 'path 205 m -> 28 m: largest gap between feet and path (m)', worst: +worst.toFixed(2) });
      snap('end of the path, under the Heart\\'s crown'); const H = BW.HEART; to(H.x + 12, H.z + 14); snap('at the foot of the Heart');
      const sh = V.SCENES.blight.plan.filter((p) => p.piece === 'giant_mushroom').sort((a, b) => Math.hypot(a.x - H.x, a.z - H.z) - Math.hypot(b.x - H.x, b.z - H.z))[0];
      W.place(sh.x + 6 * sh.s, BW.ground(sh.x + 6 * sh.s, sh.z), sh.z, 0); snap('under a giant mushroom cap (' + (24 * sh.s).toFixed(0) + ' m tall)'); out[out.length - 1].headroom_m = +(W.headroom(W.p.x, W.p.y, W.p.z)).toFixed(1);
      return out; }""")
    for l in log: print(json.dumps(l))
    def shot(name, js):
        pg.evaluate("() => { const V = window.__tw, W = V.walker, BW = V.BW; " + js + "; W.update(0); V.render(); V.render(); }"); pg.screenshot(path=f'{OUT}/{name}.jpg', type='jpeg', quality=86, timeout=240000)
    shot('b1_edge', "W.place(BW.pathX(196), BW.ground(BW.pathX(196), 196), 196, 0.05); W.pitch = 0.2")
    shot('b2_turning', "W.place(BW.pathX(118), BW.ground(BW.pathX(118), 118), 118, 0.1); W.pitch = 0.3")
    shot('b3_deep', "W.place(BW.pathX(52), BW.ground(BW.pathX(52), 52), 52, 0.0); W.pitch = 0.45")
    shot('b4_heart', "const H = BW.HEART; W.place(H.x + 14, BW.ground(H.x + 14, H.z + 22), H.z + 22, Math.atan2(14, 22)); W.pitch = 0.8")
    shot('b5_under_mushroom', "const H = BW.HEART, sh = V.SCENES.blight.plan.filter((p) => p.piece === 'giant_mushroom').sort((a, b) => Math.hypot(a.x - H.x, a.z - H.z) - Math.hypot(b.x - H.x, b.z - H.z))[0]; W.place(sh.x + 9 * sh.s, BW.ground(sh.x + 9 * sh.s, sh.z + 3), sh.z + 3, 1.3); W.pitch = 0.95")
    b.close()
