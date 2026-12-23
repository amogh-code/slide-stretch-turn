// Arnold's idea, done with numbers: walk the roots round, and watch what a formula can and can't notice.
import { C, TAU } from './lib.js';
import { after, back, leftover } from './groups.js';
export const coefs = R => { let p = [[1, 0]]; for (const r of R) { const q = [...p.map(z => z), [0, 0]]; for (let i = 0; i < p.length; i++) q[i + 1] = C.sub(q[i + 1], C.mul(p[i], r)); p = q; } return p.slice(1); };
export const disc2 = R => { let d = [1, 0]; for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const e = C.sub(R[i], R[j]); d = C.mul(d, C.mul(e, e)); } return d; };
export const near2 = (z, n, last) => { const r = C.pow(z, 1 / n); let b = r, m = 1e18; for (let k = 0; k < n; k++) { const q = C.mul(r, C.polar(1, k * TAU / n)), d = C.dist(q, last || r); if (d < m) { m = d; b = q; } } return b; };
// A formula with roots inside roots: ⁿ√(this + ⁿ√(that + …)), built from the equation's own numbers.
const KIND = [2, 3, 2, 5];
export const radicals = (k, depth, last) => { const o = []; for (let i = 0; i < depth; i++) { let z = i ? C.add(C.mul(k[(i * 2) % 5], [1.3, .2]), C.mul(o[i - 1], [.9 + i * .1, 0])) : C.add(C.mul(k[4], [1, .1]), [.35, .15]); o.push(near2(z, KIND[i], last?.[i])); } return o; };
export const HOME = [90, 18, -54, -126, 162].map((a, i) => C.polar([1, 1.06, .94, 1.03, .97][i], a / 360 * TAU));
// Move three of the five round to each other's places, outside the rest. t from 0 to 1.
export function place(cyc, t) {                                    // cyc = [a, b, c]: whoever stands in a walks to b, b to c, c to a
  const ang = i => C.arg(HOME[i]), turn = (a, b) => { let d = ang(b) - ang(a); while (d <= 0) d += TAU; return d; }, plus = turn(cyc[0], cyc[1]) + turn(cyc[1], cyc[2]) + turn(cyc[2], cyc[0]) < TAU * 1.5, at = HOME.map(z => z), s = t * t * (3 - 2 * t);
  if (!plus) { const rev = place([cyc[0], cyc[2], cyc[1]], 1 - t), o = [...at]; for (let i = 0; i < 3; i++) o[cyc[i]] = rev[cyc[(i + 1) % 3]]; return o; }
  for (let i = 0; i < 3; i++) { const a = cyc[i], b = cyc[(i + 1) % 3], th = ang(a) + turn(a, b) * s, r = C.abs(HOME[a]) * (1 - s) + C.abs(HOME[b]) * s + .55 * Math.sin(Math.PI * s); at[a] = C.polar(r, th); } return at;
}
const cyc3 = (() => { const o = []; for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) for (let c = b + 1; c < 5; c++) o.push([a, b, c], [a, c, b]); return o; })();
export const perm = ([a, b, c]) => { const p = [0, 1, 2, 3, 4]; p[a] = b; p[b] = c; p[c] = a; return p; };
const key = p => p.join(''), split = {}; for (const x of cyc3) for (const y of cyc3) { const c = leftover(perm(x), perm(y)), h = cyc3.find(z => key(perm(z)) === key(c)); if (h) split[key(c)] ||= [x, y]; }
// Every three-way shuffle of five is itself a leftover of two others. That is the whole secret.
export function word(c, depth) { if (!depth) return [c]; const [x, y] = split[key(perm(c))], X = word(x, depth - 1), Y = word(y, depth - 1), inv = W => [...W].reverse().map(([a, b, d]) => [a, d, b]); return [...X, ...Y, ...inv(X), ...inv(Y)]; }
export class Walk {
  constructor(depth, formula = depth) { this.w = word([0, 1, 2], depth); this.f = formula; this.who = [0, 1, 2, 3, 4]; this.i = 0; this.t = 0; this.R = HOME.map(z => z); this.k0 = coefs(this.R); this.rad0 = this.rad = radicals(this.k0, formula); this.done = false; this.trail = this.rad.map(z => [z]); }
  step(h = 1 / 240) { if (this.done) return; this.t += h; const c = this.w[this.i], P = place(c, Math.min(1, this.t)); this.R = this.who.map(p => P[p]); if (this.t >= 1 - 1e-9) { const m = perm(c); this.who = this.who.map(p => m[p]); this.i++; this.t = 0; this.R = this.who.map(p => HOME[p]); if (this.i >= this.w.length) this.done = true; } this.k = coefs(this.R); this.rad = radicals(this.k, this.f, this.rad); }
}
