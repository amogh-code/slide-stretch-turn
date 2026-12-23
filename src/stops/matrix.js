// Stops 15 and 16: moving the whole plane, and the arrows that hold still while it moves.
import { Scene } from '../stage.js';
import { C, clamp, fmt, near, lerp, rng, TAU } from '../lib.js';
import { INK, PAPER, PALE, WHITE, SLIDE, STRETCH, TURN, FAINT, SOFT, line, fill, disc, text, arrow, runs, hue } from '../draw.js';
import { rick } from '../shapes.js';
import digits from '../digits.txt';

export const mul2 = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3]];   // columns: [a, b, c, d] = arrows (a,b) and (c,d)
export const on = (A, p) => [A[0] * p[0] + A[2] * p[1], A[1] * p[0] + A[3] * p[1]];
export const det = A => A[0] * A[3] - A[1] * A[2];
const LEAN = [1, 0, 1, 1], TURNQ = [0, 1, -1, 0], G1 = [1, 0, .8, 1.2], G2 = [-1.2, .4, .3, .9];

function lattice(g, v, A, col = 'rgba(0,0,0,.3)') { for (let i = -9; i <= 9; i++) { line(g, [v.X(on(A, [i, -9])), v.X(on(A, [i, 9]))], col, i ? 1.3 : 2.6); line(g, [v.X(on(A, [-9, i])), v.X(on(A, [9, i]))], col, i ? 1.3 : 2.6); } }
function brackets(g, A, x, y, s) { const w = s * 2.7, h = s * 1.35, n = v => fmt(v, 1); for (const q of [-1, 1]) line(g, [[x + q * (w - s * .3), y - h], [x + q * w, y - h], [x + q * w, y + h], [x + q * (w - s * .3), y + h]], INK, 3); text(g, n(A[0]), x - w * .48, y - h * .48, { size: s, color: SLIDE }); text(g, n(A[1]), x - w * .48, y + h * .5, { size: s, color: SLIDE }); text(g, n(A[2]), x + w * .48, y - h * .48, { size: s, color: STRETCH }); text(g, n(A[3]), x + w * .48, y + h * .5, { size: s, color: STRETCH }); }

