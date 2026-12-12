import { startViewer } from './kitapp.js';

const css = `
#ui{position:fixed;left:0;right:0;bottom:0;padding:10px 12px calc(10px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:8px;
  background:linear-gradient(to top,rgba(20,7,20,.92),rgba(20,7,20,.55) 70%,rgba(20,7,20,0));font:14px/1.3 system-ui,-apple-system,Segoe UI,sans-serif;color:#eadcf0}
#ttl{position:fixed;left:14px;top:12px;font:600 15px/1.2 Georgia,serif;letter-spacing:.06em;color:#f0e2f4;text-shadow:0 1px 6px #000;pointer-events:none}
#ttl small{display:block;font:400 11px/1.4 system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;opacity:.65}
.row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
#modes{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}#modes::-webkit-scrollbar{display:none}#modes .chip{flex:none;padding:6px 10px}
#sub{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}#sub::-webkit-scrollbar{display:none}#sub .chip{flex:none}
.chip{border:1px solid rgba(234,220,240,.28);background:rgba(40,18,38,.6);color:#eadcf0;border-radius:16px;padding:6px 11px;font:inherit;cursor:pointer;min-height:34px}
.chip.on{background:#c9a35a;border-color:#c9a35a;color:#1a1008}
#note{font-size:12.5px;opacity:.8;min-height:1.3em}
#numBtn{position:fixed;right:12px;top:12px;font-size:12.5px;min-height:30px;padding:4px 10px}
.sw{display:inline-block;width:14px;height:14px;border-radius:50%;margin-right:6px;vertical-align:-2px;border:1px solid rgba(255,255,255,.35)}
#panel{position:fixed;right:12px;top:58px;max-width:min(320px,80vw);max-height:60vh;overflow:auto;background:rgba(24,9,22,.9);border:1px solid rgba(234,220,240,.2);
  border-radius:10px;padding:10px 12px;font:12.5px/1.5 system-ui,sans-serif;color:#eadcf0;display:none}
#panel td:last-child{text-align:right;padding-left:14px;font-variant-numeric:tabular-nums}
#load{position:fixed;inset:0;display:grid;place-items:center;color:#eadcf0;font:15px Georgia,serif;letter-spacing:.05em;background:#2a1030}
#joy{position:fixed;left:22px;bottom:calc(84px + env(safe-area-inset-bottom));width:124px;height:124px;border-radius:50%;border:1.5px solid rgba(234,220,240,.35);
  background:rgba(30,12,28,.35);display:none;touch-action:none}
#joy i{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:rgba(234,220,240,.55)}
#hint{position:fixed;left:50%;top:56px;transform:translateX(-50%);font:12.5px system-ui,sans-serif;color:#eadcf0;opacity:.75;display:none;text-align:center;pointer-events:none;text-shadow:0 1px 4px #000}
#cross{position:fixed;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:rgba(255,240,250,.6);display:none;pointer-events:none}
`;
document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
document.body.insertAdjacentHTML('beforeend', `
<div id="load">Laying out the pieces…</div>
<div id="ttl">The Ruin Kit<small>Thariea · pieces that snap together</small></div>
<div id="hint">Drag to look · stick or W A S D to walk · Shift runs</div><div id="cross"></div>
<div id="panel"></div><button class="chip" id="numBtn">Numbers</button><div id="joy"><i></i></div>
<div id="ui">
  <div class="row" id="modes"></div>
  <div class="row" id="sub"></div>
  <div id="note"></div>
</div>`);

