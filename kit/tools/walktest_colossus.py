# THE COLOSSUS walk test: the path in from the south to the foot of the crystal mountain; feet against the ground,
# then walk straight at the crystal and see where its shards stop you.
import json, os, sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 640, 'height': 400})
    def serve(route):
        name = route.request.url.split('tower.local/')[-1] or 'index.html'; path = os.path.join('/home/claude/kit/out', name)
        route.fulfill(status=200, body=open(path, 'rb').read(), headers={'content-type': 'text/html'}) if os.path.isfile(path) else route.fulfill(status=404, body='')
    pg.route('http://tower.local/**', serve); pg.goto('http://tower.local/index.html')
    pg.wait_for_function('window.__twReady === true || window.__twError', timeout=300000)
    pg.evaluate("async () => { await window.__tw.ready; window.__tw.setMode('colossus'); window.__tw.setWalk(true, 'cpath'); }")
    log = pg.evaluate("""() => {
      const V = window.__tw, W = V.walker, M = V.CO, out = [], H = M.HEART;
      const snap = (tag) => out.push({ tag, x: +W.p.x.toFixed(1), z: +W.p.z.toFixed(1), aboveGround: +(W.p.y - M.ground(W.p.x, W.p.z)).toFixed(2), fromTrunk_m: +Math.hypot(W.p.x - H.x, W.p.z - H.z).toFixed(0) });
      const to = (x, z, maxS = 90) => { for (let t = 0; t < maxS; t += 0.04) { const dx = x - W.p.x, dz = z - W.p.z; if (Math.hypot(dx, dz) < 0.15) break; W.yaw = Math.atan2(-dx, -dz); W.keys.KeyW = true; W.update(0.04); } W.keys.KeyW = false; };
      W.place(M.pathX(275), M.ground(M.pathX(275), 275), 275, 0); snap('south end of the path');
      let worst = 0; for (let z = 270; z >= 60; z -= 6) { to(M.pathX(z), z); worst = Math.max(worst, Math.abs(W.p.y - M.ground(W.p.x, W.p.z) - 0.1)); }
      out.push({ tag: 'path 275 m -> 60 m: largest gap between feet and path (m)', worst: +worst.toFixed(2) });
      snap('end of the path'); to(H.x, H.z, 60); snap('walking straight at the trunk: stopped by the crystal and roots');
      return out; }""")
    for l in log: print(json.dumps(l))
    b.close()
