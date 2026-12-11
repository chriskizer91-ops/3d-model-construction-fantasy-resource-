# THE COLOSSUS walk test: the path in from the south, then up the stair vine: round the crystal mountain, onto the
# plateau, once round the trunk to the landing where the great limbs part. Feet against every step.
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
    pg.evaluate("async () => { for (const id of ['ui','ttl','numBtn']) { const e = document.getElementById(id); if (e) e.style.display='none'; } await window.__tw.ready; window.__tw.setMode('colossus'); window.__tw.setWalk(true, 'cpath'); }")
    log = pg.evaluate("""() => {
      const V = window.__tw, W = V.walker, M = V.CO, out = [], C = V.SCENES.colossus.plan[0], S = V.built.blight_colossus.stair.map(([x, y, z]) => [x + C.x, y + C.y, z + C.z]);
      window.__stair = S;
      const snap = (tag, x, z) => { const o = { tag, x: +W.p.x.toFixed(1), y: +W.p.y.toFixed(2), z: +W.p.z.toFixed(1), aboveValleyFloor: +(W.p.y - C.y).toFixed(2) }; if (x !== undefined) o.reached = Math.hypot(W.p.x - x, W.p.z - z) < 0.5; out.push(o); };
      const to = (x, z, maxS = 60) => { for (let t = 0; t < maxS; t += 0.04) { const dx = x - W.p.x, dz = z - W.p.z; if (Math.hypot(dx, dz) < 0.12) break; W.yaw = Math.atan2(-dx, -dz); W.keys.KeyW = true; W.update(0.04); } W.keys.KeyW = false; };
      W.place(M.pathX(275), M.ground(M.pathX(275), 275), 275, 0); snap('south end of the path');
      for (let z = 270; z >= 60; z -= 6) to(M.pathX(z), z);
      snap('end of the path'); to(S[0][0], S[0][2] + 3); snap('at the foot of the stair vine');
      let worst = 0, n = 0, missed = 0;
      for (let i = 0; i < S.length; i++) { to(S[i][0], S[i][2], 8); n++; const off = W.p.y - S[i][1]; if (Math.hypot(W.p.x - S[i][0], W.p.z - S[i][2]) > 0.5) missed++; else worst = Math.max(worst, Math.abs(off));
        if ([Math.round(S.length * 0.25), Math.round(S.length * 0.5), Math.round(S.length * 0.75)].includes(i)) snap('on the stair, step ' + i + ' of ' + S.length);
        if (i > 0 && S[i - 1][1] < C.y + 44 && S[i][1] >= C.y + 44) snap('reached the crystal plateau (44 m)'); }
      snap('top of the stair', S[S.length - 1][0], S[S.length - 1][2]);
      out.push({ tag: 'every step: feet vs the step top (m), steps not reached', worst: +worst.toFixed(2), missed, steps: n });
      const Cr = V.built.blight_colossus.crown, cx = Cr.x + C.x, cz = Cr.z + C.z, fx = cx + Cr.out[0] * 4.6, fz = cz + Cr.out[1] * 4.6;
      to(fx, fz, 30); snap('onto the crown altar floor, before the altar', fx, fz);
      to(cx, cz, 10); out.push({ tag: 'walking into the crown altar: stopped this far from its middle (m)', d: +Math.hypot(W.p.x - cx, W.p.z - cz).toFixed(2) });
      to(cx + Cr.out[0] * 14, cz + Cr.out[1] * 14, 10); out.push({ tag: 'walking off the open edge: stopped this far from the middle (floor is 8.5 m to its corners)', d: +Math.hypot(W.p.x - cx, W.p.z - cz).toFixed(2), y: +(W.p.y - C.y).toFixed(2) });
      return out; }""")
    for l in log: print(json.dumps(l))
    def shot(name, js):
        pg.evaluate("() => { const V = window.__tw, W = V.walker, S = window.__stair; " + js + "; W.update(0); V.render(); }"); pg.screenshot(path=f'{OUT}/{name}.jpg', type='jpeg', quality=86, timeout=240000)
    shot('s1_foot', "const q = S[0]; W.place(q[0] - 6, q[1] - 0.25, q[2] + 14, -0.35); W.pitch = 0.42")
    shot('s2_climbing', "const i = Math.round(S.length * 0.3), q = S[i], n = S[i + 6]; W.place(q[0], q[1], q[2], Math.atan2(-(n[0] - q[0]), -(n[2] - q[2]))); W.pitch = 0.1")
    shot('s3_trunk', "const i = Math.round(S.length * 0.7), q = S[i], n = S[i + 6]; W.place(q[0], q[1], q[2], Math.atan2(-(n[0] - q[0]), -(n[2] - q[2]))); W.pitch = 0.25")
    shot('s4_view_from_top', "const q = S[S.length - 1]; W.place(q[0], q[1], q[2], Math.PI); W.pitch = -0.32")
    b.close()