class Mat extends Scene {
  constructor(st) {
    super(st); this.mode = 'match'; this.goal = G1; this.A = [1, 0, 0, 1].map(v => this.sp(v, 170, 14)); this.B = [1, 0, 0, 1].map(v => this.sp(v, 60, 13)); this.done = new Set(); this.rx = .5; this.ry = -.35; this.vx = .5; this.vy = 0; this.spun = 0;
    for (const [i, color] of [[0, SLIDE], [2, STRETCH]]) this.knob({ r: 16, color, show: () => ['match', 'area', 'flat'].includes(this.mode), at: () => this.v.X([this.A[i].v, this.A[i + 1].v]), drag: (X, Y) => { const z = this.v.U(X, Y); this.A[i].to(clamp(z[0], -3, 3)); this.A[i + 1].to(clamp(z[1], -3, 3)); }, drop: () => { const q = v => Math.round(v * 10) / 10; let z = [q(this.A[i].t), q(this.A[i + 1].t)]; if (this.mode === 'match' && C.dist(z, [this.goal[i], this.goal[i + 1]]) < .2) z = [this.goal[i], this.goal[i + 1]]; if (this.mode === 'flat') { const o = [this.A[2 - i].t, this.A[3 - i].t], c = C.mul(z, [o[0], -o[1]]), L = C.abs(o); if (L > .1 && Math.abs(c[1]) / L < .22) z = C.mul(o, [c[0] / L / L, 0]); } if (this.mode === 'area') { const T = [...this.At]; T[i] = z[0]; T[i + 1] = z[1]; if (Math.abs(Math.abs(det(T)) - 6) < .3) { const k = 6 / Math.abs(det(T)); z = [z[0] * k, z[1] * k]; } } this.A[i].to(z[0]); this.A[i + 1].to(z[1]); } });
  }
  get v() { const b = this.b, w = b.w > b.h; return this.mode === 'area' || this.mode === 'flat' ? this.view(w ? 6 : 6.8, .5, .8) : this.view(w ? 4.6 : 5.4, .2, .3); }
  get At() { return this.A.map(s => s.t); } get Av() { return this.A.map(s => s.v); }
  set(A) { A.forEach((v, i) => this.A[i].to(v)); }
  both(k) { const M = k ? mul2(TURNQ, LEAN) : mul2(LEAN, TURNQ); [0, 1, 2, 3].forEach(i => { this.B[i].set([1, 0, 0, 1][i]); }); const first = k ? LEAN : TURNQ; first.forEach((v, i) => this.B[i].to(v)); this.which = k; this.next = { t: this.T + 1.1, M }; }
  down(p) { if (this.mode !== 'space') return false; this.p = p; }
  move(p) { const d = [p.x - this.p.x, p.y - this.p.y]; this.p = p; this.vx = d[0] * .35; this.vy = d[1] * .35; this.spun += Math.hypot(...d); }
  tick(dt) { if (this.next && this.T > this.next.t) { this.next.M.forEach((v, i) => this.B[i].to(v)); this.done.add(this.which); this.next = null; } if (this.mode === 'space') { this.rx += this.vx * dt; this.ry += this.vy * dt; const k = Math.exp(-dt * 1.4); this.vx = this.vx * k + .25 * (1 - k); this.vy *= k; } }
  draw(g, b) {
    const v = this.v, sm = b.w < 600, A = this.Av;
    if (this.mode === 'order') { const M = this.B.map(s => s.v); lattice(g, v, M); rick(g, p => v.X(on(M, C.add(C.mul(p, [.85, 0]), [1, .1])))); disc(g, v.cx, v.cy, 7, INK); if (this.which !== undefined) runs(g, this.which ? [['lean'], [', then '], ['turn', TURN]] : [['turn', TURN], [', then '], ['lean']], b.x + b.w / 2, b.y + b.h - 16, sm ? 28 : 40); for (const k of this.done) if (k !== this.which || !this.next) { const Q = k ? mul2(TURNQ, LEAN) : mul2(LEAN, TURNQ); if (k !== this.which) rick(g, p => v.X(on(Q, C.add(C.mul(p, [.85, 0]), [1, .1]))), true); } return; }
    if (this.mode === 'space') return this.space(g, b);
    lattice(g, v, A);
    if (this.mode === 'match') { const o = p => C.add(C.mul(p, [.85, 0]), [1, .1]); rick(g, p => v.X(on(A, o(p)))); if (A.some((x, i) => Math.abs(x - this.goal[i]) > .03)) rick(g, p => v.X(on(this.goal, o(p))), true); }
    else { const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(p => v.X(on(A, p))), D = Math.abs(det(this.At)); fill(g, q, WHITE); line(g, q, INK, 3, true); const m = v.X(on(A, [.5, .5])); if (D > .05) text(g, fmt(D, 1), ...m, { size: sm ? 34 : 52 }); else { for (const n of [-3, -2, -1, 1, 2, 3]) {} } if (D < .02) { const d = C.abs([A[0], A[1]]) > .2 ? [A[0], A[1]] : [A[2], A[3]], L = C.abs(d) || 1; line(g, [v.X([-9 * d[0] / L, -9 * d[1] / L]), v.X([9 * d[0] / L, 9 * d[1] / L])], INK, 10); } }
    disc(g, v.cx, v.cy, 7, INK); arrow(g, v.cx, v.cy, ...v.X([A[0], A[1]]), SLIDE, 6); arrow(g, v.cx, v.cy, ...v.X([A[2], A[3]]), STRETCH, 6);
    const s = sm ? 22 : 34; brackets(g, this.At, sm ? b.x + 64 : b.x + 100, b.y + b.h - s * 1.7, s);
  }
  space(g, b) {
    const sm = b.w < 600, cx = b.x + b.w / 2, cy = b.y + b.h * .5, S = Math.min(b.w, b.h) * .4, cr = Math.cos(this.rx), sr = Math.sin(this.rx), cp = Math.cos(this.ry), sp = Math.sin(this.ry), R = p => { const x = p[0] * cr + p[2] * sr, z = -p[0] * sr + p[2] * cr; return [x, p[1] * cp - z * sp, p[1] * sp + z * cp]; };
    const P = q => { const k = 4 / (4 - q[2]); return [cx + q[0] * S * k, cy - q[1] * S * k]; };
    // a chess pawn, spun on a lathe
    const prof = [[.62, -1], [.66, -.86], [.56, -.74], [.46, -.66], [.3, -.4], [.21, -.05], [.2, .18], [.38, .26], [.4, .33], [.24, .4], [.33, .55], [.37, .7], [.33, .85], [.2, .97], [0, 1.02]], M = 22, F = [];
    for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < M; j++) { const a = j / M * TAU, c = (j + 1) / M * TAU, q = [[prof[i], a], [prof[i], c], [prof[i + 1], c], [prof[i + 1], a]].map(([p, t]) => R([p[0] * Math.cos(t), p[1], p[0] * Math.sin(t)])); const u = [0, 1, 2].map(k => q[1][k] - q[0][k]), w = [0, 1, 2].map(k => q[3][k] - q[0][k]); let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const L = Math.hypot(...n) || 1; n = n.map(x => -x / L); if (n[2] < -.05) continue; F.push([q.reduce((s, p) => s + p[2], 0), q, clamp(.35 + .75 * (n[0] * -.45 + n[1] * .6 + n[2] * .6), 0, 1)]); }
    F.sort((a, c) => a[0] - c[0]); for (const [, q, l] of F) { const p = q.map(P), c = Math.round(255 * l); g.fillStyle = `rgb(${c},${c},${c})`; g.strokeStyle = g.fillStyle; g.lineWidth = 1; g.beginPath(); p.forEach((z, i) => i ? g.lineTo(...z) : g.moveTo(...z)); g.closePath(); g.fill(); g.stroke(); }
    const ax = [[[1.35, 0, 0], SLIDE], [[0, 1.35, 0], STRETCH], [[0, 0, 1.35], TURN]], o = P(R([0, 0, 0])); for (const [d, c] of ax) arrow(g, ...o, ...P(R(d)), c, 5);
    const s = sm ? 18 : 27, x = sm ? b.x + 76 : b.x + 130, y = b.y + b.h - s * 2.2, w = s * 3.6, h = s * 1.95, m = ax.map(([d]) => R(d.map(v => v / 1.35))); for (const q of [-1, 1]) line(g, [[x + q * (w - 8), y - h], [x + q * w, y - h], [x + q * w, y + h], [x + q * (w - 8), y + h]], INK, 3); m.forEach((c, i) => c.forEach((n, j) => text(g, fmt(n, 1), x + (i - 1) * w * .62, y + (j - 1) * h * .62, { size: s, color: ax[i][1] })));
  }
}
const same = (s, G) => s.A.every((q, i) => near(q.t, G[i], .02) && Math.abs(q.v - G[i]) < .06);
export const matrix = {
  id: 'matrix', name: 'Move everything', reads: 'do two moves, and their area stretches multiply',
  know: ['A matrix is just where two arrows land.', 'Order matters: turn then lean isn’t lean then turn.', 'Heisenberg reinvented this maths for atoms. A friend had to tell him it already had a name.'],
  from: ['Heisenberg, Born and matrices', 'https://history.aip.org/exhibits/heisenberg/quantum-mechanic.html'],
  make: st => new Mat(st),
  steps: [
    { say: 'Two arrows steer everything. Lean the rickshaw into the outline.', goal: s => same(s, G1), show: async (s, a) => { a.to(s.A[2], G1[2], 1.5); await a.to(s.A[3], G1[3], 1.5); }, won: 'Those four numbers are the whole move: a matrix.' },
    { say: 'Now flip it into this one.', enter: s => { s.goal = G2; }, goal: s => same(s, G2), show: async (s, a) => { a.to(s.A[0], G2[0], 1.6); await a.to(s.A[1], G2[1], 1.6); a.to(s.A[2], G2[2], 1); await a.to(s.A[3], G2[3], 1); }, won: 'Lean, flip, squash, turn: all just two arrows.' },
    { say: 'Turn then lean. Then lean and turn. Same place?', enter: s => { s.mode = 'order'; s.tray([{ btn: 'Turn, then lean', fn: () => s.both(0) }, { btn: 'Lean, then turn', fn: () => s.both(1) }]); }, goal: s => s.done.size === 2 && !s.next, show: async (s, a) => { await a.press(0, 2.6); await a.press(1, 2.6); }, won: 'Not the same. With moves, order matters.' },
    { say: 'The white tile started at size 1. Make it 6.', enter: s => { s.mode = 'area'; s.set([1, 0, 0, 1]); }, goal: s => near(Math.abs(det(s.At)), 6, .04), show: async (s, a) => { await a.to(s.A[0], 3, 1.4); a.to(s.A[2], .5, 1.4); await a.to(s.A[3], 2, 1.4); }, won: 'Every shape grew by 6. That’s the determinant.' },
    { say: 'Flatten the whole plane onto one line.', enter: s => { s.mode = 'flat'; s.set([2, .5, .5, 1.8]); }, goal: s => Math.abs(det(s.At)) < .01 && s.At.some(x => Math.abs(x) > .2), show: async (s, a) => { a.to(s.A[2], 1.6, 1.8); await a.to(s.A[3], .4, 1.8); }, won: 'Size 0. Like times 0, there’s no way back.' },
    { say: 'Three arrows move all of space. Give it a spin.', enter: s => { s.mode = 'space'; }, goal: s => s.spun > 260, show: async (s, a) => { await a.path(t => { s.vx = 2.4; s.vy = 1.2 * Math.cos(t * 5); s.spun += 6; }, 3); s.spun = 999; }, won: 'Every video game does this 60 times a second.' },
  ],
};

