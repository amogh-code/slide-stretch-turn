// Stops 5 and 6: the turn that nobody could find, and what it opens up.
import { Scene } from '../stage.js';
import { C, clamp, fmt, near, complex, TAU, lerp } from '../lib.js';
import { INK, PAPER, PALE, WHITE, SLIDE, STRETCH, TURN, FAINT, SOFT, line, fill, disc, text, arrow, grid, axes, runs, hop } from '../draw.js';
import { rick } from '../shapes.js';

function sweep(g, v, z, from, color, w = 5) {                // the path of a move that takes 1 to z, starting at `from`
  const r = C.abs(z), a = C.arg(z), pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40; pts.push(v.X(C.mul(from, C.polar(Math.pow(Math.max(r, .001), t), a * t)))); }
  line(g, pts.slice(0, 39), color, w); const p = pts[36], q = pts[40]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 2) arrow(g, p[0], p[1], q[0], q[1], color, w, 15);
}
class Half extends Scene {
  constructor(st) {
    super(st); this.x = this.sp(1.6, 230, 17); this.y = this.sp(0, 230, 17); this.free = false; this.mode = 'half'; this.n = 0; this.turn = this.sp(0, 120, 13); this.found = []; this.trail = new Set();
    this.knob({ r: 17, color: TURN, show: () => this.mode !== 'four', at: () => this.v.X(this.z), drag: (X, Y) => { const z = this.v.U(X, Y); this.x.to(clamp(z[0], -2.2, 2.2)); this.y.to(this.free ? clamp(z[1], -2.2, 2.2) : 0); if (!this.free) this.trail.add(Math.round(z[0] * 4)); }, drop: () => this.settle() });
  }
  get v() { return this.view(this.b.w > this.b.h ? 3.5 : 4.4, 0, 0); }
  get z() { return [this.x.v, this.y.v]; } get zt() { return [this.x.t, this.y.t]; }
  settle() {
    if (!this.free) return; const T = this.mode === 'third' ? [1, 3, 5].map(k => C.polar(1, k * Math.PI / 3)) : [[0, 1], [0, -1]];
    for (const t of T) if (C.dist(this.zt, t) < .17) { this.x.to(t[0]); this.y.to(t[1]); if (this.mode === 'third' && !this.found.some(f => C.dist(f, t) < .1)) this.found.push(t); }
  }
  draw(g, b) {
    const v = this.v, sm = b.w < 600, big = sm ? 24 : 32;
    if (this.free || this.mode === 'four') { grid(g, v, b, FAINT, 1); disc(g, v.cx, v.cy, v.s, null, SOFT, 1.5); }
    line(g, [[b.x - 40, v.cy], [b.x + b.w + 40, v.cy]], INK, 3); for (let n = -6; n <= 6; n++) { const X = v.cx + n * v.s; line(g, [[X, v.cy - 8], [X, v.cy + 8]], INK, 2.4); if (n) text(g, fmt(n), X, v.cy + 28, { size: big * .72, halo: PAPER }); }
    disc(g, v.cx, v.cy, 7, INK);
    if (this.mode === 'four') {
      const a = this.turn.v * Math.PI / 2, f = p => v.X(C.mul(C.add(C.mul(p, [.3, 0]), [1, -.18]), C.polar(1, a)));
      for (const [p, s] of [[[1, 0], '1'], [[0, 1], 'i'], [[-1, 0], '−1'], [[0, -1], '−i']]) { const q = v.X(C.mul(p, [1.42, 0])); text(g, s, q[0], q[1], { size: big * 1.4, color: s.includes('i') ? TURN : INK, halo: PAPER }); }
      if (this.n) { const pts = []; for (let i = 0; i <= 40; i++) pts.push(v.X(C.polar(.62, a * i / 40))); line(g, pts, TURN, 5); }
      rick(g, f); runs(g, [['1'], ...Array.from({ length: Math.min(this.n, 8) }, () => [' × i', TURN]), [' = ' + ['1', 'i', '−1', '−i'][this.n % 4]]], b.x + b.w / 2, b.y + b.h - 18, sm ? 28 : 44, undefined, b.w); return;
    }
    const z = this.z, once = z, two = C.mul(z, z), end = this.mode === 'third' ? C.mul(two, z) : two, goal = [-1, 0], hit = C.dist(end, goal) < .06;
    const G = v.X(goal); disc(g, G[0], G[1], 21 + Math.sin(this.T * 4) * (hit ? 0 : 3), hit ? TURN : null, INK, 3); if (!hit) line(g, [[G[0] - 7, G[1]], [G[0] + 7, G[1]]], INK, 3);
    for (const f of this.found) { const p = v.X(f); line(g, [[v.cx, v.cy], p], TURN, 3); disc(g, p[0], p[1], 9, TURN); }
    if (this.found.length === 3) line(g, this.found.map(f => v.X(f)), TURN, 3, true);
    if (!this.free) { hop(g, v.X([1, 0])[0], v.X(once)[0], v.cy - 14, 60, TURN, 5); hop(g, v.X(once)[0], v.X(two)[0], v.cy - 14, 92, INK, 4); }
    else { line(g, [[v.cx, v.cy], v.X(once)], TURN, 3); line(g, [[v.cx, v.cy], v.X(end)], INK, 3); sweep(g, v, z, [1, 0], TURN); sweep(g, v, z, once, INK, 3.5); if (this.mode === 'third') sweep(g, v, z, two, SOFT, 3.5); }
    const E = v.X(end); if (E[0] < b.x + b.w + 30) { disc(g, E[0], E[1], 11, hit ? TURN : INK); text(g, this.mode === 'third' ? 'three times' : 'twice', clamp(E[0], b.x + 40, b.x + b.w - 40), E[1] - 34, { size: big * .8, halo: PAPER }); }
    const O = v.X(once); text(g, 'once', clamp(O[0], b.x + 30, b.x + b.w - 30), O[1] + (z[1] < -.1 ? 36 : this.free ? -38 : 58), { size: big * .8, color: TURN, halo: PAPER });
  }
}
export const imag = {
  id: 'i', name: 'Turn', reads: 'i, done twice, is a flip',
  know: ['i is a quarter turn. Do it twice and you’ve flipped.', 'Nothing imaginary about it: it’s just not on the line.', 'Descartes picked the name “imaginary” as an insult.'],
  from: ['Descartes and “imaginary”', 'https://en.wikipedia.org/wiki/Imaginary_number'],
  make: st => new Half(st),
  steps: [
    { say: 'Which stretch, done twice, lands on −1?', said: s => { const k = s.x.t; return `${fmt(k)} twice is ${fmt(k * k)}.`; }, goal: s => s.trail.size >= 9 && [...s.trail].some(k => k < -1), show: async (s, a) => { for (const x of [-1.5, -.6, .4, -1]) { await a.to(s.x, x, .9); for (let q = -6; q < 4; q++) s.trail.add(q); await a.wait(.5); } }, won: 'None. Twice always lands on the plus side.' },
    { say: 'So leave the line. Pull the dot anywhere.', enter: s => { s.free = true; }, said: s => near(s.y.t, 0, .02) ? '' : `Twice lands on ${complex(C.mul(s.zt, s.zt), 1)}.`, goal: s => C.dist(C.mul(s.zt, s.zt), [-1, 0]) < .03, show: async (s, a) => { a.to(s.x, 0, 1.6); await a.to(s.y, 1, 1.6); s.settle(); }, won: 'A quarter turn. It’s called i.' },
    { say: 'Keep doing i.', enter: s => { s.mode = 'four'; s.n = 0; s.turn.set(0); s.tray([{ btn: '× i', fn: () => { if (s.n < 4000) { s.n++; s.turn.to(s.n); } } }]); }, goal: s => s.n >= 4 && s.turn.still, show: async (s, a) => { while (s.n % 4 || !s.n) await a.press(0, .8); }, won: 'Four turns and you’re home.' },
    { say: 'Which moves land on −1 in three? Find all of them.', enter: s => { s.mode = 'third'; s.free = true; s.found = []; s.x.set(1.4); s.y.set(.5); }, said: s => s.found.length ? `Found ${s.found.length} of 3.` : `Three times lands on ${complex(C.mul(C.mul(s.zt, s.zt), s.zt), 1)}.`, goal: s => s.found.length === 3, show: async (s, a) => { for (const k of [1, 3, 5]) { const t = C.polar(1, k * Math.PI / 3); a.to(s.x, t[0], 1.1); await a.to(s.y, t[1], 1.1); s.settle(); await a.wait(.4); } }, won: 'Three answers, evenly spread. Remember this shape.' },
  ],
};

