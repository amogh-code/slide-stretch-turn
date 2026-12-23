// Stop 23: the primes, and the most famous open question in maths.
import { Scene } from '../stage.js';
import { C, clamp, fmt, big, near, lerp, Spring } from '../lib.js';
import { INK, PAPER, PALE, WHITE, SLIDE, STRETCH, TURN, SOFT, FAINT, line, fill, disc, text, arrow, runs } from '../draw.js';
import { sieve, zeta, psi, stairs, Li } from '../zeta.js';
import ZEROS from '../zeros.json';

class Primes extends Scene {
  constructor(st) { super(st); this.mode = 'sieve'; this.gone = Array.from({ length: 101 }, () => null); this.used = []; this.top = 20; this.n = 0; this.t = 0; this.lt = 0; this.hits = new Set(); this.trail = []; }
  get cell() { const b = this.b, s = Math.min(b.w / 10, b.h / 10); return { s, x: b.x + (b.w - s * 10) / 2, y: b.y + (b.h - s * 10) / 2 }; }
  down(p) { if (this.mode !== 'sieve') return false; const c = this.cell, i = Math.floor((p.x - c.x) / c.s), j = Math.floor((p.y - c.y) / c.s); if (i < 0 || i > 9 || j < 0 || j > 9) return false; this.strike(j * 10 + i + 1); return false; }
  strike(k) { if (k < 2 || this.gone[k] || this.used.includes(k)) return; this.used.push(k); for (let m = 2 * k, q = 0; m <= 100; m += k, q++) if (!this.gone[m]) this.gone[m] = { t: -q * .025, v: -3 - (m * 7 % 5) * .5, x: (m * 13 % 9 - 4) * .35, by: k }; }
  get left() { let c = 0; for (let i = 4; i <= 100; i++) if (!this.gone[i] && !this.P[i]) c++; return c; }
  get P() { return this.S ||= (() => { const c = sieve(1e6), o = new Uint8Array(1e6 + 1), n = new Uint32Array(1e6 + 1); let t = 0; for (let i = 0; i <= 1e6; i++) { o[i] = c[i] ? 0 : 1; t += o[i]; n[i] = t; } this.pi = n; return o; })(); }
  climb(t) { const a = this.t; this.t = t; for (const z of ZEROS.slice(0, 3)) if ((a - z) * (t - z) <= 0 && Math.abs(t - a) < 2.5 || Math.abs(t - z) < .04) this.hits.add(z); }
  tick(dt) { for (const q of this.gone) if (q) q.t += dt; }
  draw(g, b) {
    const sm = b.w < 600;
    if (this.mode === 'sieve') {
      const { s, x, y } = this.cell, col = { 2: SLIDE, 3: STRETCH, 5: TURN, 7: '#7A16C9' }; for (let k = 1; k <= 100; k++) { const X = x + ((k - 1) % 10 + .5) * s, Y = y + (Math.floor((k - 1) / 10) + .5) * s, q = this.gone[k]; if (q && q.t > 0) continue; const u = this.used.includes(k); if (u || (k > 1 && this.done)) disc(g, X, Y, s * .44, u ? col[k] || INK : WHITE, INK, 2.6); text(g, k, X, Y, { size: s * .48, color: u ? WHITE : k === 1 ? FAINT : INK }); }
      for (let k = 1; k <= 100; k++) { const q = this.gone[k]; if (!q || q.t <= 0 || q.t > 1.6) continue; const X = x + ((k - 1) % 10 + .5) * s + q.x * s * q.t * 3, Y = y + (Math.floor((k - 1) / 10) + .5) * s + (q.v * q.t + 7 * q.t * q.t) * s; text(g, k, X, Y, { size: s * .5, color: col[q.by] || INK, rot: q.x * q.t * 4 }); }
    }
    if (this.mode === 'far') {
      this.P; const T = this.top, my = this.pi[Math.floor(T)], X = v => b.x + (sm ? 8 : 60) + v / T * (b.w - (sm ? 20 : 80)), Y = v => b.y + b.h - 40 - v / my * (b.h - 70), pts = []; const W = b.w; let py = 0; if (T < 3000) { for (let i = 0; i <= T; i++) { if (this.P[i]) { pts.push([X(i), Y(py)]); py++; } pts.push([X(i), Y(py)]); } pts.push([X(T), Y(py)]); } else for (let i = 0; i <= W; i++) { const v = Math.floor(i / W * T); pts.push([X(v), Y(this.pi[v])]); }
      const a = 1; if (T > 60) { const c = []; for (let i = 1; i <= 80; i++) { const v = 2 + (T - 2) * (i / 80) ** 1.6; c.push([X(v), Y(Li(v))]); } g.globalAlpha = clamp((Math.log10(T) - 1.8) / .8, 0, 1) * a; line(g, c, STRETCH, 9); g.globalAlpha = 1; } line(g, pts, INK, T < 200 ? 5 : 3.5); line(g, [[X(0), Y(0)], [X(T), Y(0)]], INK, 3);
      if (T < 90) for (let i = 2; i <= T; i++) if (this.P[i]) { disc(g, X(i), Y(0), sm ? 8 : 15, WHITE, INK, 2.4); text(g, i, X(i), Y(0) + (sm ? 20 : 1), { size: sm ? 14 : 19 }); } text(g, `${big(my)} primes below ${big(T)}`, sm ? b.x + b.w / 2 : b.x + b.w * .74, sm ? b.y + 8 : b.y + b.h * .74, { size: sm ? 23 : 36 });
    }
    if (this.mode === 'waves') {
      const T = 30, my = 31, X = v => b.x + 4 + (v - 1) / (T - 1) * (b.w - 8), Y = v => b.y + b.h - 46 - v / my * (b.h - 60); const S = [[X(1), Y(0)]]; let h = 0; for (let k = 2; k <= T; k++) { const n = stairs(k); if (n > h + .01) { S.push([X(k), Y(h)], [X(k), Y(n)]); h = n; } } S.push([X(T), Y(h)]); line(g, S, 'rgba(0,0,0,.28)', sm ? 7 : 11);
      const m = Math.round(this.n); if (this.wk !== m + '|' + b.w) { this.wk = m + '|' + b.w; this.wp = []; const Q = Math.round(b.w / 1.5); for (let i = 0; i <= Q; i++) { const v = 1.35 + (T - 1.35) * i / Q; this.wp.push([v, psi(v, ZEROS, m)]); } } line(g, this.wp.map(([v, p]) => [X(v), Y(clamp(p, -1, 33))]), SLIDE, 4); line(g, [[X(1), Y(0)], [X(T), Y(0)]], INK, 3); for (let k = 2; k <= T; k++) { let p = 2; while (k % p) p++; let q = k; while (q % p === 0) q /= p; if (q === 1) text(g, k, X(k), Y(0) + 22, { size: k === p ? (sm ? 18 : 28) : (sm ? 12 : 18), color: k === p ? INK : SOFT }); }
      if (m) { const g0 = ZEROS[m - 1], P = []; for (let i = 0; i <= 300; i++) { const v = 2 + (T - 2) * i / 300; P.push([X(v), b.y + 26 + Math.sin(g0 * Math.log(v)) * 15]); } line(g, P, 'rgba(11,59,219,.5)', 2); }
    }
    if (this.mode === 'line') {
      const w = b.w > b.h, H = w ? b.x + 60 : b.x + 24, y0 = b.y + b.h - 16, Yt = t => y0 - t / 27 * (b.h - 30), v = w ? this.view(6.6, .9 - 1.2, 0) : this.view(6, .5, 0);
      line(g, [[v.X([-9, 0])[0], v.cy], [this.st.w + 9, v.cy]].map(([a, c]) => [Math.max(a, H + 40), c]), FAINT, 2); line(g, [[v.cx, b.y - 40], [v.cx, b.y + b.h + 20]], FAINT, 2); const P = []; for (let t = 0; t < this.t; t += .06) P.push(v.X(zeta(t))); const z = zeta(this.t), p = v.X(z), at0 = C.abs(z) < .1; P.push(p); line(g, P.slice(0, -160 > -P.length ? -160 : 1), 'rgba(0,115,77,.35)', 3); line(g, P.slice(-161), TURN, 5); disc(g, v.cx, v.cy, 15, at0 ? STRETCH : null, STRETCH, 4); text(g, '0', v.cx - 28, v.cy + 28, { size: sm ? 22 : 30, color: STRETCH, halo: PAPER }); arrow(g, v.cx, v.cy, ...p, INK, 3.5); disc(g, ...p, 10, WHITE, INK, 3);
      line(g, [[H, y0], [H, b.y + 6]], INK, 5); for (const q of this.hits) { disc(g, H, Yt(q), 9, STRETCH, INK, 2.5); text(g, fmt(q, 2), H + 18, Yt(q) + (sm ? -2 : 0), { size: sm ? 17 : 24, align: 'left', color: STRETCH, halo: PAPER }); } disc(g, H, Yt(this.t), 12, WHITE, INK, 3);
    }
  }
}
export default {
  id: 'primes', name: 'The great mystery', reads: 'all the whole numbers, hidden in the primes',
  know: ['Every whole number is built from primes in exactly one way.', 'Pure waves, added up, step at exactly the primes.', 'Prove those zeros always line up and you win a million dollars.'],
  from: ['the million-dollar problem', 'https://www.claymath.org/millennium/riemann-hypothesis/'],
  make: st => new Primes(st),
  steps: [
    { say: 'Tap 2. Its multiples fall out. Keep going until only the unbreakable are left.', said: s => s.used.length ? s.left ? `${s.left} still breakable.` : '' : '', goal: s => { const d = s.left === 0; s.done = d; return d; }, show: async (s, a) => { for (const k of [2, 3, 5, 7]) if (!s.used.includes(k)) { s.strike(k); await a.wait(1.5); } }, won: 'Primes. Every other number is these, multiplied.' },
    { say: 'One step up at each prime. No pattern? Zoom out.', enter: s => { s.mode = 'far'; s.top = 20; s.tray([{ range: 'Zoom out', min: 20, max: 1e6, log: true, get: () => s.top, set: v => { s.top = v; }, fmt: v => big(v) }]); }, goal: s => s.top > 4e5, show: async (s, a) => { await a.range(0, 1e6, 7); }, won: 'From far off it’s silk. One smooth red curve predicts it.' },
    { say: 'Now build the staircase from pure waves. Add more.', enter: s => { s.mode = 'waves'; s.n = 0; s.tray([{ range: 'Waves', min: 0, max: 200, step: 1, get: () => s.n, set: v => { s.n = Math.round(v); }, fmt: v => fmt(v) }]); }, goal: s => s.n >= 120, show: async (s, a) => { await a.range(0, 200, 7); }, won: 'The waves know where the primes are.' },
    { say: 'Those waves come from here. Climb, and find three times it hits 0.', enter: s => { s.mode = 'line'; s.t = 0; s.hits.clear(); s.tray([{ range: 'Climb', min: 0, max: 27, get: () => s.t, set: v => { const z = ZEROS.find(q => Math.abs(q - v) < .1); s.climb(z || v); }, fmt: v => fmt(v, 1) }]); }, said: s => s.hits.size ? `Found ${s.hits.size} of 3.` : '', goal: s => s.hits.size === 3, show: async (s, a) => { let p = s.t; for (const z of ZEROS.slice(0, 3)) if (!s.hits.has(z)) { await a.range(0, z, Math.max(1, Math.abs(z - p) / 4)); p = z; await a.wait(.8); } }, won: 'Always on this line? Trillions checked. Nobody can prove it.' },
  ],
};
