// Stop 24: the maths of moves.
import { Scene } from '../stage.js';
import { C, clamp, fmt, near, lerp, TAU, Spring } from '../lib.js';
import { INK, PAPER, PALE, WHITE, SLIDE, STRETCH, TURN, SOFT, FAINT, line, fill, disc, text, runs, round } from '../draw.js';
import { GROUPS, CELL, after, back, shuffles, leftovers } from '../groups.js';
export const FIVE = [SLIDE, STRETCH, TURN, WHITE, INK], A = [1, 2, 0, 3, 4], B = [0, 1, 3, 4, 2];
const T0 = [0, 1, 2].map(i => C.polar(1, Math.PI / 2 - i * TAU / 3)), MARK = [[.0, .1], [.0, .55], [.3, .18], [.0, .18]];

class Sym extends Scene {
  constructor(st) {
    super(st); this.mode = 'tri'; this.a = this.sp(0, 150, 14); this.f = this.sp(1, 110, 13); this.seen = new Set(); this.start = false; this.strokes = []; this.k = 10; this.pats = new Set(); this.row = [0, 1, 2, 3, 4]; this.pos = this.row.map(v => [new Spring(v, 120, 13), new Spring(0, 90, 11)]); this.word = ''; this.round = 0; this.ph = this.sp(0, 40, 12);
    this.knob({ r: 16, color: TURN, show: () => this.mode === 'tri', at: () => this.v.X(this.M(C.polar(1.32, Math.PI / 2))), drag: (X, Y) => { const z = this.v.U(X, Y); let d = C.arg(z) - Math.PI / 2 - this.a.t; d -= Math.round(d / TAU) * TAU; this.a.to(this.a.t + d); }, drop: () => { const q = TAU / 3, n = Math.round(this.a.t / q); if (Math.abs(this.a.t - n * q) < .32) this.a.to(n * q); } });
  }
  get v() { const b = this.b; return this.mode === 'tri' ? this.view(b.w > b.h ? 3.4 : 3.3, b.w > b.h ? 0 : 0, b.w > b.h ? .1 : -.18) : this.view(b.w > b.h ? 5 : 4); }
  M(p) { return C.mul([p[0] * this.f.v, p[1]], C.polar(1, this.a.v)); }
  flip() { this.f.to(-this.f.t); }
  get state() { const n = Math.round(this.a.t / (TAU / 3)); return this.a.still && this.f.still && near(this.a.t, n * TAU / 3, .01) ? ((n % 3 + 3) % 3) + (this.f.t < 0 ? 3 : 0) : -1; }
  down(p) { if (this.mode !== 'wall') return false; this.cur = []; this.strokes.push({ c: [INK, SLIDE, STRETCH, TURN][this.strokes.length % 4], p: this.cur }); if (this.strokes.length > 9) { this.strokes.shift(); this.cut = (this.cut || 0) + 1; } this.move(p); this.move({ x: p.x + 1, y: p.y }); }
  move(p) { if (this.mode === 'wall' && this.cur && this.cur.length < 900) this.cur.push(this.toCell(this.v.U(p.x, p.y))); }
  up() { this.cur = null; }
  toCell([x, y]) { const [a, b, c, d] = CELL[GROUPS[this.k][1]], D = a * d - b * c; return [(x * d - y * c) / D, (y * a - x * b) / D]; }
  go(m, name) { this.row = this.row.map(i => m[i]); this.row.forEach((to, i) => { const [x, y] = this.pos[i]; if (Math.abs(x.t - to) > .01) { y.u = (i % 2 ? 1 : -1) * 9; } x.to(to); }); this.word = (this.word + name).slice(-4); this.count = (this.count || 0) + 1; }
  tick(dt) { if (this.mode === 'tri') { const s = this.state; if (s >= 0) this.seen.add(s); } if (this.mode === 'undo') for (const [x, y] of this.pos) { x.tick(dt); y.to(0).tick(dt); } }
  tile(g, v, P, dash) { const pts = T0.map(p => v(P(p))); if (dash) return line(g, pts, INK, 3, true, [9, 9]); fill(g, pts, WHITE); [[0, 1, 2], [1, 2, 0], [2, 0, 1]].forEach(([i, j, k], n) => { const a = T0[i], m = (p, t) => C.add(a, C.mul(C.sub(p, a), [t, 0])); fill(g, [a, m(T0[j], .36), m(T0[k], .36)].map(p => v(P(p))), FIVE[n]); }); line(g, [[0, .42], [0, -.3], [.26, -.12], [0, .02]].map(p => v(P(p))), INK, 5); line(g, pts, INK, 3.5, true); }
  draw(g, b) {
    const sm = b.w < 600, v = this.v;
    if (this.mode === 'tri') {
      this.tile(g, p => v.X(p), p => p, true); this.tile(g, p => v.X(p), p => this.M(p)); line(g, [v.X(this.M([0, 1])), v.X(this.M([0, 1.32]))], TURN, 4);
      const w = b.w > b.h, s = Math.min(w ? b.h / 7.4 : b.w / 14, 62); for (let i = 0; i < 6; i++) { const x = w ? b.x + b.w - s * 4 + (i % 2) * s * 2.6 : b.x + (i + .5) * b.w / 6, y = w ? b.y + s * 1.5 + Math.floor(i / 2) * s * 2.3 : b.y + b.h - s * .9, f = i > 2 ? -1 : 1, P = p => C.mul([p[0] * f, p[1]], C.polar(1, i % 3 * TAU / 3)); this.tile(g, p => [x + p[0] * s, y - p[1] * s], this.seen.has(i) ? P : p => p, !this.seen.has(i)); }
    }
    if (this.mode === 'wall') {
      // One upright tile holds the whole pattern: 1, 2 or 3 rows of the lattice, whichever comes back in line. New ink goes on the tile; the wall is the tile repeated.
      const [, L, ops] = GROUPS[this.k], [a, , c, d] = CELL[L], rows = { s: 1, r: 1, h: 2, o: 3 }[L], tw = a * v.s, th = rows * d * v.s, W = this.wall ||= document.createElement('canvas'), key = [this.k, v.s, this.cut || 0].join();
      if (W.key !== key || this.strokes.length < W.n) { W.key = key; W.n = 0; W.at = []; W.width = Math.ceil(tw * 2); W.height = Math.ceil(th * 2); }
      const q = W.getContext('2d'); q.setTransform(W.width / tw, 0, 0, W.height / th, 0, 0); q.lineCap = q.lineJoin = 'round'; q.lineWidth = sm ? 4 : 5.5; W.n = this.strokes.length;
      this.strokes.forEach((s, z) => {
        const from = W.at[z] || 0; if (from >= s.p.length || s.p.length < 2) return; W.at[z] = s.p.length; q.strokeStyle = s.c;
        for (const m of ops) {
          const run = s.p.slice(Math.max(0, from - 1)).map(p => { const x = m[0] * p[0] + m[1] * p[1] + m[4], y = m[2] * p[0] + m[3] * p[1] + m[5]; return [(x * a + y * c) * v.s, -y * d * v.s]; }), xs = run.map(p => p[0]), ys = run.map(p => p[1]), x0 = Math.min(...xs) - 4, x1 = Math.max(...xs) + 4, y0 = Math.min(...ys) - 4, y1 = Math.max(...ys) + 4, h = d * v.s;
          for (let j = Math.ceil(-y1 / h); j * h + y0 < th; j++) { const sx = -j * c * v.s; for (let i = Math.ceil((-x1 - sx) / tw); i * tw + sx + x0 < tw; i++) line(q, run.map(p => [p[0] + sx + i * tw, p[1] + j * h]), s.c, sm ? 4 : 5.5); }
        }
      });
      if (this.strokes.length) { const f = g.createPattern(W, 'repeat'); f.setTransform(new DOMMatrix([tw / W.width, 0, 0, th / W.height, v.cx, v.cy])); g.fillStyle = f; g.fillRect(0, 0, this.st.w, this.st.h); }
      if (!this.strokes.length) text(g, 'draw here', b.x + b.w / 2, b.y + b.h / 2, { size: sm ? 28 : 40, color: SOFT });
    }
    if (this.mode === 'undo') {
      const s = Math.min(b.w / 5.6, b.h / 3.4, 150), x0 = b.x + b.w / 2 - 2 * s, y = b.y + b.h * .42; for (let i = 0; i < 5; i++) { const home = this.row[i] === i; round(g, x0 + (i - .47) * s, y - s * .47, s * .94, s * .94, 10); g.fillStyle = PALE; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); disc(g, x0 + i * s, y + s * .72, s * .1, FIVE[i], INK, 2.5); }
      this.pos.forEach(([x, h], i) => { const X = x0 + x.v * s, Y = y + h.v * s * .9; disc(g, X, Y + 5, s * .37, 'rgba(0,0,0,.3)'); disc(g, X, Y, s * .37, FIVE[i], INK, 3.5); });
      const n = { A: 'A', B: 'B', a: 'undo A', b: 'undo B' }; text(g, [...this.word].map(c => n[c]).join(',  '), b.x + b.w / 2, y + s * 1.35, { size: sm ? 24 : 38 });
    }
    if (this.mode === 'fade') {
      const w = b.w > b.h, W = b.w / (w ? 4 : 2), H = b.h / (w ? 1 : 2); [2, 3, 4, 5].forEach((n, q) => { const x = b.x + (w ? q : q % 2) * W, y = b.y + (w ? 0 : Math.floor(q / 2)) * H, G = this.G[n][0], keep = new Set((this.G[n][Math.min(this.round, this.G[n].length - 1)]).map(p => p.join(''))), all = G.length, cols = n === 2 ? 1 : n === 3 ? 2 : n === 4 ? (w ? 3 : 4) : w ? 5 : 8, rows = Math.ceil(all / cols), hh = H - 52, cw = Math.min((W - 16) / cols, 64), r = Math.min(cw / (n * 2.3), hh / rows * .36, sm ? 5 : 8), rh = Math.min(hh / rows, r * 3.4); G.forEach((p, i) => { const on = keep.has(p.join('')), t = clamp(on ? 1 : 1 - this.ph.v * 1.4 + (i % 7) * .05, 0, 1), was = !this.prev || this.prev[n].has(p.join('')); if (!on && (!was || t <= 0)) return; const X = x + W / 2 + (i % cols - (cols - 1) / 2) * cw, Y = y + hh / 2 + (Math.floor(i / cols) - (rows - 1) / 2) * rh; g.globalAlpha = t; const one = on && keep.size === 1 ? this.ph.v : 0, z = lerp(r, Math.min(W / (n * 2.6), 22), one); back(p).forEach((c, k) => disc(g, lerp(X, x + W / 2, one) + (k - (n - 1) / 2) * z * 2.15, lerp(Y, y + hh / 2, one) + (on ? 0 : (1 - t) * 40), z, FIVE[c], INK, one ? 2.4 : 1.2)); g.globalAlpha = 1; }); text(g, keep.size, x + W / 2, y + H - 24, { size: sm ? 28 : 46, color: keep.size === 1 ? SOFT : n === 5 ? STRETCH : INK }); });
    }
  }
}
const btn = (s, n, m, k) => ({ btn: n, fn: () => s.go(m, k) });
export default {
  id: 'symmetry', name: 'The maths of moves', reads: 'do two things, undo both: you’re not home',
  know: ['Symmetry is a move that leaves a thing looking the same.', 'There are exactly 17 kinds of repeating wallpaper.', 'Fedorov proved it in 1891. Tilers had been making them for centuries.'],
  from: ['the 17 wallpaper groups', 'https://en.wikipedia.org/wiki/Wallpaper_group'],
  make: st => new Sym(st),
  steps: [
    { say: 'Turn it or flip it so it still fits. Find all six ways.', enter: s => { s.tray([{ btn: 'Flip', fn: () => s.flip() }]); }, said: s => `${s.seen.size} of 6.`, goal: s => s.seen.size === 6, show: async (s, a) => { for (let k = 0; k < 2; k++) { for (let i = 0; i < 2; i++) { await a.to(s.a, s.a.t + TAU / 3, .9); await a.wait(.9); } await a.press(0, 1.6); } }, won: 'Six moves, and no more. Together they’re called a group.' },
    { say: 'Draw something. Then slide through the patterns.', enter: s => { s.mode = 'wall'; s.plate = true; s.k = 10; s.strokes = []; s.pats.clear(); s.tray([{ range: 'Pattern', min: 1, max: 17, step: 1, get: () => s.k + 1, set: v => { const k = Math.round(v) - 1; if (k !== s.k) { const u = GROUPS[s.k][1], q = CELL[u]; const abs = s.strokes.map(t => t.p.map(p => [p[0] * q[0] + p[1] * q[2], p[0] * q[1] + p[1] * q[3]])); s.k = k; s.strokes.forEach((t, i) => { t.p.splice(0, t.p.length, ...abs[i].map(p => s.toCell(p))); }); s.pats.add(k); } }, fmt: v => fmt(v) }, { btn: 'Rub out', off: () => !s.strokes.length, fn: () => { s.strokes = []; } }]); }, goal: s => s.strokes.some(q => q.p.length > 8) && s.pats.size >= 5, show: async (s, a) => { const D = [[INK, t => [.12 + .3 * t, .1 + .13 * Math.sin(t * 6)]], [STRETCH, t => C.add([.3, .3], C.polar(.13 * t, t * 9))], [SLIDE, t => [.08 + .1 * Math.cos(t * 5), .28 + .2 * t]]]; for (const [c, f] of D) { const q = { c, p: [] }; s.strokes.push(q); await a.path(t => q.p.push(s.toCell(f(t))), 1.1); } for (const k of [12, 17, 9, 4, 15, 8, 11, 17]) { await a.range(0, k, .5); await a.wait(.6); } }, won: 'Exactly 17 exist. Someone proved there can’t be an 18th.' },
    { say: 'Do A. Do B. Undo A. Undo B. Are you home?', enter: s => { s.mode = 'undo'; s.plate = false; s.word = ''; s.row = [0, 1, 2, 3, 4]; s.pos.forEach(([x], i) => x.set(i)); s.tray([btn(s, 'A', A, 'A'), btn(s, 'B', B, 'B'), btn(s, 'Undo A', back(A), 'a'), btn(s, 'Undo B', back(B), 'b')]); }, said: s => s.word ? s.row.every((v, i) => v === i) ? 'Home.' : `${s.row.filter((v, i) => v !== i).length} not home.` : '', goal: s => /ABab|BAba/.test(s.word) && s.row.some((v, i) => v !== i), show: async (s, a) => { while (s.row.some((v, i) => v !== i)) { const A3 = s.row; s.go(back(A3), '-'); await a.wait(.8); } for (const i of [0, 1, 2, 3]) await a.press(i, 1.1); }, won: 'Both undone, still not home. That gap is a leftover.' },
    { say: 'Every shuffle of 2, 3, 4 and 5 things. Keep only leftovers.', enter: s => { s.mode = 'fade'; s.round = 0; s.prev = null; s.G = {}; for (const n of [2, 3, 4, 5]) { s.G[n] = [shuffles(n)]; for (let k = 0; k < 4; k++) s.G[n].push(leftovers(s.G[n][k])); } s.tray([{ btn: () => s.round >= 4 ? 'Start again' : 'Keep the leftovers', fn: () => { s.prev = {}; for (const n of [2, 3, 4, 5]) s.prev[n] = new Set(s.G[n][Math.min(4, s.round)].map(p => p.join(''))); s.round = s.round >= 4 ? 0 : s.round + 1; s.ph.set(0).to(1); } }]); }, said: s => s.round === 1 ? 'Again.' : s.round === 2 ? 'And again.' : '', goal: s => s.round >= 3 && s.ph.still, show: async (s, a) => { while (s.round < 3) await a.press(0, 1.5); await a.wait(1); }, won: 'Two, three and four die out. Five never does. Remember that.' },
  ],
};
