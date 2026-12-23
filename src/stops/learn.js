// Stop 17: learning is walking downhill.
import { Scene } from '../stage.js';
import { C, clamp, fmt, near, lerp, rng, TAU } from '../lib.js';
import { INK, PAPER, PALE, WHITE, SLIDE, STRETCH, TURN, FAINT, SOFT, line, fill, disc, text, arrow, runs } from '../draw.js';
import { Net } from '../net.js';
import { loadDigits } from './matrix.js';

export const land = (x, y) => .5 * (x - .9) ** 2 * .5 + .5 * (y + .5) ** 2 + .42 * Math.sin(1.7 * x + .6) * Math.cos(1.5 * y);
const grad = (x, y) => { const h = 1e-4; return [(land(x + h, y) - land(x - h, y)) / 2 / h, (land(x, y + h) - land(x, y - h)) / 2 / h]; };
export const LOW = (() => { let b = [0, 0, 1e9]; for (let x = -3; x <= 3; x += .01) for (let y = -3; y <= 3; y += .01) { const v = land(x, y); if (v < b[2]) b = [x, y, v]; } return b; })();
// the way the original dataset was made: 32 by 32 ink, counted in 4 by 4 blocks
export function shrink(strokes) {
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d', { willReadFrequently: true }); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const s of strokes) for (const [x, y] of s) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const k = 27 / Math.max(y1 - y0, (x1 - x0) * 1.15, 1), ox = 16 - (x0 + x1) / 2 * k, oy = 16 - (y0 + y1) / 2 * k; g.lineWidth = 4.2; g.lineCap = g.lineJoin = 'round'; for (const s of strokes) { g.beginPath(); s.forEach(([x, y], i) => i ? g.lineTo(x * k + ox, y * k + oy) : g.moveTo(x * k + ox, y * k + oy)); if (s.length === 1) g.lineTo(s[0][0] * k + ox + .1, s[0][1] * k + oy); g.stroke(); }
  const d = g.getImageData(0, 0, 32, 32).data, o = new Float32Array(64); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) o[(y >> 2) * 8 + (x >> 2)] += d[(y * 32 + x) * 4 + 3] / 255 / 15; return o.map(v => Math.min(1, v));
}
const SHOW3 = [[[.25, .2], [.45, .08], [.68, .14], [.74, .32], [.6, .46], [.42, .49], [.62, .52], [.78, .68], [.7, .88], [.45, .96], [.22, .84]]];
// Every training digit on one long sheet, so the reel is a single picture.
function sheet(D, n) { const c = document.createElement('canvas'), R = Math.ceil(1500 / n); c.width = n * 9; c.height = R * 9; const g = c.getContext('2d'), d = g.createImageData(c.width, c.height); for (let k = 0; k < 1500; k++) for (let p = 0; p < 64; p++) d.data[((Math.floor(k / n) * 9 + (p >> 3)) * c.width + (k % n) * 9 + p % 8) * 4 + 3] = D.X[k * 64 + p] * 255; g.putImageData(d, 0, 0); return c; }
class Learn extends Scene {
  constructor(st) {
    super(st); this.mode = 'fog'; this.x = this.sp(-1.9, 200, 18); this.y = this.sp(1.7, 200, 18); this.seen = []; this.rate = .3; this.roll = null; this.fate = new Set(); this.pts = []; this.side = 1; this.strokes = [];
    this.knob({ r: 17, color: STRETCH, show: () => this.mode === 'fog', at: () => this.v.X([this.x.v, this.y.v]), drag: (X, Y) => { const z = this.v.U(X, Y); this.x.to(clamp(z[0], -2.8, 2.8)); this.y.to(clamp(z[1], -2.5, 2.5)); } });
  }
  get v() { const b = this.b; return this.view(b.w > b.h ? 5.2 : 5.8, .1, 0); }
  relief() { const v = this.v, W = Math.round(this.st.w / 3), H = Math.round(this.st.h / 3), k = [W, H, v.cx, v.cy, v.s].join(); if (this.rk === k) return this.rc; this.rk = k; const c = this.rc = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), d = g.createImageData(W, H), P = [[11, 59, 219], [122, 160, 245], [255, 255, 255], [245, 231, 107], [208, 17, 43]]; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const p = v.U(i * 3, j * 3), h = land(p[0], p[1]) - LOW[2], t = clamp(Math.sqrt(h / 5), 0, .999) * 4, q = Math.floor(t), f = t - q, band = (Math.sqrt(h) * 6) % 1 < .1 ? .72 : 1; for (let m = 0; m < 3; m++) d.data[(j * W + i) * 4 + m] = (P[q][m] + (P[q + 1][m] - P[q][m]) * f) * band; d.data[(j * W + i) * 4 + 3] = 255; } g.putImageData(d, 0, 0); return c; }
  go() { this.roll = [[-1.9, 1.7]]; this.rt = 0; this.fell = false; }
  down(p) {
    if (this.mode === 'net') { const z = this.v.U(p.x, p.y); if (Math.abs(z[0]) > 3.4 || Math.abs(z[1]) > 2.8) return false; this.pts.push([z[0] / 2.2, z[1] / 2.2, this.side]); this.put = p; this.age = 0; return; }
    if (this.mode === 'digits' && this.ready) { const q = this.pad; if (p.x < q.x - 12 || p.x > q.x + q.s + 12 || p.y < q.y - 12 || p.y > q.y + q.s + 12) return false; if (this.T - (this.lift ?? -9) > 1.6) this.strokes = []; this.strokes.push([[(p.x - q.x) / q.s, (p.y - q.y) / q.s]]); return; }
    return false;
  }
  move(p) { if (this.mode === 'net' && this.put && Math.hypot(p.x - this.put.x, p.y - this.put.y) > 30) this.down(p); if (this.mode === 'digits' && this.strokes.length) { const q = this.pad; this.strokes[this.strokes.length - 1].push([clamp((p.x - q.x) / q.s, 0, 1), clamp((p.y - q.y) / q.s, 0, 1)]); this.guess(); } }
  up() { this.put = null; if (this.mode === 'digits' && this.strokes.length) { this.lift = this.T; this.guess(); this.wrote = (this.wrote || 0) + 1; } }
  guess() { this.see = shrink(this.strokes); this.odds = Array.from(this.net.run(this.see)); }
  fresh() { this.net = new Net([2, 12, 12, 1], 5); this.loss = 1; }
  train() { this.D ||= loadDigits(); this.net = new Net([64, 40, 10], 3, true); this.pass = 0; this.acc = this.score(); this.log = [this.acc]; this.training = true; const r = rng(8); this.ord = Array.from({ length: 1500 }, (_, i) => i); this.rr = r; this.i = 0; }
  score() { let k = 0; const { X, y, n } = this.D; for (let i = 1500; i < n; i++) { const o = this.net.run(X.subarray(i * 64, i * 64 + 64)); let b = 0; for (let j = 1; j < 10; j++) if (o[j] > o[b]) b = j; if (b === y[i]) k++; } return k / (n - 1500); }
  tick(dt) {
    if (this.mode === 'fog') { const p = [this.x.v, this.y.v], l = this.seen[this.seen.length - 1]; if (!l || C.dist(l, p) > .06) this.seen.push(p); }
    if (this.mode === 'roll' && this.roll && !this.fell) { this.rt += dt; while (this.rt > .06) { this.rt -= .06; const l = this.roll[this.roll.length - 1], d = grad(...l), n = [l[0] - this.rate * d[0], l[1] - this.rate * d[1]]; this.roll.push(n); if (C.abs(n) > 30) { this.fell = 'off'; this.fate.add('off'); } else if (C.dist(n, l) < 2e-3) { this.fell = 'home'; this.fate.add('home'); } else if (this.roll.length > 130) { this.fell = 'lost'; this.fate.add('off'); } } }
    this.odd = !this.odd; this.age2 = (this.age2 ?? 9) + 1;                                       // one frame learns, the next one looks
    if (this.mode === 'net' && this.odd && this.pts.length > 1) { const t0 = performance.now(); for (let e = 0; e < 52 && performance.now() - t0 < 7; e++) { let L = 0; for (const [x, y, s] of this.pts) { const o = this.net.run([x * 1.6, y * 1.6])[0], t = s > 0 ? 1 : 0; L -= Math.log(Math.max(1e-9, t ? o : 1 - o)); this.net.back(t); } this.net.step(.18, this.pts.length); this.loss = L / this.pts.length; } }
    if (this.training) { const { X, y } = this.D, t0 = performance.now(); let k = 0; while (k < 750 && performance.now() - t0 < 6) { if (this.i === 0) for (let i = 1499; i > 0; i--) { const j = Math.floor(this.rr() * (i + 1)); [this.ord[i], this.ord[j]] = [this.ord[j], this.ord[i]]; } for (let q = 0; q < 10; q++) { const i = this.ord[this.i++]; this.net.run(X.subarray(i * 64, i * 64 + 64)); this.net.back(y[i]); k++; } this.net.step(.06, 10); if (this.i >= 1500) { this.i = 0; this.pass++; this.acc = this.score(); this.log.push(this.acc); if (this.pass >= 25) { this.training = false; this.ready = true; break; } } } }
  }
  get pad() { const b = this.b, w = b.w > b.h, s = Math.min(b.h - 20, w ? b.w * .42 : b.h * .56, b.w); return { s, x: w ? b.x + b.w * .08 : b.x + (b.w - s) / 2, y: b.y + 6 }; }
  draw(g, b) {
    const v = this.v, sm = b.w < 600;
    if (this.mode === 'fog') {
      const c = this.relief(), t = this.fogc ||= document.createElement('canvas'); if (t.key !== this.rk) { t.key = this.rk; t.width = c.width; t.height = c.height; this.drawn = 0; } if (this.drawn < this.seen.length) { const q = t.getContext('2d'); q.save(); q.beginPath(); for (; this.drawn < this.seen.length; this.drawn++) { const P = v.X(this.seen[this.drawn]), r = v.s * .42 / 3; q.moveTo(P[0] / 3 + r, P[1] / 3); q.arc(P[0] / 3, P[1] / 3, r, 0, 7); } q.clip(); q.drawImage(c, 0, 0); q.restore(); } g.drawImage(t, 0, 0, this.st.w, this.st.h);
      const p = [this.x.v, this.y.v], d = grad(...p), m = C.abs(d), L = Math.min(1.1, m * .7); if (m > .06) arrow(g, ...v.X(p), ...v.X([p[0] - d[0] / m * (L + .3), p[1] - d[1] / m * (L + .3)]), INK, 7);
    }
    if (this.mode === 'roll') { g.drawImage(this.relief(), 0, 0, this.st.w, this.st.h); if (this.roll) { const P = this.roll.map(p => v.X(p)); line(g, P, INK, 3); P.forEach((p, i) => disc(g, ...p, i === P.length - 1 ? 13 : 4.5, i === P.length - 1 ? WHITE : INK, INK, 3)); } else disc(g, ...v.X([-1.9, 1.7]), 13, WHITE, INK, 3); }
    if (this.mode === 'net') {
      const N = sm ? 32 : 44, w = 6.8, h = 5.6, s = v.s * w / N, M = Math.round(h / w * N); const F = this.field ||= new Float32Array(44 * 64), z0 = [0, 0], look = !this.odd || this.age2 > 1; if (look) this.age2 = 0; if (look) for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { z0[0] = (-w / 2 + (i + .5) * w / N) / 2.2 * 1.6; z0[1] = (h / 2 - (j + .5) * w / N) / 2.2 * 1.6; F[j * N + i] = this.net.run(z0)[0]; }
      for (const side of [0, 1]) for (let L = 0; L < 6; L++) { g.beginPath(); let any = false; for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const o = F[j * N + i], a = Math.abs(o - .5) * 2; if ((o > .5 ? 1 : 0) !== side || Math.min(5, Math.floor(a * 6)) !== L) continue; const x = v.cx + (-w / 2 + (i + .5) * w / N) * v.s, y = v.cy - (h / 2 - (j + .5) * w / N) * v.s, r = s * (.14 + .34 * a); g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); any = true; } if (any) { g.globalAlpha = .1 + .72 * (L + .5) / 6; g.fillStyle = side ? STRETCH : SLIDE; g.fill(); } } g.globalAlpha = 1;
      for (const [x, y, q] of this.pts) disc(g, ...v.X([x * 2.2, y * 2.2]), 11, q > 0 ? STRETCH : SLIDE, WHITE, 3);
    }
    if (this.mode === 'digits') {
      const q = this.pad, wide = b.w > b.h; g.fillStyle = WHITE; g.fillRect(q.x, q.y, q.s, q.s); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(q.x, q.y, q.s, q.s);
      if (!this.ready) { const D = this.D ||= loadDigits(), n = 12, s = q.s / n, o = this.training ? Math.floor(this.T * 20) * n : 0; const A = this.sheet ||= sheet(D, n), R = Math.ceil(1500 / n), top = Math.floor(o / n) % (R - n); g.imageSmoothingEnabled = false; g.drawImage(A, 0, top * 9, n * 9, n * 9, q.x + 2, q.y + 2, q.s - 2, q.s - 2); g.imageSmoothingEnabled = true; }
      else { if (this.see) for (let p = 0; p < 64; p++) { g.fillStyle = `rgba(11,59,219,${this.see[p] * .28})`; g.fillRect(q.x + p % 8 * q.s / 8, q.y + (p >> 3) * q.s / 8, q.s / 8, q.s / 8); } for (const s of this.strokes) if (s.length) line(g, (s.length > 1 ? s : [s[0], [s[0][0] + .001, s[0][1]]]).map(p => [q.x + p[0] * q.s, q.y + p[1] * q.s]), INK, q.s * .06); if (!this.strokes.length) text(g, 'write here', q.x + q.s / 2, q.y + q.s / 2, { size: 28, color: SOFT }); }
      const x = wide ? q.x + q.s + 60 : b.x + 4, y = wide ? q.y : q.y + q.s + 14, W = b.x + b.w - x - 8, H = b.y + b.h - y - 6;
      if (this.ready && this.odds) { const o = this.odds, m = o.indexOf(Math.max(...o)); for (let i = 0; i < 10; i++) { const X = x + (i + .5) * W / 10, h = Math.max(3, o[i] * (H - 34)); g.fillStyle = i === m ? TURN : 'rgba(0,0,0,.25)'; g.fillRect(X - W / 26, y + H - 30 - h, W / 13, h); text(g, i, X, y + H - 12, { size: i === m ? (sm ? 28 : 38) : (sm ? 20 : 26), color: i === m ? TURN : INK }); } }
      else if (this.log) { const P = this.log.map((a, i) => [x + i / 25 * W * .8, y + H - 8 - a * (H - 60)]); line(g, [[x, y + H - 8], [x + W, y + H - 8]], INK, 2.5); line(g, P, TURN, 6); const e = P[P.length - 1]; disc(g, ...e, 9, INK); text(g, fmt(this.acc * 100, 0) + '% right', Math.min(e[0] + 14, x + W - (sm ? 90 : 150)), e[1] - 24, { size: sm ? 24 : 36, align: 'left', color: TURN, halo: PAPER }); }
    }
  }
}
export default {
  id: 'learn', name: 'Roll downhill', reads: 'step downhill, a little at a time',
  know: ['Machine learning is feeling for the slope and stepping down.', 'A neural network only stretches, slides and bends, over and over.', 'Its key trick was invented over and over, by people working apart.'],
  from: ['who found backpropagation', 'https://en.wikipedia.org/wiki/Backpropagation'],
  make: st => new Learn(st),
  steps: [
    { say: 'You’re in fog. The arrow is all you can feel. Find the lowest spot.', goal: s => C.dist([s.x.v, s.y.v], LOW) < .2, show: async (s, a) => { let p = [s.x.t, s.y.t]; for (let i = 0; i < 60 && C.dist(p, LOW) > .1; i++) { const d = grad(...p); p = [p[0] - .3 * d[0], p[1] - .3 * d[1]]; s.x.to(p[0]); s.y.to(p[1]); await a.wait(.13); } s.x.to(LOW[0]); s.y.to(LOW[1]); await a.wait(.5); }, won: 'Feel the slope, step down, repeat. That’s learning.' },
    { say: 'Let it walk by itself. Find a step that’s too big.', enter: s => { s.mode = 'roll'; s.rate = .3; s.roll = null; s.fate.clear(); s.tray([{ btn: 'Walk', fn: () => s.go() }, { range: 'Step', min: .02, max: 2.6, log: true, get: () => s.rate, set: v => { s.rate = v; }, fmt: v => fmt(v) }]); }, said: s => s.fell === 'home' ? `Home in ${s.roll.length} steps.` : s.fell ? 'Too big. It never settles.' : '', goal: s => s.fate.has('off'), show: async (s, a) => { await a.press(0, 2.6); await a.range(1, 2.2, 1); await a.press(0, 1); while (!s.fell) await a.wait(.4); }, won: 'Too big and it bounces about. Too small takes for ever.' },
    { say: 'Drop blue and red dots. Watch it bend the space between them.', enter: s => { s.mode = 'net'; s.fresh(); s.pts = [[-.3, .1, -1], [.7, .5, 1]]; s.count = 0; s.tray([{ btn: 'Blue', on: () => s.side < 0, fn: () => { s.side = -1; } }, { btn: 'Red', on: () => s.side > 0, fn: () => { s.side = 1; } }, { btn: 'Clear', off: () => !s.pts.length, fn: () => { s.pts = []; s.fresh(); } }]); }, goal: s => s.pts.length >= 10 && s.loss < .12 && s.pts.some(p => p[2] > 0) && s.pts.some(p => p[2] < 0), show: async (s, a) => { s.pts = []; s.fresh(); for (let i = 0; i < 9; i++) { s.pts.push([...C.polar(.28 * Math.sqrt((i % 3) / 2 + .1), i * 2.4), -1]); s.pts.push([...C.polar(.98, i * TAU / 9), 1]); await a.wait(.16); } await a.wait(5); }, won: 'Stretch, slide, bend, repeat. That’s a neural network.' },
    { say: 'Teach it 1,500 real digits. Then write one yourself.', enter: s => { s.mode = 'digits'; s.ready = false; s.log = null; s.strokes = []; s.odds = null; s.tray([{ btn: () => s.training ? 'Learning…' : s.ready ? 'Rub out' : 'Teach it', off: () => s.training || (s.ready && !s.strokes.length), fn: () => { if (s.ready) { s.strokes = []; s.odds = s.see = null; } else if (!s.training) s.train(); } }]); }, said: s => s.ready ? s.odds ? `It says ${s.odds.indexOf(Math.max(...s.odds))}.` : `${fmt(s.acc * 100, 0)}% right on 297 digits it never saw.` : '', goal: s => s.ready && s.wrote > 0 && s.odds, show: async (s, a) => { if (!s.ready) { await a.press(0); while (!s.ready) await a.wait(.3); } s.strokes = [[]]; await a.path(t => { const p = SHOW3[0], u = t * (p.length - 1), i = Math.min(p.length - 2, Math.floor(u)); s.strokes[0].push([lerp(p[i][0], p[i + 1][0], u - i), lerp(p[i][1], p[i + 1][1], u - i)]); if (s.strokes[0].length > 3) s.guess(); }, 2); s.wrote = 1; }, won: 'You just trained an AI, with nothing but slopes.' },
  ],
};
