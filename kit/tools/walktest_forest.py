# THE OLD GROWTH walk test: down the old path, in and out of the snag's fire hollow, across the clearing
# to the Elder, in and out of the hollow stump. Prints the walker's height against the ground at each stop.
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
    pg.evaluate("async () => { for (const id of ['ui','ttl','numBtn']) document.getElementById(id).style.display='none'; await window.__tw.ready; window.__tw.setMode('forest'); window.__tw.setWalk(true, 'fpath'); }")
    log = pg.evaluate("""() => {
      const V = window.__tw, W = V.walker, FO = V.FO, out = [];
      const snap = (tag, x, z) => { const g = FO.ground(W.p.x, W.p.z); const o = { tag, x: +W.p.x.toFixed(1), z: +W.p.z.toFixed(1), y: +W.p.y.toFixed(2), aboveGround: +(W.p.y - g).toFixed(2) }; if (x !== undefined) o.reached = Math.hypot(W.p.x - x, W.p.z - z) < 0.4; out.push(o); };
      const to = (x, z, maxS = 80) => { for (let t = 0; t < maxS; t += 0.04) { const dx = x - W.p.x, dz = z - W.p.z; if (Math.hypot(dx, dz) < 0.15) break; W.yaw = Math.atan2(-dx, -dz); W.keys.KeyW = true; W.update(0.04); } W.keys.KeyW = false; };
      W.place(FO.pathX(200), FO.ground(FO.pathX(200), 200), 200, 0); snap('south end of the path');
      let worst = 0; for (let z = 196; z >= 124; z -= 4) { to(FO.pathX(z), z); worst = Math.max(worst, Math.abs(W.p.y - FO.ground(W.p.x, W.p.z) - 0.1)); }
      out.push({ tag: 'walking the path 200 m -> 124 m: largest gap between feet and path surface (m)', worst: +worst.toFixed(2) });
      const S = FO.SNAG; to(S.x - 8, S.z); snap('outside the snag doorway', S.x - 8, S.z);
      to(S.x - 4.5, S.z); snap('in the doorway', S.x - 4.5, S.z); to(S.x, S.z); snap('inside the fire hollow (centre)', S.x, S.z);
      to(S.x - 8, S.z); to(FO.pathX(118), 118); snap('back on the path', FO.pathX(118), 118);
      for (let z = 112; z >= 8; z -= 4) to(FO.pathX(z), z); snap('end of the path, in the clearing', FO.pathX(8), 8);
      const E = FO.ELDER; to(E.x + 14, E.z + 9); snap('at the foot of the Elder', E.x + 14, E.z + 9);
      const T = FO.STUMP, dx = Math.sin(T.r), dz = Math.cos(T.r); to(T.x + dx * 10, T.z + dz * 10); snap('outside the stump doorway', T.x + dx * 10, T.z + dz * 10);
      to(T.x + dx * 6.5, T.z + dz * 6.5); snap('in the stump doorway', T.x + dx * 6.5, T.z + dz * 6.5); to(T.x, T.z); snap('inside the hollow stump (centre)', T.x, T.z);
      to(T.x + dx * 10, T.z + dz * 10); snap('back out of the stump', T.x + dx * 10, T.z + dz * 10);
      // the walls are solid: try to walk in from the back, where there is no doorway
      W.place(T.x - dx * 12, FO.ground(T.x - dx * 12, T.z - dz * 12), T.z - dz * 12, 0); to(T.x, T.z, 20); snap('stump from the back (should be stopped by the wall)', T.x, T.z);
      out[out.length - 1].stoppedAt_m_from_centre = +Math.hypot(W.p.x - T.x, W.p.z - T.z).toFixed(1);
      W.place(S.x + 12, FO.ground(S.x + 12, S.z), S.z, 0); to(S.x, S.z, 20); snap('snag from the back (should be stopped by the wall)', S.x, S.z);
      out[out.length - 1].stoppedAt_m_from_centre = +Math.hypot(W.p.x - S.x, W.p.z - S.z).toFixed(1);
      return out; }""")
    for l in log: print(json.dumps(l))
    def shot(name, js):
        pg.evaluate("() => { const V = window.__tw, W = V.walker, FO = V.FO; " + js + "; W.update(0); V.render(); V.render(); }"); pg.screenshot(path=f'{OUT}/{name}.jpg', type='jpeg', quality=86)
    shot('f1_path', "W.place(FO.pathX(186), FO.ground(FO.pathX(186), 186), 186, 0.1); W.pitch = 0.35")
    shot('f2_snag_door', "const S = FO.SNAG; W.place(S.x - 11, FO.ground(S.x - 11, S.z), S.z, -Math.PI / 2); W.pitch = 0.25")
    shot('f3_inside_snag', "const S = FO.SNAG; W.place(S.x + 0.6, FO.ground(S.x, S.z), S.z, Math.PI / 2); W.pitch = 0.05")
    shot('f4_elder_foot', "const E = FO.ELDER; W.place(E.x + 16, FO.ground(E.x + 16, E.z + 14), E.z + 14, Math.atan2(16, 14)); W.pitch = 0.75")
    shot('f5_stump_door', "const T = FO.STUMP, dx = Math.sin(T.r), dz = Math.cos(T.r); W.place(T.x + dx * 13, FO.ground(T.x + dx * 13, T.z + dz * 13), T.z + dz * 13, Math.atan2(dx, dz)); W.pitch = 0.08")
    shot('f6_inside_stump', "const T = FO.STUMP; W.place(T.x, FO.ground(T.x, T.z), T.z, T.r + Math.PI); W.pitch = 0.45")
    b.close()
