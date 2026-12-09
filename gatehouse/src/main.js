import { startViewer } from './gapp.js';

const css = `
#ui{position:fixed;left:0;right:0;bottom:0;padding:10px 12px calc(10px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:8px;
  background:linear-gradient(to top,rgba(18,6,16,.92),rgba(18,6,16,.55) 70%,rgba(18,6,16,0));font:14px/1.3 system-ui,-apple-system,Segoe UI,sans-serif;color:#eadcf0}
#ttl{position:fixed;left:14px;top:12px;font:600 15px/1.2 Georgia,serif;letter-spacing:.06em;color:#f0e2f4;text-shadow:0 1px 6px #000;pointer-events:none}
#ttl small{display:block;font:400 11px/1.4 system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;opacity:.65}
.row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.chip{border:1px solid rgba(234,220,240,.28);background:rgba(40,18,38,.6);color:#eadcf0;border-radius:16px;padding:6px 11px;font:inherit;cursor:pointer;min-height:34px}
.chip.on{background:#c9a35a;border-color:#c9a35a;color:#1a1008}
#note{font-size:12.5px;opacity:.8;min-height:1.3em}
#panel{position:fixed;right:12px;top:12px;max-width:min(320px,80vw);max-height:60vh;overflow:auto;background:rgba(24,9,22,.9);border:1px solid rgba(234,220,240,.2);
  border-radius:10px;padding:10px 12px;font:12.5px/1.5 system-ui,sans-serif;color:#eadcf0;display:none}
#panel td:last-child{text-align:right;padding-left:14px;font-variant-numeric:tabular-nums}
#load{position:fixed;inset:0;display:grid;place-items:center;color:#eadcf0;font:15px Georgia,serif;letter-spacing:.05em;background:#21081f}
#joy{position:fixed;left:22px;bottom:calc(84px + env(safe-area-inset-bottom));width:124px;height:124px;border-radius:50%;border:1.5px solid rgba(234,220,240,.35);
  background:rgba(30,12,28,.35);display:none;touch-action:none}
#joy i{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:rgba(234,220,240,.55)}
#hint{position:fixed;left:50%;top:56px;transform:translateX(-50%);font:12.5px system-ui,sans-serif;color:#eadcf0;opacity:.75;display:none;text-align:center;pointer-events:none;text-shadow:0 1px 4px #000}
#cross{position:fixed;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:rgba(255,240,250,.6);display:none;pointer-events:none}
`;
document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
document.body.insertAdjacentHTML('beforeend', `
<div id="load">Laying the stones…</div>
<div id="ttl">The Castle Gatehouse<small>Thariea · U4 · built stone by stone</small></div>
<div id="hint">Drag to look · stick or W A S D to walk · Shift runs</div><div id="cross"></div>
<div id="panel"></div><div id="joy"><i></i></div>
<div id="ui">
  <div class="row" id="views"></div>
  <div class="row" id="spots" style="display:none"></div>
  <div id="note">Orbit with a finger or the mouse. Walk puts you in at 2 m tall.</div>
  <div class="row"><button class="chip" id="walk">Walk around</button><button class="chip" id="pieces">Piece count</button></div>
</div>`);

setTimeout(() => {
  try {
    const V = startViewer(document.getElementById('view'));
    window.__tw = V; window.__twReady = true;
    document.getElementById('load').remove();
    const vb = document.getElementById('views'), sp = document.getElementById('spots'), note = document.getElementById('note');
    const views = [['three', '¾'], ['front', 'Front'], ['rear', 'Rear'], ['left', 'Left'], ['right', 'Right'], ['passage', 'Passage']];
    for (const [k, label] of views) {
      const b = document.createElement('button'); b.className = 'chip' + (k === 'three' ? ' on' : ''); b.textContent = label;
      b.onclick = () => { V.setView(k); vb.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === b)); };
      vb.appendChild(b);
    }
    for (const [k, label] of [['road', 'Road'], ['tower', 'Tower room'], ['roof', 'Tower roof']]) {
      const b = document.createElement('button'); b.className = 'chip'; b.textContent = label;
      b.onclick = () => { V.setWalk(true, k); sp.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === b)); };
      sp.appendChild(b);
    }
    const joy = document.getElementById('joy'), knob = joy.querySelector('i'), hint = document.getElementById('hint'), cross = document.getElementById('cross');
    const wb = document.getElementById('walk');
    wb.onclick = () => {
      const on = !V.walking; V.setWalk(on, 'road');
      wb.textContent = on ? 'Stop walking' : 'Walk around'; wb.classList.toggle('on', on);
      vb.style.display = on ? 'none' : ''; sp.style.display = on ? '' : 'none';
      joy.style.display = on ? 'block' : 'none'; hint.style.display = cross.style.display = on ? 'block' : 'none';
      note.textContent = on ? 'You are 2 m tall. Through the gate, the doorways left and right lead into the towers; the left tower stair climbs to the roof.' : 'Orbit with a finger or the mouse. Walk puts you in at 2 m tall.';
      sp.querySelectorAll('.chip').forEach((c, i) => c.classList.toggle('on', on && i === 0));
    };
    // joystick
    let jid = null;
    const setJ = (e) => { const r = joy.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const m = Math.hypot(x, y); V.walker.joyRun = m > 1.15; if (m > 1) { x /= m; y /= m; } V.walker.joy.x = x; V.walker.joy.y = -y; knob.style.transform = `translate(${x * 36}px,${y * 36}px)`; };
    joy.addEventListener('pointerdown', (e) => { jid = e.pointerId; joy.setPointerCapture(e.pointerId); setJ(e); e.stopPropagation(); });
    joy.addEventListener('pointermove', (e) => { if (e.pointerId === jid) setJ(e); });
    const jend = (e) => { if (e.pointerId !== jid) return; jid = null; V.walker.joy.x = V.walker.joy.y = 0; V.walker.joyRun = false; knob.style.transform = ''; };
    joy.addEventListener('pointerup', jend); joy.addEventListener('pointercancel', jend);
    // piece count
    const panel = document.getElementById('panel'); const fmt = (n) => Math.round(n).toLocaleString();
    panel.innerHTML = '<b>Every piece in the model</b><table>' + Object.entries(V.T.counts).map(([k, v]) => `<tr><td>${k}</td><td>${fmt(v)}</td></tr>`).join('') +
      `<tr><td><b>Triangles</b></td><td><b>${fmt(V.T.tris)}</b></td></tr><tr><td>Collision boxes</td><td>${fmt(V.collider.tris / 12)}</td></tr></table><div style="opacity:.7;margin-top:6px">Metres: 21 m wide, 17 m tall. Gate 4.6 m wide; tower doorways 1.25 × 3.2 m.</div>`;
    document.getElementById('pieces').onclick = (e) => { const on = panel.style.display !== 'block'; panel.style.display = on ? 'block' : 'none'; e.target.classList.toggle('on', on); };
  } catch (e) { window.__twError = String(e && e.stack || e); console.error(e); document.getElementById('load').textContent = 'Could not build the model: ' + e.message; }
}, 30);
