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
    pg.evaluate("() => { for (const id of ['ui','ttl']) document.getElementById(id).style.display='none'; window.__tw.setMode('village'); window.__tw.setWalk(true, 'road'); }")
    log = pg.evaluate("""() => {
      const V = window.__tw, W = V.walker, out = [];
      const snap = (tag) => out.push({ tag, x: +W.p.x.toFixed(2), y: +W.p.y.toFixed(2), z: +W.p.z.toFixed(2) });
      const to = (x, z, maxS = 40) => { for (let t = 0; t < maxS; t += 0.04) { const dx = x - W.p.x, dz = z - W.p.z; if (Math.hypot(dx, dz) < 0.15) break; W.yaw = Math.atan2(-dx, -dz); W.keys.KeyW = true; W.update(0.04); } W.keys.KeyW = false; };
      W.place(0, 0, 22, 0); snap('1 road');
      to(0, -6); snap('2 through the gate, on the lane');
      to(0, -11.4); to(-8.5, -11.4); snap('3 at the cottage door (west side of lane)');
      to(-12.5, -11.4); snap('4 inside the cottage');
      to(-14.5, -13.5); snap('5 by the table, back of the cottage');
      to(-12.5, -11.4); to(-8.0, -11.4); to(-8, -16.5); snap('6 back out on the lane side');
      // round hut at (-14,-22), turned 90: door faces +x, door centre at (-11.2,-22)
      to(-10, -22); to(-14.5, -22); snap('7 inside the round hut');
      to(-10, -22); to(-6, -22); to(-6, -4); to(-34.6, -4); to(-34.6, -1.8); snap('8 at the foot of the front-wall stair');
      for (let x = -34.4; x <= -22.0; x += 0.3) to(x, -1.8, 2); snap('9 top of the stair');
      to(-21.5, -0.2); to(-14, -0.2); snap('10 on the wall walk');
      to(-9.8, -0.1); snap('11 through the west door into the gate tower');
      return out; }""")
    for l in log: print(json.dumps(l))
    def shot(name, js):
        pg.evaluate("() => { const W = window.__tw.walker; " + js + "; W.update(0); window.__tw.render(); window.__tw.render(); }")
        pg.screenshot(path=f'{OUT}/{name}.png')
    shot('v1_lane', "W.place(0, 0, -7, 0); W.pitch = 0.05")
    shot('v2_cottage_door', "W.place(-6.5, 0, -11.4, Math.PI / 2); W.pitch = 0.1")
    shot("v3_cottage_inside", "W.place(-12.6, 0, -8.6, 0); W.pitch = 0.05")
    shot('v4_round_hut_inside', "W.place(-12.0, 0, -22.4, Math.PI / 2); W.pitch = 0.3")
    shot('v5_wall_stair', "W.place(-36, 0, -6, -0.9); W.pitch = 0.25")
    shot("v6_from_wall_walk", "W.place(-26, 9, -0.6, -0.69); W.pitch = -0.32")
    b.close()
