// Stop 20: many small random steps make one smooth law.
import { Scene } from '../stage.js';
import { clamp, fmt, near, rng, lerp, gcd } from '../lib.js';
import { INK, PAPER, PALE, WHITE, SLIDE, STRETCH, TURN, SOFT, FAINT, line, fill, disc, text, runs, mix } from '../draw.js';
const ROWS = 12, M = 160;
export const sums = (die, n) => { const t = die.reduce((a, b) => a + b, 0) || 1, d = die.map(v => v / t); let p = [1]; for (let k = 0; k < n; k++) { const q = Array(p.length + 5).fill(0); p.forEach((v, i) => d.forEach((w, j) => { q[i + j] += v * w; })); p = q; } return p; };   // index 0 means "all ones"
export const stats = p => { const m = p.reduce((s, v, i) => s + v * i, 0); return { m, sd: Math.sqrt(p.reduce((s, v, i) => s + v * (i - m) ** 2, 0)) }; };
const erf = x => { const t = 1 / (1 + .3275911 * Math.abs(x)), y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x); return x < 0 ? -y : y; };
export const cdf = z => .5 * (1 + erf(z / Math.SQRT2));
export function gap(p) { const { m, sd } = stats(p); if (sd < .05) return 1; let c = 0, g = 0; p.forEach((v, i) => { c += v; if (v > 1e-9) g = Math.max(g, Math.abs(c - v / 2 - cdf((i - m) / sd))); }); return g; }
export const spread = u => u.map((v, i) => v + .24 * ((u[i - 1] ?? v) - 2 * v + (u[i + 1] ?? v)));
// How far apart the possible totals are: 1 for most dice, 5 for a die with only 1s and 6s.
export const stride = die => { const o = die.map((v, i) => v > 0 ? i : -1).filter(i => i >= 0); return o.reduce((s, i) => gcd(i - o[0], s), 0) || 1; };
const warm = t => t < .5 ? mix('#0B3BDB', '#FFFFFF', t * 2) : mix('#FFFFFF', '#D0112B', t * 2 - 1);

