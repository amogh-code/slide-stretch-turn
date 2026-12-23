import { Stage, Auto } from './stage.js';
import { Spring, clamp, calm } from './lib.js';
import { text, line, disc, round, INK, WHITE, SLIDE, STRETCH, SOFT, FACE } from './draw.js';
import html from './page.gen.js';
import stops from './stops/index.js';

const $ = id => document.getElementById(id), body = document.body;
const st = new Stage($('stage'));
let wonAt = 0, at = 0, step = 0, solved = false, held = 0, scene = null, first = false, lastSay = '', stepT = 0;
const KEY = 'slide-stretch-turn';
const mem = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
mem.lit ||= {};
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} };

// ---------- words
function say(t, won) {
  if (t === lastSay) return; lastSay = t; const h = $('say'); h.textContent = t; h.classList.toggle('won', !!won);
  h.classList.remove('pop'); void h.offsetWidth; h.classList.add('pop'); layout();
}
function layout() {
  const r = $('hole').getBoundingClientRect(), m = innerWidth < 761 ? 14 : 36;
  st.goalBox = { x: m, y: r.top + 8, w: innerWidth - 2 * m, h: Math.max(80, r.height - 14) };
  if (st.box.w < 2) st.box = { ...st.goalBox };
}
function size() {
  st.resize(innerWidth, innerHeight); const c = $('rule'), d = Math.min(2, devicePixelRatio || 1);
  c.width = c.clientWidth * d; c.height = c.clientHeight * d; layout(); st.box = { ...st.goalBox };
}

// ---------- controls under the stage
let live = [];
st.onTray = list => {
  const box = $('tray'); box.textContent = ''; live = [];
  for (const it of list) {
    if (it.range) {
      const l = document.createElement('label'), i = document.createElement('input'), o = document.createElement('output'), s = document.createElement('span');
      l.className = 'rg'; s.textContent = it.range; i.type = 'range'; i.min = 0; i.max = 1000; i.step = 1; i.setAttribute('aria-label', it.range);
      const f = v => it.log ? Math.log(v / it.min) / Math.log(it.max / it.min) : (v - it.min) / (it.max - it.min);
      const g = q => { let v = it.log ? it.min * Math.pow(it.max / it.min, q) : it.min + (it.max - it.min) * q; if (it.step) v = Math.round(v / it.step) * it.step; return v; };
      i.addEventListener('input', () => { st.touch(); it.set(g(i.value / 1000)); });
      i.addEventListener('pointerdown', () => { it.busy = true; }); const off = () => { it.busy = false; }; i.addEventListener('pointerup', off); i.addEventListener('pointercancel', off);
      l.append(s, i, o); box.append(l); it.el = i;
      live.push(() => { const v = it.get(), q = Math.round(f(v) * 1000); if (document.activeElement !== i || st.auto || Math.abs(g(i.value / 1000) - v) > 1e-9 + Math.abs(it.max - it.min) * .002) if (+i.value !== q) i.value = q; const t = it.fmt ? it.fmt(v) : ''; if (o.textContent !== t) o.textContent = t; });
    } else if (it.btn) {
      const b = document.createElement('button'); b.type = 'button'; it.el = b;
      b.addEventListener('click', () => { st.touch(); it.fn(); });
      box.append(b); live.push(() => { const t = typeof it.btn === 'function' ? it.btn() : it.btn; if (b.textContent !== t) b.textContent = t; if (it.on) { b.classList.toggle('on', !!it.on()); b.setAttribute('aria-pressed', !!it.on()); } if (it.off) { const o = !!it.off(); if (b.disabled !== o) b.disabled = o; } });
    } else if (it.input) {
      const i = document.createElement('input'); i.className = 'tx'; i.value = it.get(); i.maxLength = it.max || 60; i.setAttribute('aria-label', it.input); i.autocomplete = 'off'; i.spellcheck = false;
      i.addEventListener('input', () => { st.touch(); it.set(i.value); }); box.append(i); it.el = i;
    }
  }
  layout();
};
st.onTouch = () => {
  st.stepTouched = true;
  if (first) { first = false; body.classList.remove('first'); lastSay = ''; say(cur().say); requestAnimationFrame(size); }
};

