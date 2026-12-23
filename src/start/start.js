// The start page: three windows on a slide rule. The red line wipes from the easy end to the far end.
import { TAU, clamp, lerp, ease, C, Spring, calm } from '../lib.js';
import { INK, PAPER, PALE, WHITE, SLIDE, STRETCH, TURN, FAINT, SOFT, line, fill, disc, text, arrow, hop, ruler, ticks, runs, round } from '../draw.js';
import { light } from '../stops/curved.js';
import { circles, ELE } from '../stops/fourier.js';
import { icon, THINGS, folded, metres } from '../stops/log.js';

const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
const hold = (t, a, b) => ease(clamp((t - a) / (b - a), 0, 1));
// ---------- the easy ends
function ruling(g, w, h, move, k, op, n, col) {
  const u = Math.min(w / 8.6, 62), x0 = w * .1 + u * .3, y = h * .62, H = Math.min(58, h * .22), P = v => x0 + (v * k + move) * u;
  text(g, `2 ${op} 3 = ${n}`, w / 2, h * .17, { size: Math.min(50, h * .17), color: col }); ruler(g, P(-1.2 / k), y - H, 9 / 1 * u * (k > 1 ? k : 1), H, WHITE); ticks(g, P, Math.max(-20, P(-1.2 / k)), w + 20, y, -1, u * k, { size: 17, h: 15, gap: 30, min: 1 }); ticks(g, v => x0 + v * u, -20, w + 20, y, 1, u, { size: 17, h: 15, gap: 30, min: 1 }); line(g, [[-9, y], [w + 9, y]], INK, 2.5);
  if (move > .05) hop(g, x0 + 2 * u, x0 + (2 + move) * u, y - H - 5, H * .42, col, 4); if (k > 1.02) hop(g, x0 + 2 * u, x0 + 2 * k * u, y - H - 5, H * .42, col, 4); disc(g, x0 + (2 * k + move) * u, y, 6.5, col, INK, 2);
}
const pics = {
  slide: [(g, w, h, t) => { const q = t % 5; ruling(g, w, h, 3 * hold(q, .5, 1.4) * (1 - hold(q, 4.2, 4.8)), 1, '+', '5', SLIDE); }, lock],
  stretch: [(g, w, h, t) => { const q = t % 5; ruling(g, w, h, 0, 1 + 2 * hold(q, .5, 1.5) * (1 - hold(q, 4.2, 4.8)), '×', '6', STRETCH); }, hole],
  turn: [(g, w, h, t) => {
    const q = t % 6, a = Math.PI / 2 * (hold(q, .4, 1.1) + hold(q, 1.9, 2.6)) * (1 - hold(q, 5.2, 5.8)), R = Math.min(w * .3, h * .33), x = w / 2, y = h * .6; line(g, [[-9, y], [w + 9, y]], INK, 2.2); line(g, [[x, y - R * 1.35], [x, y + R * 1.2]], FAINT, 2); disc(g, x, y, R, null, SOFT, 1.6);
    text(g, 'i × i = −1', w / 2, h * .13, { size: Math.min(46, h * .15), color: TURN }); const p = []; for (let i = 0; i <= 40; i++) p.push([x + Math.cos(a * i / 40) * R * .55, y - Math.sin(a * i / 40) * R * .55]); line(g, p, TURN, 4); arrow(g, x, y, x + R * Math.cos(a), y - R * Math.sin(a), TURN, 7); for (const [s, u, v, dx, dy] of [['1', 1, 0, 16, 20], ['i', 0, 1, 16, -12], ['−1', -1, 0, -18, 20]]) { disc(g, x + u * R, y - v * R, 5, INK); text(g, s, x + u * R + dx, y - v * R + dy, { size: 22 }); }
  }, elephant],
};
// ---------- the far ends
const WORDS = 'meet me at noon', DIG = '20873511946027385519406718';
function lock(g, w, h, t) {
  const q = t % 6, s = 1 - hold(q, 1, 1.35) * (1 - hold(q, 4.4, 4.75)), k = Math.min(h * .2, 62), x = w / 2, y = h * .4, up = s * k * .42;
  const arch = (c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'butt'; g.beginPath(); g.moveTo(x - k * .5, y - up + (s > .5 ? 0 : k * .2)); g.lineTo(x - k * .5, y - k * .5 - up); g.arc(x, y - k * .5 - up, k * .5, Math.PI, 0); g.lineTo(x + k * .5, y + k * .2); g.stroke(); }; arch(INK, k * .36); arch(WHITE, k * .22);
  round(g, x - k, y - 4, k * 2, k * 1.4, 9); g.fillStyle = s > .5 ? TURN : STRETCH; g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); disc(g, x, y + k * .5, k * .16, INK); line(g, [[x, y + k * .5], [x, y + k * .9]], INK, k * .14);
  const z = Math.min(30, w / 15), n = Math.round((1 - s) * WORDS.length), m = [...WORDS].map((c, i) => i < n ? DIG[(i * 7 + 3) % DIG.length] : c).join(''); text(g, m, x, y + k * 2, { size: z, color: s > .5 ? INK : STRETCH });
}
const rays = [1.05, 2.1, 3.15, 4.2, 5.25].map(b => light(b, 30).path), hero = light(2.668, 30).path;
function hole(g, w, h, t) {
  const u = Math.min(h / 11, w / 12), x = w * .56, y = h * .5, P = ([a, b]) => [x + a * u, y - b * u]; for (const r of rays) for (const s of [1, -1]) line(g, r.map(([a, b]) => P([a, b * s])), 'rgba(0,0,0,.2)', 1.6);
  disc(g, x, y, u * 1.5, null, SOFT, 1.6); disc(g, x, y, u, INK); const q = calm ? 1 : (t % 4) / 3.2, from = hero.findIndex(p => P(p)[0] > -10), a = hero.slice(from, Math.max(from + 2, from + Math.floor((hero.length - from) * clamp(q, 0, 1)))).map(P); line(g, a, STRETCH, 5); if (q < 1) disc(g, ...a[a.length - 1], 8, WHITE, INK, 2.5);
}
const COG = circles(ELE).slice(0, 60);
function elephant(g, w, h, t) {
  const s = Math.min(w / 3.3, h / 2.3), x = w / 2, y = h * .55, at = v => { let p = [0, 0]; for (const c of COG) p = C.add(p, C.mul(c.a, C.polar(1, TAU * c.f * v))); return p; }, v = calm ? .999 : (t % 9) / 7.4, e = Math.min(v, 1), pts = []; for (let i = 0; i <= 220 * e; i++) pts.push(at(i / 220)); line(g, pts.map(p => [x + p[0] * s, y - p[1] * s]), INK, 4.5);
  if (e < 1) { let p = [0, 0]; for (const c of COG.slice(0, 14)) { const n = C.add(p, C.mul(c.a, C.polar(1, TAU * c.f * e))), a = [x + p[0] * s, y - p[1] * s]; if (c.f) disc(g, ...a, C.abs(c.a) * s, null, 'rgba(0,115,77,.5)', 1.4); if (c.f) line(g, [a, [x + n[0] * s, y - n[1] * s]], TURN, 2.4); p = n; } const z = at(e); disc(g, x + z[0] * s, y - z[1] * s, 7, WHITE, INK, 2.5); }
}
// ---------- the windows
class Pane {
  constructor(el, i) {
    this.el = el; this.cv = el.querySelector('canvas'); this.g = this.cv.getContext('2d'); [this.a, this.b] = pics[el.dataset.w]; this.t = i * -1.1; this.x = new Spring(1, 90, 13); this.mine = 0; this.on = true; this.i = i;
    const set = e => { const r = this.cv.getBoundingClientRect(); this.x.to(clamp(1 - (e.clientX - r.left) / r.width, 0, 1)); this.mine = 9; };
    this.cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { this.cv.setPointerCapture(e.pointerId); this.drag = 1; set(e); } }); this.cv.addEventListener('pointermove', e => { if (this.drag) set(e); }); const up = () => { this.drag = 0; }; this.cv.addEventListener('pointerup', up); this.cv.addEventListener('pointercancel', up);
    this.cv.addEventListener('click', e => { if (e.pointerType !== 'mouse') { this.x.to(this.x.t > .5 ? 0 : 1); this.mine = 7; } });        // a finger swipes the cards, so a tap flips this one
    this.cv.addEventListener('keydown', e => { const d = { ArrowLeft: .1, ArrowRight: -.1 }[e.key]; if (d) { e.preventDefault(); this.x.to(clamp(this.x.t + d, 0, 1)); this.mine = 9; } });
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') act(el); });
  }
  size() { const d = Math.min(2, devicePixelRatio || 1); this.w = this.cv.clientWidth; this.h = this.cv.clientHeight; this.cv.width = this.w * d; this.cv.height = this.h * d; this.d = d; }
  tick(dt) { this.t += dt; this.mine -= dt; if (calm) { if (this.mine <= 0) this.x.set(.5); } else if (this.mine <= 0) { const q = ((this.t % 13) + 13) % 13; this.x.to(this.t < 0 || q < 5 || q > 12.4 ? 1 : 0); } this.x.tick(dt); this.draw(); }
  draw() {
    const { g, w, h, d } = this, X = (1 - clamp(this.x.v, -.02, 1.02)) * w, half = (f, a, b) => { if (b - a < 1) return; g.save(); g.beginPath(); g.rect(a, 0, b - a, h); g.clip(); f(g, w, h, Math.max(0, this.t)); g.restore(); };
    // left of the line is where you're going, so the line drags the far end in
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.fillStyle = PALE; g.fillRect(0, 0, X, h); half(this.b, 0, X); half(this.a, X, w);
    const c = clamp(X, 16, w - 16); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(c - 8, 0, 16, h); line(g, [[c, 0], [c, h]], STRETCH, 3); round(g, c - 13, h - 30, 26, 22, 5); g.fillStyle = WHITE; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke(); line(g, [[c, h - 27], [c, h - 11]], STRETCH, 2.4);
    const v = Math.round((1 - this.x.v) * 100); if (v !== this.v) { this.v = v; this.cv.setAttribute('aria-valuenow', clamp(v, 0, 100)); }
  }
}
const act = el => { el.classList.remove('act'); void el.offsetWidth; el.classList.add('act'); };
const panes = all('.move').map((e, i) => new Pane(e, i)); panes.forEach((p, i) => { p.size(); setTimeout(() => act(p.el), 350 + i * 420); });
const rail = $('.rail'), dots = all('.dots i'); dots[0].classList.add('on');
const see = new IntersectionObserver(es => es.forEach(e => { const p = panes.find(p => p.cv === e.target); if (p) p.on = e.isIntersecting; else tower.on = e.isIntersecting; }), { threshold: .05 }); panes.forEach(p => see.observe(p.cv));
let card = 0; rail.addEventListener('scroll', () => { const i = Math.round(rail.scrollLeft / Math.max(1, (rail.scrollWidth - rail.clientWidth) / 2)); if (i !== card && innerWidth < 761) { card = i; dots.forEach((d, k) => d.classList.toggle('on', k === i)); act(panes[i].el); panes[i].t = 0; panes[i].mine = 0; } }, { passive: true });

