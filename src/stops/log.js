// Stop 4: doubling, and the ruler that turns stretches into slides.
import { Scene } from '../stage.js';
import { clamp, fmt, near, big } from '../lib.js';
import { INK, PAPER, PALE, WHITE, SLIDE, STRETCH, SOFT, line, fill, disc, text, hop, ruler, runs, round } from '../draw.js';

export const SHEET = 1e-4;                       // a sheet of paper, 0.1 mm
export const folded = n => SHEET * 2 ** n;       // metres
export const metres = h => h < .01 ? fmt(h * 1000, 1) + ' mm' : h < 1 ? fmt(h * 100, 0) + ' cm' : h < 1000 ? fmt(h, h < 10 ? 1 : 0) + ' m' : big(h / 1000) + ' km';
export const THINGS = [['ant', .003], ['cat', .25], ['you', 1.7], ['Qutb Minar', 73], ['Burj Khalifa', 828], ['Everest', 8849], ['space station', 408e3], ['Moon', 384400e3]];

export function icon(g, name, x, y, h) {
  if (h < 1) return; const w = 2.4;
  const P = a => a.map(([u, v]) => [x + u * h, y - v * h]);
  if (name === 'ant') { const k = Math.max(1, h * .07), egg = (u, v, a, c) => { g.fillStyle = INK; g.beginPath(); g.ellipse(x + u * h, y - v * h, a * h, c * h, 0, 0, 7); g.fill(); }; egg(-.62, .55, .44, .27); egg(.02, .5, .24, .17); egg(.5, .62, .24, .21); for (const [u, m, f] of [[-.12, -.3, -.55], [.02, .02, -.06], [.14, .36, .5]]) line(g, P([[u, .45], [(u + m) / 2 + (f > 0 ? .1 : -.1), .62], [f, .03]]), INK, k); line(g, P([[.6, .78], [.72, 1], [.95, .94]]), INK, k * .8); }
  if (name === 'cat') { fill(g, P([[-.5, .15], [-.5, .65], [.35, .6], [.4, 1], [.52, .84], [.72, .84], [.82, 1], [.84, .5], [.5, .4], [.5, 0], [.36, 0], [.34, .3], [-.3, .3], [-.36, 0], [-.5, 0]]), INK); line(g, P([[-.48, .6], [-.8, .7], [-.84, 1]]), INK, Math.max(1, h * .08)); }
  if (name === 'you') { disc(g, x, y - h * .9, h * .1, INK); line(g, P([[0, .78], [0, .42]]), INK, h * .13); line(g, P([[-.09, .02], [0, .42], [.09, .02]]), INK, h * .075); line(g, P([[-.22, .5], [0, .74], [.24, .9]]), INK, h * .06); }
  if (name === 'Qutb Minar') { fill(g, P([[-.1, 0], [-.045, 1], [.045, 1], [.1, 0]]), INK); for (const v of [.34, .56, .74, .9]) line(g, P([[-.115 + v * .055, v], [.115 - v * .055, v]]), INK, h * .025); }
  if (name === 'Burj Khalifa') fill(g, P([[-.13, 0], [-.13, .2], [-.09, .2], [-.09, .42], [-.05, .42], [-.05, .66], [-.02, .66], [-.008, 1], [.008, 1], [.02, .72], [.05, .72], [.05, .5], [.09, .5], [.09, .3], [.13, .3], [.13, 0]]), INK);
  if (name === 'Everest') { fill(g, P([[-1.1, 0], [-.5, .56], [-.36, .5], [0, 1], [.3, .62], [.44, .66], [1.2, 0]]), INK); fill(g, P([[-.2, .72], [0, 1], [.2, .75], [.08, .68], [-.02, .78], [-.1, .66]]), WHITE); }
  if (name === 'space station') { const s = clamp(h * .1, 4, 26), Y = y - h; line(g, [[x - s * 1.6, Y], [x + s * 1.6, Y]], INK, s * .22); for (const u of [-1.5, -1, 1, 1.5]) fill(g, [[x + u * s - s * .17, Y - s * .8], [x + u * s + s * .17, Y - s * .8], [x + u * s + s * .17, Y + s * .8], [x + u * s - s * .17, Y + s * .8]], INK); }
  if (name === 'Moon') { const s = clamp(h * .08, 5, 34), Y = y - h; disc(g, x, Y, s, WHITE, INK, 2.5); disc(g, x - s * .3, Y - s * .2, s * .22, SOFT); disc(g, x + s * .35, Y + s * .3, s * .16, SOFT); }
}