const NICE = { altar_great: 'Great altar (town)', altar_dome: 'Domed altar (town)', altar_grove: 'Grove altar (swallowed by an oak)', altar_blight: 'Corrupted altar', giant_oak: 'Giant oak', giant_oak_wide: 'Giant oak (wide)', giant_redwood: 'Giant redwood', giant_redwood_twin: 'Giant redwood (twin top)', giant_sequoia: 'Giant sequoia', blight_giant: 'Corrupted blossom giant', blight_weeping: 'Corrupted weeping giant', blight_heart: 'The Heart (corrupted)', blight_snag: 'Corrupted dead giant', giant_mushroom: 'Giant mushroom', giant_mushroom_cluster: 'Giant mushroom cluster', blight_crystals: 'Corruption crystals', blight_colossus: 'The Colossus', giant_dead_oak: 'Giant dead oak', giant_snag: 'Giant snag (walk-in hollow)', giant_stump: 'Hollow stump (walk-in)', giant_fallen: 'Fallen giant', hut_farm: 'Farmstead', hut_witch: "Witch's hut", tree_oak: 'Oak', tree_pine: 'Pine', tree_dead: 'Dead tree', wall_slope_16m_up2m: 'Slope wall +2 m', wall_slope_16m_up4m: 'Slope wall +4 m', wall_joint_pier: 'Wall joint', tower_footing: 'Tower footing', wall_4m: 'Wall 4 m', wall_8m: 'Wall 8 m', wall_16m: 'Wall 16 m', wall_24m: 'Wall 24 m', wall_32m: 'Wall 32 m', wall_ruin_24m: 'Ruined wall 24 m', wall_end_ruin: 'Wall end (ruin)',
  hut_round: 'Round hut', hut_long: 'Cottage', hut_ruin: 'Ruined cottage', wall_broken_8m: 'Broken wall', wall_corner: 'Wall corner', tower: 'Tower', tower_corner: 'Corner tower',
  tower_ruin: 'Ruined tower', gate_block: 'Gate block', keep_great_hall: 'Keep (great hall)', prop_banner: 'Banner' };

