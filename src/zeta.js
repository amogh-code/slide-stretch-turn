// Primes, and Riemann's function on its critical line.
export function sieve(n) { const c = new Uint8Array(n + 1); c[0] = c[1] = 1; for (let p = 2; p * p <= n; p++) if (!c[p]) for (let k = p * p; k <= n; k += p) c[k] = 1; return c; }
// Borwein's quick sum for ζ(½ + it). Good to many digits for the heights used here.
const n = 60, d = (() => { const o = []; let s = 0, t = 1 / n; for (let i = 0; i <= n; i++) { s += t; o.push(n * s); t *= 4 * (n + i) * (n - i) / ((2 * i + 1) * (2 * i + 2)); } return o; })();
export function zeta(t, re = .5) {
  let x = 0, y = 0; for (let k = 0; k < n; k++) { const c = (k % 2 ? -1 : 1) * (d[k] - d[n]) / Math.pow(k + 1, re), a = -t * Math.log(k + 1); x += c * Math.cos(a); y += c * Math.sin(a); }
  const m = Math.pow(2, 1 - re), a = -t * Math.LN2, qx = 1 - m * Math.cos(a), qy = -m * Math.sin(a), D = -d[n] * (qx * qx + qy * qy), E = -d[n]; x /= E; y /= E; const Q = qx * qx + qy * qy; return [(x * qx + y * qy) / Q, (y * qx - x * qy) / Q];
}
// Riemann's exact formula for the staircase that climbs by log p at every p, p², p³…
export const psi = (x, Z, m = Z.length) => { let s = x - Math.log(2 * Math.PI) - .5 * Math.log(1 - 1 / x / x); const q = Math.sqrt(x), l = Math.log(x); for (let i = 0; i < m; i++) { const g = Z[i]; s -= 2 * q * (.5 * Math.cos(g * l) + g * Math.sin(g * l)) / (.25 + g * g); } return s; };
export function stairs(x) { let s = 0; for (let k = 2; k <= x; k++) { let p = 2; while (k % p) p++; let q = k; while (q % p === 0) q /= p; if (q === 1) s += Math.log(p); } return s; }
export function Li(x) { let s = 1.045163780117493, n = 400, a = Math.log(2), b = Math.log(x), h = (b - a) / n; const f = u => Math.exp(u) / u; let t = f(a) + f(b); for (let i = 1; i < n; i++) t += f(a + i * h) * (i % 2 ? 4 : 2); return s + t * h / 3; }
