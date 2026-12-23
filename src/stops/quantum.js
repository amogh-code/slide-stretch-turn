// Stop 22: waves of turning arrows. The maths under every atom.
import { Scene } from '../stage.js';
import { clamp, fmt, near, lerp, TAU } from '../lib.js';
import { INK, PAPER, PALE, WHITE, SLIDE, STRETCH, TURN, SOFT, FAINT, line, fill, disc, text, arrow, round, hue, mix } from '../draw.js';
import { fft } from '../fft.js';
const N = 1024, L = 100, dx = L / N, dt = .01;
export class Wave {                                                // i ψ' = −½ψ'' + Vψ, by turning half a step in place and half in speed
  constructor(x0, s, k) { this.re = new Float64Array(N); this.im = new Float64Array(N); this.V = new Float64Array(N); let t = 0; for (let i = 0; i < N; i++) { const x = i * dx, a = Math.exp(-((x - x0) ** 2) / 4 / s / s); this.re[i] = a * Math.cos(k * x); this.im[i] = a * Math.sin(k * x); t += a * a * dx; } t = 1 / Math.sqrt(t); for (let i = 0; i < N; i++) { this.re[i] *= t; this.im[i] *= t; } this.x0 = x0; }
  turn(i, a) { const c = Math.cos(a), s = Math.sin(a), r = this.re[i]; this.re[i] = r * c - this.im[i] * s; this.im[i] = r * s + this.im[i] * c; }
  // Half a push from the wall, a glide, half a push. Two half pushes in a row are one whole push.
  step(n = 1) {
    if (n < 1) return; const half = spun(this.V, dt / 2), whole = spun(this.V, dt), { re, im } = this, all = (c, s) => { for (let i = 0; i < N; i++) { const a = re[i]; re[i] = a * c[i] - im[i] * s[i]; im[i] = a * s[i] + im[i] * c[i]; } };
    all(...half); for (let q = 0; q < n; q++) { fft(re, im); all(...GLIDE); fft(re, im, true); all(...(q < n - 1 ? whole : half)); }
  }
  kick(k) { for (let i = 0; i < N; i++) this.turn(i, k * (i * dx - this.x0)); }
  p(i) { return this.re[i] ** 2 + this.im[i] ** 2; }
  total(a = 0, b = L) { let t = 0; for (let i = Math.ceil(a / dx); i < b / dx; i++) t += this.p(i) * dx; return t; }
  mean() { let t = 0; for (let i = 0; i < N; i++) t += this.p(i) * i * dx * dx; return t; }
}
export const MEASURED = { 3: 656.28, 4: 486.13, 5: 434.05, 6: 410.17 };                        // Balmer lines, nanometres in air (NIST)
export const colour = n => 1e9 / (1.0967758e7 * (1 / 4 - 1 / n / n)) / 1.000277;
const RGB = { 3: '#E0001B', 4: '#0098C8', 5: '#4B2BE0', 6: '#7A16C9' };

const spun = (V, h) => [Float64Array.from(V, v => Math.cos(v * h)), Float64Array.from(V, v => -Math.sin(v * h))];
const GLIDE = spun(Array.from({ length: N }, (_, i) => ((i < N / 2 ? i : i - N) * TAU / L) ** 2 / 2), dt);