// ---------- the guess: 42 folds
const tower = { cv: $('#tower'), n: 0, on: false, go: false, size() { const d = Math.min(2, devicePixelRatio || 1); this.w = this.cv.clientWidth; this.h = this.cv.clientHeight; this.cv.width = this.w * d; this.cv.height = this.h * d; this.d = d; this.dirty = true; },
  tick(dt) { if (this.go && this.n < 42) { this.n = calm ? 42 : Math.min(42, this.n + dt * (this.n < 8 ? 7 : 10)); this.dirty = true; if (this.n >= 42) said(); } if (this.dirty) { this.draw(); this.dirty = false; } },
  draw() {
    const g = this.cv.getContext('2d'), { w, h, d } = this, H = folded(this.n), base = h - 54, top = Math.max(H, .0022) * 1.42, s = (base - 30) / top; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    const x = w * .3, W = clamp(w * .3 / (1 + this.n * .05), 34, 170), y = base - H * s; for (const [n, m] of THINGS) { const q = m * s; if (q < 16 || q > (base - 20) * 1.02) continue; g.globalAlpha = clamp((q - 16) / 30, 0, 1); icon(g, n, w * .74, base, q); g.globalAlpha = 1; line(g, [[x + W / 2 + 6, base - q], [w * .74 - 40, base - q]], FAINT, 1.6, false, [6, 6]); }
    const near = THINGS.filter(([, m]) => m <= top).pop(); if (near) text(g, near[0], w * .74, base + 26, { size: 23 }); g.fillStyle = WHITE; g.fillRect(x - W / 2, y, W, Math.max(2, base - y)); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(x - W / 2, y, W, Math.max(2, base - y)); if (this.n < 7) for (let i = 1, k = 2 ** Math.floor(this.n); i < k; i++) line(g, [[x - W / 2, base - (base - y) * i / k], [x + W / 2, base - (base - y) * i / k]], INK, 1);
    line(g, [[-9, base], [w + 9, base]], INK, 3); text(g, metres(H), x, y - 20 < 24 ? y + 30 : y - 20, { size: 28, color: STRETCH, halo: y - 20 < 24 ? WHITE : PAPER }); text(g, `${Math.floor(this.n)} folds`, x, base + 26, { size: 23 });
  } };
