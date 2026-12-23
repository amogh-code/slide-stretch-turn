// Stops 9 and 10: steepness and area, two halves of one idea.
import { Scene } from '../stage.js';
import { clamp, fmt, near, lerp, ease } from '../lib.js';
import { INK, PAPER, PALE, WHITE, SLIDE, STRETCH, TURN, FAINT, SOFT, line, fill, disc, text, arrow, runs } from '../draw.js';
import { rick } from '../shapes.js';

export const hill = x => 2.6 + 1.25 * Math.sin(.95 * x) + .8 * Math.sin(1.7 * x + 1);
export const slope = x => 1.25 * .95 * Math.cos(.95 * x) + .8 * 1.7 * Math.cos(1.7 * x + 1);
const box = x => x * (12 - 2 * x) ** 2, dbox = x => (12 - 2 * x) * (12 - 6 * x);
const X0 = 2.9;

class Steep extends Scene {
  constructor(st) {
    super(st); this.mode = 'near'; this.h = this.sp(3.6, 230, 19); this.z = this.sp(0, 60, 15); this.x = this.sp(.4, 200, 19); this.seen = new Float32Array(121).fill(NaN); this.side = 3; this.dx = this.sp(0, 200, 15); this.cut = this.sp(.6, 220, 18);
    this.knob({ r: 16, color: TURN, show: () => this.mode === 'near', at: () => this.P(X0 + this.h.v), drag: X => this.h.to(clamp((X - this.P(X0)[0]) / this.S, -X0, 7)), drop: () => { if (Math.abs(this.h.t) < .07) this.h.to(.01); } });
    this.knob({ r: 16, color: TURN, show: () => this.mode === 'sweep', at: () => this.P(this.x.v), drag: X => this.x.to(clamp((X - this.P(0)[0]) / this.S, 0, 10)) });
    this.knob({ r: 16, color: SLIDE, show: () => this.mode === 'square', at: () => { const q = this.sq, s = this.side + this.dx.v; return [q.x + s * q.s, q.y - s * q.s]; }, drag: (X, Y) => { const q = this.sq; this.dx.to(clamp(((X - q.x) - (Y - q.y)) / 2 / q.s - this.side, 0, 1.4)); } });
    this.knob({ r: 15, color: STRETCH, show: () => this.mode === 'box', at: () => { const q = this.sh; return [q.x + this.cut.v * q.s, q.y + this.cut.v * q.s]; }, drag: (X, Y) => { const q = this.sh; this.cut.to(clamp(((X - q.x) + (Y - q.y)) / 2 / q.s, .05, 5.95)); }, drop: () => { if (Math.abs(this.cut.t - 2) < .09) this.cut.to(2); } });
  }
  get S() { return this.b.w / 10.4 * Math.pow(10, this.mode === 'zoom' ? this.z.v : 0); }
  P(x, y = hill(x)) {
    const b = this.b, S = this.S; if (this.mode === 'zoom') { const m = 1 - Math.pow(10, -this.z.v * 1.5), ax = lerp(b.x + (X0 + .2) * b.w / 10.4, b.x + b.w / 2, m); return [ax + (x - X0) * S, b.y + b.h * lerp(.62, .5, m) - (y - hill(X0)) * S * .8]; }
    const H = this.mode === 'sweep' ? b.h * .56 : b.h * .84, sy = Math.min(S * .95, H / 5); return [b.x + (x + .2) * S, b.y + H - y * sy];
  }
  get sy() { const b = this.b, H = this.mode === 'sweep' ? b.h * .56 : b.h * .84; return this.mode === 'zoom' ? this.S * .8 : Math.min(this.S * .95, H / 5); }
  get sq() { const b = this.b, s = Math.min(b.w - 90, b.h - 50) / 4.6; return { s, x: b.x + b.w / 2 - 2.2 * s, y: b.y + b.h - 24 }; }
  get sh() { const b = this.b, w = b.w > b.h, L = Math.min(b.h * (w ? .52 : .4), b.w * (w ? .28 : .44)); return { L, s: L / 12, x: b.x + (w ? b.w * .1 : 6), y: b.y + 10 }; }
  tick() { if (this.mode === 'sweep') { const i = Math.round(this.x.v * 12); for (let k = Math.min(i, this.li ?? i); k <= Math.max(i, this.li ?? i); k++) if (k >= 0 && k <= 120) this.seen[k] = slope(k / 12); this.li = i; } }
  get cover() { let n = 0; for (const v of this.seen) if (v === v) n++; return n / 121; }
  curve(g) { const pts = [], z = this.mode === 'zoom'; const half = z ? this.b.w / this.S + .001 : 0, a = z ? Math.max(0, X0 - half) : 0, c = z ? Math.min(10, X0 + half) : 10; for (let i = 0; i <= 260; i++) pts.push(this.P(a + (c - a) * i / 260)); line(g, pts, INK, 6); }
  draw(g, b) {
    const sm = b.w < 600;
    if (this.mode === 'near') {
      this.curve(g); const h = this.h.v, a = this.P(X0), c = this.P(X0 + h), m = (hill(X0 + h) - hill(X0)) / (h || 1e-6), ext = 2.4;
      const e = x => { const p = this.P(X0 + x, hill(X0) + m * x); return p; }; line(g, [e(Math.min(0, h) - ext), e(Math.max(0, h) + ext)], TURN, 4);
      if (Math.abs(h) > .25) { line(g, [a, [c[0], a[1]]], SLIDE, 4); line(g, [[c[0], a[1]], c], STRETCH, 4); }
      disc(g, a[0], a[1], 10, INK);
      // the lens
      const R = sm ? 74 : 122, lx = b.x + b.w - R - 6, ly = b.y + (sm ? R : R + 6), k = R * .62 / Math.max(.01, Math.abs(h)); g.save(); g.beginPath(); g.arc(lx, ly, R, 0, 7); g.fillStyle = WHITE; g.fill(); g.clip();
      const ox = lx - Math.sign(h || 1) * R * .3, pts = []; for (let i = -60; i <= 60; i++) { const x = i / 60 * 2.4 * R / k; pts.push([ox + x * k, ly - (hill(X0 + x) - hill(X0)) * k * this.sy / this.S + R * .1]); } line(g, pts, INK, 6);
      const q = this.sy / this.S; line(g, [[ox - 400, ly + R * .1 + 400 * m * q], [ox + 400, ly + R * .1 - 400 * m * q]], TURN, 3); disc(g, ox, ly + R * .1, 7, INK); disc(g, ox + h * k, ly + R * .1 - m * h * k * q, 8, WHITE, INK, 2.5); g.restore(); disc(g, lx, ly, R, null, INK, 3);
      runs(g, [['steepness '], [fmt(m, 2), TURN]], b.x + b.w / 2, b.y + b.h - 14, sm ? 28 : 42);
    }
    if (this.mode === 'zoom') { this.curve(g); const a = this.P(X0); disc(g, a[0], a[1], 9, TURN); }
    if (this.mode === 'sweep') {
      this.curve(g); const x = this.x.v, m = slope(x), p = this.P(x), L = 1.15 / Math.hypot(1, m), w = sm ? 5 : 8; line(g, [this.P(x - L, hill(x) - m * L), this.P(x + L, hill(x) + m * L)], TURN, w);
      const y0 = b.y + b.h * .8, k = b.h * .17 / 2.6, Q = (u, v) => [this.P(u)[0], y0 - v * k]; line(g, [[b.x, y0], [b.x + b.w, y0]], INK, 2); let run = []; for (let i = 0; i <= 120; i++) { if (this.seen[i] === this.seen[i]) run.push(Q(i / 12, this.seen[i])); else { if (run.length > 1) line(g, run, TURN, 5); run = []; } } if (run.length > 1) line(g, run, TURN, 5);
      line(g, [p, [p[0], y0]], SOFT, 1.5, false, [4, 6]); line(g, [Q(x, 0), Q(x, m)], TURN, 3); disc(g, ...Q(x, m), 8, INK); text(g, 'flat', b.x + b.w - 24, y0 - 14, { size: sm ? 16 : 20 });
    }
    if (this.mode === 'square') {
      const { s, x, y } = this.sq, a = this.side * s, d = this.dx.v * s, R = (X, Y, w, h, c) => { if (w < .5 || h < .5) return; g.fillStyle = c; g.fillRect(X, Y, w, h); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(X, Y, w, h); };
      R(x, y - a - d, a, d, SLIDE); R(x + a, y - a, d, a, SLIDE); R(x + a, y - a - d, d, d, INK); R(x, y - a, a, a, WHITE); text(g, 'x times x', x + a / 2, y - a / 2, { size: sm ? 28 : 40 });
      if (d > 16) { text(g, 'x', x - 20, y - a / 2, { size: 30 }); text(g, 'x', x + a / 2, y + 15, { size: 26 }); }
    }
    if (this.mode === 'box') {
      const q = this.sh, x = this.cut.v, s = q.s, L = q.L, w = b.w > b.h; g.fillStyle = WHITE; g.fillRect(q.x, q.y, L, L); g.fillStyle = PAPER; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) g.fillRect(q.x + u * (L - x * s) - 1, q.y + v * (L - x * s) - 1, x * s + 2, x * s + 2);
      const c = x * s, o = [[c, 0], [L - c, 0], [L - c, c], [L, c], [L, L - c], [L - c, L - c], [L - c, L], [c, L], [c, L - c], [0, L - c], [0, c], [c, c]].map(p => [q.x + p[0], q.y + p[1]]); line(g, o, INK, 3, true); line(g, [o[11], o[2], o[5], o[8]], SOFT, 2, true, [6, 6]);
      // the folded box
      const e = L / 14, B = 12 - 2 * x, cx = w ? b.x + b.w * .72 : b.x + b.w * .74, cy = q.y + L * .72, I = (u, v, z) => [cx + (u - v) * e * .72, cy + (u + v) * e * .36 - z * e * .95], h = B / 2;
      const f = (a, c) => { fill(g, a, c); line(g, a, INK, 2.5, true); };
      f([I(-h, -h, 0), I(h, -h, 0), I(h, h, 0), I(-h, h, 0)], PALE); f([I(-h, -h, 0), I(h, -h, 0), I(h, -h, x), I(-h, -h, x)], WHITE); f([I(-h, -h, 0), I(-h, h, 0), I(-h, h, x), I(-h, -h, x)], WHITE); f([I(h, -h, 0), I(h, h, 0), I(h, h, x), I(h, -h, x)], WHITE); f([I(-h, h, 0), I(h, h, 0), I(h, h, x), I(-h, h, x)], WHITE);
      const gy = b.y + b.h - 14, gh = b.y + b.h - (q.y + L) - 44, G = (u, v) => [b.x + 20 + u / 6 * (b.w - 40), gy - v / 135 * gh]; const pts = []; for (let i = 0; i <= 90; i++) pts.push(G(i / 15, box(i / 15))); line(g, [[b.x + 10, gy], [b.x + b.w - 10, gy]], INK, 2.5); line(g, pts, INK, 5);
      const m = dbox(x), t = .9 / Math.hypot(1, m / 30), flat = Math.abs(x - 2) < .02; line(g, [G(x - t, box(x) - m * t), G(x + t, box(x) + m * t)], TURN, flat ? 9 : 6); disc(g, ...G(x, box(x)), 9, INK); text(g, 'holds ' + fmt(box(x), 0), ...[G(x, 0)[0] < b.x + 80 ? b.x + 90 : clamp(G(x, 0)[0], b.x + 60, b.x + b.w - 70), Math.max(G(x, box(x))[1] - 32, q.y + L + 16)], { size: sm ? 22 : 30, halo: PAPER });
    }
  }
}
export const steep = {
  id: 'steep', name: 'Zoom in', reads: 'steepness, as the gap shrinks to nothing',
  know: ['A derivative is steepness at one exact spot.', 'Zoom in enough and every smooth curve is a straight line.', 'A bishop mocked this in 1734, calling the tiny gaps “ghosts of departed quantities”.'],
  from: ['Bishop Berkeley’s ghosts', 'https://en.wikipedia.org/wiki/The_Analyst'],
  make: st => new Steep(st),
  steps: [
    { say: 'How steep is it at the black dot? Bring the white dot close.', goal: s => Math.abs(s.h.t) <= .07, show: (s, a) => a.to(s.h, .01, 2.6), won: 'The number settles. That’s the steepness, right there.' },
    { say: 'Zoom right in on the curve.', enter: s => { s.mode = 'zoom'; s.z.set(0); s.wheel = d => s.z.to(clamp(s.z.t + d, 0, 4)); s.tray([{ range: 'Zoom', min: 0, max: 4, get: () => s.z.t, set: v => s.z.to(v), fmt: v => '×' + fmt(Math.pow(10, v), 0) }]); }, goal: s => s.z.t > 2.4 && s.z.still, show: (s, a) => a.range(0, 3, 3.4), won: 'Up close, it was straight all along.' },
    { say: 'Ride along. The steepness draws its own curve.', enter: s => { s.mode = 'sweep'; }, said: s => { const m = slope(s.x.v); return Math.abs(m) < .12 ? 'Flat. A top or a bottom.' : m > 0 ? 'Going up.' : 'Going down.'; }, goal: s => s.cover > .8, show: (s, a) => a.to(s.x, 10, 4.5), won: 'That second curve is called the derivative.' },
    { say: 'Push the corner out a tiny bit. What did the square gain?', enter: s => { s.mode = 'square'; }, said: s => s.dx.t > .01 ? s.dx.t > .5 ? 'Two strips, and a big crumb. Try smaller.' : 'Two strips as long as x, and a crumb.' : '', goal: s => s.dx.t > .03 && s.dx.t < .4, show: async (s, a) => { await a.to(s.dx, .9, 1.2); await a.to(s.dx, .18, 1.4); }, won: 'It grows by 2 strips of x. So x² has steepness 2x.' },
    { say: 'Cut the corners, fold a box. Make it hold the most.', enter: s => { s.mode = 'box'; }, goal: s => near(s.cut.t, 2, .03), show: (s, a) => a.to(s.cut, 2, 2.2), won: 'The best box sits where the curve goes flat.' },
  ],
};

