// Stops 11 and 12: e, and what happens when growth goes sideways.
import { Scene } from '../stage.js';
import { C, clamp, fmt, near, big, complex, rng, lerp, TAU } from '../lib.js';
import { INK, PAPER, PALE, WHITE, SLIDE, STRETCH, TURN, FAINT, SOFT, line, fill, disc, text, arrow, grid, axes, runs } from '../draw.js';
import { rick } from '../shapes.js';
export const compound = n => Math.pow(1 + 1 / n, n);
export const left = years => Math.pow(.5, years / 5730);

class Grow extends Scene {
  constructor(st) {
    super(st); this.mode = 'bank'; this.n = 1; this.ns = this.sp(0, 90, 16); this.B = this.sp(1.6, 220, 17); this.years = 0; const r = rng(4); this.fate = Array.from({ length: 400 }, () => r());
    this.knob({ r: 16, color: STRETCH, show: () => this.mode === 'base', at: () => this.E(1, this.B.v), drag: (X, Y) => { const o = this.E(1, 0)[1], s = o - this.E(1, 1)[1]; this.B.to(clamp((o - Y) / s, 1.15, 4.4)); }, drop: () => { if (Math.abs(this.B.t - Math.E) < .09) this.B.to(Math.E); } });
  }
  E(x, y) { const b = this.b, k = Math.min(b.h / 5.2, b.w / 4.6); return [b.x + b.w * .48 + x * k * 1.25, b.y + b.h - 26 - y * k]; }
  draw(g, b) {
    const sm = b.w < 600;
    if (this.mode === 'bank') {
      const n = this.n, X = t => b.x + 46 + t * (b.w - (sm ? 130 : 230)), Y = v => b.y + b.h - 34 - (v - 1) / 2 * (b.h - 74); line(g, [[X(0), Y(1)], [X(1), Y(1)]], INK, 3);
      for (const v of [1, 2, 3]) { line(g, [[X(0) - 12, Y(v)], [X(1), Y(v)]], v === 1 ? INK : SOFT, v === 1 ? 3 : 1.5, false, v === 1 ? null : [4, 7]); text(g, '₹' + v, X(0) - 28, Y(v), { size: sm ? 19 : 24 }); }
      const pts = []; const m = Math.min(n, 500); for (let i = 0; i <= m; i++) { const t = i / m; pts.push([X(t), Y(n > 500 ? Math.pow(1 + 1 / n, n * t) : Math.pow(1 + 1 / n, i))]); }
      fill(g, [...pts, [X(1), Y(1)], [X(0), Y(1)]], WHITE); if (n < 60) pts.forEach(p => { line(g, [p, [p[0], Y(1)]], STRETCH, 2); }); line(g, pts, STRETCH, 6); if (n < 60) for (const p of pts) disc(g, ...p, 6, INK);
      const e = pts[pts.length - 1]; disc(g, ...e, 10, INK); text(g, '₹' + fmt(compound(n), n > 9 ? 3 : 2), e[0] + 14, e[1], { size: sm ? 24 : 40, align: 'left', color: STRETCH }); text(g, 'one year', X(.5), Y(1) + 20, { size: sm ? 18 : 22 });
    }
    if (this.mode === 'base') {
      const B = this.B.v, L = Math.log(B), hit = Math.abs(B - Math.E) < .02, c = (k, o) => { const p = []; for (let i = -100; i <= 60; i++) p.push(this.E(i / 38, k * Math.pow(B, i / 38))); return p; };
      line(g, [this.E(-9, 0), this.E(9, 0)], INK, 3); line(g, [this.E(0, 0), this.E(0, 6)], SOFT, 2); if (!hit) { const a = c(1), d = c(L); fill(g, [...a, ...d.reverse()], WHITE); } line(g, c(L), TURN, hit ? 12 : 6); line(g, c(1), INK, 6);
      const a = this.E(-1.55, Math.pow(B, -1.55)), h = sm ? 19 : 25; text(g, 'height', b.x + 40, b.y + 20, { size: h }); line(g, [[b.x + 78, b.y + 20], [b.x + 120, b.y + 20]], INK, 6); text(g, 'steepness', b.x + 54, b.y + 54, { size: h, color: TURN }); line(g, [[b.x + 106, b.y + 54], [b.x + 148, b.y + 54]], TURN, 6);
      const p = this.E(1, B); text(g, fmt(this.B.t, 3), p[0] + 28, p[1] + 4, { size: sm ? 26 : 38, align: 'left', color: STRETCH, halo: PAPER });
    }
    if (this.mode === 'bone') {
      const N = 20, s = Math.min(b.w, b.h - 40) / N, x = b.x + (b.w - s * N) / 2, y = b.y + 4, p = left(this.years); this.fate.forEach((f, i) => { const X = x + (i % N + .5) * s, Y = y + (Math.floor(i / N) + .5) * s, on = f < p, k = clamp((p - f) * 40 + .5, 0, 1); disc(g, X, Y, s * .38 * (.45 + .55 * k), on ? INK : null, on ? null : SOFT, 1.5); });
      runs(g, [[fmt(p * 100, 0) + '%', STRETCH], [' left']], b.x + b.w / 2, b.y + b.h - 14, sm ? 28 : 42);
    }
  }
}
export const euler_e = {
  id: 'e', name: 'Grow', reads: 'interest on interest, non-stop',
  know: ['Growth that never pauses always ends at the same number: e.', 'Split the interest into a billion pieces and you still never reach ₹3.', 'It was found by asking about a loan, in 1683.'],
  from: ['Bernoulli’s compound interest question', 'https://en.wikipedia.org/wiki/E_(mathematical_constant)'],
  make: st => new Grow(st),
  steps: [
    { say: '100% interest. Pay it in more, smaller bits. How rich can ₹1 get?', enter: s => s.tray([{ range: 'Payments', min: 1, max: 100000, log: true, step: 1, get: () => s.n, set: v => { s.n = Math.max(1, Math.round(v)); }, fmt: v => big(v) }]), goal: s => s.n >= 1000, show: (s, a) => a.range(0, 20000, 4), won: 'It stops at 2.718. That number is e.' },
    { say: 'Bend the curve until its steepness matches its height.', enter: s => { s.mode = 'base'; }, said: s => s.B.t < 2.7 ? 'Not steep enough.' : s.B.t > 2.74 ? 'Too steep.' : '', goal: s => near(s.B.t, Math.E, .004), show: (s, a) => a.to(s.B, Math.E, 2.2), won: 'Only e grows exactly as fast as it’s tall.' },
    { say: 'A bone has a quarter of its carbon-14 left. How old is it?', enter: s => { s.mode = 'bone'; s.years = 0; s.tray([{ range: 'Years', min: 0, max: 30000, step: 10, get: () => s.years, set: v => { s.years = v; }, fmt: v => big(v) }]); }, goal: s => Math.abs(left(s.years) - .25) < .006, show: (s, a) => a.range(0, 11460, 3), won: 'About 11,500 years. Same e, running backwards.' },
  ],
};

