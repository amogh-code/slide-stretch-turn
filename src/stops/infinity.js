// Stop 19: counting the uncountable.
import { Scene } from '../stage.js';
import { clamp, fmt, near, lerp, ease } from '../lib.js';
import { INK, PAPER, PALE, WHITE, SLIDE, STRETCH, TURN, FAINT, SOFT, line, disc, text, arrow, round, fill } from '../draw.js';
export const ROWS = [['1415926535', 'π'], ['7182818284', 'e'], ['4142135623', '√2'], ['3333333333', '⅓'], ['1428571428', '1/7'], ['6180339887', 'φ'], ['6931471805', 'ln 2'], ['5000000000', '½']];
export const other = d => (+d + 1) % 9;                          // never the same digit, and never 9, so 0.4999… can't sneak back in
export function zig(n) { const o = []; for (let d = 0; o.length < n; d++) for (let i = 0; i <= d && o.length < n; i++) o.push(d % 2 ? [i, d - i] : [d - i, i]); return o; }   // [top − 1, bottom − 1]
const Z = zig(120), COUNT = 45;

class Inf extends Scene {
  constructor(st) {
    super(st); this.mode = 'one'; this.d = this.sp(0, 150, 15); this.k = this.sp(1, 110, 15); this.in = this.sp(0, 70, 11); this.p = this.sp(0, 160, 18); this.pick = Array(8).fill(null); this.pop = ROWS.map(() => this.sp(0, 240, 11));
    this.knob({ r: 17, color: SLIDE, show: () => this.mode === 'one', at: () => this.G(1 + this.d.v), drag: X => this.d.to(clamp(this.inv(X) - 1, 0, 3)), drop: () => this.d.to(Math.round(this.d.t)) });
    this.knob({ r: 17, color: STRETCH, show: () => this.mode === 'two', at: () => this.G(this.k.v), drag: X => this.k.to(clamp(this.inv(X), 1, 3)), drop: () => { if (Math.abs(this.k.t - Math.round(this.k.t)) < .25) this.k.to(Math.round(this.k.t)); } });
    this.knob({ r: 16, color: TURN, show: () => this.mode === 'frac', at: () => this.head, drag: (X, Y) => { const c = this.cell, u = clamp((X - c.x) / c.s - .5, 0, 9), v = clamp((Y - c.y) / c.s - .5, 0, 9); let best = this.p.t, m = 1e9; for (let i = Math.max(0, Math.floor(this.p.t) - 14); i < Math.min(COUNT, this.p.t + 14); i++) { const q = Math.hypot(Z[i][0] - u, Z[i][1] - v); if (q < m) { m = q; best = i; } } if (m < 1.6) this.p.to(best); } });
  }
  // Rooms shrink towards the far wall, so all of them fit.
  X(n) { const b = this.b, q = b.w > b.h ? .13 : .22; return b.x + b.w * 1.0 * (1 - 1 / (1 + (n - .5) * q)); }
  inv(x) { const b = this.b, q = b.w > b.h ? .13 : .22, t = clamp((x - b.x) / b.w, 0, .97); return (1 / (1 - t) - 1) / q + .5; }
  mid(n) { return (this.X(n - .5 + .5) + this.X(n + .5 + .5)) / 2; }
  size(n) { return (this.X(n + 1) - this.X(n)); }
  G(n) { const b = this.b, s = this.size(n); return [this.X(n) + s / 2, b.y + b.h * .62 - s * .62]; }
  get cell() { const b = this.b, n = b.w > b.h ? 9 : 8, s = Math.min(b.w / n, b.h / 9); return { s, x: b.x + (b.w - n * s) / 2, y: b.y }; }
  at(i) { const c = this.cell; return [c.x + (Z[i][0] + .5) * c.s, c.y + (Z[i][1] + .5) * c.s]; }
  get head() { const i = clamp(this.p.v, 0, COUNT - 1), k = Math.floor(i), a = this.at(k), c = this.at(Math.min(COUNT - 1, k + 1)); return [lerp(a[0], c[0], i - k), lerp(a[1], c[1], i - k)]; }
  get tab() { const b = this.b, s = Math.min(b.w / 10.4, b.h / 10.4); return { s, x: b.x + (b.w - s * 10.4) / 2, y: b.y + (b.h - s * 10.2) / 2 }; }
  down(p) { if (this.mode !== 'cantor') return false; const t = this.tab, r = Math.floor((p.y - t.y) / t.s), c = Math.floor((p.x - t.x) / t.s - 2.2); if (r >= 0 && r < 8 && (c === r || Math.abs(c - r) <= 1)) this.change(r); else if (r > 7 && c >= 0 && c < 8) this.change(c); return false; }
  change(i) { let v = this.pick[i] === null ? other(ROWS[i][0][i]) : (this.pick[i] + 1) % 9; if (v === +ROWS[i][0][i]) v = (v + 1) % 9; this.pick[i] = v; this.pop[i].set(1.5).to(1); }
  tick() { if (this.mode === 'one') this.in.to(near(this.d.v, 1, .06) && this.d.t === 1 ? 1 : 0); if (this.mode === 'two') this.in.to(near(this.k.v, 2, .05) && this.k.t === 2 ? 1 : 0); }
  draw(g, b) {
    const sm = b.w < 600;
    if (this.mode === 'one' || this.mode === 'two') {
      const by = b.y + b.h * .62, M = 90; line(g, [[-9, by], [this.st.w + 9, by]], INK, 4);
      for (let n = M; n >= 1; n--) { const s = this.size(n), x = this.X(n), h = s * 1.55, p = Math.min(5, s * .06); g.fillStyle = PALE; g.fillRect(x + p, by - h, s - 2 * p, h); g.strokeStyle = INK; g.lineWidth = clamp(s * .035, .5, 3.5); g.strokeRect(x + p, by - h, s - 2 * p, h); if (s > 17) text(g, n, x + s / 2, by - h + s * .24, { size: s * .27 }); }
      const who = (n, col, y = 0) => { const [x, gy] = this.G(n), s = this.size(n), r = Math.max(1.2, s * .27); disc(g, x, gy + y, r, col, INK, clamp(s * .03, .5, 3)); if (s > 26) { disc(g, x - r * .34, gy + y - r * .12, r * .1, col === WHITE ? INK : WHITE); disc(g, x + r * .34, gy + y - r * .12, r * .1, col === WHITE ? INK : WHITE); } };
      const f = n => this.mode === 'one' ? n + this.d.v : n * this.k.v; for (let n = M; n >= 1; n--) who(f(n), WHITE);
      const far = (1 - this.in.v) * b.h * .27; if (this.mode === 'one') who(1, SLIDE, far); else for (let n = M; n >= 1; n--) who(2 * n - 1, STRETCH, far); if (this.in.v < .3) text(g, this.mode === 'one' ? 'one more guest' : 'an endless bus of guests', this.mode === 'one' ? this.X(1.6) + this.size(1.4) * .6 : b.x + b.w / 2, by + b.h * (this.mode === 'one' ? .19 : .33), { size: sm ? 22 : 32, align: this.mode === 'one' ? 'left' : 'center', color: this.mode === 'one' ? SLIDE : STRETCH });
    }
    if (this.mode === 'frac') {
      const c = this.cell, n = b.w > b.h ? 9 : 8, k = this.p.v, P = []; for (let i = 0; i <= Math.min(COUNT - 1, Math.floor(k)); i++) P.push(this.at(i)); P.push(this.head); line(g, P, TURN, c.s * .16);
      const seen = new Map(); Z.forEach((z, i) => seen.set(z + '', i)); for (let i = 0; i < n; i++) for (let j = 0; j < 9; j++) { const q = seen.get(i + ',' + j), on = q !== undefined && q <= k + .1, x = c.x + (i + .5) * c.s, y = c.y + (j + .5) * c.s, z = c.s * .27, col = on ? INK : SOFT; if (on) disc(g, x, y, c.s * .37, PALE, INK, 2); text(g, i + 1, x - z * .52, y - z * .42, { size: z, color: col }); text(g, j + 1, x + z * .55, y + z * .5, { size: z, color: col }); line(g, [[x - z * .5, y + z * .62], [x + z * .5, y - z * .62]], col, 1.8); }
    }
    if (this.mode === 'cantor') {
      const { s, x, y } = this.tab; for (let r = 0; r < 8; r++) { text(g, ROWS[r][1], x + s * .7, y + (r + .5) * s, { size: s * .5, color: SOFT }); text(g, '0.', x + s * 1.85, y + (r + .5) * s, { size: s * .62 }); for (let c = 0; c < 8; c++) { const X = x + (c + 2.7) * s, Y = y + (r + .5) * s; if (c === r) disc(g, X, Y, s * .43, this.pick[c] === null ? WHITE : STRETCH, INK, 2.6); text(g, ROWS[r][0][c], X, Y, { size: s * .62, color: c === r && this.pick[c] !== null ? WHITE : INK }); } }
      const Y = y + 9.35 * s; line(g, [[x + s * .4, y + 8.4 * s], [x + 10.3 * s, y + 8.4 * s]], INK, 2.5); text(g, '0.', x + s * 1.85, Y, { size: s * .72, color: STRETCH }); for (let c = 0; c < 8; c++) { const X = x + (c + 2.7) * s; if (this.pick[c] === null) line(g, [[X - s * .25, Y + s * .32], [X + s * .25, Y + s * .32]], SOFT, 2.5); else text(g, this.pick[c], X, Y, { size: s * .72 * this.pop[c].v, color: STRETCH }); }
    }
  }
}
export default {
  id: 'infinity', name: 'Bigger than endless', reads: 'counting numbers are fewer than decimals',
  know: ['There are as many fractions as counting numbers.', 'There are more decimals than that. Some infinities are bigger.', 'Cantor wrote of one result about infinity: “I see it, but I don’t believe it.”'],
  from: ['Cantor’s letter', 'https://en.wikipedia.org/wiki/Georg_Cantor'],
  make: st => new Inf(st),
  steps: [
    { say: 'An endless hotel, full. Slide the guests to fit one more.', said: s => s.d.t > 1.5 ? 'Room for even more than one.' : '', goal: s => s.d.t === 1 && s.in.v > .95, show: async (s, a) => { await a.to(s.d, 1, 1.6); await a.wait(1.6); }, won: 'Everyone moves up one. Endless plus one is still endless.' },
    { say: 'Now an endless bus turns up. Stretch.', enter: s => { s.mode = 'two'; s.k.set(1); s.in.set(0); }, goal: s => s.k.t === 2 && s.in.v > .95, show: async (s, a) => { await a.to(s.k, 2, 2); await a.wait(1.6); }, won: 'Everyone to double their room. Two endlesses, one hotel.' },
    { say: 'Every fraction there is. Drag one line through them all.', enter: s => { s.mode = 'frac'; s.p.set(0); }, said: s => s.p.t > 1 ? `${Math.round(s.p.t) + 1} counted.` : '', goal: s => s.p.t >= 27, show: async (s, a) => { await a.to(s.p, 36, 5); }, won: 'Each gets a number. So fractions are no more than 1, 2, 3…' },
    { say: 'Any list of decimals. Tap each circle to change it.', enter: s => { s.mode = 'cantor'; s.pick.fill(null); }, said: s => { const n = s.pick.filter(v => v !== null).length; return n && n < 8 ? `Not row ${s.pick.map((v, i) => v !== null ? i + 1 : 0).filter(Boolean).join(', ')}.` : ''; }, goal: s => s.pick.every(v => v !== null), show: async (s, a) => { for (let i = 0; i < 8; i++) if (s.pick[i] === null) { s.change(i); await a.wait(.35); } }, won: 'Your number is on no row. No list can ever hold them all.' },
  ],
};
