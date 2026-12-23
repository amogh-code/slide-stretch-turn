// Stop 21: curved space, felt from the inside.
import { Scene } from '../stage.js';
import { clamp, fmt, near, lerp, TAU } from '../lib.js';
import { INK, PAPER, PALE, WHITE, SLIDE, STRETCH, TURN, SOFT, FAINT, line, fill, disc, text, arrow, runs } from '../draw.js';
const D = 180 / Math.PI;
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
export const tangent = (a, b) => unit(add(b, a, -dot(a, b)));                                     // leaving a, heading for b
export const corner = (a, b, c) => Math.acos(clamp(dot(tangent(a, b), tangent(a, c)), -1, 1)) * D;
export const slerp = (a, b, t) => { const w = Math.acos(clamp(dot(a, b), -1, 1)); if (w < 1e-6) return a; const s = Math.sin(w); return a.map((v, i) => (Math.sin((1 - t) * w) * v + Math.sin(t * w) * b[i]) / s); };
export const carry = (v, p, q) => { const n = cross(p, q), s = Math.hypot(...n), c = dot(p, q); if (s < 1e-9) return v; const k = n.map(x => x / s), kv = cross(k, v), kd = dot(k, v); return v.map((x, i) => x * c + kv[i] * s + k[i] * kd * (1 - c)); };   // roll the arrow along, never turning it
// Light near a black hole of radius 1: u'' + u = 1.5 u², with u = 1/r.
export function light(b, far = 60) {
  let u = 1 / far, v = Math.sqrt(1 / b / b - u * u + u * u * u), a = Math.PI - Math.asin(Math.min(1, b / far)), h = .004; const o = []; const f = u => 1.5 * u * u - u;
  for (let i = 0; i < 12000; i++) { if (i % 4 === 0) o.push([Math.cos(a) / u, Math.sin(a) / u]); const k1 = v, l1 = f(u), k2 = v + h / 2 * l1, l2 = f(u + h / 2 * k1), k3 = v + h / 2 * l2, l3 = f(u + h / 2 * k2), k4 = v + h * l3, l4 = f(u + h * k3); const was = u; u += h / 6 * (k1 + 2 * k2 + 2 * k3 + k4); v += h / 6 * (l1 + 2 * l2 + 2 * l3 + l4); a -= h; if (u >= 1) return { path: o, fell: true, bend: Infinity }; if (u <= 1 / far) { a += h * (1 / far - u) / (was - u); break; } }
  return { path: o, fell: false, bend: Math.asin(b / far) - a };
}
// ---------- solids
const g = (1 + Math.sqrt(5)) / 2, S = [-1, 1];
function hull(V) { const F = []; const seen = new Set(); for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) for (let k = j + 1; k < V.length; k++) { let n = cross(sub(V[j], V[i]), sub(V[k], V[i])); if (Math.hypot(...n) < 1e-6) continue; n = unit(n); let d = dot(n, V[i]); const s = V.map(v => dot(n, v) - d); if (s.some(x => x > 1e-6) && s.some(x => x < -1e-6)) continue; if (s.some(x => x > 1e-6)) n = n.map(x => -x); const on = V.map((v, q) => q).filter(q => Math.abs(s[q]) < 1e-6), key = on.join(); if (seen.has(key)) continue; seen.add(key); const c = on.reduce((t, q) => add(t, V[q]), [0, 0, 0]).map(x => x / on.length), e = unit(sub(V[on[0]], c)), w = cross(n, e); on.sort((p, q) => Math.atan2(dot(sub(V[p], c), w), dot(sub(V[p], c), e)) - Math.atan2(dot(sub(V[q], c), w), dot(sub(V[q], c), e))); F.push(on); } return { V, F }; }
const fit = V => { const m = Math.max(...V.map(v => Math.hypot(...v))); return V.map(v => v.map(x => x / m)); };
function frame() { const V = [], F = []; for (const z of [.34, -.34]) for (const r of [1, .45]) for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) V.push([x * r * .74, y * r * .74, z]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; F.push([i, j, 4 + j, 4 + i], [8 + j, 8 + i, 12 + i, 12 + j], [j, i, 8 + i, 8 + j], [4 + i, 4 + j, 12 + j, 12 + i]); } return { V, F, hole: true }; }
export const SOLIDS = [
  ['Pyramid', hull(fit([[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]))], ['Cube', hull(fit(S.flatMap(x => S.flatMap(y => S.map(z => [x, y, z])))))], ['Diamond', hull([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]])],
  ['20 sides', hull(fit(S.flatMap(a => S.flatMap(b => [[0, a, b * g], [a, b * g, 0], [b * g, 0, a]]))))], ['Doughnut', frame()],
];
export function gaps({ V, F }) { const o = V.map(() => 360); for (const f of F) f.forEach((p, i) => { const a = sub(V[f[(i + 1) % f.length]], V[p]), b = sub(V[f[(i + f.length - 1) % f.length]], V[p]); o[p] -= Math.acos(clamp(dot(unit(a), unit(b)), -1, 1)) * D; }); return o; }