class Side extends Scene {
  constructor(st) {
    super(st); this.mode = 'push'; this.r = [this.sp(.8, 200, 16), this.sp(0, 200, 16)]; this.n = 1; this.m = this.sp(0, 80, 15); this.w = [this.sp(.2, 200, 17), this.sp(0, 200, 17)];
    this.knob({ r: 16, color: STRETCH, show: () => this.mode === 'push', at: () => this.v.X([1 + this.r[0].v, this.r[1].v]), drag: (X, Y) => { const z = this.v.U(X, Y); let d = [z[0] - 1, z[1]]; const L = C.abs(d); if (L > 1.6) d = C.mul(d, [1.6 / L, 0]); this.r[0].to(d[0]); this.r[1].to(d[1]); }, drop: () => { for (const q of [1, -1]) if (C.dist([this.r[0].t, this.r[1].t], [0, q]) < .16) { this.r[0].to(0); this.r[1].to(q); } } });
    this.knob({ r: 16, color: TURN, show: () => this.mode === 'roll', at: () => this.v.X(this.M([this.w[0].v, this.w[1].v])), drag: (X, Y) => { const s = Math.max(1e-3, this.m.v), p = this.v.U(X, Y), q = [1 + s * (p[0] - s), s * p[1]], l = C.abs(q); if (l < .02) return; let a = C.arg(q); const was = this.w[1].t * s; if (a - was > Math.PI) a -= TAU; if (a - was < -Math.PI) a += TAU; this.w[0].to(clamp(Math.log(l) / s, -2, 1.05)); this.w[1].to(clamp(a / s, -Math.PI, Math.PI)); }, drop: () => { if (C.dist([this.w[0].t, Math.abs(this.w[1].t)], [0, Math.PI]) < .3) { this.w[0].to(0); this.w[1].to(Math.sign(this.w[1].t) * Math.PI); } } });
  }
  get v() { const b = this.b, w = b.w > b.h; return this.mode === 'push' ? this.view(w ? 4.2 : 5, 0, 0) : this.mode === 'steps' ? this.view(w ? 3.3 : 4.5, w ? 0 : -.1, w ? .75 : .8) : this.view(w ? 6.7 : 6.9, 0, 0); }
  // slides from the flat sheet (s = 0) to e^w (s = 1), and stays a true stretch-turn all the way
  M(w) { const s = this.m.v; if (s < 1e-3) return w; const e = C.exp([s * w[0], s * w[1]]); return [(e[0] - 1) / s + s, e[1] / s]; }
  draw(g, b) {
    const v = this.v, sm = b.w < 600;
    if (this.mode === 'push') {
      grid(g, v, b); axes(g, v, b); const r = [this.r[0].v, this.r[1].v], pts = []; for (let i = 0; i <= 700; i++) { const z = C.exp(C.mul(r, [i / 700 * 14, 0])); pts.push(v.X(z)); if (C.abs(z) > 30) break; } line(g, pts, TURN, 6);
      const T = (this.T * .9) % 7, z = C.exp(C.mul(r, [T, 0])), p = v.X(z), u = C.mul(z, r), q = v.X(C.add(z, C.mul(u, [.45, 0]))); if (C.abs(z) < 20) { line(g, [[v.cx, v.cy], p], INK, 3); arrow(g, ...p, ...q, STRETCH, 5); disc(g, ...p, 12, INK); }
      arrow(g, ...v.X([1, 0]), ...v.X([1 + r[0], r[1]]), STRETCH, 5); disc(g, ...v.X([1, 0]), 8, INK); disc(g, v.cx, v.cy, 6, INK);
    }
    if (this.mode === 'steps') {
      axes(g, v, b, { flat: 1 }); disc(g, v.cx, v.cy, v.s, null, SOFT, 2); const n = this.n, k = [1, Math.PI / n], m = Math.min(n, 400), pts = [[1, 0]]; let z = [1, 0]; for (let i = 0; i < n; i++) { z = C.mul(z, k); if (n <= 400 || i % Math.ceil(n / 400) === 0 || i === n - 1) pts.push(z); }
      const P = pts.map(p => v.X(p)); if (n < 90) for (let i = 0; i < P.length - 1; i++) { fill(g, [[v.cx, v.cy], P[i], P[i + 1]], i % 2 ? PALE : WHITE); line(g, [[v.cx, v.cy], P[i + 1]], INK, 1.6); } else fill(g, [[v.cx, v.cy], ...P], WHITE);
      line(g, P, STRETCH, 6); if (n < 40) for (const p of P) disc(g, ...p, 5, INK); const e = P[P.length - 1]; disc(g, ...e, 12, INK); const G = v.X([-1, 0]); disc(g, ...G, 21, null, INK, 3); text(g, '−1', G[0], G[1] + 40, { size: sm ? 24 : 32, halo: PAPER }); text(g, '1', v.X([1, 0])[0], v.X([1, 0])[1] + 34, { size: sm ? 24 : 32, halo: PAPER }); disc(g, ...v.X([1, 0]), 8, INK);
    }
    if (this.mode === 'roll') {
      const L = (f, c, w) => { const p = []; for (let i = 0; i <= 70; i++) p.push(v.X(this.M(f(i / 70)))); line(g, p, c, w); };
      for (let i = 0; i <= 12; i++) { const u = -2 + i * .25; L(t => [u, -Math.PI + TAU * t], TURN, near(u, 0) ? 6 : 1.8); } for (let i = 0; i <= 16; i++) { const y = -Math.PI + i * TAU / 16; L(t => [-2 + 3 * t, y], STRETCH, i === 8 ? 6 : 1.8); }
      const w = [this.w[0].v, this.w[1].v], o = p => v.X(this.M([w[0] + p[0] * .34, w[1] + p[1] * .34 - .1])); rick(g, o); if (this.m.v > .9) { const G = v.X([-1, 0]); disc(g, ...G, 19 + 2 * Math.sin(this.T * 4), null, INK, 3); text(g, '−1', G[0] - 38, G[1], { size: sm ? 22 : 30, halo: PAPER }); }
    }
  }
}
const life = s => { const [x, y] = [s.r[0].t, s.r[1].t]; return Math.abs(y) < .08 ? x > .05 ? 'Shoots off.' : x < -.05 ? 'Shrinks to nothing.' : 'Just sits there.' : x > .02 ? 'Spirals out.' : x < -.02 ? 'Spirals in.' : 'Round and round, for ever.'; };
export const euler = {
  id: 'euler', name: 'Grow sideways', reads: 'grow sideways for π and you’ve flipped',
  know: ['Growth pushed sideways goes in circles.', 'Slide, stretch and turn are one move in three costumes.', 'After proving this, a Harvard professor told his class it was “absolutely paradoxical”.'],
  from: ['Benjamin Peirce on Euler’s identity', 'https://en.wikipedia.org/wiki/Euler%27s_identity'],
  make: st => new Side(st),
  steps: [
    { say: 'The red arrow pushes the dot. Make it go round for ever.', said: life, goal: s => near(s.r[0].t, 0, .012) && Math.abs(s.r[1].t) > .3, show: async (s, a) => { a.to(s.r[0], 0, 2); await a.to(s.r[1], 1, 2); await a.wait(.5); }, won: 'Push sideways, and growing turns into turning.' },
    { say: 'Go sideways for π, in straight steps. Take more steps.', enter: s => { s.mode = 'steps'; s.n = 1; s.tray([{ range: 'Steps', min: 1, max: 2000, log: true, step: 1, get: () => s.n, set: v => { s.n = Math.max(1, Math.round(v)); }, fmt: v => big(v) }]); }, said: s => `You land on ${complex(C.pow([1, Math.PI / s.n], s.n), 2)}.`, goal: s => s.n >= 400, show: (s, a) => a.range(0, 1200, 4), won: 'Exactly −1. That’s the famous one: e to the iπ.' },
    { say: 'Roll up the sheet. Then drag the rickshaw to −1.', enter: s => { s.mode = 'roll'; s.tray([{ range: 'Roll', min: 0, max: 1, get: () => s.m.t, set: v => s.m.to(v) }]); }, said: s => s.m.t < .97 ? 'Red lines and green lines. Watch what they become.' : 'Red became stretches. Green became turns.', goal: s => s.m.t > .97 && near(s.w[0].t, 0, .06) && near(Math.abs(s.w[1].t), Math.PI, .06), show: async (s, a) => { await a.range(0, 1, 3); a.to(s.w[0], 0, 1); await a.to(s.w[1], Math.PI, 2.2); }, won: 'Slide, stretch, turn: one move, three costumes.' },
  ],
};
