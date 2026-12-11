import json, os
from playwright.sync_api import sync_playwright
OUT = '/home/claude/kit/shots'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 900, 'height': 1100})
    def serve(route):
        name = route.request.url.split('tower.local/')[-1] or 'index.html'
        path = os.path.join('/home/claude/kit/out', name)
        route.fulfill(status=200, body=open(path,'rb').read(), headers={'content-type': 'text/html'}) if os.path.isfile(path) else route.fulfill(status=404, body='')
    pg.route('http://tower.local/**', serve)
    pg.goto('http://tower.local/index.html')
    pg.wait_for_function('window.__twReady === true || window.__twError', timeout=300000)
    pg.evaluate("() => { for (const id of ['ui','ttl']) document.getElementById(id).style.display='none'; window.__tw.setMode('castle'); window.__tw.setWalk(true, 'road'); }")
    log = pg.evaluate("""() => {
      const V = window.__tw, W = V.walker, out = [];
      const snap = (tag) => out.push({ tag, x: +W.p.x.toFixed(2), y: +W.p.y.toFixed(2), z: +W.p.z.toFixed(2) });
      const to = (x, z, maxS = 40) => { for (let t = 0; t < maxS; t += 0.04) { const dx = x - W.p.x, dz = z - W.p.z; if (Math.hypot(dx, dz) < 0.15) break; W.yaw = Math.atan2(-dx, -dz); W.keys.KeyW = true; W.update(0.04); } W.keys.KeyW = false; };
      W.place(0, 0, 22, 0); snap('1 road, 22 m out from the gate');
      to(0, 3.5); snap('2 at the gate arch');
      to(0, -5.5); snap('3 through the passage, in the courtyard');
      to(-8, -5.5); snap('4 outside the left gate tower door');
      to(-8, -1.4); snap('5 inside the tower (floor 0.15 m)');
      // climb: steer to each tread centre in turn
      const cx = -8, cz = 0, rm = 2.12; let th = 150 - 6.25; const ys = [];
      for (let i = 0; i < 37; i++) { to(cx + rm * Math.sin(th * Math.PI / 180), cz + rm * Math.cos(th * Math.PI / 180), 3); th -= 12.5; if (i % 6 === 5) ys.push(+W.p.y.toFixed(2)); }
      out.push({ tag: '6 heights every 6 treads', ys }); snap('7 top of the stair');
      to(-6.2, 0); snap('8 crossing the 9 m floor to the east door');
      to(-3.0, 0); snap('9 out the door onto the gate block roof');
      to(2.5, 0); snap('10 walked across over the gate');
      // the other way: back to the west door and onto the curtain wall
      to(-6.0, 0); to(-9.8, 0); snap('11 back across the tower floor to the west door');
      to(-13, 0); to(-17, -0.2); snap('12 on the curtain wall walk');
      return out; }""")
    for l in log: print(json.dumps(l))
    def shot(name, js):
        pg.evaluate("() => { const W = window.__tw.walker; " + js + "; W.update(0); window.__tw.render(); window.__tw.render(); }")
        pg.screenshot(path=f'{OUT}/{name}.png')
    shot('w1_road', "W.place(0, 0, 16, 0); W.pitch = 0.15")
    shot('w2_passage', "W.place(0, 0, 1.0, 0); W.pitch = 0.1")
    shot('w3_courtyard', "W.place(-3, 0, -6, 0.15); W.pitch = 0.08")
    shot('w4_tower_room', "W.place(-8, 0.15, -1.5, Math.PI + 0.6); W.pitch = 0.35")
    shot('w5_wallwalk', "W.place(-15, 9, 0, Math.PI / 2); W.pitch = -0.05")
    shot('w6_hall', "W.place(0, 0, -14, 0); W.pitch = 0.2")
    b.close()
