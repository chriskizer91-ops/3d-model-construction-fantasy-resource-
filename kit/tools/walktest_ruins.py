# THE FALLEN CROWN walk test: road -> gate -> lower town -> terrace tower stair -> middle terrace -> crown tower stair -> crown -> great hall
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
    pg.wait_for_function('!window.__waitLod || window.__lodReady', timeout=180000)
    pg.evaluate("async () => { for (const id of ['ui','ttl','numBtn']) document.getElementById(id).style.display='none'; await window.__tw.ready; window.__tw.setMode('ruins'); window.__tw.setWalk(true, 'rgate'); }")
    log = pg.evaluate("""() => {
      const V = window.__tw, W = V.walker, RU = V.RU, out = [];
      const snap = (tag, extra) => out.push(Object.assign({ tag, x: +W.p.x.toFixed(1), y: +W.p.y.toFixed(2), z: +W.p.z.toFixed(1) }, extra || {}));
      const to = (x, z, maxS = 60) => { for (let t = 0; t < maxS; t += 0.04) { const dx = x - W.p.x, dz = z - W.p.z; if (Math.hypot(dx, dz) < 0.15) break; W.yaw = Math.atan2(-dx, -dz); W.keys.KeyW = true; W.update(0.04); } W.keys.KeyW = false; };
      const loc = (T, lx, lz) => { const a = T.r; return [T.x + lx * Math.cos(a) + lz * Math.sin(a), T.z - lx * Math.sin(a) + lz * Math.cos(a)]; };
      W.place(0, RU.ground(0, 96), 96, 0); snap('road outside the gate');
      to(0, 80); snap('in front of the gate'); to(0, 74); snap('under the gate arch'); to(0, 64); snap('lower town, main street');
      const climb = (T, name) => {
        let q = loc(T, 0, -7); to(...q); snap(name + ': outside the ground door');
        q = loc(T, 0, -1.5); to(...q); snap(name + ': inside the door');
        let th = 150 - 6.25; const ys = [];
        for (let i = 0; i < 37; i++) { const a = th * Math.PI / 180; q = loc(T, 2.12 * Math.sin(a), 2.12 * Math.cos(a)); to(...q, 3); th -= 12.5; if (i % 6 === 5) ys.push(+(W.p.y - T.y).toFixed(2)); }
        out.push({ tag: name + ': height above the tower floor every 6 steps', ys });
        q = loc(T, 1.8, 0); to(...q); snap(name + ': on the 9 m floor', { aboveTowerFloor: +(W.p.y - T.y).toFixed(2) });
        q = loc(T, 5.6, 0); to(...q); snap(name + ': out the top door, on the wall top');
        q = loc(T, 6.2, 4.0); to(...q); snap(name + ': stepped off onto the level above');
      };
      const t1 = RU.tierTowers(RU.TIER1, 0)[0], t2 = RU.tierTowers(RU.TIER2, RU.TIER1.y)[0];
      climb(t1, 'terrace tower');
      to(4, 31.5); snap('middle terrace ring street (expect 9.0)');
      to(-12, 29); to(-20, 26.5); snap('under the Lantern Tree');
      to(-4, 31.5); to(0, 31.5); snap('back at the foot of the crown tower');
      climb(t2, 'crown tower');
      to(0, 12); snap('on the crown, before the great hall (expect 18.0)');
      to(0, 9.6); to(0, 6); snap('inside the great hall door');
      return out; }""")
    for l in log: print(json.dumps(l))
    def shot(name, js):
        pg.evaluate("() => { const V = window.__tw, W = V.walker, RU = V.RU; " + js + "; W.update(0); V.render(); V.render(); }")
        pg.screenshot(path=f'{OUT}/{name}.png')
    shot('r1_road', "W.place(-3, RU.ground(-3, 104), 104, 0.05); W.pitch = 0.18")
    shot('r2_lower_town', "W.place(-30, 0, 52, -2.25); W.pitch = 0.12")
    shot('r3_terrace_tree', "W.place(6, RU.TIER1.y, 32, 1.05); W.pitch = 0.62")
    shot('r4_crown', "W.place(-6, RU.TIER2.y, 19, 0.15); W.pitch = 0.2")
    shot('r5_wall_top_view', "W.place(14, RU.TIER2.y, -19, -0.6); W.pitch = -0.25")
    b.close()