// ---------- the journey
const stop = () => stops[at], cur = () => stop().steps[step];
function start(i, k = 0, intro) {
  if (!intro && first) { first = false; body.classList.remove('first'); requestAnimationFrame(size); }
  at = clamp(i, 0, stops.length - 1); $('end').hidden = true; $('page').hidden = true;
  scene?.leave?.(); scene = stop().make(st); st.use(scene); spot.to(at); mem.at = at;
  enter(k, intro); history.replaceState(null, '', '#' + stop().id); keep(); document.title = at ? stop().name + ' | Slide, Stretch, Turn' : 'Slide, Stretch, Turn';
}
function enter(k, intro) {
  st.auto?.hush(); showing(false); step = clamp(k, 0, stop().steps.length - 1); solved = false; held = 0; stepT = 0; st.stepTouched = false; st.touchedAt = st.touched; $('next').hidden = true;
  scene.tray([]); scene.step = step; cur().enter?.(scene);
  if (!intro) say(cur().say); $('said').textContent = ''; $('show').hidden = false; layout();
}
function win() {
  solved = true; wonAt = st.touched; say(cur().won, true); $('next').hidden = false; navigator.vibrate?.(14);
  $('nextT').textContent = step < stop().steps.length - 1 ? 'Next' : 'Finish'; $('show').hidden = true;
}
function next() {
  if (!solved) return;
  if (step < stop().steps.length - 1) enter(step + 1); else finish();
}
function finish() {
  const s = stop(); mem.lit[s.id] = 1; keep(); pagelook();
  $('endTex').innerHTML = html[s.id]; $('endName').textContent = s.reads; $('know').querySelectorAll('p').forEach((p, i) => { p.textContent = s.know[i]; });
  $('go').textContent = at < stops.length - 1 ? 'Next: ' + stops[at + 1].name : 'Read the page'; $('end').hidden = false; $('go').focus({ preventScroll: true });
}
const chapters = new Set(['slide', 'i', 'euler', 'lock', 'quintic']);
$('go').onclick = () => { const s = stop(); if (chapters.has(s.id)) return openPage(true); start(at + 1); };
$('stay').onclick = () => { $('end').hidden = true; };
$('next').onclick = next;
const showing = on => { $('show').classList.toggle('on', on); $('showT').textContent = on ? 'Stop' : 'Show me'; };
$('show').onclick = async () => {
  if (st.auto) { st.touch(); showing(false); return; }
  st.touch(); const a = st.auto = new Auto(st), over = setInterval(() => { if (a.dead) { clearInterval(over); if (!st.auto) showing(false); } }, 120); showing(true);
  try { await cur().show(scene, a); } finally { clearInterval(over); if (st.auto === a || !st.auto) { showing(false); st.auto = null; } }
};
addEventListener('keydown', e => {
  if (e.target.matches?.('input.tx')) return;
  if (e.key === 'Escape') { if (!$('page').hidden) $('shut').click(); else $('end').hidden = true; }
  if (!$('end').hidden || !$('page').hidden || e.metaKey || e.ctrlKey || e.altKey) { /* the sheets have their own buttons */ }
  else if (e.target === body && (e.key === ' ' || e.key.startsWith('Arrow'))) st.key(e);      // the keys work before you click anything
  else if (e.key === 's' && !solved && !first) $('show').click();
  else if (e.key === 'p' && !first) openPage(false);
  if (e.key === 'Enter' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'A') { if ($('end').hidden && $('page').hidden) next(); }
});

addEventListener('keyup', e => { if (e.key === ' ') st.lift(); });

// ---------- the page
const count = () => stops.filter(s => mem.lit[s.id]).length;
function pagelook() { const n = count(); $('pageBtn').style.setProperty('--lit', 4 + 96 * n / stops.length + '%'); $('pageBtn').setAttribute('aria-label', `The page. You can read ${n} of ${stops.length} lines.`); }
let onward = false;
function openPage(go) {
  onward = !!go; const n = count(); $('end').hidden = true;
  $('pageHead').textContent = n === stops.length ? 'You can read all of it.' : n === 0 ? 'By tonight you could read this page.' : n === 1 ? 'This is real maths, and you can already read one line of it.' : `You can read ${n} of these ${stops.length} lines.`;
  $('shut').textContent = n === stops.length ? 'Play again' : 'Keep going';
  $('lines').replaceChildren(...stops.map((s, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = (mem.lit[s.id] ? 'lit ' : '') + (i === at ? 'here' : ''); b.innerHTML = html[s.id];
    b.querySelector('.katex').setAttribute('aria-hidden', 'true'); const m = document.createElement('small'); m.textContent = mem.lit[s.id] ? s.reads : `${i + 1}. ${s.name}`; b.append(m); b.onclick = () => start(i); return b;
  }));
  $('page').hidden = false; $('page').scrollTop = 0; $('shut').focus({ preventScroll: true });
}
$('pageBtn').onclick = () => openPage(false);
$('shut').onclick = () => { $('page').hidden = true; if (onward) start(at < stops.length - 1 ? at + 1 : 0); };

$('say').addEventListener('amogh:hit', () => { const h = $('say'); h.classList.remove('pop'); void h.offsetWidth; h.classList.add('pop'); });