class Quant extends Scene {
  constructor(st) { super(st); this.mode = 'go'; this.w = new Wave(26, 3, 0); this.k = 0; this.wall = 4; this.q = 1.35; this.fits = new Set(); this.lit = new Set(); this.e = null; this.waves = []; this.got = []; this.pq = this.sp(1.35, 170, 14); }
  fire() { const w = this.w = new Wave(26, 4, 2); for (let i = 0; i < N; i++) { const x = i * dx; w.V[i] = 1.3 * (Math.tanh((x - 50) * 5) - Math.tanh((x - 50 - this.wall) * 5)); } this.clock = 0; this.through = null; }
  jump(n) { if (this.e) return; this.e = { n, t: 0 }; }
  rung(n) { const b = this.b, y = n === 2 ? 1 : 1 - (1 / 4 - 1 / n / n) / (1 / 4 - 1 / 49) * 1; return b.y + b.h * .06 + y * b.h * .52; }
  down(p) { if (this.mode !== 'atom') return false; let bn = 0, m = 40; for (const n of [3, 4, 5, 6]) { const d = Math.abs(this.rung(n) - p.y); if (d < m) { m = d; bn = n; } } if (bn) this.jump(bn); return false; }
  tick(d) {
    if (this.mode === 'go') { this.w.step(Math.round(d * 520)); this.at = this.w.mean(); }
    if (this.mode === 'wall' && this.clock !== undefined && this.clock < 30) { const n = Math.round(d * 840); this.w.step(n); this.clock += n * dt; if (this.clock > 21 && this.through === null) { this.through = this.w.total(50 + this.wall, 98); this.got.push(this.through); } }
    if (this.mode === 'box') { const r = Math.round(this.q); if (near(this.pq.v, r, .03) && near(this.q, r, .001) && r > 0) this.fits.add(r); }
    if (this.e) { this.e.t += d * 1.6; if (this.e.t >= 1) { this.waves.push({ n: this.e.n, t: 0 }); this.e = null; } } for (const w of this.waves) { w.t += d * .8; if (w.t > .8) this.lit.add(w.n); } this.waves = this.waves.filter(w => w.t < 1);
  }
  psi(g, b, x0, x1, H, y) {
    const w = this.w, X = i => b.x + (i * dx - x0) / (x1 - x0) * b.w, a = Math.floor(x0 / dx), c = Math.ceil(x1 / dx), px = b.w / (c - a); for (let i = a; i < c; i++) { const m = Math.sqrt(w.p(i)); if (m < .004) continue; g.fillStyle = hue(Math.atan2(w.im[i], w.re[i]), .62, .2); g.fillRect(X(i), y - m * H, px + .8, m * H); }
    const top = [], low = []; for (let i = a; i < c; i++) { top.push([X(i), y - Math.sqrt(w.p(i)) * H]); } line(g, top, INK, 4); for (let i = a; i < c; i += 2) low.push([X(i), y + 74 - w.re[i] * H * .22]); return { top, low };
  }
  draw(g, b) {
    const sm = b.w < 600;
    if (this.mode === 'go') {
      const y = b.y + b.h * .72, H = b.h * 1.5, X = x => b.x + (x - 5) / 90 * b.w; g.fillStyle = 'rgba(0,115,77,.2)'; g.fillRect(X(68), b.y + 10, X(84) - X(68), y - b.y - 10); g.setLineDash([9, 9]); g.strokeStyle = TURN; g.lineWidth = 3; g.strokeRect(X(68), b.y + 10, X(84) - X(68), y - b.y - 10); g.setLineDash([]); this.psi(g, b, 5, 95, H, y); line(g, [[b.x, y], [b.x + b.w, y]], INK, 3);
      const n = sm ? 26 : 56, r = b.w / n * .46, yy = y + Math.min(60, b.h * .13); for (let i = 0; i < n; i++) { const x = 5 + (i + .5) * 90 / n, k = Math.round(x / dx), m = Math.sqrt(this.w.p(k)), a = Math.atan2(this.w.im[k], this.w.re[k]), s = Math.min(1, m * 3); if (s < .06) { disc(g, X(x), yy, 2, SOFT); continue; } const R = r * 1.5 * Math.sqrt(s); arrow(g, X(x) - Math.cos(a) * R, yy + Math.sin(a) * R, X(x) + Math.cos(a) * R, yy - Math.sin(a) * R, hue(a, .5, .19), sm ? 3 : 4, sm ? 9 : 13); }
    }
    if (this.mode === 'wall') {
      const y = b.y + b.h - 34, H = b.h * 1.55, lo = sm ? 12 : 2, X = x => b.x + (x - lo) / (98 - lo) * b.w; const h = b.h * .78; g.fillStyle = INK; g.fillRect(X(50), y - h, Math.max(2, X(50 + this.wall) - X(50)), h); this.psi(g, b, lo, 98, H, y); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(X(50), y - h, Math.max(2, X(50 + this.wall) - X(50)), h); line(g, [[b.x, y], [b.x + b.w, y]], INK, 3.5); const e = y - h * 2 / 2.6; line(g, [[b.x, e], [b.x + b.w, e]], STRETCH, 2.5, false, [8, 8]); text(g, 'its energy', b.x, e - 18, { size: sm ? 18 : 24, align: 'left', color: STRETCH });
      if (this.clock > 9) { const t = this.w.total(50 + this.wall, 98) * 100; text(g, fmt(t, t < 1 ? 2 : 0) + '% got through', b.x + b.w, b.y + (sm ? 22 : 30), { size: sm ? 24 : 38, align: 'right', color: TURN, halo: PAPER }); }
    }
    if (this.mode === 'box') {
      const m = b.w * .06, x0 = b.x + m, x1 = b.x + b.w - m, y = b.y + b.h * .42, H = b.h * .33, q = this.pq.v, r = Math.round(q), hit = near(q, r, .03), P = []; for (let i = 0; i <= 200; i++) P.push([x0 + (x1 - x0) * i / 200, y - Math.sin(q * Math.PI * i / 200) * H * Math.cos(this.T * 2.2)]); const E = []; for (let i = 0; i <= 200; i++) E.push([x0 + (x1 - x0) * i / 200, y - Math.sin(q * Math.PI * i / 200) * H]);
      line(g, [[x0, y], [x1, y]], SOFT, 2); line(g, E, 'rgba(0,0,0,.22)', 2.5); line(g, E.map(([a, c]) => [a, 2 * y - c]), 'rgba(0,0,0,.22)', 2.5); line(g, P, hit ? TURN : STRETCH, 8); g.fillStyle = INK; g.fillRect(x0 - 16, b.y + 4, 16, b.h * .78); g.fillRect(x1, b.y + 4, 16, b.h * .78); if (!hit) disc(g, x1, P[200][1], 10, STRETCH, INK, 3);
      const yy = b.y + b.h * .92, s = Math.min(46, b.w / 9); for (let k = 1; k <= 5; k++) { const x = b.x + b.w / 2 + (k - 3) * s * 1.6, on = this.fits.has(k); round(g, x - s * .66, yy - s * .42, s * 1.32, s * .84, 5); g.fillStyle = on ? TURN : PALE; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke(); const w = []; for (let i = 0; i <= 40; i++) w.push([x - s * .54 + s * 1.08 * i / 40, yy - Math.sin(k * Math.PI * i / 40) * s * .27]); if (on) line(g, w, WHITE, 3); }
    }
    if (this.mode === 'atom') {
      const cx = b.x + b.w / 2, W = Math.min(b.w * .4, 300); for (const n of [2, 3, 4, 5, 6]) { const y = this.rung(n), hot = this.lit.has(n); line(g, [[cx - W, y], [cx + W * .55, y]], INK, n === 2 ? 7 : 5); if (n > 2) { const gone = this.e?.n === n || this.waves.some(w => w.n === n); if (!gone) disc(g, cx - W * .8 + (n - 3) * W * .3, y, sm ? 10 : 13, hot ? RGB[n] : WHITE, INK, 3); } }
      if (this.e) { const { n, t } = this.e, x = cx - W * .8 + (n - 3) * W * .3, y = lerp(this.rung(n), this.rung(2), t * t); line(g, [[x, this.rung(n)], [x, y]], RGB[n], 3); disc(g, x, y, sm ? 10 : 13, WHITE, INK, 3); }
      const y = b.y + b.h * .74, h = b.h * .15, X = l => b.x + 8 + (l - 395) / (672 - 395) * (b.w - 16); for (const w of this.waves) { const x0 = cx - W * .8 + (w.n - 3) * W * .3, y0 = this.rung(2), l = colour(w.n), tx = X(l), p = []; for (let i = 0; i <= 60; i++) { const s = clamp(w.t * 1.5 - i / 60 * .5, 0, 1), q = Math.sin(i * (900 / l) * .5) * 11 * Math.sin(Math.PI * i / 60); p.push([lerp(x0, tx, s) + q, lerp(y0, y, s)]); } line(g, p, RGB[w.n], 4); }
      g.fillStyle = INK; g.fillRect(b.x, y, b.w, h); for (const n of [3, 4, 5, 6]) { const x = X(colour(n)), on = this.lit.has(n); if (on) { g.fillStyle = RGB[n]; g.fillRect(x - 3.5, y, 7, h); } else { g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + h); g.stroke(); g.setLineDash([]); } }
      const s = sm ? 17 : 24; for (const n of [3, 4, 5, 6]) if (this.lit.has(n)) { const x = clamp(X(colour(n)) + (n === 5 ? 6 : n === 6 ? -6 : 0), b.x + s * 1.3, b.x + b.w - s * 1.5); text(g, fmt(colour(n), 1), x, y + h + s * .9 + (sm && n === 5 ? s : 0), { size: s }); }
    }
  }
}
export default {
  id: 'quantum', name: 'Everything is waves', reads: 'the wave turns, and energy says how fast',
  know: ['An electron is a wave of little turning arrows, and i does the turning.', 'It can leak through walls. The Sun shines because of it.', 'Planck called the idea that started it all “an act of despair”.'],
  from: ['Planck’s letter', 'https://mathshistory.st-andrews.ac.uk/Biographies/Planck.html'],
  make: st => new Quant(st),
  steps: [
    { say: 'This is an electron. Twist it to send it to the green.', enter: s => { s.w = new Wave(26, 3, 0); s.k = 0; s.tray([{ range: 'Twist', min: -3, max: 3, get: () => s.k, set: v => { s.w.kick(v - s.k); s.k = v; }, fmt: v => fmt(v, 1) }, { btn: 'Again', fn: () => { s.w = new Wave(26, 3, s.k); } }]); }, said: s => s.k < -.2 ? 'Twist the other way to go right.' : '', goal: s => s.at > 66 && s.at < 86 && Math.abs(s.k) > .2, show: async (s, a) => { s.w = new Wave(26, 3, 0); s.k = 0; await a.range(0, 2, 1.2); while (s.at < 70) await a.wait(.2); await a.wait(.5); }, won: 'No push, only twist. Tighter twist, more speed.' },
    { say: 'Throw it at a wall it can’t climb. Thin the wall.', enter: s => { s.mode = 'wall'; s.wall = 4; s.got = []; s.w = new Wave(26, 4, 2); s.clock = undefined; s.tray([{ btn: 'Throw', fn: () => s.fire() }, { range: 'Wall', min: .3, max: 5, get: () => s.wall, set: v => { s.wall = v; }, fmt: v => fmt(v, 1) }]); }, said: s => s.through !== null && s.through !== undefined && s.through < .05 ? 'Almost all of it bounced. Try thinner.' : '', goal: s => s.got.some(v => v > .05), show: async (s, a) => { await a.range(1, .8, 1); await a.press(0, 3); while (s.through === null) await a.wait(.4); await a.wait(.4); }, won: 'It leaked through! That’s how the Sun burns.' },
    { say: 'Trap it in a box. Find three waves that fit.', enter: s => { s.mode = 'box'; s.q = 1.35; s.pq.set(1.35); s.fits.clear(); s.tray([{ range: 'Energy', min: .4, max: 5.3, get: () => s.q, set: v => { const r = Math.round(v); s.q = Math.abs(v - r) < .06 && r > 0 ? r : v; s.pq.to(s.q); }, fmt: () => '' }]); }, said: s => near(s.q, Math.round(s.q), .001) ? 'It fits.' : 'It misses the wall.', goal: s => s.fits.size >= 3, show: async (s, a) => { for (const k of [1, 2, 3]) { await a.range(0, k, 1.2); await a.wait(.9); } }, won: 'Nothing in between. Energy comes in steps: that’s “quantum”.' },
    { say: 'Hydrogen. Tap each electron to let it fall.', enter: s => { s.mode = 'atom'; s.lit.clear(); s.tray([]); }, goal: s => s.lit.size === 4 && !s.waves.length, show: async (s, a) => { for (const n of [3, 4, 5, 6]) if (!s.lit.has(n)) { s.jump(n); await a.wait(1.9); } }, won: 'Worked out from waves alone. Starlight shows the same four.' },
  ],
};