// ---------- stop 6
const GH = [[0, 1.5], [-.9, -.9], [.4, -.7]];
class Plane extends Scene {
  constructor(st) {
    super(st); this.mode = 'match'; this.goal = GH[0]; this.x = this.sp(1, 190, 14); this.y = this.sp(0, 190, 14); this.k = this.sp(0, 90, 14);
    this.a = [this.sp(1.5), this.sp(.5)]; this.w = [this.sp(1), this.sp(1)];
    this.knob({ r: 17, color: TURN, show: () => this.mode === 'match' || this.mode === 'five', at: () => this.v.X([this.x.v, this.y.v]), drag: (X, Y) => { const z = this.v.U(X, Y), m = this.mode === 'five' ? 6 : 2.3; this.x.to(clamp(z[0], -m, m)); this.y.to(clamp(z[1], -m, m)); }, drop: () => { if (this.mode === 'five') { this.x.to(Math.round(this.x.t)); this.y.to(Math.round(this.y.t)); } else if (C.dist([this.x.t, this.y.t], this.goal) < .16) { this.x.to(this.goal[0]); this.y.to(this.goal[1]); } } });
    for (const [q, color] of [[this.a, SLIDE], [this.w, STRETCH]]) this.knob({ color, show: () => this.mode === 'mul', at: () => this.v.X([q[0].v, q[1].v]), drag: (X, Y) => { const z = this.v.U(X, Y); q[0].to(clamp(z[0], -4, 4)); q[1].to(clamp(z[1], -4, 4)); }, drop: () => { q[0].to(Math.round(q[0].t * 2) / 2); q[1].to(Math.round(q[1].t * 2) / 2); } });
    this.knob({ color: SLIDE, show: () => this.mode === 'why', at: () => { const f = this.fr; return [f.x + f.L * (.1 + .8 * this.k.v), f.y + f.L + 44]; }, drag: X => { const f = this.fr; this.k.to(clamp((X - f.x - f.L * .1) / (f.L * .8), 0, 1)); }, drop: () => this.k.to(this.k.t > .5 ? 1 : 0) });
  }
  get v() { const w = this.b.w > this.b.h; return this.mode === 'five' ? this.view(w ? 12.4 : 13.4) : this.mode === 'mul' ? this.view(w ? 7.2 : 8.4) : this.view(w ? 4.3 : 4.9, 0, .1); }
  get fr() { const L = Math.min(this.b.h - 110, this.b.w - 40, 520); return { L, x: this.b.x + (this.b.w - L) / 2, y: this.b.y + 20 }; }
  draw(g, b) {
    const v = this.v, sm = b.w < 600, z = [this.x.v, this.y.v];
    if (this.mode === 'match') {
      const m = p => v.X(C.mul(p, z)); for (let i = -8; i <= 8; i++) { line(g, [m([i / 2 * 1, -6]), m([i / 2, 6])], i % 2 ? FAINT : 'rgba(0,0,0,.28)', 1.2); line(g, [m([-6, i / 2]), m([6, i / 2])], i % 2 ? FAINT : 'rgba(0,0,0,.28)', 1.2); }
      const o = p => C.add(C.mul(p, [.8, 0]), [1, .14]); rick(g, p => m(o(p))); if (C.dist(z, this.goal) > .02) rick(g, p => v.X(C.mul(o(p), this.goal)), true);
      disc(g, v.cx, v.cy, 7, INK); line(g, [[v.cx, v.cy], v.X(z)], TURN, 4); const G = v.X(this.goal); disc(g, G[0], G[1], 21, null, INK, 2.5);
      runs(g, [['× '], [complex([this.x.t, this.y.t], 1), TURN]], b.x + b.w / 2, b.y + b.h - 16, sm ? 30 : 44);
    }
    if (this.mode === 'five') {
      grid(g, v, b); axes(g, v, b); disc(g, v.cx, v.cy, 5 * v.s, null, SOFT, 2); const [x, y] = z, P = v.X;
      const X = p => v.X(p), sx = Math.sign(x) || 1, sy = Math.sign(y) || 1;
      const sq = (a, c, s, color, lab) => { const d = [c[0] - a[0], c[1] - a[1]], n = [d[1] * s, -d[0] * s], q = [a, c, [c[0] + n[0], c[1] + n[1]], [a[0] + n[0], a[1] + n[1]]]; g.globalAlpha = .9; fill(g, q.map(X), WHITE); g.globalAlpha = 1; line(g, q.map(X), color, 3, true); const m = X([(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2]); const L = Math.hypot(...d) * v.s; if (L > 22) text(g, fmt(lab, 0), m[0], m[1], { size: Math.min(30, L * .42), color }); };
      const o = sx * sy; if (Math.abs(x) > .05) sq([0, 0], [x, 0], o, SLIDE, this.x.t ** 2); if (Math.abs(y) > .05) sq([x, 0], [x, y], o, STRETCH, this.y.t ** 2); if (C.abs(z) > .05) sq([0, 0], [x, y], -o, INK, this.x.t ** 2 + this.y.t ** 2);
      line(g, [X([0, 0]), X([x, 0]), X([x, y])], INK, 3); line(g, [X([0, 0]), X(z)], TURN, 5);
    }
    if (this.mode === 'why') {
      const { L, x, y } = this.fr, a = .36, c = 1 - a, t = this.k.v, P = (u, w) => [x + u * L, y + w * L];
      g.fillStyle = WHITE; g.fillRect(x, y, L, L); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(x, y, L, L);
      const T = [[[0, 0], [a, 0], [0, c]], [[1, 0], [1, a], [a, 0]], [[1, 1], [c, 1], [1, a]], [[0, 1], [0, c], [c, 1]]];
      const to = [[0, 0], [-a, c], [-c, -a], [0, 0]];                  // two slides are enough
      T.forEach((p, i) => { const q = p.map(([u, w]) => P(u + to[i][0] * t, w + to[i][1] * t)); fill(g, q, [SLIDE, STRETCH, SLIDE, STRETCH][i]); line(g, q, INK, 2.5, true); });
      const s = sm ? 28 : 40; if (t < .04) text(g, 'c²', ...P(.5, .5), { size: s * 1.2 }); if (t > .96) { text(g, 'a²', ...P(...this.sqA), { size: s }); text(g, 'b²', ...P(...this.sqB), { size: s }); }
      line(g, [[x + L * .1, y + L + 44], [x + L * .9, y + L + 44]], INK, 4);
    }
    if (this.mode === 'mul') {
      grid(g, v, b); axes(g, v, b); const p = [this.a[0].v, this.a[1].v], q = [this.w[0].v, this.w[1].v], r = C.mul(p, q), O = [v.cx, v.cy], R = v.X(r), hit = C.dist(r, [-4, 0]) < .1;
      const G = v.X([-4, 0]); disc(g, G[0], G[1], 20 + Math.sin(this.T * 4) * 2, hit ? TURN : null, INK, 3);
      const arc = (a0, a1, rad, col) => { const pts = []; for (let i = 0; i <= 30; i++) { const t = a0 + (a1 - a0) * i / 30; pts.push([O[0] + rad * Math.cos(t), O[1] - rad * Math.sin(t)]); } line(g, pts, col, 5); };
      const A = C.arg(p), B = C.arg(q); arc(0, A, 34, SLIDE); arc(A, A + B, 34, STRETCH); arrow(g, ...O, ...v.X(p), SLIDE, 4); arrow(g, ...O, ...v.X(q), STRETCH, 4); arrow(g, ...O, ...R, TURN, 6);
      runs(g, [[`(${complex([this.a[0].t, this.a[1].t], 1)})`, SLIDE], [`(${complex([this.w[0].t, this.w[1].t], 1)})`, STRETCH], [' = '], [complex(C.mul([this.a[0].t, this.a[1].t], [this.w[0].t, this.w[1].t]), 1), TURN]], b.x + b.w / 2, b.y + b.h - 18, sm ? 27 : 42, undefined, b.w - 8);
    }
  }
}
Plane.prototype.sqA = [.82, .82]; Plane.prototype.sqB = [.68, .32];
const at = (s, z) => C.dist([s.x.t, s.y.t], z) < .02 && C.dist([s.x.v, s.y.v], z) < .1;
const goTo = async (s, a, z, t = 1.7) => { const p0 = [s.x.t, s.y.t], r0 = C.abs(p0) || 1e-3, a0 = C.arg(p0), r1 = C.abs(z); let d = C.arg(z) - a0; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; await a.path(e => { const p = C.polar(lerp(r0, r1, e), a0 + d * e); s.x.to(p[0]); s.y.to(p[1]); }, t); s.x.to(z[0]); s.y.to(z[1]); };
export const plane = {
  id: 'plane', name: 'Stretch and turn', reads: 'how far out you are',
  know: ['One dot holds a stretch and a turn together.', 'Multiply two dots: the turns add up, the stretches multiply.', 'The first person to draw this was a land surveyor, not a professor.'],
  from: ['Caspar Wessel, surveyor', 'https://en.wikipedia.org/wiki/Complex_plane'],
  make: st => new Plane(st),
  steps: [
    { say: 'Pull the dot. Park the rickshaw in the outline.', goal: s => at(s, GH[0]), show: (s, a) => goTo(s, a, GH[0]), won: 'A turn and a stretch, in one pull.' },
    { say: 'Park this one too.', enter: s => { s.mode = 'match'; s.goal = GH[1]; }, goal: s => at(s, GH[1]), show: (s, a) => goTo(s, a, GH[1]), won: 'Every spot on this sheet is a move.' },
    { say: 'Find a spot exactly 5 from the middle. Not straight across or up.', enter: s => { s.mode = 'five'; s.x.to(2); s.y.to(1); }, said: s => `${fmt(s.x.t ** 2, 0)} + ${fmt(s.y.t ** 2, 0)} = ${fmt(s.x.t ** 2 + s.y.t ** 2, 0)}, so it’s ${fmt(Math.hypot(s.x.t, s.y.t))} away.`, goal: s => near(s.x.t ** 2 + s.y.t ** 2, 25, .01) && Math.abs(s.x.t * s.y.t) > .5 && near(s.x.t, Math.round(s.x.t)), show: async (s, a) => { a.to(s.x, 4, 1.4); await a.to(s.y, 3, 1.4); }, won: '9 + 16 = 25. The two small squares fill the big one.' },
    { say: 'Always? Slide the triangles and see.', enter: s => { s.mode = 'why'; s.k.set(0); }, goal: s => s.k.t > .98 && s.k.v > .95, show: (s, a) => a.to(s.k, 1, 2), won: 'Same triangles, same frame. So the white areas match.' },
    { say: 'Two moves in a row. Make the green arrow hit −4.', enter: s => { s.mode = 'mul'; }, goal: s => C.dist(C.mul([s.a[0].t, s.a[1].t], [s.w[0].t, s.w[1].t]), [-4, 0]) < .02, show: async (s, a) => { a.to(s.a[0], 0, 1.4); await a.to(s.a[1], 2, 1.4); a.to(s.w[0], 0, 1.4); await a.to(s.w[1], 2, 1.4); }, won: 'Turns add up. Stretches multiply.' },
  ],
};
