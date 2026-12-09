import { startViewer, STAGES } from './app.js';

const css = `
#ui{position:fixed;left:0;right:0;bottom:0;padding:10px 12px calc(10px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:8px;
  background:linear-gradient(to top,rgba(18,6,16,.92),rgba(18,6,16,.55) 70%,rgba(18,6,16,0));font:14px/1.3 system-ui,-apple-system,Segoe UI,sans-serif;color:#eadcf0}
#ttl{position:fixed;left:14px;top:12px;font:600 15px/1.2 Georgia,serif;letter-spacing:.06em;color:#f0e2f4;text-shadow:0 1px 6px #000}
#ttl small{display:block;font:400 11px/1.4 system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;opacity:.65}
.row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.chip{border:1px solid rgba(234,220,240,.28);background:rgba(40,18,38,.6);color:#eadcf0;border-radius:16px;padding:6px 11px;font:inherit;cursor:pointer}
.chip.on{background:#c9a35a;border-color:#c9a35a;color:#1a1008}
#stage{flex:1;min-width:140px;accent-color:#c9a35a}
#sname{min-width:7.5em;font-weight:600}
#note{font-size:12.5px;opacity:.8;min-height:1.3em}
#panel{position:fixed;right:12px;top:12px;max-width:min(320px,80vw);max-height:60vh;overflow:auto;background:rgba(24,9,22,.9);border:1px solid rgba(234,220,240,.2);
  border-radius:10px;padding:10px 12px;font:12.5px/1.5 system-ui,sans-serif;color:#eadcf0;display:none}
#panel td:last-child{text-align:right;padding-left:14px;font-variant-numeric:tabular-nums}
#load{position:fixed;inset:0;display:grid;place-items:center;color:#eadcf0;font:15px Georgia,serif;letter-spacing:.05em;background:#21081f}
`;
document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
document.body.insertAdjacentHTML('beforeend', `
<div id="load">Laying the stones…</div>
<div id="ttl">The Broken Watchtower<small>Thariea · U1 · built stone by stone</small></div>
<div id="panel"></div>
<div id="ui">
  <div class="row" id="views"></div>
  <div class="row" id="detail"></div>
  <div class="row"><span id="sname"></span><input id="stage" type="range" min="1" max="${STAGES.length}" step="1" value="${STAGES.length}"></div>
  <div id="note"></div>
  <div class="row"><button class="chip" id="pieces">Piece count</button></div>
</div>`);

setTimeout(() => {
  try {
    const V = startViewer(document.getElementById('view'));
    window.__tw = V; window.__twReady = true;
    document.getElementById('load').remove();
    const views = [['three', '¾'], ['front', 'Front'], ['rear', 'Rear'], ['left', 'Left'], ['right', 'Right'], ['inside', 'Inside']];
    const vb = document.getElementById('views');
    for (const [k, label] of views) {
      const b = document.createElement('button'); b.className = 'chip' + (k === 'three' ? ' on' : ''); b.textContent = label;
      b.onclick = () => { V.setView(k); vb.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === b)); };
      vb.appendChild(b);
    }
    const st = document.getElementById('stage'), sn = document.getElementById('sname'), note = document.getElementById('note');
    const db = document.getElementById('detail');
    const fmtN = (n) => Math.round(n).toLocaleString();
    for (const [k, label] of [['full', 'Full detail'], ['LOD40k', '40k game'], ['LOD10k', '10k game']]) {
      const b = document.createElement('button'); b.className = 'chip' + (k === 'full' ? ' on' : ''); b.textContent = label;
      b.onclick = () => {
        db.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === b));
        st.parentElement.style.display = k === 'full' ? '' : 'none';
        V.setDetail(k, (info) => {
          if (info === null) return showStage();
          note.textContent = info === 'loading' ? 'Loading the baked game version…' : info === 'error' ? 'Could not load the game version.'
            : `Baked game version: ${fmtN(info.tris)} triangles, ${info.tex}×${info.tex} colour, normal and glow textures.`;
        });
      };
      db.appendChild(b);
    }
    const showStage = () => { const s = STAGES[st.value - 1]; sn.textContent = `${s.n}. ${s.name}`; note.textContent = s.note; V.setStage(+st.value); };
    st.oninput = showStage; showStage();
    const panel = document.getElementById('panel');
    const fmt = (n) => Math.round(n).toLocaleString();
    panel.innerHTML = '<b>Every piece in the model</b><table>' + Object.entries(V.T.counts).map(([k, v]) => `<tr><td>${k}</td><td>${fmt(v)}</td></tr>`).join('') +
      `<tr><td><b>Triangles</b></td><td><b>${fmt(V.T.tris)}</b></td></tr></table><div style="opacity:.7;margin-top:6px">Sizes in metres: 20 m tall, 9.7 m across at the foot.</div>`;
    document.getElementById('pieces').onclick = (e) => { const on = panel.style.display !== 'block'; panel.style.display = on ? 'block' : 'none'; e.target.classList.toggle('on', on); };
  } catch (e) { window.__twError = String(e && e.stack || e); console.error(e); document.getElementById('load').textContent = 'Could not build the model: ' + e.message; }
}, 30);
