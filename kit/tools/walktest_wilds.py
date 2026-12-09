import json, os
from playwright.sync_api import sync_playwright
OUT = '/home/claude/kit/shots'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 900, 'height': 1100})
    def serve(route):
        name = route.request.url.split('tower.local/')[-1] or 'index.html'; path = os.path.join('/home/claude/kit/out', name)
        route.fulfill(status=200, body=open(path, 'rb').read(), headers={'content-type': 'text/html'}) if os.path.isfile(path) else route.fulfill(status=404, body='')
    pg.route('http://tower.local/**', serve); pg.goto('http://tower.local/index.html')
    pg.wait_for_function('window.__twReady === true || window.__twError', timeout=300000)
    pg.evaluate("async () => { for (const id of ['ui','ttl','numBtn']) document.getElementById(id).style.display='none'; await window.__tw.ready; window.__tw.setMode('wilds'); window.__tw.setWalk(true, 'farm'); }")
    log = pg.evaluate("""() => {
      const V = window.__tw, W = V.walker, out = [];
      const snap = (tag, extra) => out.push(Object.assign({ tag, x: +W.p.x.toFixed(1), y: +W.p.y.toFixed(2), z: +W.p.z.toFixed(1) }, extra || {}));
      const to = (x, z, maxS = 40) => { for (let t = 0; t < maxS; t += 0.04) { const dx = x - W.p.x, dz = z - W.p.z; if (Math.hypot(dx, dz) < 0.15) break; W.yaw = Math.atan2(-dx, -dz); W.keys.KeyW = true; W.update(0.04); } W.keys.KeyW = false; };
      const loc = (F, lx, lz, deg) => { const a = (deg ?? F.rot) * Math.PI / 180; return [F.x + lx * Math.cos(a) + lz * Math.sin(a), F.z - lx * Math.sin(a) + lz * Math.cos(a)]; };
      const g = (x, z) => +V.groundAt(x, z).toFixed(2);
      // FARM: path stones to the porch, in the door, to the table
      const F = V.FARM; let q = loc(F, -1.2, 9); W.place(q[0], g(q[0], q[1]), q[1], 0); snap('farm: on the path, ground ' + g(q[0], q[1]));
      q = loc(F, -1.2, 4.0); to(...q); q = loc(F, -1.2, 1.4); to(...q); snap('farm: inside the cottage door');
      q = loc(F, 1.0, -0.6); to(...q); snap('farm: by the table at the back');
      // WITCH: up three steps onto the plinth (0.8 m), through the door
      const Wt = V.WITCH; q = loc(Wt, 0, 8); W.place(q[0], g(q[0], q[1]), q[1], 0); const g0 = g(q[0], q[1]); snap('witch: on the path, ground ' + g0);
      q = loc(Wt, 0, 3.2); to(...q); snap('witch: top of the steps (expect ground + 0.8)');
      q = loc(Wt, 0, 0.6); to(...q); snap('witch: inside the hut');
      // TOWER on the hill: in the ground door, up the stair, out onto the wall run
      const T = V.run.towers[1], td = T.r * 180 / Math.PI;
      q = loc({ x: T.x, z: T.z }, 0, -7, td); W.place(q[0], g(q[0], q[1]), q[1], 0); snap('tower: outside the door, ground ' + T.y.toFixed(2));
      q = loc({ x: T.x, z: T.z }, 0, -1.5, td); to(...q); snap('tower: inside');
      let th = 150 - 6.25; const ys = [];
      for (let i = 0; i < 37; i++) { const a = th * Math.PI / 180; q = loc({ x: T.x, z: T.z }, 2.12 * Math.sin(a), 2.12 * Math.cos(a), td); to(...q, 3); th -= 12.5; if (i % 6 === 5) ys.push(+(W.p.y - T.y).toFixed(2)); }
      out.push({ tag: 'tower: height above tower ground every 6 steps', ys });
      q = loc({ x: T.x, z: T.z }, 1.8, 0, td); to(...q); snap('tower: on the 9 m floor by the east door', { aboveGround: +(W.p.y - T.y).toFixed(2) });
      // along the wall: sample the walker's height against the wall-walk height the ground predicts
      const pts = V.wallPoints(); const i0 = 9, prof = [];
      for (let i = i0; i < i0 + 3; i++) {
        const A = pts[i], B = pts[i + 1];
        for (let k = 1; k <= 7; k++) { const t = k / 7, x = A.x + (B.x - A.x) * t, z = A.z + (B.z - A.z) * t; to(x, z, 12); prof.push([+(W.p.x).toFixed(0), +(W.p.y).toFixed(2), +(A.y + 9 + (B.y - A.y) * t).toFixed(2)]); }
      }
      out.push({ tag: 'wall walk: [x, walker height, expected walk height]', prof });
      return out; }""")
    for l in log: print(json.dumps(l))
    def shot(name, js):
        pg.evaluate("() => { const V = window.__tw, W = V.walker; " + js + "; W.update(0); V.render(); V.render(); }")
        pg.screenshot(path=f'{OUT}/{name}.png')
    shot('h1_farm', "const F = V.FARM, a = F.rot * Math.PI / 180, x = F.x + 3 * Math.cos(a) + 14 * Math.sin(a), z = F.z - 3 * Math.sin(a) + 14 * Math.cos(a); W.place(x, V.groundAt(x, z), z, Math.atan2(-(F.x - x), -(F.z - z)) + 0.15); W.pitch = 0.05")
    shot('h2_witch', "const F = V.WITCH, a = F.rot * Math.PI / 180, x = F.x - 2 * Math.cos(a) + 12 * Math.sin(a), z = F.z + 2 * Math.sin(a) + 12 * Math.cos(a); W.place(x, V.groundAt(x, z), z, Math.atan2(-(F.x - x), -(F.z - z))); W.pitch = 0.2")
    shot('h3_witch_inside', "const F = V.WITCH, a = F.rot * Math.PI / 180, x = F.x + 0 * Math.cos(a) + 1.6 * Math.sin(a), z = F.z + 1.6 * Math.cos(a); W.place(x, V.groundAt(x, z) + 0.8, z, Math.atan2(-(F.x - x), -(F.z - z))); W.pitch = 0.25")
    shot('h4_wall_walk', "const P = V.wallPoints(), A = P[10], B = P[12]; W.place(A.x, A.y + 9.1, A.z, Math.atan2(-(B.x - A.x), -(B.z - A.z))); W.pitch = -0.08")
    shot('h5_wall_from_woods', "const P = V.wallPoints(), A = P[6]; const x = A.x + 8, z = A.z - 26; W.place(x, V.groundAt(x, z), z, Math.atan2(-(A.x - x), -(A.z - z))); W.pitch = 0.18")
    shot('h6_farm_inside', "const F = V.FARM, a = F.rot * Math.PI / 180, x = F.x - 2.2 * Math.cos(a) + 1.6 * Math.sin(a), z = F.z + 2.2 * Math.sin(a) + 1.6 * Math.cos(a); W.place(x, V.groundAt(x, z), z, Math.atan2(-(F.x + 3 * Math.cos(a) - x), -(F.z - 3 * Math.sin(a) - z))); W.pitch = 0.1")
    b.close()
