// Stop 14: a rule for change, followed step by step, is the future.
import { Scene } from '../stage.js';
import { C, clamp, fmt, near, TAU } from '../lib.js';
import { INK, PAPER, PALE, WHITE, SLIDE, STRETCH, TURN, FAINT, SOFT, line, fill, disc, text, arrow, runs } from '../draw.js';
export const HARE = [30, 47.2, 70.2, 77.4, 36.3, 20.6, 18.1, 21.4, 22, 25.4, 27.1, 40.3, 57, 76.6, 52.3, 19.5, 11.2, 7.6, 14.6, 16.2, 24.7], LYNX = [4, 6.1, 9.8, 35.2, 59.4, 41.7, 19, 13, 8.3, 9.1, 7.4, 8, 12.3, 19.5, 45.7, 51.1, 29.7, 15.8, 9.7, 10.1, 8.6];
export const rk4 = (f, y, h) => { const a = f(y), b = f(y.map((v, i) => v + a[i] * h / 2)), c = f(y.map((v, i) => v + b[i] * h / 2)), d = f(y.map((v, i) => v + c[i] * h)); return y.map((v, i) => v + h / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i])); };
export const hunt = (a, g) => ([x, y]) => [a * x - .028 * x * y, -g * y + .024 * x * y];
export const lorenz = ([x, y, z]) => [10 * (y - x), x * (28 - z) - y, x * y - 8 / 3 * z];
export function years(a, g) { let s = [33.9, 5.9]; const o = [s]; for (let i = 0; i < 20 * 40; i++) { s = rk4(hunt(a, g), s, 1 / 40); o.push(s); } return o; }
export function misfit(a, g) { const o = years(a, g); let e = 0; for (let i = 0; i <= 20; i++) e += Math.log(o[i * 40][0] / HARE[i]) ** 2 + Math.log(o[i * 40][1] / LYNX[i]) ** 2; return Math.sqrt(e / 42); }
const wind = ([x, y]) => [.9 * Math.sin(y * 1.1) + .25 * y - .1 * x, -.9 * Math.sin(x * 1.05) - .1 * y];

