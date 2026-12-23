// Small maths and motion helpers shared by every stop.
export const TAU = Math.PI * 2;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;

// 3 -> "3", -2.5 -> "−2.5"
export function fmt(x, d = 2) {
  if (!isFinite(x)) return '∞';
  let s = (+x.toFixed(d)).toString();
  if (s === '-0') s = '0';
  return s.replace('-', '−');
}
export const big = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export function complex(z, d = 2) {
  const a = +z[0].toFixed(d), b = +z[1].toFixed(d);
  if (!b) return fmt(a, d);
  const im = (Math.abs(b) === 1 ? '' : fmt(Math.abs(b), d)) + 'i';
  if (!a) return (b < 0 ? '−' : '') + im;
  return fmt(a, d) + (b < 0 ? ' − ' : ' + ') + im;
}

export const C = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
  mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
  div: (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; },
  abs: a => Math.hypot(a[0], a[1]),
  arg: a => Math.atan2(a[1], a[0]),
  polar: (r, t) => [r * Math.cos(t), r * Math.sin(t)],
  exp: a => C.polar(Math.exp(a[0]), a[1]),
  pow: (a, p) => C.polar(Math.pow(C.abs(a), p), C.arg(a) * p),
  dist: (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
};

export let calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// A value on a spring. Set `to`, read `v`.
export class Spring {
  constructor(v = 0, k = 210, c = 17) { this.v = v; this.t = v; this.u = 0; this.k = k; this.c = c; }
  to(t) { this.t = t; return this; }
  set(v) { this.v = this.t = v; this.u = 0; return this; }
  tick(dt) {
    if (calm) { this.v = this.t; this.u = 0; return; }
    const n = Math.max(1, Math.ceil(dt / .006)), h = dt / n;
    for (let i = 0; i < n; i++) {
      this.u += (this.k * (this.t - this.v) - this.c * this.u) * h;
      this.v += this.u * h;
    }
  }
  get still() { return Math.abs(this.v - this.t) < 1e-3 && Math.abs(this.u) < 1e-2; }
}

export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

export const snap = (x, step, tol) => { const n = Math.round(x / step) * step; return Math.abs(x - n) <= tol ? n : x; };
export const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