class Fold extends Scene {
  constructor(st) {
    super(st); this.mode = 'fold'; this.n = 0; this.ns = this.sp(0, 160, 13); this.cam = this.sp(Math.log10(.0022), 90, 17); this.squash = this.sp(0, 300, 12);
    this.lad = this.sp(3, 220, 18); this.off = this.sp(0, 190, 15); this.hair = this.sp(Math.log10(3), 240, 20);
    this.knob({ color: STRETCH, r: 17, show: () => this.mode === 'ladder', at: () => [this.LX(this.lad.v), this.ly], drag: X => this.lad.to(clamp((X - this.LX(0)) / (this.LX(1) - this.LX(0)), 0, 44)) });
    this.knob({ color: SLIDE, r: 16, show: () => this.mode === 'rule', at: () => [this.R(this.off.v), this.ry - 108], drag: X => this.off.to(clamp((X - this.R(0)) / this.U, -.1, 1.05)), drop: () => this.off.to(this.nice(this.off.t)) });
    this.knob({ color: STRETCH, r: 14, show: () => this.mode === 'rule', at: () => [this.R(this.off.v + this.hair.v), this.ry + 118], drag: X => this.hair.to(clamp((X - this.R(0)) / this.U - this.off.t, 0, 1)), drop: () => this.hair.to(this.nice(this.hair.t)) });
  }
  nice(L) { const v = 10 ** L, q = Math.round(v * 2) / 2; return q > 0 && Math.abs(q - v) < .13 * Math.sqrt(v) ? Math.log10(q) : L; }
  fold() { if (this.n >= 43) return; this.n++; this.ns.to(this.n); this.cam.to(Math.max(Math.log10(.0022), Math.log10(folded(this.n)) + .17)); this.squash.u = 9; navigator.vibrate?.(5); }
  down(p) { if (this.mode === 'fold') this.fold(); return false; }
  LX(n) { const b = this.b; return b.x + 18 + n * (b.w - 44) / 44; }
  get ly() { return this.b.y + this.b.h * .72; }
  get U() { return this.b.w * .9 / Math.log10(20); }
  R(L) { return this.b.x + this.b.w * .05 + L * this.U; }
  get ry() { return this.b.y + this.b.h * .56; }
  draw(g, b) {
    const sm = b.w < 600;
    if (this.mode === 'fold') {
      const y = b.y + b.h - 34, H = b.h - 70, S = H / 10 ** this.cam.v, h = folded(this.ns.v) * S, X = b.x + b.w * (sm ? .17 : .2), w = (sm ? 74 : 130) * (1 + this.squash.v * .12);
      line(g, [[-20, y], [this.st.w + 20, y]], INK, 3);
      let slot = 0; const spots = sm ? [.45, .66, .87] : [.4, .55, .7, .85];
      THINGS.forEach(([name, m], i) => {
        const p = m * S, fx = b.x + b.w * spots[i % spots.length]; if (p < 3 || p > H * 2.6) return;
        g.globalAlpha = clamp((p - 3) / 12, 0, 1) * clamp((H * 2.6 - p) / H, 0, 1);
        if (i >= 6) line(g, [[fx, y], [fx, y - p + 14]], SOFT, 1.5, false, [3, 6]); icon(g, name, fx, y, p);
        if (p > 16) text(g, name, clamp(fx, b.x + 50, b.x + b.w - 46), y + 19, { size: sm ? 16 : 19 }); g.globalAlpha = 1;
      });
      const top = Math.max(b.y - 6, y - Math.max(h, 2)); g.fillStyle = WHITE; g.fillRect(X - w / 2, top, w, y - top); g.strokeStyle = INK; g.lineWidth = 2.5; g.strokeRect(X - w / 2, top, w, y - top);
      const lay = 2 ** this.n, gap = h / lay; if (gap > 3) for (let i = 1; i < lay; i++) line(g, [[X - w / 2, y - i * gap], [X + w / 2, y - i * gap]], INK, 1.2);
      else for (let i = 1; i < 60; i++) { const Y = y - i * 9; if (Y < top + 4) break; line(g, [[X - w / 2 + 5, Y], [X + w / 2 - 5, Y]], 'rgba(0,0,0,.2)', 1); }
      text(g, metres(folded(this.n)), X, Math.max(b.y + 22, top - 24), { size: sm ? 24 : 32, halo: PAPER });
      text(g, this.n + (this.n === 1 ? ' fold' : ' folds'), X, y + 19, { size: sm ? 16 : 19 });
    }
    if (this.mode === 'ladder') {
      const y = this.ly, n = this.lad.v, U = this.LX(1) - this.LX(0);
      ruler(g, this.LX(0) - 14, y, this.LX(44) - this.LX(0) + 28, 58, WHITE);
      for (let i = 0; i <= 44; i++) { const m = i % (sm ? 10 : 5) === 0; line(g, [[this.LX(i), y], [this.LX(i), y + (m ? 24 : 12)]], INK, m ? 2.4 : 1.3); if (m) text(g, i, this.LX(i), y + 41, { size: 19 }); }
      THINGS.forEach(([name, h], i) => { const k = Math.log2(h / SHEET), X = this.LX(k), up = 60 + (i % 2) * (sm ? 78 : 64), on = Math.abs(k - n) < .45; line(g, [[X, y], [X, y - up + 6]], on ? STRETCH : SOFT, on ? 3 : 1.5); g.save(); g.translate(X, y - up); icon(g, name, 0, 0, name === 'space station' || name === 'Moon' ? 18 : name === 'ant' ? 15 : name === 'Everest' ? 28 : 38); g.restore(); text(g, name, clamp(X, b.x + 34, b.x + b.w - 34), y - up - (name === 'Moon' ? 46 : name === 'space station' ? 42 : 54), { size: sm ? 15 : 19, color: on ? STRETCH : INK }); });
      line(g, [[this.LX(n), y], [this.LX(n), y + 58]], STRETCH, 3);
      runs(g, [[fmt(n, 0) + ' folds', STRETCH], [' = ' + metres(folded(Math.round(n)))]], b.x + b.w / 2, y + 96, sm ? 28 : 40);
    }
    if (this.mode === 'rule') {
      const y = this.ry, scale = (f, dir, max) => { for (let v = 10; v <= max * 10; v++) { const X = f(Math.log10(v / 10)), whole = v % 10 === 0, half = v % 5 === 0; if (!whole && v > 100) continue; if (!half && (this.U * .0434 * 1 / (v / 10)) < 3) continue; line(g, [[X, y], [X, y + dir * (whole ? 26 : half ? 17 : 10)]], INK, whole ? 2.4 : 1.2); if (whole && (v <= 100 || v % 50 === 0)) text(g, v / 10, X, y + dir * 43, { size: sm ? 18 : 23 }); } };
      line(g, [[-20, y], [this.st.w + 20, y]], INK, 3); scale(L => this.R(L), 1, 20);
      ruler(g, this.R(this.off.v) - 16, y - 66, this.U + 32, 64, WHITE); scale(L => this.R(this.off.v + L), -1, 10);
      line(g, [[this.R(this.off.v), y - 66], [this.R(this.off.v), y - 94]], INK, 2.5);
      const X = this.R(this.off.v + this.hair.v); line(g, [[X, y - 78], [X, y + 104]], STRETCH, 3);
      if (Math.abs(this.off.v) > .01) hop(g, this.R(0), this.R(this.off.v), y - 132, 26, SLIDE, 4);
      const A = 10 ** this.off.t, B = 10 ** this.hair.t; runs(g, [[fmt(A, 1)], [' × ', STRETCH], [fmt(B, 1) + ' = ' + fmt(A * B, 1)]], b.x + b.w / 2, Math.max(b.y + 24, y - 190), sm ? 42 : 64);
    }
  }
}
const L = Math.log10;
export default {
  id: 'log', name: 'Double', reads: 'times becomes plus',
  know: ['A log counts the doublings, not the size.', '42 folds would take a sheet of paper past the Moon.', 'A sliding log ruler like this one flew to the Moon with Apollo.'],
  from: ['slide rules on Apollo', 'https://en.wikipedia.org/wiki/Slide_rule'],
  make: st => new Fold(st),
  steps: [
    { say: 'Fold this sheet until it reaches the Moon.', enter: s => s.tray([{ btn: 'Fold', off: () => s.n >= 43, fn: () => s.fold() }]), said: s => { const h = folded(s.n), t = THINGS.filter(t => t[1] <= h).pop(); return t ? `Taller than: ${t[0]}.` : ''; }, goal: s => s.n >= 42, show: async (s, a) => { while (s.n < 42) { s.fold(); await a.wait(s.n < 8 ? .35 : .16); } }, won: '42 folds. Doubling outruns everything.' },
    { say: 'Now climb by folds. Drag to Everest.', enter: s => { s.mode = 'ladder'; }, goal: s => Math.abs(s.lad.t - Math.log2(8849 / SHEET)) < .45, show: (s, a) => a.to(s.lad, Math.log2(8849 / SHEET), 2.4), won: 'Each step is × 2. This is a log ruler.' },
    { say: 'Two log rulers. Slide the white 1 to 2, then look at 3.', enter: s => { s.mode = 'rule'; s.off.set(0); s.hair.set(L(3)); }, goal: s => near(s.off.t, L(2), .002) && near(s.hair.t, L(3), .002), show: async (s, a) => { await a.to(s.off, L(2), 1.4); await a.to(s.hair, L(3), .5); }, won: 'You slid it, and it multiplied.' },
    { say: 'Use it. What’s 4 × 2.5?', said: s => near(10 ** s.off.t, 4, .02) ? 'Now the red line, on 2.5.' : '', goal: s => near(s.off.t + s.hair.t, 1, .003) && (near(s.off.t, L(4), .003) || near(s.off.t, L(2.5), .003)), show: async (s, a) => { await a.to(s.off, L(4), 1.3); await a.to(s.hair, L(2.5), 1.3); }, won: '10. Stretches became slides.' },
  ],
};