const picks = all('#picks button'); let mine = -1; picks.forEach((b, i) => { b.onclick = () => { mine = i; picks.forEach((c, k) => { c.classList.toggle('on', k === i); c.setAttribute('aria-pressed', k === i); }); tower.n = 0; tower.go = true; $('#why').textContent = ''; }; });
function said() { $('#why').textContent = (mine === 2 ? 'Yes! ' : 'No, past the Moon. ') + 'Each fold is one stretch, × 2. Forty-two of them reach 439,805 km.'; }
see.observe(tower.cv);

// ---------- the page lights up as you arrive
const lines = all('#lines>span'); new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { o.disconnect(); lines.forEach((l, i) => setTimeout(() => l.classList.add('lit'), calm ? 0 : 200 + i * 110)); } }), { threshold: .25 }).observe($('#lines'));

// ---------- coming back
const stops = STOPS; try { const m = JSON.parse(localStorage.getItem('slide-stretch-turn')); if (m && (m.at || Object.keys(m.lit || {}).length)) { const s = stops[m.at || 0]; $('#skip').textContent = `Welcome back. Skip to stop ${(m.at || 0) + 1}`; $('#skip').href = 'play.html#' + s; all('.start').forEach(e => { e.href = 'play.html#slide'; }); } } catch {}
addEventListener('keydown', e => { if (e.target.closest('a,button') || e.metaKey || e.ctrlKey) return; if (e.key === 'Enter') $('#start').click(); if (e.key === 'Escape') $('#skip').click(); });

const size = () => { panes.forEach(p => p.size()); tower.size(); }; addEventListener('resize', size); size(); document.fonts?.ready.then(size);
let last = 0; const frame = now => { requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; for (const p of panes) if (p.on) p.tick(dt); if (tower.on) tower.tick(dt); }; requestAnimationFrame(frame);
