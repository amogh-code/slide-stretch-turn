import { TAU, clamp } from '../lib.js'; import { INK, WHITE, TURN, FAINT, line, disc, text, arrow } from '../draw.js';
import { $, all, Toy, go, calm } from './kit.js';
// ---------- the puzzle: turn half way round
const dial = new Toy($('#dial')), a = dial.sp(.45, 150, 13); let solved = false, touched = false;
const set = t => { touched = true; a.to(clamp(t, 0, TAU)); const near = Math.abs(a.t - Math.PI) < .16; if (near) a.to(Math.PI); $('#dial').setAttribute('aria-valuenow', Math.round(a.t / TAU * 360)); check(); };
function check() { const on = Math.abs(a.t - Math.PI) < .01; if (on === solved) return; solved = on; $('#euler').classList.toggle('lit', on); $('#tell').textContent = on ? 'Half a turn lands on −1. That’s all it says.' : 'Turn the arrow until it points at −1.'; if (on) navigator.vibrate?.(12); }
const mid = () => { const { w, h } = dial; return [w / 2, h / 2, Math.min(w * .36, h * .37)]; };
dial.hold((X, Y) => { const [x, y] = mid(); let t = Math.atan2(y - Y, X - x); if (t < -.25) t += TAU; const q = a.t; if (t < .3 && q > 5) t = TAU; if (t > 5.9 && q < 1.2) t = 0; set(t); }, (X, Y) => { const [x, y, R] = mid(), r = Math.hypot(X - x, Y - y); return r > R * .55 && r < R + 34; });
$('#dial').addEventListener('keydown', e => { const d = { ArrowLeft: 1, ArrowUp: 1, ArrowRight: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); set(a.t + d * .22); } });
dial.step = () => !touched && !calm && (dial.pulse = (dial.pulse || 0) + 1, true);
dial.draw = (g, w, h) => {
  const [x, y, R] = mid(), t = a.v, P = (r, s) => [x + r * Math.cos(s), y - r * Math.sin(s)]; line(g, [[0, y], [w, y]], INK, 2.5); line(g, [[x, y - R * 1.25], [x, y + R * 1.25]], FAINT, 2); disc(g, x, y, R, WHITE, INK, 3); line(g, [[x - R, y], [x + R, y]], FAINT, 2);
  for (let i = 0; i < 72; i++) { const s = i / 72 * TAU, big = i % 18 === 0; line(g, [P(R, s), P(R - (big ? 22 : i % 6 ? 8 : 14), s)], INK, big ? 3 : 1.4); } const arc = []; for (let i = 0; i <= 60; i++) arc.push(P(R, t * i / 60)); line(g, arc, TURN, 8); arrow(g, x, y, ...P(R * .82, t), TURN, 9); disc(g, x, y, 7, INK);
  const s = Math.max(24, R * .16); text(g, '1', x + R + s * .8, y - s * .7, { size: s }); text(g, '−1', x - R - s * .9, y - s * .7, { size: solved ? s * 1.35 : s, color: solved ? TURN : INK }); const e = P(R, t); if (!touched && dial.pulse) { const q = (dial.pulse / 70) % 1.5; if (q < 1) { g.globalAlpha = 1 - q; disc(g, ...e, 18 + 26 * q, null, TURN, 3); g.globalAlpha = 1; } } disc(g, e[0], e[1] + 3, 18, 'rgba(0,0,0,.3)'); disc(g, ...e, 18, WHITE, INK, 3); disc(g, ...e, 7, TURN);
};
// ---------- the three pictures: point at one on a laptop, swipe on a phone
const figs = all('#film figure'); figs.forEach(f => { const on = () => figs.forEach(q => q.classList.toggle('on', q === f)); f.tabIndex = 0; f.addEventListener('pointerenter', on); f.addEventListener('focus', on); f.addEventListener('click', on); });
// ---------- the row of stops
const track = $('#track'), by = d => track.scrollBy({ left: d * Math.max(260, track.clientWidth * .7), behavior: calm ? 'instant' : 'smooth' }); $('#back').onclick = () => by(-1); $('#on').onclick = () => by(1);
const ends = () => { $('#back').disabled = track.scrollLeft < 4; $('#on').disabled = track.scrollLeft > track.scrollWidth - track.clientWidth - 4; }; track.addEventListener('scroll', ends, { passive: true }); addEventListener('resize', ends); ends();
let drag = null; track.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && !e.button) drag = { x: e.clientX, s: track.scrollLeft, far: 0 }; }); addEventListener('pointermove', e => { if (!drag) return; drag.far = Math.max(drag.far, Math.abs(e.clientX - drag.x)); if (drag.far > 5) { track.classList.add('held'); track.scrollLeft = drag.s - (e.clientX - drag.x); } });
addEventListener('pointerup', () => { if (drag?.far > 5) addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); }, { capture: true, once: true }), setTimeout(() => track.classList.remove('held')); drag = null; }); track.addEventListener('dragstart', e => e.preventDefault());
try { const m = JSON.parse(localStorage.getItem('slide-stretch-turn')); for (const k in m?.lit || {}) { const c = $(`#track [data-id="${k}"]`); if (c) { c.classList.add('done'); c.setAttribute('aria-label', c.textContent + ', finished'); } } } catch {}
// ---------- the page lights up as you arrive
const lines = all('#lines>span'); new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { o.disconnect(); lines.forEach((l, i) => setTimeout(() => l.classList.add('lit'), calm ? 0 : 200 + i * 90)); } }), { threshold: .2 }).observe($('#lines'));
go();