setTimeout(() => {
  try {
    const V = startViewer(document.getElementById('view'));
    window.__tw = V; window.__twReady = true;
    document.getElementById('load').remove();
    const modes = document.getElementById('modes'), sub = document.getElementById('sub'), note = document.getElementById('note');
    const joy = document.getElementById('joy'), knob = joy.querySelector('i'), hint = document.getElementById('hint'), cross = document.getElementById('cross'), panel = document.getElementById('panel');
    const fmt = (n) => Math.round(n).toLocaleString();
    const chips = (host, list, onPick, onIdx = 0) => {
      host.innerHTML = '';
      list.forEach(([k, label], i) => { const b = document.createElement('button'); b.className = 'chip' + (i === onIdx ? ' on' : ''); b.textContent = label;
        b.dataset.k = k; b.onclick = () => { if (k !== 'size') host.querySelectorAll('.chip').forEach((c) => { if (c.dataset.k !== 'size') c.classList.toggle('on', c === b); }); onPick(k); }; host.appendChild(b); });
    };
    const walkUI = (on) => { joy.style.display = on ? 'block' : 'none'; hint.style.display = cross.style.display = on ? 'block' : 'none'; };
    function castle() {
      V.setWalk(false); V.setMode('castle'); walkUI(false); panel.style.display = 'none';
      chips(sub, [['three', '¾'], ['front', 'Front'], ['gate', 'Gatehouse'], ['bailey', 'Inside'], ['bird', 'From above']], (k) => V.setView(k));
      V.setView('three'); const st = V.stats.scene('castle');
      note.textContent = `${st.copies} copies of ${st.kinds} pieces make this castle.`;
    }
    function village() {
      V.setWalk(false); V.setMode('village'); walkUI(false); panel.style.display = 'none';
      chips(sub, [['vthree', '¾'], ['vfront', 'Front'], ['vlane', 'Lane'], ['vhuts', 'Huts'], ['vbird', 'From above']], (k) => V.setView(k));
      V.setView('vthree'); const st = V.stats.scene('village');
      note.textContent = `${st.copies} copies of ${st.kinds} pieces: long walls, the same gatehouse, 12 huts.`;
    }
    function wilds() {
      V.setWalk(false); V.setMode('wilds'); walkUI(false); panel.style.display = 'none';
      chips(sub, [['wthree', '¾'], ['wwall', 'Hill wall'], ['wfarm', 'Farmstead'], ['wwitch', "Witch's hut"]], (k) => V.setView(k));
      V.setView('wthree');
      note.textContent = 'A wall that climbs and drops with the hills, woods, a lonely farm and a witch in the trees.';
    }
    function cwood() {
      V.setWalk(false); V.setMode('cwood'); walkUI(false); panel.style.display = 'none';
      chips(sub, [['cw_three', 'Whole map'], ['cw_bird', 'From above'], ['cw_col', 'The Colossus'], ['cw_westv', 'Fallen Crown'], ['cw_eastv', 'Castle town'], ['cw_riverv', 'The river']], (k) => V.setView(k));
      V.setView('cw_three');
      note.textContent = 'The Colossus Wood, at its real place on the Aethermoor map between Northwood and Dawnroost: the Colossus ringed by corrupted giants, then old growth, two towns, the river, and the ten epic altars.';
    }
    function map() {
      V.setWalk(false); V.setMode('world'); walkUI(false); panel.style.display = 'none';
      chips(sub, [['wo_three', '¾'], ['wo_cross', 'From the road'], ['wo_west', 'West'], ['wo_east', 'East'], ['wo_bird', 'From above']], (k) => V.setView(k));
      V.setView('wo_three');
      note.textContent = 'One land: the Colossus in the north, the Fallen Crown and the Wilds to the west, the two forests to the east, the castle and the village by the road, and the ten altars along it.';
    }
    function altars() {
      V.setWalk(false); V.setMode('altars'); walkUI(false); panel.style.display = 'none';
      chips(sub, [['athree', '¾'], ['agreat', 'Great altar'], ['adome', 'Domed altar'], ['ainside', 'Under the dome'], ['agrove', 'Grove altar'], ['ablight', 'Corrupted altar'], ['abird', 'From above']], (k) => V.setView(k));
      V.setView('athree');
      note.textContent = 'The altars, grown to the size of this world: a great altar and a domed altar for the two towns, and two old ones the giant trees have swallowed.';
    }
    function colossus() {
      V.setWalk(false); V.setMode('colossus'); walkUI(false); panel.style.display = 'none';
      chips(sub, [['cthree', '¾'], ['cpath', 'From the path'], ['cnear', 'Coming close'], ['cfoot', 'At the crystal'], ['cvines', 'The vines'], ['cside', 'From the hills'], ['cbird', 'From above']], (k) => V.setView(k));
      V.setView('cthree'); const st = V.stats.scene('colossus');
      note.textContent = `The Colossus: one corrupted tree 216 m tall on a mountain of crystal. ${st.copies} things in the valley; the giants round it are 40–50 m.`;
    }
    function blight() {
      V.setWalk(false); V.setMode('blight'); walkUI(false); panel.style.display = 'none';
      chips(sub, [['bthree', '¾'], ['bpath', 'The path in'], ['bdeep', 'Going deeper'], ['bheart', 'The Heart'], ['bunder', 'Under the Heart'], ['bbird', 'From above']], (k) => V.setView(k));
      V.setView('bthree'); const st = V.stats.scene('blight');
      note.textContent = `The Corrupted Old Growth: the corruption deepens toward the Heart. ${st.copies} things, ${V.SCENES.blight.motes} motes of light.`;
    }
    function forest() {
      V.setWalk(false); V.setMode('forest'); walkUI(false); panel.style.display = 'none';
      chips(sub, [['fthree', '¾'], ['fpath', 'The path'], ['fsnag', 'Snag'], ['fclear', 'Clearing'], ['felder', 'The Elder'], ['fbird', 'From above']], (k) => V.setView(k));
      V.setView('fthree'); const st = V.stats.scene('forest'), L = V.SCENES.forest.lodState;
      note.textContent = `The Old Growth: ${st.used ? Object.entries(st.used).filter(([k]) => k.startsWith('giant')).reduce((a, [, n]) => a + n, 0) : 0} giants and ${st.copies} things in all. Giants near you are drawn in full, far ones light.`;
    }
    function ruins() {
      V.setWalk(false); V.setMode('ruins'); walkUI(false); panel.style.display = 'none';
      chips(sub, [['rthree', '¾'], ['rgate', 'Gate'], ['rtown', 'Lower town'], ['rtree', 'Lantern Tree'], ['rcrown', 'Crown'], ['rbird', 'From above']], (k) => V.setView(k));
      V.setView('rthree'); const st = V.stats.scene('ruins');
      note.textContent = `The Fallen Crown: a ruined hill-city of three walls. ${st.copies} copies of ${st.kinds} pieces, ${V.stats.lanternTree.count} lanterns in the tree.`;
    }
    function shelf() {
      V.setWalk(false); V.setMode('shelf'); walkUI(false);
      const pick = (k) => { const s = V.showPiece(k), far = V.built[k + '_far']; note.textContent = `${NICE[k]}: ${fmt(s.tris)} triangles${far ? ` (far version ${fmt(far.tris)})` : ''} · ${s.size.x.toFixed(1)} × ${s.size.z.toFixed(1)} m, ${s.size.y.toFixed(1)} m tall`; };
      const keys = Object.keys(V.built).filter((k) => !k.endsWith('_far'));
      const pickAny = (k) => { if (!k.startsWith('epic')) return pick(k); note.textContent = 'Opening the altar…';
        V.showEpic(+k.slice(4)).then((s) => { if (s) note.textContent = `${s.name} (epic altar): ${fmt(s.tris)} triangles · ${s.size.x.toFixed(1)} × ${s.size.z.toFixed(1)} m, ${s.size.y.toFixed(1)} m tall`; }); };
      chips(sub, [...V.EPIC_NAMES.map(([i, n]) => ['epic' + i, n]), ...keys.map((k) => [k, NICE[k] || k])], pickAny); pickAny('epic1');
    }
    function colours() {
      const list = Object.entries(V.PRESETS);
      sub.innerHTML = '';
      for (const [k, P] of list) {
        const b = document.createElement('button'); b.className = 'chip' + (k === V.preset ? ' on' : '');
        b.innerHTML = `<span class="sw" style="background:linear-gradient(${P.sky[0]},${P.sky[2]})"></span>${P.name}`;
        b.onclick = async () => { sub.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === b)); await V.applyPreset(k); note.textContent = `${P.name} — colours from ${P.from}.`; };
        sub.appendChild(b);
      }
      const P = V.PRESETS[V.preset]; note.textContent = `${P.name} — colours from ${P.from}. Same pieces, same files; only the colours change.`;
    }
    function walk() {
      walkUI(true); panel.style.display = 'none';
      const vil = V.current === 'village', wil = V.current === 'wilds';
      if (V.current === 'cwood') {
        let flying = false; const fly = document.createElement('button');
        chips(sub, [['cw_foot', 'Foot of the Colossus'], ['cw_stair', 'Stair vine'], ['cw_crown', 'Crown altar'], ['cw_west', 'West road'], ['cw:ruins:rgate', 'Fallen Crown gate'], ['cw_east', 'East road'], ['cw:castle:road', 'Castle gate'],
          ['cw_kit0', 'Great altar'], ['cw_kit1', 'Domed altar'], ['cw_kit2', 'Grove altar'], ['cw_kit3', 'Corrupted altar'], ['cw_river', 'The river'], ...V.EPIC_NAMES.map(([i, n]) => ['cw_alt' + i, n])], (k) => V.setWalk(true, k));
        fly.className = 'chip'; fly.textContent = 'Fly'; fly.onclick = () => { flying = !flying; V.setFly(flying); fly.classList.toggle('on', flying);
          note.textContent = flying ? 'Flying: go where you look. Look up and go forward to climb. Hold to run fast (Shift on a keyboard); Space rises, C sinks.' : 'Walking again: you drop to the ground.'; };
        sub.insertBefore(fly, sub.firstChild); V.setFly(false); V.setWalk(true, 'cw_foot');
        note.textContent = 'You are 2 m tall. Walk the roads, or tap Fly to fly anywhere over the map.'; return; }
      if (V.current === 'world') {
        chips(sub, [['w_cross', 'Crossroads'], ...V.EPIC_NAMES.map(([i, n]) => ['w_alt' + i, n]), ['w:colossus:cpath', 'Colossus path'], ['w:blight:bpath', 'Corrupted path'], ['w:forest:fpath', 'Old Growth path'],
          ['w:ruins:rgate', 'Fallen Crown gate'], ['w:castle:road', 'Castle gate'], ['w:village:lane', 'Village lane'], ['w:wilds:farm', 'Wilds farm']], (k) => V.setWalk(true, k));
        V.setWalk(true, 'w_cross');
        note.textContent = 'You are 2 m tall. Follow the road: every place on the map is joined, and each altar opens up as you come near.'; return; }
      if (V.current === 'altars') { chips(sub, [['agreat', 'Great altar'], ['adome', 'Domed altar'], ['agrove', 'Grove altar'], ['ablight', 'Corrupted altar']], (k) => V.setWalk(true, k)); V.setWalk(true, 'agreat');
        note.textContent = 'You are 2 m tall. Climb the steps onto the star floor of each altar.'; return; }
      if (V.current === 'colossus') { chips(sub, [['cpath', 'The path in'], ['cfoot', 'At the crystal'], ['cstair', 'Stair vine'], ['ctop', 'Top of the stair'], ['ccrown', 'Crown altar']], (k) => V.setWalk(true, k)); V.setWalk(true, 'cpath');
        note.textContent = 'You are 2 m tall. Walk the path to the foot of the crystal mountain.'; return; }
      if (V.current === 'blight') { chips(sub, [['bpath', 'The path in'], ['bturn', 'Where it turns'], ['bdeep', 'The deep'], ['bheart', 'Before the Heart']], (k) => V.setWalk(true, k)); V.setWalk(true, 'bpath');
        note.textContent = 'You are 2 m tall. Follow the old path in; the corruption deepens as you go.'; return; }
      if (V.current === 'forest') { chips(sub, [['fpath', 'The path'], ['fsnag', 'By the snag'], ['finsnag', 'Inside the snag'], ['fclear', 'The clearing'], ['fstump', 'By the stump'], ['finstump', 'Inside the stump'], ['ffallen', 'Fallen giant']], (k) => V.setWalk(true, k)); V.setWalk(true, 'fpath');
        note.textContent = 'You are 2 m tall. Walk the old path north to the clearing; the snag and the stump have doorways you can walk through.'; return; }
      if (V.current === 'ruins') { chips(sub, [['rgate', 'Road to the gate'], ['rtown', 'Lower town'], ['rstair', 'Terrace stair'], ['rterrace', 'Middle terrace'], ['rtree', 'Lantern Tree'], ['rcrown', 'The crown']], (k) => V.setWalk(true, k)); V.setWalk(true, 'rgate');
        note.textContent = 'You are 2 m tall. Through the gate, then up each terrace by a tower stair: in at the bottom door, out at the top onto the next street.'; return; }
      if (wil) { chips(sub, [['farm', 'Farmstead'], ['witch', "Witch's hut"], ['woods', 'Woods'], ['htower', 'Tower door'], ['hillwall', 'Hill wall walk']], (k) => V.setWalk(true, k)); V.setWalk(true, 'farm');
        note.textContent = 'You are 2 m tall. Walk up the hills; climb a tower stair to walk the wall as it rises and falls.'; return; }
      chips(sub, vil ? [['road', 'Road'], ['lane', 'Lane'], ['hut', 'Cottage door'], ['stair', 'Wall stair'], ['vwall', 'Wall walk']]
        : [['road', 'Road'], ['bailey', 'Courtyard'], ['keep', 'Hall door'], ['tower', 'Gate tower'], ['wall', 'Wall walk']], (k) => V.setWalk(true, k));
      V.setWalk(true, 'road');
      note.textContent = vil ? 'You are 2 m tall. Huts are open to walk into; stone stairs on the long walls climb to the wall walk.' : 'You are 2 m tall. Gate towers have doors from the courtyard; their stairs climb to the wall walk.';
    }
    function size() {
      const st = V.stats, sc = st.scene(V.current);
      if (V.current === 'world') {
        const R = V.WM.REGIONS.map((r) => `<tr><td>${r.name}</td><td>${fmt(V.SCENES[r.key].tris)}</td></tr>`).join('');
        panel.innerHTML = `<b>On the map</b><table>${R}<tr><td>Trees and old stones between them</td><td>${fmt(V.SCENES.between.tris)}</td></tr><tr><td>Ground between them</td><td>${fmt(sc.mapGround)}</td></tr><tr><td>Road, lanes, altar pads</td><td>${fmt(sc.roads)}</td></tr>` +
          `<tr><td>Epic altars open now (${sc.altarsOpen.length} of 10)</td><td>${fmt(sc.altarTris)}</td></tr><tr><td><b>Triangles in all</b></td><td><b>${fmt(sc.tris + sc.altarTris)}</b></td></tr></table>` +
          `<div style="opacity:.75;margin-top:6px">${sc.copies} copies of ${sc.kinds} pieces. Far giants are drawn light, places far from you aren't drawn while you walk, and an altar opens only when you're within about 180 m (three at a time).</div>`;
        panel.style.display = panel.style.display === 'block' ? 'none' : 'block'; return;
      }
      panel.innerHTML = `<b>Pieces in this scene</b><table>` + Object.entries(sc.used).map(([k, n]) => `<tr><td>${NICE[k]} × ${n}</td><td>${fmt(st.pieces[k])}</td></tr>`).join('') +
        (V.current === 'ruins' ? `<tr><td>His lanterns × ${st.lanternTree.count}</td><td>${fmt(st.lanternTree.tris / Math.max(1, st.lanternTree.count))}</td></tr>` : '') +
        `<tr><td><b>Triangles drawn</b></td><td><b>${fmt(sc.tris)}</b></td></tr></table>` +
        `<div style="opacity:.75;margin-top:6px">Triangles are per piece. Every copy reuses its piece and the one shared texture pack, so a copy adds only a position.</div>`;
      panel.style.display = panel.style.display === 'block' ? 'none' : 'block';
    }
    chips(modes, [['cwood', 'Colossus Wood'], ['map', 'The Map'], ['altars', 'Altars'], ['colossus', 'Colossus'], ['blight', 'Corrupted'], ['forest', 'Old Growth'], ['ruins', 'Fallen Crown'], ['castle', 'Castle'], ['village', 'Village'], ['wilds', 'Wilds'], ['shelf', 'Pieces'], ['walk', 'Walk'], ['colours', 'Colours']], (k) => {
      panel.style.display = 'none'; numBtn.classList.remove('on');
      ({ cwood, map, altars, colossus, blight, forest, ruins, castle, village, wilds, shelf, walk, colours })[k]();
    });
    const numBtn = document.getElementById('numBtn');
    numBtn.onclick = () => { size(); numBtn.classList.toggle('on', panel.style.display === 'block'); };
    cwood();
    let jid = null;
    const setJ = (e) => { const r = joy.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const m = Math.hypot(x, y); V.walker.joyRun = m > 1.15; if (m > 1) { x /= m; y /= m; } V.walker.joy.x = x; V.walker.joy.y = -y; knob.style.transform = `translate(${x * 36}px,${y * 36}px)`; };
    joy.addEventListener('pointerdown', (e) => { jid = e.pointerId; joy.setPointerCapture(e.pointerId); setJ(e); e.stopPropagation(); });
    joy.addEventListener('pointermove', (e) => { if (e.pointerId === jid) setJ(e); });
    const jend = (e) => { if (e.pointerId !== jid) return; jid = null; V.walker.joy.x = V.walker.joy.y = 0; V.walker.joyRun = false; knob.style.transform = ''; };
    joy.addEventListener('pointerup', jend); joy.addEventListener('pointercancel', jend);
  } catch (e) { window.__twError = String(e && e.stack || e); console.error(e); document.getElementById('load').textContent = 'Could not build: ' + e.message; }
}, 30);