// Look at the ball along (1,1,1), so three square corners sit in view.
const Zv = unit([1, 1, 1]), Xv = unit([-1, 1, 0]), Yv = cross(Zv, Xv);
class Curved extends Scene {
  constructor(st) {
    super(st); this.mode = 'tri'; const w = (x, y) => { const z = Math.sqrt(1 - x * x - y * y); return add(add(Xv.map(v => v * x), Yv, y), Zv, z); }; this.w = w; this.V = [w(-.3, -.22), w(.34, -.18), w(.02, .34)]; this.go = this.sp(0, 130, 18); this.k = 1; this.spin = .5; this.tilt = .45; this.vs = .5; this.seen = new Set(); this.y = this.sp(6, 200, 18);
    [SLIDE, STRETCH, TURN].forEach((color, i) => this.knob({ r: 15, color, show: () => this.mode === 'tri', at: () => this.p3(this.V[i]), drag: (X, Y) => { this.V[i] = this.pick(X, Y); }, drop: () => this.settle(i) }));
    this.knob({ r: 16, color: STRETCH, show: () => this.mode === 'walk', at: () => this.p3(this.on(this.go.v)), drag: (X, Y) => { let b = this.go.t, m = 1e9; for (let t = Math.max(0, this.go.t - .22); t <= Math.min(3, this.go.t + .22); t += .01) { const q = this.p3(this.on(t)), d = Math.hypot(q[0] - X, q[1] - Y); if (d < m) { m = d; b = t; } } this.go.to(b); }, drop: () => { if (this.go.t > 2.9) this.go.to(3); } });
    this.knob({ r: 16, color: INK, show: () => this.mode === 'hole', at: () => [this.b.x + 24, this.O[1] - this.y.v * this.u], drag: (X, Y) => { this.y.to(clamp((this.O[1] - Y) / this.u, 0, this.b.w > this.b.h ? 6 : 7)); }, drop: () => { if (this.y.t > 2.5 && this.y.t < 2.84) this.y.to(2.668); } });
  }
  get O() { const b = this.b; return [b.x + b.w * (this.mode === 'hole' ? .55 : .5), b.y + b.h * .5]; } get R() { return Math.min(this.b.w, this.b.h) * .47; } get u() { return Math.min(this.b.h / 13, this.b.w / 12); }
  p3(p) { const [x, y] = this.O; return [x + dot(p, Xv) * this.R, y - dot(p, Yv) * this.R]; }
  pick(X, Y) { const [x, y] = this.O; let a = (X - x) / this.R, b = (y - Y) / this.R, r = Math.hypot(a, b); if (r > .93) { a *= .93 / r; b *= .93 / r; } return this.w(a, b); }
  settle(i) { const [p, q] = [1, 2].map(k => this.V[(i + k) % 3]), v = this.V[i]; const sq = Math.abs(dot(p, q)) < .001, n = unit(cross(p, q)), m = dot(n, v) < 0 ? n.map(x => -x) : n; if (sq && dot(m, v) > .96) this.V[i] = m; else for (const o of [p, q]) if (Math.abs(dot(o, this.V[i])) < .14) this.V[i] = unit(add(this.V[i], o, -dot(o, this.V[i]))); if (Math.abs(dot(this.V[i], p)) > .001 && Math.abs(dot(this.V[i], q)) < .001 || 1) this.fix(i); }
  fix(i) { const [p, q] = [1, 2].map(k => this.V[(i + k) % 3]); if (Math.abs(dot(this.V[i], p)) < .16 && Math.abs(dot(this.V[i], q)) < .16 && Math.abs(dot(p, q)) < .16) { const j = (i + 1) % 3, k = (i + 2) % 3; this.V[j] = tangentTo(this.V[i], this.V[j]); const n = unit(cross(this.V[i], this.V[j])); this.V[k] = dot(n, this.V[k]) < 0 ? n.map(x => -x) : n; } }
  get A() { const V = this.V; return [0, 1, 2].map(i => corner(V[i], V[(i + 1) % 3], V[(i + 2) % 3])); }
  on(t) { const E = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], i = Math.min(2, Math.floor(t)); return slerp(E[i], E[(i + 1) % 3], t - i); }
  arrowAt(t) { let v = unit([0, 1, 1]), p = this.on(0); for (let s = .02; s < t + .0199; s += .02) { const q = this.on(Math.min(s, t)); v = carry(v, p, q); p = q; } return v; }
  down(p) { if (this.mode !== 'solid') return false; this.lp = p; } move(p) { this.vs = (p.x - this.lp.x) * .5; this.spin += (p.x - this.lp.x) * .01; this.tilt = clamp(this.tilt + (p.y - this.lp.y) * .01, -1.2, 1.2); this.lp = p; }
  tick(dt) { this.spin += this.vs * dt; this.vs += (.45 - this.vs) * dt; if (this.mode === 'hole') { const y = Math.max(.02, this.y.v); if (y !== this.ly) { this.ly = y; this.ray = light(y); } } }
  ball(g) { const [x, y] = this.O, R = this.R; disc(g, x, y + 6, R, 'rgba(0,0,0,.28)'); disc(g, x, y, R, WHITE, INK, 3.5); const arc = f => { let P = []; for (let i = 0; i <= 90; i++) { const p = f(i / 90 * TAU); if (dot(p, Zv) > 0) P.push(this.p3(p)); else { if (P.length > 1) line(g, P, FAINT, 1.6); P = []; } } if (P.length > 1) line(g, P, FAINT, 1.6); }; for (let k = 0; k < 6; k++) { const c = Math.cos(k / 6 * Math.PI), s = Math.sin(k / 6 * Math.PI); arc(t => [Math.sin(t) * c, Math.sin(t) * s, Math.cos(t)]); } for (const z of [-60, -30, 0, 30, 60]) arc(t => [Math.cos(t) * Math.cos(z / D), Math.sin(t) * Math.cos(z / D), Math.sin(z / D)]); }
  edge(a, b) { return Array.from({ length: 31 }, (_, i) => this.p3(slerp(a, b, i / 30))); }
  draw(g, b) {
    const sm = b.w < 600, [x, y] = this.O, R = this.R;
    if (this.mode === 'tri') {
      this.ball(g); const V = this.V, P = [0, 1, 2].flatMap(i => this.edge(V[i], V[(i + 1) % 3])); fill(g, P, 'rgba(0,115,77,.2)'); line(g, P, TURN, 6, true); const A = this.A;
      A.forEach((a, i) => { const p = V[i], t = tangent(p, V[(i + 1) % 3]), q = tangent(p, V[(i + 2) % 3]), sq = near(a, 90, .8), k = .13, c = [p]; if (sq) c.push(unit(add(p, t, k)), unit(add(add(p, t, k), q, k)), unit(add(p, q, k))); else for (let s = 0; s <= 12; s++) c.push(unit(add(p, slerp(t, q, s / 12), k * 1.1))); line(g, c.slice(1).map(z => this.p3(z)), sq ? STRETCH : INK, 4); const m = unit(add(p, unit(add(t, q)), .3)); text(g, Math.round(a) + '°', ...this.p3(m), { size: sm ? 20 : 28, color: sq ? STRETCH : INK, halo: WHITE }); });
      const s = Math.round(A[0]) + Math.round(A[1]) + Math.round(A[2]); text(g, s + '°', sm ? b.x + 34 : b.x + b.w * .12, b.y + (sm ? 16 : b.h * .5), { size: sm ? 34 : 72, color: TURN });
    }
    if (this.mode === 'walk') {
      this.ball(g); for (let i = 0; i < 3; i++) line(g, this.edge(this.on(i), this.on(i + 1 - 1e-9)), SOFT, 3, false, [8, 8]); const t = this.go.v, P = []; for (let s = 0; s < t; s += .03) P.push(this.p3(this.on(s))); P.push(this.p3(this.on(t))); line(g, P, STRETCH, 5);
      const tip = (p, v, c, w) => { const q = Array.from({ length: 13 }, (_, i) => this.p3(p.map((z, k) => z * Math.cos(.4 * i / 12) + v[k] * Math.sin(.4 * i / 12)))); line(g, q.slice(0, 11), c, w); arrow(g, ...q[8], ...q[12], c, w, w * 3.4); }; for (let s = .25; s < t; s += .25) tip(this.on(s), this.arrowAt(s), 'rgba(0,0,0,.3)', 3); tip(this.on(0), this.arrowAt(0), INK, 5); if (t > .01) tip(this.on(t), this.arrowAt(t), TURN, 8);
    }
    if (this.mode === 'solid') {
      const s = SOLIDS[this.k], [, { V, F }] = s, G = gaps(s[1]), cs = Math.cos(this.spin), sn = Math.sin(this.spin), ct = Math.cos(this.tilt), stt = Math.sin(this.tilt), T = p => { const a = p[0] * cs + p[2] * sn, c = -p[0] * sn + p[2] * cs; return [a, p[1] * ct - c * stt, p[1] * stt + c * ct]; }, Q = V.map(T), cy = y - b.h * .1, r = R * .82, pr = p => { const k = 4.5 / (4.5 - p[2]); return [x + p[0] * r * k, cy - p[1] * r * k]; };
      const fs = F.map(f => { const n = unit(cross(sub(Q[f[1]], Q[f[0]]), sub(Q[f[2]], Q[f[0]]))); return [f.reduce((q, i) => q + Q[i][2], 0) / f.length, f, n]; }).filter(([, f, n]) => dot(n, sub([0, 0, 4.5], Q[f[0]])) > 0).sort((a, c) => a[0] - c[0]);
      const vis = new Set(); for (const [, f, n] of fs) { const c = Math.round(255 * clamp(.5 + .5 * (n[0] * -.4 + n[1] * .6 + n[2] * .65), .3, 1)), P = f.map(i => pr(Q[i])); fill(g, P, `rgb(${c},${c},${c})`); line(g, P, INK, 3, true); f.forEach(i => vis.add(i)); }
      for (const i of vis) if (!s[1].hole || Q[i][2] > -.1) { const p = pr(Q[i]); disc(g, ...p, sm ? 8 : 11, G[i] > 0 ? STRETCH : SLIDE, INK, 2.5); }
      const q = {}; G.forEach(v => { const k = Math.round(v); q[k] = (q[k] || 0) + 1; }); const parts = []; Object.keys(q).sort((a, c) => c - a).forEach((k, i) => { if (i) parts.push([' + ', INK]); parts.push([`${q[k]} × `, INK], [`${fmt(+k)}°`, k > 0 ? STRETCH : SLIDE]); }); const tot = Math.round(G.reduce((a, c) => a + c, 0)); parts.push([` = ${tot}°`, TURN]); runs(g, parts, b.x + b.w / 2, b.y + b.h - (sm ? 26 : 34), sm ? 32 : 52, undefined, b.w - 8);
    }
    if (this.mode === 'hole') {
      const u = this.u, P = p => [x + p[0] * u, y - p[1] * u]; for (let k = -6; k <= 6; k++) if (k) { const q = this.ghost ||= {}; const r = q[k] ||= light(Math.abs(k) * 1.05); line(g, r.path.map(([a, c]) => P([a, k > 0 ? c : -c])), 'rgba(0,0,0,.17)', 2); }
      disc(g, x, y, u * 1.5, null, SOFT, 2); disc(g, x, y, u, INK); if (this.ray) { line(g, this.ray.path.map(P), WHITE, 9); line(g, this.ray.path.map(P), this.ray.fell ? INK : STRETCH, 5); }
      if (this.ray && !this.ray.fell) text(g, `bent ${Math.round(this.ray.bend * D)}°`, x, b.y + b.h - 12, { size: sm ? 24 : 36, color: STRETCH, halo: PAPER });
    }
  }
}
const tangentTo = (a, b) => unit(add(b, a, -dot(a, b)));
export default {
  id: 'curved', name: 'Bent space', reads: 'add up all the bending and you count the holes',
  know: ['On a ball, a triangle’s corners add to more than 180°.', 'You can measure how space bends without ever leaving it.', 'One father begged his son to give up on this maths. The son found curved space.'],
  from: ['János Bolyai and his father', 'https://mathshistory.st-andrews.ac.uk/Biographies/Bolyai_Farkas/'],
  make: st => new Curved(st),
  steps: [
    { say: 'Make a triangle with three square corners.', said: s => `${s.A.filter(a => near(a, 90, .8)).length} square.`, goal: s => s.A.every(a => near(a, 90, .8)), show: async (s, a) => { const V = s.V.map(v => [...v]), o = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], P = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [1, 0, 2], [2, 1, 0]], T = P.map(p => p.map(i => o[i])).sort((p, q) => q.reduce((t, v, i) => t + dot(v, V[i]), 0) - p.reduce((t, v, i) => t + dot(v, V[i]), 0))[0]; await a.path(t => { s.V = V.map((v, i) => slerp(v, T[i], t)); }, 2.2); }, won: '270°! Flat rules say 180. A ball isn’t flat.' },
    { say: 'Carry the arrow round. It never turns.', enter: s => { s.mode = 'walk'; s.go.set(0); }, goal: s => s.go.t > 2.99 && s.go.v > 2.95, show: async (s, a) => { await a.to(s.go, 3, 6); }, won: 'It never turned, yet it came home turned. That’s curved space.' },
    { say: 'How much is missing at each corner? Try every shape.', enter: s => { s.mode = 'solid'; s.k = 1; s.seen.clear(); s.seen.add(1); s.tray(SOLIDS.map(([n], i) => ({ btn: n, on: () => s.k === i, fn: () => { s.k = i; s.seen.add(i); s.vs = 5; } }))); }, goal: s => s.seen.size >= 5, show: async (s, a) => { for (const i of [0, 2, 3, 4]) await a.press(i, 1.3); }, won: 'Any ball: 720°, always. Any doughnut: 0.' },
    { say: 'A black hole. Aim the light so it comes back to you.', enter: s => { s.mode = 'hole'; s.y.set(5.6); }, said: s => s.ray?.fell ? 'Swallowed.' : s.ray?.bend * D > 100 ? 'So close.' : '', goal: s => s.ray && !s.ray.fell && s.ray.bend * D > 160 && s.ray.bend * D < 215, show: async (s, a) => { await a.to(s.y, 2.668, 4); await a.wait(.6); }, won: 'The light went straight. Space is what’s bent.' },
  ],
};