// ---------- stop 16
const E = [1.2, .4, .8, 1.6];                                    // stretches: 2 along (1,1), 0.8 along (−2,1)
export function rank(n, links, it = 200, damp = .85) { let r = Array(n).fill(1 / n); for (let k = 0; k < it; k++) { const q = Array(n).fill((1 - damp) / n); for (let i = 0; i < n; i++) { const o = links.filter(l => l[0] === i); if (o.length) for (const l of o) q[l[1]] += damp * r[i] / o.length; else for (let j = 0; j < n; j++) q[j] += damp * r[i] / n; } r = q; } return r; }
export function loadDigits() { const [b, y] = digits.split('|'), s = atob(b), n = y.length, X = new Float32Array(n * 64); for (let i = 0; i < n * 32; i++) { const c = s.charCodeAt(i); X[i * 2] = (c >> 4) / 15; X[i * 2 + 1] = (c & 15) / 15; } return { X, y: Uint8Array.from(y, Number), n }; }
export function pca({ X, n }) {                                   // the same "do it again and again" trick, in 64 dimensions
  const m = new Float64Array(64); for (let i = 0; i < n; i++) for (let k = 0; k < 64; k++) m[k] += X[i * 64 + k] / n; const V = [], L = [];
  const cov = new Float64Array(4096); for (let i = 0; i < n; i++) for (let a = 0; a < 64; a++) { const u = X[i * 64 + a] - m[a]; if (u) for (let b = 0; b < 64; b++) cov[a * 64 + b] += u * (X[i * 64 + b] - m[b]) / n; }
  for (let c = 0; c < 2; c++) { let v = Float64Array.from({ length: 64 }, (_, i) => Math.sin(i * 7 + c + 1)), l = 0; for (let k = 0; k < 300; k++) { const w = new Float64Array(64); for (let a = 0; a < 64; a++) for (let b = 0; b < 64; b++) w[a] += cov[a * 64 + b] * v[b]; for (const u of V) { let d = 0; for (let a = 0; a < 64; a++) d += w[a] * u[a]; for (let a = 0; a < 64; a++) w[a] -= d * u[a]; } l = Math.hypot(...w); v = w.map(x => x / l); } V.push(v); L.push(l); }
  let tot = 0; for (let a = 0; a < 64; a++) tot += cov[a * 65]; return { m, V, L, tot };
}
const PAGES = [['You', 0, -.15], ['News', -1, .75], ['Cats', .95, .8], ['Shop', 1.25, -.2], ['Wiki', 0, .95], ['Blog', -1.3, -.15], ['Songs', .65, -.9], ['Maps', -.65, -.9]];
class Eig extends Scene {
  constructor(st) {
    super(st); this.mode = 'find'; this.a = this.sp(1.25, 200, 17); this.found = new Set(); this.n = 0; this.p = this.sp(0, 90, 14); this.links = [[1, 4], [2, 4], [3, 4], [5, 4], [4, 2], [4, 1], [6, 2], [7, 1], [5, 1], [0, 7], [0, 6], [2, 6], [1, 7], [3, 2]]; this.rk = rank(8, this.links); this.rs = this.rk.map(v => this.sp(v, 120, 12)); const r = rng(9); this.surf = Array.from({ length: 70 }, () => ({ at: Math.floor(r() * 8), to: Math.floor(r() * 8), t: r() })); this.r = r; this.mix = this.sp(0, 40, 13); this.added = 0;
    this.knob({ r: 16, color: INK, show: () => this.mode === 'find', at: () => this.v.X(C.polar(1, this.a.v)), drag: (X, Y) => { const z = this.v.U(X, Y); let d = C.arg(z) - this.a.t; d -= Math.round(d / TAU) * TAU; this.a.to(this.a.t + d); }, drop: () => { for (const k of [Math.PI / 4, Math.atan2(1, -2)]) for (const q of [-4, -3, -2, -1, 0, 1, 2, 3, 4]) if (Math.abs(this.a.t - k - q * Math.PI) < .1) this.a.to(k + q * Math.PI); } });
  }
  get v() { const b = this.b; return this.mode === 'web' ? this.view(b.w > b.h ? 2.5 : 3.1, 0, .02) : this.view(b.w > b.h ? 4.6 : 5.2); }
  again() { this.n++; this.p.to(this.n); }
  node(p) { let k = -1, m = 1e9; PAGES.forEach((q, i) => { const P = this.v.X([q[1] * this.wx, q[2]]), d = Math.hypot(P[0] - p.x, P[1] - p.y); if (d < 58 && d < m) { m = d; k = i; } }); return k; }
  get wx() { return this.b.w > this.b.h ? 1.5 : 1; }
  down(p) { if (this.mode === 'web') { this.from = this.node(p); this.pen = p; if (this.from < 0) return false; return; } if (this.mode === 'digits') { this.probe = p; return; } return false; }
  move(p) { this.pen = p; this.probe = p; }
  up(p) { if (this.mode !== 'web' || this.from < 0) return; const t = this.node(p); if (t >= 0 && t !== this.from) { const i = this.links.findIndex(l => l[0] === this.from && l[1] === t); if (i >= 0) this.links.splice(i, 1); else { this.links.push([this.from, t]); this.added++; } this.rerank(); } this.from = -1; }
  rerank() { this.rk = rank(8, this.links); this.rk.forEach((v, i) => this.rs[i].to(v)); }
  tick(dt) {
    if (this.mode === 'find' && this.a.still) { const c = Math.sin(this.a.v - Math.PI / 4), d = Math.sin(this.a.v - Math.atan2(1, -2)); if (Math.abs(c) < .02) this.found.add('2'); if (Math.abs(d) < .02) this.found.add('0.8'); }
    if (this.mode === 'web') for (const s of this.surf) { s.t += dt * 1.1; if (s.t >= 1) { s.t = 0; s.at = s.to; const o = this.links.filter(l => l[0] === s.at); s.to = o.length && this.r() < .85 ? o[Math.floor(this.r() * o.length)][1] : Math.floor(this.r() * 8); } }
    if (this.mode === 'digits' && !this.D) { this.D = loadDigits(); this.pc = pca(this.D); const { X, n } = this.D, { m, V } = this.pc; this.pt = []; for (let i = 0; i < n; i++) { let x = 0, y = 0; for (let k = 0; k < 64; k++) { const u = X[i * 64 + k] - m[k]; x += u * V[0][k]; y += u * V[1][k]; } this.pt.push([(X[i * 64 + 20] - m[20]) * 3.4 + (X[i * 64 + 21] - m[21]) * .8, (X[i * 64 + 43] - m[43]) * 3.4 + (X[i * 64 + 34] - m[34]) * .8, x * 1.35, y * 1.35]); } }
  }
  draw(g, b) {
    const v = this.v, sm = b.w < 600;
    if (this.mode === 'find') {
      line(g, [[-9, v.cy], [this.st.w + 9, v.cy]], FAINT, 2); disc(g, v.cx, v.cy, v.s, null, SOFT, 2); const el = []; for (let i = 0; i <= 90; i++) el.push(v.X(on(E, C.polar(1, i / 90 * TAU)))); line(g, el, SOFT, 2, true, [5, 7]);
      for (const f of this.found) { const d = f === '2' ? [1, 1] : [-2, 1], L = C.abs(d); line(g, [v.X([-5 * d[0] / L, -5 * d[1] / L]), v.X([5 * d[0] / L, 5 * d[1] / L])], TURN, 4); const q = v.X([1.55 * Number(f) * d[0] / L + .16, 1.55 * Number(f) * d[1] / L + (f === '2' ? -.24 : .26)]); text(g, '×' + f, ...q, { size: sm ? 26 : 38, color: STRETCH, halo: PAPER }); }
      const p = C.polar(1, this.a.v), q = on(E, p), hit = Math.abs(p[0] * q[1] - p[1] * q[0]) < .03; arrow(g, v.cx, v.cy, ...v.X(q), hit ? TURN : STRETCH, hit ? 10 : 7); arrow(g, v.cx, v.cy, ...v.X(p), INK, 5); if (!hit) { const a = [], a0 = C.arg(p); let d = C.arg(q) - a0; d -= Math.round(d / TAU) * TAU; for (let i = 0; i <= 20; i++) a.push(v.X(C.polar(.55, a0 + d * i / 20))); line(g, a, TURN, 4); } text(g, 'before', ...v.X(C.mul(p, [.6, .16])), { size: sm ? 18 : 24, halo: PAPER }); const Q = v.X(C.mul(q, [1 + .3 / C.abs(q), 0])); text(g, 'after', ...Q, { size: sm ? 18 : 24, color: hit ? TURN : STRETCH, halo: PAPER });
    }
    if (this.mode === 'again') { const k = Math.floor(this.p.v), f = this.p.v - k, go = z => { let w = z; for (let i = 0; i < Math.max(0, k); i++) { w = on(E, w); w = C.mul(w, [1 / C.abs(w), 0]); } const u = on(E, w), q = C.mul(u, [1 / C.abs(u), 0]); w = [lerp(w[0], q[0], f), lerp(w[1], q[1], f)]; return C.mul(w, [1.75 / C.abs(w), 0]); }; line(g, [v.X([-5, -5]), v.X([5, 5])], TURN, 3, false, [8, 8]); for (let i = 0; i < 40; i++) arrow(g, v.cx, v.cy, ...v.X(go(C.polar(1, (i + .5) / 40 * TAU))), i % 2 ? STRETCH : SLIDE, 3.5, 13); disc(g, v.cx, v.cy, 9, INK); }
    if (this.mode === 'web') {
      const P = PAGES.map(q => v.X([q[1] * this.wx, q[2]])), R = this.rs.map(r => Math.sqrt(Math.max(.004, r.v)) * v.s * .62), top = this.rk.indexOf(Math.max(...this.rk));
      for (const [i, j] of this.links) { const a = P[i], c = P[j], d = Math.hypot(c[0] - a[0], c[1] - a[1]), u = [(c[0] - a[0]) / d, (c[1] - a[1]) / d], o = [-u[1] * 7, u[0] * 7]; arrow(g, a[0] + u[0] * R[i] + o[0], a[1] + u[1] * R[i] + o[1], c[0] - u[0] * (R[j] + 5) + o[0], c[1] - u[1] * (R[j] + 5) + o[1], i === 0 || j === 0 ? INK : SOFT, 2.5, 13); }
      for (const s of this.surf) if (s.at !== s.to) { const a = P[s.at], c = P[s.to], t = s.t * s.t * (3 - 2 * s.t); disc(g, lerp(a[0], c[0], t), lerp(a[1], c[1], t), 4, SLIDE); }
      if (this.from >= 0 && this.pen) arrow(g, ...P[this.from], this.pen.x, this.pen.y, INK, 4);
      P.forEach((p, i) => { disc(g, p[0], p[1] + 4, R[i], 'rgba(0,0,0,.3)'); disc(g, ...p, R[i], i === 0 ? TURN : WHITE, INK, 3); text(g, PAGES[i][0], p[0], p[1] + (R[i] < 26 ? R[i] + 16 : 1), { size: sm ? 17 : 22, color: i === 0 && R[i] >= 26 ? WHITE : INK, halo: R[i] < 26 ? PAPER : null }); if (i === top) text(g, 'top', p[0], p[1] - R[i] - 15, { size: sm ? 18 : 24, halo: PAPER }); });
    }
    if (this.mode === 'digits' && this.pt) {
      const s = Math.min(b.w / 7.4, b.h / 6.6), t = this.mix.v, cx = b.x + b.w / 2, cy = b.y + b.h / 2; let best = -1, bd = 26; g.font = `${sm ? 13 : 17}px "Routed Gothic"`; g.textAlign = 'center'; g.textBaseline = 'middle'; const y = this.D.y;
      for (let i = 0; i < this.D.n; i += sm ? 2 : 1) { const p = this.pt[i], X = cx + lerp(p[0], p[2], t) * s, Y = cy - lerp(p[1], p[3], t) * s; g.fillStyle = hue(y[i] / 10 * TAU, .5, .19); g.fillText(y[i], X, Y); if (this.probe) { const d = Math.hypot(X - this.probe.x, Y - this.probe.y); if (d < bd) { bd = d; best = i; } } }
      if (best >= 0) { const S = sm ? 9 : 12, x = clamp(this.probe.x + 20, b.x, b.x + b.w - S * 8 - 8), yy = clamp(this.probe.y - S * 9, b.y, b.y + b.h); g.fillStyle = WHITE; g.fillRect(x - 4, yy - 4, S * 8 + 8, S * 8 + 8); g.strokeStyle = INK; g.lineWidth = 2.5; g.strokeRect(x - 4, yy - 4, S * 8 + 8, S * 8 + 8); for (let k = 0; k < 64; k++) { g.fillStyle = `rgba(0,0,0,${this.D.X[best * 64 + k]})`; g.fillRect(x + k % 8 * S, yy + (k >> 3) * S, S, S); } }
    }
  }
}
export const eigen = {
  id: 'eigen', name: 'What holds still', reads: 'this arrow only gets stretched',
  know: ['Every such move has special arrows it can’t turn. They’re called eigenvectors.', 'Repeat a move enough and everything swings to its strongest one.', 'Google began as one giant eigenvector: the ranking that holds still.'],
  from: ['PageRank', 'https://en.wikipedia.org/wiki/PageRank'],
  make: st => new Eig(st),
  steps: [
    { say: 'A move turns black into red. Find both arrows it can’t turn.', said: s => s.found.size ? `Found ${s.found.size} of 2.` : '', goal: s => s.found.size === 2, show: async (s, a) => { await a.to(s.a, Math.PI / 4, 1.6); await a.wait(.8); await a.to(s.a, Math.atan2(1, -2), 2); await a.wait(.6); }, won: 'These only stretch. They’re the bones of the move.' },
    { say: 'Do the move again and again.', enter: s => { s.mode = 'again'; s.n = 0; s.p.set(0); s.tray([{ btn: 'Again', fn: () => s.again() }]); }, goal: s => s.n >= 5 && s.p.still, show: async (s, a) => { while (s.n < 6) await a.press(0, .7); }, won: 'Everything swings to the strongest bone.' },
    { say: 'Web surfers follow links at random. Drag links until You are top.', enter: s => { s.mode = 'web'; s.from = -1; }, goal: s => s.rk[0] === Math.max(...s.rk) && s.added > 0, show: async (s, a) => { for (const i of [4, 2, 1, 7, 6]) { if (s.rk[0] === Math.max(...s.rk)) break; if (!s.links.some(l => l[0] === i && l[1] === 0)) { s.links.push([i, 0]); s.added++; s.rerank(); } await a.wait(1); } }, won: 'A ranking that holds still. That’s how Google began.' },
    { say: '1,797 handwritten digits, 64 numbers each. Turn to a better view.', enter: s => { s.mode = 'digits'; s.mix.set(0); s.tray([{ range: 'Turn', min: 0, max: 1, get: () => s.mix.t, set: v => s.mix.to(v) }]); }, said: s => s.mix.t > .9 ? 'Touch any of them.' : '', goal: s => s.mix.t > .97 && s.mix.still, show: (s, a) => a.range(0, 1, 3), won: 'Nobody told it which digit is which. The bones did that.' },
  ],
};