class Future extends Scene {
  constructor(st) {
    super(st); this.mode = 'wind'; this.plate = true; this.leaves = []; this.a = .75; this.g = 1.1; this.start = null; this.loops = 0; this.gap = 1; this.runs = 0; this.gaps = new Set(); this.fitk = '';
  }
  get v() { const b = this.b; return this.view(b.w > b.h ? 5.2 : 6.4); }
  H(p) { const b = this.b; return [b.x + 46 + p[0] / 110 * (b.w - 60), b.y + b.h - 40 - p[1] / 80 * (b.h - 60)]; }
  down(p) {
    if (this.mode === 'wind') { const z = this.v.U(p.x, p.y); this.drop(z); return; }
    if (this.mode === 'hunt') { const b = this.b; this.start = [clamp((p.x - b.x - 46) / (b.w - 60) * 110, 1, 108), clamp((b.y + b.h - 40 - p.y) / (b.h - 60) * 80, 1, 78)]; this.path = [this.start]; this.spun = 0; return; }
    return false;
  }
  move(p) { if (this.mode === 'wind' && this.T - (this.lt || 0) > .09) { this.lt = this.T; this.drop(this.v.U(p.x, p.y)); } else if (this.mode === 'hunt') this.down(p); }
  drop(z) { this.leaves.push({ p: z, t: [z], a: 0 }); if (this.leaves.length > 90) this.leaves.shift(); this.dropped = (this.dropped || 0) + 1; }
  launch() { const e = Math.pow(10, -this.gap); this.L = [[1, 1, 20], [1 + e, 1, 20]]; this.tr = [[], []]; this.time = 0; this.split = 0; this.runs++; }
  tick(dt) {
    if (this.mode === 'wind') for (const l of this.leaves) { l.p = rk4(wind, l.p, dt * 1.1); l.t.push(l.p); if (l.t.length > 46) l.t.shift(); l.a += dt; }
    if (this.mode === 'hunt' && this.path) for (let k = 0; k < 4; k++) { const l = this.path[this.path.length - 1], n = rk4(hunt(.55, .8), l, dt * .5), c = [.8 / .024, .55 / .028], t = p => Math.atan2(p[1] - c[1], p[0] - c[0]); let d = t(n) - t(l); d -= Math.round(d / TAU) * TAU; this.spun += Math.abs(d); if (this.spun < TAU * 3) this.path.push(n); }
    if (this.mode === 'fit') { const k = this.a + ',' + this.g; if (k !== this.fitk) { this.fitk = k; this.o = years(this.a, this.g); this.err = misfit(this.a, this.g); } }
    if (this.mode === 'chaos' && this.L && this.time < 45) for (let i = 0; i < Math.max(1, Math.round(dt * 200)); i++) { this.L = this.L.map(s => rk4(lorenz, s, .005)); this.time += .005; if (i % 2 === 0) this.L.forEach((s, j) => this.tr[j].push([s[0], s[2]])); if (!this.split && Math.hypot(...this.L[0].map((v, k) => v - this.L[1][k])) > 8) { this.split = this.time; this.gaps.add(Math.round(this.gap)); (this.log ||= []).push([this.gap, this.time]); } }
  }
  draw(g, b) {
    const v = this.v, sm = b.w < 600;
    if (this.mode === 'wind') {
      const st = Math.max(34, Math.min(b.w, b.h) / 14); for (let x = b.x + st / 2 - st * 3; x < this.st.w + st; x += st) for (let y = b.y - st * 2; y < b.y + b.h + st * 2; y += st) { const u = wind(v.U(x, y)), m = C.abs(u) || 1, L = st * .34 * Math.min(1, .35 + m * .6); g.globalAlpha = .38; arrow(g, x - u[0] / m * L, y + u[1] / m * L, x + u[0] / m * L, y - u[1] / m * L, INK, 2, 9); g.globalAlpha = 1; }
      for (const l of this.leaves) { line(g, l.t.map(p => v.X(p)), TURN, 3.5); const p = v.X(l.p), u = wind(l.p), a = Math.atan2(-u[1], u[0]), k = 11; const R = (x, y) => [p[0] + x * Math.cos(a) - y * Math.sin(a), p[1] + x * Math.sin(a) + y * Math.cos(a)]; fill(g, [R(k * 1.3, 0), R(k * .3, k * .6), R(-k, 0), R(k * .3, -k * .6)], WHITE); line(g, [R(k * 1.3, 0), R(k * .3, k * .6), R(-k, 0), R(k * .3, -k * .6)], INK, 2, true); }
    }
    if (this.mode === 'hunt') {
      const f = hunt(.55, .8); for (let x = 6; x < 110; x += sm ? 12 : 8) for (let y = 5; y < 80; y += 8) { const u = f([x, y]), P = this.H([x, y]), q = [u[0] / 110 * b.w, u[1] / 80 * b.h], m = Math.hypot(...q) || 1, L = 11; g.globalAlpha = .34; arrow(g, P[0] - q[0] / m * L, P[1] + q[1] / m * L, P[0] + q[0] / m * L, P[1] - q[1] / m * L, INK, 2, 8); g.globalAlpha = 1; }
      line(g, [this.H([0, 80]), this.H([0, 0]), this.H([110, 0])], INK, 3); text(g, 'hares', b.x + b.w - 50, b.y + b.h - 20, { size: sm ? 19 : 26, color: SLIDE }); text(g, 'lynx', b.x + 18, b.y + 40, { size: sm ? 19 : 26, color: STRETCH, rot: -Math.PI / 2 });
      if (this.path) { line(g, this.path.map(p => this.H(p)), TURN, 6); const l = this.path[this.path.length - 1], P = this.H(l), O = this.H([0, 0]); line(g, [P, [P[0], O[1]]], STRETCH, 4); line(g, [P, [O[0], P[1]]], SLIDE, 4); disc(g, ...P, 13, WHITE, INK, 3); }
    }
    if (this.mode === 'fit' && this.o) {
      const X = t => b.x + 14 + t / 20 * (b.w - 28), Y = n => b.y + b.h - 38 - n / 95 * (b.h - 50); line(g, [[b.x, Y(0)], [b.x + b.w, Y(0)]], INK, 2.5); for (let i = 0; i <= 20; i += 5) text(g, 1900 + i, clamp(X(i), b.x + 24, b.x + b.w - 24), Y(0) + 22, { size: sm ? 17 : 22 });
      for (const [k, D, c] of [[0, HARE, SLIDE], [1, LYNX, STRETCH]]) { line(g, this.o.map((s, i) => [X(i / 40), Y(Math.min(s[k], 130))]), c, 6); D.forEach((n, i) => { disc(g, X(i), Y(n), sm ? 5 : 8, WHITE, c, 3); }); } text(g, 'hares', X(3) + 34, Y(80), { size: sm ? 19 : 25, color: SLIDE, halo: PAPER }); text(g, 'lynx', X(4.4) + 20, Y(60), { size: sm ? 19 : 25, color: STRETCH, halo: PAPER });
    }
    if (this.mode === 'chaos') {
      const s = Math.min(b.w / 46, b.h * .72 / 48), P = p => [b.x + b.w / 2 + p[0] * s, b.y + b.h * .74 - p[1] * s]; if (this.tr) { line(g, this.tr[0].slice(-900).map(P), SLIDE, 2.6); line(g, this.tr[1].slice(-900).map(P), STRETCH, 2.6); for (const [j, c] of [[0, SLIDE], [1, STRETCH]]) disc(g, ...P([this.L[j][0], this.L[j][2]]), 12, c, INK, 2.6); }
      const rows = [...(this.log || [])].slice(-4); rows.forEach(([k, t], i) => { const y = b.y + b.h * .8 + i * (sm ? 25 : 30), w = (b.w - (sm ? 210 : 330)) * t / 40; text(g, '0.' + '0'.repeat(Math.round(k) - 1) + '1 apart', b.x, y, { size: sm ? 17 : 22, align: 'left' }); g.fillStyle = TURN; g.fillRect(b.x + (sm ? 120 : 180), y - 9, w, 18); text(g, fmt(t, 0) + ' s', b.x + (sm ? 128 : 190) + w, y, { size: sm ? 17 : 22, align: 'left' }); });
    }
  }
}
export default {
  id: 'future', name: 'Let it run', reads: 'how fast hares change: births minus meals',
  know: ['A rule for change, followed tiny step by tiny step, is a prediction.', 'Ten times better data buys only a little more forecast.', 'Lorenz found chaos in 1961 by typing 0.506 where he should have typed 0.506127.'],
  from: ['Lorenz and the rounded number', 'https://en.wikipedia.org/wiki/Butterfly_effect'],
  make: st => new Future(st),
  steps: [
    { say: 'Arrows say which way to go. Drop some leaves.', goal: s => (s.dropped || 0) >= 6, show: async (s, a) => { for (let i = 0; i < 12; i++) { s.drop(C.polar(.5 + i * .16, i * 2.4)); await a.wait(.22); } }, won: 'The arrows are the rule. The paths are the future.' },
    { say: 'Hares feed lynx. Tap a starting point.', enter: s => { s.mode = 'hunt'; s.plate = false; }, goal: s => s.spun > TAU * .98, show: async (s, a) => { s.start = [70, 14]; s.path = [s.start]; s.spun = 0; await a.wait(8); }, won: 'More hares, more lynx, fewer hares. Round and round.' },
    { say: 'Real counts from Canada. Tune the rule to fit them.', enter: s => { s.mode = 'fit'; s.a = .75; s.g = 1.1; s.tray([{ range: 'Hares breed', min: .3, max: 1, get: () => s.a, set: v => { s.a = v; }, fmt: v => fmt(v) }, { range: 'Lynx starve', min: .4, max: 1.4, get: () => s.g, set: v => { s.g = v; }, fmt: v => fmt(v) }]); }, said: s => s.err > .75 ? 'Way off.' : s.err > .45 ? 'Closer.' : 'That’s a fit.', goal: s => s.err < .4, show: async (s, a) => { await a.range(0, .55, 2); await a.range(1, .8, 2); }, won: 'One small rule, twenty years of animals.' },
    { say: 'Two starts, a hair apart. Can you keep them together longer?', enter: s => { s.mode = 'chaos'; s.gap = 1; s.log = []; s.gaps.clear(); s.tray([{ btn: 'Let go', fn: () => s.launch() }, { range: 'Closer', min: 1, max: 9, step: 1, get: () => s.gap, set: v => { s.gap = Math.round(v); }, fmt: v => '0.' + '0'.repeat(Math.round(v) - 1) + '1' }]); }, said: s => s.L ? s.split ? `Together for ${fmt(s.split, 0)} seconds. Then strangers.` : 'Together so far…' : '', goal: s => s.gaps.size >= 2 && s.split > 0, show: async (s, a) => { for (const k of [2, 6]) { await a.range(1, k, .6); await a.press(0); while (!s.split) await a.wait(.5); await a.wait(.8); } }, won: 'Always strangers in the end. So weather forecasts run out.' },
  ],
};
