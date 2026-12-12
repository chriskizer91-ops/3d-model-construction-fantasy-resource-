# THE COLOSSUS WOOD walk test: a 2 m person walks each road from its town gate to the foot of the Colossus, climbs the
# stair vine to the crown altar, walks up to an epic altar; then flies: up, across the map, down into the ground.
import json, os, sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--js-flags=--max-old-space-size=5000'])
    pg = b.new_page(viewport={'width': 480, 'height': 300})
    def serve(route):
        name = route.request.url.split('tower.local/')[-1] or 'index.html'; path = os.path.join('/home/claude/kit/out', name)
        route.fulfill(status=200, body=open(path, 'rb').read(), headers={'content-type': 'text/html'}) if os.path.isfile(path) else route.fulfill(status=404, body='')
    pg.route('http://tower.local/**', serve); pg.goto('http://tower.local/index.html')
    pg.wait_for_function('window.__twReady === true || window.__twError', timeout=600000)
    pg.evaluate("async () => { await window.__tw.ready; window.__tw.setMode('cwood'); window.__tw.setFly(false); window.__tw.setWalk(true, 'cw_foot'); }")
    log = pg.evaluate("""() => {
      const V = window.__tw, W = V.walker, CW = V.CW, out = [];
      const to = (x, z, maxS = 30) => { for (let t = 0; t < maxS; t += 0.05) { const dx = x - W.p.x, dz = z - W.p.z; if (Math.hypot(dx, dz) < 0.15) break; W.yaw = Math.atan2(-dx, -dz); W.keys.ShiftLeft = true; W.keys.KeyW = true; W.update(0.05); if (((t * 20) | 0) % 40 === 0) V.cwNear(W.p.x, W.p.z); } W.keys.KeyW = false; W.keys.ShiftLeft = false; return Math.hypot(x - W.p.x, z - W.p.z); };
      for (const [k, R, from, label] of [[0, CW.ROADS[0], 'cw:ruins:rgate', 'west road: Fallen Crown gate to the Colossus'], [1, CW.ROADS[1], 'cw:castle:road', 'east road: castle gate to the Colossus']]) {
        V.setWalk(true, from); const start = [+W.p.x.toFixed(1), +W.p.z.toFixed(1)]; let worst = 0, stuck = 0, lo = 1e9, hi = -1e9, len = 0, px = W.p.x, pz = W.p.z;
        for (const q of R.pts) { const miss = to(q.x, q.z); if (miss > 0.6) stuck++; worst = Math.max(worst, Math.abs(W.p.y - CW.ground(W.p.x, W.p.z))); lo = Math.min(lo, W.p.y); hi = Math.max(hi, W.p.y); len += Math.hypot(W.p.x - px, W.p.z - pz); px = W.p.x; pz = W.p.z; }
        out.push({ walk: label, start, end: [+W.p.x.toFixed(1), +W.p.z.toFixed(1)], metres_walked: Math.round(len), road_points_not_reached: stuck, of: R.pts.length, lowest_m: +lo.toFixed(1), highest_m: +hi.toFixed(1), feet_vs_ground_worst_m: +worst.toFixed(2) });
      }
      // the stair vine to the crown altar
      const C = CW.COL, Bc = V.built.blight_colossus, S = Bc.stair.map(([x, y, z]) => [x + C.x, y + C.y, z + C.z]); V.setWalk(true, 'cw_stair'); V.cwNear(W.p.x, W.p.z);
      let miss = 0, worst = 0; for (const s of S) { const m = to(s[0], s[2], 6); if (m > 0.5) miss++; else worst = Math.max(worst, Math.abs(W.p.y - s[1])); }
      const Cr = Bc.crown, fx = C.x + Cr.x + Cr.out[0] * 4.6, fz = C.z + Cr.z + Cr.out[1] * 4.6; to(fx, fz, 30);
      out.push({ walk: 'stair vine to the crown altar', steps: S.length, steps_not_reached: miss, feet_vs_step_worst_m: +worst.toFixed(2), on_the_crown_floor_m_above_the_colossus_clearing: +(W.p.y - C.y).toFixed(2), reached: Math.hypot(W.p.x - fx, W.p.z - fz) < 0.5 });
      // an epic altar: walk up to it from in front (it opens as you come near)
      return out; }""")
    for l in log: print(json.dumps(l))
    # the Sun Shrine: walk from 15 m in front at it, after it has loaded
    pg.evaluate("() => { const V = window.__tw; V.setWalk(true, 'cw_alt5'); V.cwTick(); }")
    for _ in range(40):
        if pg.evaluate("() => { const V = window.__tw; V.cwTick(); return !!V.cw.epics.find((e) => e.id === 5).obj; }"): break
        pg.wait_for_timeout(1500)
    print(json.dumps(pg.evaluate("""() => { const V = window.__tw, W = V.walker, E = V.cw.epics.find((e) => e.id === 5);
      for (let t = 0; t < 12; t += 0.05) { const dx = E.x - W.p.x, dz = E.z - W.p.z; W.yaw = Math.atan2(-dx, -dz); W.keys.KeyW = true; W.update(0.05); } W.keys.KeyW = false;
      return { walk: 'up to ' + E.name, loaded: !!E.obj, stopped_m_from_its_middle: +Math.hypot(W.p.x - E.x, W.p.z - E.z).toFixed(2), standing_m_above_its_pad: +(W.p.y - E.y).toFixed(2) }; }""")))
    # flying
    print(json.dumps(pg.evaluate("""() => { const V = window.__tw, W = V.walker, CW = V.CW, o = {};
      V.setWalk(true, 'cw_foot'); V.setFly(true); const y0 = W.p.y, x0 = W.p.x, z0 = W.p.z; W.pitch = 0.5; W.yaw = Math.PI;   // facing +z... look up
      for (let t = 0; t < 10; t += 0.05) { W.keys.KeyW = true; W.update(0.05); } W.keys.KeyW = false;
      o.fly_10s_looking_up = { climbed_m: +(W.p.y - y0).toFixed(1), moved_m: +Math.hypot(W.p.x - x0, W.p.z - z0).toFixed(1) };
      W.pitch = 0; const x1 = W.p.x; W.yaw = Math.PI / 2;   // facing -x (west), fast
      for (let t = 0; t < 10; t += 0.05) { W.keys.KeyW = true; W.keys.ShiftLeft = true; W.update(0.05); } W.keys.KeyW = W.keys.ShiftLeft = false;
      o.fly_10s_fast = { moved_m: +Math.abs(W.p.x - x1).toFixed(1), at_x: +W.p.x.toFixed(1), held_at_the_edge: W.p.x <= CW.PLAY[0] - 250 + 0.01 };
      W.pitch = -1.3; for (let t = 0; t < 20; t += 0.05) { W.keys.KeyW = true; W.keys.ShiftLeft = true; W.update(0.05); } W.keys.KeyW = W.keys.ShiftLeft = false;
      o.dive_into_the_ground = { feet_above_ground_m: +(W.p.y - CW.ground(W.p.x, W.p.z)).toFixed(2) };
      V.setFly(false); for (let t = 0; t < 2; t += 0.05) W.update(0.05); o.walking_again = { feet_above_ground_m: +(W.p.y - CW.ground(W.p.x, W.p.z)).toFixed(2) };
      return o; }""")))
    print(json.dumps(pg.evaluate("() => ({ walking_shapes_built: window.__tw.cw.tiles.size + ' forest squares of 160 m' })")))
    b.close()
