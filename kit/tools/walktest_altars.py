# THE ALTARS walk test: a 2 m person walks from 28 m in front of each altar up its steps and across the star floor to the
# central altar, and round to its back. Heights prove the steps carry you up and the floor holds you.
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
    pg.evaluate("async () => { await window.__tw.ready; window.__tw.setMode('altars'); window.__tw.setWalk(true, 'agreat'); }")
    log = pg.evaluate("""() => {
      const V = window.__tw, W = V.walker, A = V.ALT, out = [];
      const to = (x, z, maxS = 40) => { for (let t = 0; t < maxS; t += 0.04) { const dx = x - W.p.x, dz = z - W.p.z; if (Math.hypot(dx, dz) < 0.12) break; W.yaw = Math.atan2(-dx, -dz); W.keys.KeyW = true; W.update(0.04); } W.keys.KeyW = false; };
      for (const [k, name, stop, side, ax] of [['great', 'great altar', 4.4, [-12.5, 3], 0], ['dome', 'domed altar', 4.1, [9, 8], 2.5], ['grove', 'grove altar', 3.9, [-6, 2], 0], ['blight', 'corrupted altar', 3.9, [2, 4.5], 0]]) {
        const C = A[k]; W.place(C.x + ax, 0, C.z + 28, 0); const y0 = W.p.y, path = [];
        for (let z = C.z + 26; z >= C.z + stop; z -= 0.5) { to(C.x + ax * Math.min(1, (z - C.z) / 12), z, 4); path.push(+W.p.y.toFixed(2)); }
        const before = { x: +(W.p.x - C.x).toFixed(1), z: +(W.p.z - C.z).toFixed(1), y: +W.p.y.toFixed(2) };
        to(C.x - 1, C.z + 1.5, 6); const blocked = Math.hypot(W.p.x - C.x, W.p.z - C.z);
        to(C.x + side[0], C.z + side[1], 20); const s = { x: +(W.p.x - C.x).toFixed(1), z: +(W.p.z - C.z).toFixed(1), y: +W.p.y.toFixed(2) };
        out.push({ altar: name, ground: +y0.toFixed(2), steps_climbed: [...new Set(path)].filter((h, i, a) => i === 0 || h !== a[i - 1]).slice(0, 8), on_the_floor: before,
          stopped_by_the_altar_m_from_centre: +blocked.toFixed(2), walked_round_to: s, reached_side: Math.hypot(s.x - side[0], s.z - side[1]) < 0.6 });
      }
      return out; }""")
    for l in log: print(json.dumps(l))
    b.close()