class Heat extends Scene {
  constructor(st) { super(st); this.mode = 'pegs'; this.balls = []; this.bins = Array(ROWS + 1).fill(0); this.landed = 0; this.r = rng(5); this.queue = 0; this.die = [1, 1, 1, 1, 1, 1].map(v => this.sp(v, 200, 14)); this.n = 1; this.drawn = false; this.u = new Array(M).fill(0); this.top = 0; this.t = 1; this.bell = this.sp(0, 40, 12); }
  get P() { const b = this.b, w = Math.min(b.w, b.h * 1.25), d = w / (ROWS + 2); return { d, x: b.x + b.w / 2, y: b.y + 14, h: Math.min(b.h * .52, d * ROWS * .8) / ROWS }; }
  down(p) { if (this.mode === 'pegs') { this.queue += 12; this.hold = true; } else if (this.mode === 'die') this.shape(p); else if (this.mode === 'rod') { if (this.free) { this.u.fill(0); this.free = false; } this.paint(p); this.last = p; } else return false; }
  move(p) { if (this.mode === 'die') this.shape(p); if (this.mode === 'rod') this.paint(p); }
  up() { this.hold = false; if (this.mode === 'rod') { this.free = true; this.top = Math.max(...this.u); } }
  shape(p) { const b = this.b, i = clamp(Math.floor((p.x - b.x) / b.w * 6), 0, 5); if (this.n > 1) return; const v = clamp((b.y + b.h - 40 - p.y) / (b.h - 60), 0, 1) * 3; this.die[i].to(v < .1 ? 0 : v); this.drawn = true; }
  paint(p) { const b = this.b, a = this.last || p, n = 1 + Math.ceil(Math.abs(p.x - a.x) / 4); for (let k = 0; k <= n; k++) { const x = lerp(a.x, p.x, k / n), y = lerp(a.y, p.y, k / n), i = Math.floor((x - b.x) / b.w * M), v = clamp((b.y + b.h - 70 - y) / (b.h - 90), 0, 1); for (let j = i - 1; j <= i + 1; j++) if (j >= 0 && j < M) this.u[j] = v; } this.last = p; }
  tick(dt) {
    if (this.mode === 'pegs') {
      if (this.hold) this.queue += dt * 60; this.wait = (this.wait || 0) - dt; let k = 0; while (this.queue >= 1 && this.wait <= 0 && k++ < 6) { this.queue--; this.wait += .012; this.balls.push({ k: 0, n: 0, t: -this.r() * .3, s: this.r() < .5 ? -1 : 1, j: this.r() - .5 }); } if (this.wait < 0) this.wait = 0;
      for (const q of this.balls) { q.t += dt * 7.5; while (q.t >= 1 && q.n < ROWS) { q.t -= 1; if (q.s > 0) q.k++; q.n++; q.s = this.r() < .5 ? -1 : 1; } if (q.n >= ROWS && q.t > 1) { q.dead = 1; this.bins[q.k]++; this.landed++; } } this.balls = this.balls.filter(q => !q.dead); this.bell.to(this.landed >= 300 ? 1 : 0);
    }
    if (this.mode === 'die') { const k = this.die.map(s => s.t.toFixed(2)) + '|' + this.n; if (k !== this.key) { this.key = k; this.p = sums(this.die.map(s => s.t), this.n); this.g = gap(this.p); this.bell.to(this.n > 1 ? 1 : 0); } }
    if (this.mode === 'rod' && this.free) for (let i = 0; i < Math.round(dt * 900); i++) this.u = spread(this.u);
  }
  draw(g, b) {
    const sm = b.w < 600;
    if (this.mode === 'pegs') {
      const { d, x, y, h } = this.P, base = b.y + b.h - 6, X = (k, n) => x + (k - n / 2) * d; for (let n = 0; n < ROWS; n++) for (let k = 0; k <= n; k++) disc(g, X(k, n), y + n * h + h, Math.min(5, d * .1), INK);
      const room = base - (y + (ROWS + 1) * h), scale = Math.min(d * .12, room / Math.max(70, Math.max(...this.bins) * 1.15)); this.bins.forEach((c, k) => { g.fillStyle = SLIDE; g.fillRect(X(k, ROWS) - d * .44, base - c * scale, d * .88, c * scale); }); line(g, [[b.x, base], [b.x + b.w, base]], INK, 3.5);
      for (const q of this.balls) { const t = clamp(q.t, 0, 1), last = q.n >= ROWS, sx = X(q.k, q.n), sy = y + q.n * h + h * .55; const nx = last ? sx : X(q.k + (q.s > 0 ? 1 : 0), q.n + 1), ny = last ? base - this.bins[q.k] * scale : sy + h; disc(g, lerp(sx, nx, Math.sqrt(t)) + q.j * 5, sy + (ny - sy) * t * t - (last ? 0 : Math.sin(t * Math.PI) * h * .25), Math.min(8, d * .16), WHITE, INK, 2); }
      if (this.bell.v > .03) { const s = Math.sqrt(ROWS) / 2, pts = []; for (let i = -30; i <= 30; i++) { const z = i / 10; if (Math.abs(z * s) > ROWS / 2 + .6) continue; pts.push([x + z * s * d, base - this.landed / (s * Math.sqrt(2 * Math.PI)) * Math.exp(-z * z / 2) * scale * this.bell.v]); } line(g, pts, STRETCH, 6); }
      text(g, this.landed, b.x + (sm ? 20 : 60), b.y + (sm ? 24 : 60), { size: sm ? 32 : 56, align: 'left' });
    }
    if (this.mode === 'die') {
      const base = b.y + b.h - 40, H = b.h - 60; if (this.n === 1) { this.die.forEach((s, i) => { const w = b.w / 6, h = Math.max(3, s.v / 3 * H); g.fillStyle = SLIDE; g.fillRect(b.x + i * w + w * .1, base - h, w * .8, h); g.fillStyle = WHITE; g.strokeStyle = INK; g.lineWidth = 2.6; g.fillRect(b.x + i * w + w * .1, base - h - 7, w * .8, 14); g.strokeRect(b.x + i * w + w * .1, base - h - 7, w * .8, 14); text(g, i + 1, b.x + (i + .5) * w, base + 22, { size: sm ? 22 : 30 }); }); }
      else if (this.p) { const { m, sd } = stats(this.p), W = Math.max(4 * sd, 3.2), lo = m - W, X = i => b.x + (i - lo) / (2 * W) * b.w, q = stride(this.die.map(s => s.t)), mx = Math.max(...this.p, .4 * q / sd), w = b.w / (2 * W) * q; this.p.forEach((v, i) => { if (i < lo || i > m + W || v < 1e-6) return; g.fillStyle = SLIDE; g.fillRect(X(i) - w * .44, base - v / mx * H * .94, w * .88, v / mx * H * .94); }); const pts = []; for (let i = -40; i <= 40; i++) { const z = i / 10; pts.push([X(m + z * sd), base - .3989 * Math.exp(-z * z / 2) * q / sd / mx * H * .94 * this.bell.v]); } if (sd > .05) line(g, pts, STRETCH, 6); text(g, `total of ${this.n} rolls`, b.x + b.w / 2, base + 22, { size: sm ? 21 : 28 }); }
      line(g, [[b.x, base], [b.x + b.w, base]], INK, 3.5);
    }
    if (this.mode === 'rod' || this.mode === 'time') {
      const base = b.y + b.h - 70, H = b.h - 90, u = this.mode === 'rod' ? this.u : Array.from({ length: M }, (_, i) => { const z = (i / M - .5) * 13; return Math.exp(-z * z / 2 / this.t) / Math.sqrt(this.t); }), w = b.w / M; const gr = g.createLinearGradient(b.x, 0, b.x + b.w, 0); for (let i = 0; i < M; i += 2) gr.addColorStop(i / M, warm(clamp(u[i] * 1.1, 0, 1)));
      g.fillStyle = gr; g.fillRect(b.x, base + 12, b.w, 40); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(b.x, base + 12, b.w, 40); const pts = u.map((v, i) => [b.x + (i + .5) * w, base - v * H]); fill(g, [[b.x, base], ...pts, [b.x + b.w, base]], 'rgba(208,17,43,.22)'); line(g, pts, STRETCH, 5); line(g, [[b.x, base], [b.x + b.w, base]], INK, 2.5);
      if (this.mode === 'rod' && !this.u.some(v => v)) text(g, 'draw a shape here', b.x + b.w / 2, b.y + b.h * .4, { size: sm ? 26 : 38, color: SOFT });
      if (this.mode === 'time') { const X = z => b.x + b.w * (.5 + z / 13), s = Math.sqrt(this.t), y = base - Math.exp(-.5) / s * H; for (const q of [-1, 1]) line(g, [[X(2 * q), b.y + 6], [X(2 * q), base]], INK, 3, false, [9, 9]); line(g, [[X(-s), y], [X(s), y]], TURN, 8); for (const q of [-1, 1]) line(g, [[X(q * s), y - 13], [X(q * s), y + 13]], TURN, 6); text(g, fmt(s, 2) + '× as wide', b.x + b.w / 2, y - (y > b.y + b.h * .4 ? 28 : -30), { size: sm ? 24 : 34, color: TURN, halo: PAPER }); }
    }
  }
}
export default {
  id: 'heat', name: 'Luck makes a law', reads: 'heat flows from bumps into dips',
  know: ['Add up enough luck of any kind and you get the same bell.', 'To spread twice as far takes four times as long.', 'A student used this on share prices in 1900, five years before Einstein used it on atoms.'],
  from: ['Louis Bachelier’s thesis', 'https://en.wikipedia.org/wiki/Louis_Bachelier'],
  make: st => new Heat(st),
  steps: [
    { say: 'Every peg is a coin flip. Hold to pour 300 balls.', goal: s => s.landed >= 300 && s.bell.v > .9, show: async (s, a) => { for (let i = 0; i < 27; i++) { s.queue += 12; await a.wait(.17); } await a.wait(3.5); }, won: 'Nobody aimed for that shape. Luck drew it.' },
    { say: 'Make the unfairest die you can. Then add up more rolls.', enter: s => { s.mode = 'die'; s.n = 1; s.drawn = false; s.bell.set(0); s.tray([{ range: 'Rolls', min: 1, max: 40, step: 1, get: () => s.n, set: v => { s.n = Math.round(v); }, fmt: v => fmt(v) }]); }, said: s => s.n > 1 && s.g > .9 ? 'It only has one side! Give it some luck.' : s.n > 1 && s.g > .03 ? 'Lumpy. More rolls.' : '', goal: s => s.drawn && s.n > 5 && s.g < .035, show: async (s, a) => { await a.range(0, 1, .1); const D = [2.8, .3, 0, .2, .1, 1.9]; for (let i = 0; i < 6; i++) { s.die[i].to(D[i]); await a.wait(.2); } s.drawn = true; await a.wait(.5); await a.range(0, 40, 4); }, won: 'Any die you like, the same bell. That’s why it’s everywhere.' },
    { say: 'Draw some heat on this rod. Then let go.', enter: s => { s.mode = 'rod'; s.u.fill(0); s.free = false; s.top = 0; s.last = null; s.tray([]); }, goal: s => s.free && s.top > .15 && Math.max(...s.u) < s.top * .55, show: async (s, a) => { const b = s.b, f = i => i > .15 && i < .2 || i > .27 && i < .31 ? .95 : i > .6 && i < .72 ? .7 : .05; s.u.fill(0); s.free = false; for (let i = 0; i < M; i++) { s.u[i] = f(i / M); if (i % 6 === 0) await a.wait(.03); } s.up(); await a.wait(3); }, won: 'Peaks melt into dips. Heat is atoms taking random steps.' },
    { say: 'It takes 1 minute to get this wide. Twice as wide?', enter: s => { s.mode = 'time'; s.t = 1; s.tray([{ range: 'Minutes', min: 1, max: 8, step: .1, get: () => s.t, set: v => { s.t = v; }, fmt: v => fmt(v, 1) }]); }, said: s => s.t > 4.15 ? 'Wider than that.' : near(s.t, 2, .15) ? 'Not yet, even at 2.' : '', goal: s => near(s.t, 4, .11), show: async (s, a) => { await a.range(0, 4, 3); }, won: 'Four minutes. Twice as far takes four times as long.' },
  ],
};