// ---------- the journey ruler
const spot = new Spring(0, 260, 20), lift = new Spring(0, 260, 20), rc = $('rule'); let rh = null;
const rx = i => { const m = innerWidth < 761 ? 22 : 44; return m + (rc.clientWidth - 2 * m) * i / (stops.length - 1); };
const ri = X => { const m = innerWidth < 761 ? 22 : 44; return clamp((X - m) / (rc.clientWidth - 2 * m) * (stops.length - 1), 0, stops.length - 1); };
rc.addEventListener('pointerdown', e => { rc.setPointerCapture(e.pointerId); rh = 1; spot.to(ri(e.offsetX)); lift.to(1); });
rc.addEventListener('pointermove', e => { if (rh) spot.to(ri(e.offsetX)); });
const rup = () => { if (!rh) return; rh = null; lift.to(0); const i = Math.round(spot.t); spot.to(i); if (i !== at || !$('end').hidden) start(i); };
rc.addEventListener('pointerup', rup); rc.addEventListener('pointercancel', () => { rh = null; lift.to(0); spot.to(at); });
rc.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: 1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); start(at + d); } });
function drawRule() {
  const g = rc.getContext('2d'), d = Math.min(2, devicePixelRatio || 1), w = rc.clientWidth, h = rc.clientHeight, small = innerWidth < 761; if (!w) return;
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
  const n = stops.length;
  for (let i = 0; i < n; i++) {
    const X = rx(i); line(g, [[X, 0], [X, 15]], INK, 2.4);
    if (i < n - 1) for (let k = 1; k < 5; k++) { const x = rx(i + k / 5); line(g, [[x, 0], [x, k === 0 ? 10 : 6]], SOFT, 1); }
    if (mem.lit[stops[i].id]) disc(g, X, 23, 4.5, [SLIDE, STRETCH, '#00734D'][i % 3]); else if (!small || i % 4 === 0) text(g, i + 1, X, 27, { size: 14, color: SOFT });
  }
  const X = rx(spot.v), i = Math.round(spot.v), s = stops[clamp(i, 0, n - 1)], label = `${i + 1}  ${s.name}`; g.font = `${small ? 17 : 19}px ${FACE}`;
  const tw = g.measureText(label).width + 24, lx = clamp(X - tw / 2, 6, w - tw - 6), y = h - 28 - lift.v * 3;
  g.fillStyle = 'rgba(0,0,0,.3)'; round(g, lx, y - 2 + 3, tw, 28, 6); g.fill();
  round(g, lx, y - 2, tw, 28, 6); g.fillStyle = WHITE; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
  line(g, [[X, 0], [X, y - 3]], STRETCH, 3); text(g, label, lx + tw / 2, y + 12, { size: small ? 17 : 19 });
  rc.setAttribute('aria-valuenow', at + 1); rc.setAttribute('aria-valuemax', n); rc.setAttribute('aria-valuetext', stop().name);
}

// ---------- the clock
function tick(dt) {
  st.tick(dt); body.classList.toggle('plate', !!scene.plate); spot.tick(dt); lift.tick(dt); stepT += dt; for (const f of live) f();
  const c = cur(), t = c.said && (!solved || st.touched > wonAt) ? c.said(scene) : ''; if (!first && t !== $('said').textContent) $('said').textContent = t;
  if (!solved && !first) {
    if (c.goal(scene)) held += dt; else held = 0;
    const moved = st.touched > (st.touchedAt || 0) || st.auto;
    if (held > .3 && moved && (!st.busy || held > .9)) win();
  }
}
let last = 0, manual = false;
function oops(e) { console.error(e); st.auto?.hush(); $('oops').hidden = false; $('again').focus({ preventScroll: true }); }
$('again').onclick = () => { $('oops').hidden = true; start(at, 0); };
function frame(now) {
  requestAnimationFrame(frame); if (manual) return;
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (!$('page').hidden || !$('oops').hidden) return;      // nothing to see behind a full sheet
  const t0 = performance.now(); try { tick(dt); st.draw(); if (!first) drawRule(); } catch (e) { oops(e); return; } st.pace(performance.now() - t0, dt);
}
addEventListener('resize', size);
new ResizeObserver(layout).observe($('hole'));
addEventListener('hashchange', () => { const i = stops.findIndex(s => '#' + s.id === location.hash); if (i >= 0 && i !== at) start(i); });
document.fonts?.ready.then(() => { layout(); });

body.classList.remove('wait'); size(); pagelook();
const pick = location.hash === '#pick', want = stops.findIndex(s => '#' + s.id === location.hash);
if (want < 0 && !mem.at && !count()) { first = true; start(0, 0, true); }
else { body.classList.remove('first'); start(want >= 0 ? want : mem.at || 0); requestAnimationFrame(size); }
if (pick) { body.classList.remove('first'); if (first) start(0); openPage(false); }
requestAnimationFrame(frame);

// Used by the tests to drive the page with its own clock.
window.sst = {
  st, stops, start, enter, next, finish, openPage, get scene() { return scene; }, get at() { return at; }, get step() { return step; }, get solved() { return solved; },
  manual(v = true) { manual = v; }, jump(k) { for (let i = 0; i <= k; i++) enter(i); }, async run(secs, fps = 30) { for (let i = 0; i < secs * fps; i++) { tick(1 / fps); await null; await null; await null; await null; await null; await null; } st.draw(); drawRule(); },
  show() { $('show').onclick(); },
};