// ---------- stop 10
export const BOLT = [0, 1.89, 2.88, 3.78, 4.64, 5.47, 6.29, 7.10, 7.92, 8.75, 9.58];      // seconds at each 10 m, Berlin 2009
const DEF = Array.from({ length: 101 }, (_, i) => { const t = i / 10; return clamp(1 + 2.9 * (1 - Math.cos(t * .75)) + 1.1 * Math.sin(t * 1.9), .3, 9); });
class Area extends Scene {
  constructor(st) {
    super(st); this.mode = 'draw'; this.f = new Float32Array(101).fill(NaN); this.run = null; this.n = 6; this.ns = this.sp(6, 90, 16); this.e = this.sp(1.2, 200, 19); this.swept = 1.2; this.seg = 1; this.sx = this.sp(1.5, 240, 18);
    this.knob({ r: 16, color: SLIDE, show: () => this.mode === 'edge', at: () => this.Q(this.e.v, 0), drag: X => { this.e.to(clamp((X - this.Q(0, 0)[0]) / this.fr.sx, 0, 10)); this.swept = Math.max(this.swept, this.e.t); } });
    this.knob({ r: 16, color: TURN, show: () => this.mode === 'bolt', at: () => { const t = this.sx.v, i = clamp(Math.floor(t), 0, 9), u = t - i; return this.B(lerp(BOLT[i], BOLT[i + 1], u), t * 10); }, drag: X => { const { b } = this, T = clamp((X - this.B(0, 0)[0]) / (this.B(1, 0)[0] - this.B(0, 0)[0]), 0, 9.58); let i = BOLT.findIndex(t => t > T) - 1; if (i < 0) i = 9; this.seg = i; this.sx.to(i + (T - BOLT[i]) / (BOLT[i + 1] - BOLT[i])); }, drop: () => { this.sx.to(this.seg + .5); this.chose = true; } });
  }
  get fr() { const b = this.b, top = this.mode === 'edge' ? .5 : .74, H = b.h * top - 12; return { x: b.x + 14, y: b.y + b.h * top, sx: (b.w - 28) / 10, sy: H / 9.4 }; }
  Q(t, v) { const f = this.fr; return [f.x + t * f.sx, f.y - v * f.sy]; }
  B(t, m) { const b = this.b; return [b.x + 34 + t / 9.8 * (b.w - 50), b.y + b.h - 44 - m / 104 * (b.h - 66)]; }
  at(t) { const x = clamp(t * 10, 0, 100), i = Math.min(99, Math.floor(x)), a = this.f[i], c = this.f[i + 1]; return a + (c - a) * (x - i); }
  total(T = 10) { let s = 0; const n = 400; for (let i = 0; i < n; i++) s += this.at((i + .5) / n * T) * T / n; return s; }
  bars(n) { let s = 0; for (let i = 0; i < n; i++) s += this.at(i / n * 10) * 10 / n; return s; }
  paint(p) { const f = this.fr, i = clamp(Math.round((p.x - f.x) / f.sx * 10), 0, 100), v = clamp((f.y - p.y) / f.sy, 0, 9.3), j = this.li ?? i, w = this.lv ?? v; for (let k = Math.min(i, j); k <= Math.max(i, j); k++) this.f[k] = i === j ? v : w + (v - w) * (k - j) / (i - j); this.li = i; this.lv = v; }
  down(p) { if (this.mode !== 'draw' || p.y > this.fr.y + 40) return false; this.run = null; this.li = this.lv = undefined; this.paint(p); }
  move(p) { this.paint(p); }
  up() { let a = 0; while (a <= 100 && this.f[a] !== this.f[a]) a++; let z = 100; while (z >= 0 && this.f[z] !== this.f[z]) z--; if (z - a > 55) { for (let i = 0; i < a; i++) this.f[i] = this.f[a]; for (let i = z + 1; i <= 100; i++) this.f[i] = this.f[z]; this.run = 0; } }
  tick(dt) { if (this.run !== null && this.run < 10) this.run = Math.min(10, this.run + dt * 2.6); }
  draw(g, b) {
    const sm = b.w < 600; if (this.mode === 'bolt') return this.bolt(g, b);
    const O = this.Q(0, 0), E = this.Q(10, 0), T = this.mode === 'edge' ? this.e.v : this.run ?? 0, pts = []; for (let i = 0; i <= 100; i++) if (this.f[i] === this.f[i]) pts.push(this.Q(i / 10, this.f[i]));
    if (this.mode === 'bars') {
      const n = Math.max(1, Math.round(this.ns.v)); for (let i = 0; i < n; i++) { const a = this.Q(i / n * 10, this.at(i / n * 10)), c = this.Q((i + 1) / n * 10, 0); g.fillStyle = SLIDE; g.fillRect(a[0], a[1], c[0] - a[0] + .4, c[1] - a[1]); if (n < 90) { g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(a[0], a[1], c[0] - a[0], c[1] - a[1]); } }
      runs(g, [['bars ' + fmt(this.bars(this.n), 1), SLIDE], [`   true ${fmt(this.total(), 1)}`]], b.x + b.w / 2, b.y + b.h * .88, sm ? 28 : 44, undefined, b.w);
    } else if (T > 0 && pts.length > 100) { const p = [this.Q(0, 0)]; for (let i = 0; i <= 80; i++) p.push(this.Q(T * i / 80, this.at(T * i / 80))); p.push(this.Q(T, 0)); fill(g, p, SLIDE); }
    line(g, [O, E], INK, 3); for (let i = 0; i <= 10; i++) line(g, [this.Q(i, 0), [this.Q(i, 0)[0], O[1] + 9]], INK, 2); line(g, pts, INK, 6);
    if (this.mode === 'draw') {
      text(g, 'fast', b.x + 40, b.y + 12, { size: sm ? 18 : 22 }); text(g, 'slow', b.x + 40, O[1] - 16, { size: sm ? 18 : 22 }); const Y = b.y + b.h - 12, D = this.run === null ? 0 : this.total(T || .001), k = (b.w - 90) / 94; line(g, [[-9, Y], [this.st.w + 9, Y]], INK, 3); const s = sm ? 27 : 38; rick(g, p => [b.x + 44 + D * k + p[0] * s, Y - 1 - p[1] * s]); if (D > 0) { line(g, [[b.x + 14, Y - 6], [b.x + 14 + D * k, Y - 6]], SLIDE, 7); text(g, 'gone ' + fmt(D, 0), clamp(b.x + 44 + D * k, b.x + 70, b.x + b.w - 60), Y - s * 1.2 - 18, { size: sm ? 22 : 28, color: SLIDE, halo: PAPER }); }
    }
    if (this.mode === 'edge') {
      const v = this.at(T), p = this.Q(T, v), y0 = b.y + b.h - 34, H = b.h * .36, tot = this.total(), A = u => [this.Q(u, 0)[0], y0 - this.total(u) / tot * H], q = []; for (let i = 0; i <= 60; i++) q.push(A(this.swept * i / 60)); line(g, [[b.x, y0], [b.x + b.w, y0]], INK, 2.5); line(g, q, SLIDE, 6);
      line(g, [this.Q(T, 0), p], TURN, 8); const a = A(T), m = v / tot * H / this.fr.sx, L = Math.min(90, b.w * .12) / Math.hypot(1, m); line(g, [[a[0] - L, a[1] + m * L], [a[0] + L, a[1] - m * L]], TURN, 8); disc(g, ...a, 8, INK);
      text(g, 'tall ' + fmt(v, 1), clamp(p[0] + (T > 7.5 ? -64 : 64), b.x + 40, b.x + b.w - 40), p[1] - 18, { size: sm ? 21 : 28, color: TURN, halo: PAPER }); text(g, 'grows ' + fmt(v, 1), clamp(a[0] - 60, b.x + 60, b.x + b.w - 60), a[1] - 26, { size: sm ? 21 : 28, color: TURN, halo: PAPER });
    }
  }
  bolt(g, b) {
    const sm = b.w < 600, i = this.seg, p = BOLT.map((t, k) => this.B(t, k * 10)), v = 10 / (BOLT[i + 1] - BOLT[i]); line(g, [this.B(0, 0), this.B(9.8, 0)], INK, 3); line(g, [this.B(0, 0), this.B(0, 102)], INK, 3);
    for (let t = 0; t <= 9; t++) { const q = this.B(t, 0); line(g, [q, [q[0], q[1] + 9]], INK, 2); text(g, t + (t === 9 ? ' s' : ''), q[0], q[1] + 24, { size: sm ? 17 : 22 }); }
    line(g, p, INK, 4); const a = p[i], c = p[i + 1]; fill(g, [a, c, [c[0], a[1]]], WHITE); line(g, [a, [c[0], a[1]], c], INK, 2.5); const d = [c[0] - a[0], c[1] - a[1]]; line(g, [[a[0] - d[0] * .8, a[1] - d[1] * .8], [c[0] + d[0] * .8, c[1] + d[1] * .8]], TURN, 7); for (const q of p) disc(g, ...q, 7, INK);
    for (let k = 0; k < 10; k++) { const u = 10 / (BOLT[k + 1] - BOLT[k]), y = b.y + 30 + k * Math.min(30, b.h * .055), w = u / 12.4 * b.w * .3; g.fillStyle = k === i ? TURN : 'rgba(0,0,0,.18)'; g.fillRect(this.B(0, 0)[0] + 14, y, w, Math.min(22, b.h * .04)); }
    runs(g, [[fmt(v, 1) + ' m/s', TURN]], b.x + b.w * .74, b.y + b.h * .62, sm ? 34 : 60); text(g, fmt(v * 3.6, 0) + ' km/h', b.x + b.w * .74, b.y + b.h * .62 + (sm ? 36 : 54), { size: sm ? 22 : 32 });
  }
}
export const area = {
  id: 'area', name: 'Add it up', reads: 'add up the steepness and you get back the climb',
  know: ['An integral adds up endless thin slices.', 'Area and steepness undo each other, like slide and slide back.', 'The ∫ sign is just a stretched S, for “sum”.'],
  from: ['the long S', 'https://en.wikipedia.org/wiki/Integral_symbol'],
  make: st => new Area(st),
  steps: [
    { say: 'Draw a speed from left to right. Then watch it drive.', goal: s => s.run >= 10, show: async (s, a) => { s.f.fill(NaN); await a.path(t => { for (let i = 0; i <= t * 100; i++) s.f[i] = DEF[i]; }, 1.6); s.up(); await a.wait(4.2); }, won: 'How far it went is the area you filled.' },
    { say: 'Curves are awkward. Use bars, and make them thinner.', enter: s => { s.mode = 'bars'; if (!(s.total() > 4)) s.f.set(DEF); s.tray([{ range: 'Bars', min: 3, max: 400, log: true, step: 1, get: () => s.n, set: v => { s.n = Math.round(v); s.ns.to(s.n); }, fmt: v => fmt(v, 0) }]); }, goal: s => s.n >= 60 && Math.abs(s.bars(s.n) / s.total() - 1) < .012, show: (s, a) => a.range(0, 300, 3), won: 'Endless thin bars fit perfectly. That’s an integral.' },
    { say: 'Drag the edge. How fast does the area grow?', enter: s => { s.mode = 'edge'; if (!(s.total() > 4)) s.f.set(DEF); }, goal: s => s.swept > 8.5, show: (s, a) => a.path(t => { s.e.to(1.2 + 8.4 * t); s.swept = Math.max(s.swept, s.e.t); }, 4.5), won: 'Exactly as fast as the curve is tall. Each undoes the other.' },
    { say: 'This is Usain Bolt’s world record. Where was he fastest?', enter: s => { s.mode = 'bolt'; s.seg = 1; s.sx.set(1.5); s.chose = false; }, said: s => `${s.seg * 10} to ${s.seg * 10 + 10} metres`, goal: s => s.seg === 6 && s.sx.still, show: (s, a) => a.path(t => { const u = 1.5 + 5 * t; s.seg = Math.floor(u); s.sx.to(u); }, 3), won: 'The steepest bit: 12.3 metres every second.' },
  ],
};
