// Every engine checked against a value known from somewhere else.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import { registerHooks } from 'node:module';
registerHooks({ load(url, ctx, next) { if (url.endsWith('.txt')) return { format: 'module', shortCircuit: true, source: 'export default ' + JSON.stringify(readFileSync(new URL(url), 'utf8')) }; if (url.endsWith('.json')) return { format: 'module', shortCircuit: true, source: 'export default ' + readFileSync(new URL(url), 'utf8') }; if (url.endsWith('.png')) return { format: 'module', shortCircuit: true, source: 'export default ""' }; return next(url, ctx); } });
globalThis.window = globalThis; globalThis.innerWidth = 1440; globalThis.innerHeight = 900;
const S = n => import('../src/stops/' + n + '.js'), L = n => import('../src/' + n + '.js'), close = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
const { C, TAU } = await L('lib');

test('the lock is real RSA', async () => {
  const { keys, pack, unpack, powmod, isPrime } = await L('rsa');
  assert.equal(powmod(65n, 17n, 3233n), 2790n); assert.equal(powmod(2790n, 2753n, 3233n), 65n);                       // the worked example with p = 61, q = 53
  assert.ok(isPrime(2n ** 127n - 1n)); assert.ok(!isPrime(2n ** 67n - 1n)); assert.ok(!isPrime(561n)); assert.ok(!isPrime(3215031751n));
  for (const m of ['meet me at noon', '', 'नमस्ते', '🔒 ok']) { const k = keys(), c = powmod(pack(m), k.e, k.n); assert.notEqual(c, pack(m)); assert.equal(unpack(powmod(c, k.d, k.n)), m); }
});
test('primes: how many there are, and Riemann’s waves', async () => {
  const { sieve, zeta, psi, stairs, Li } = await L('zeta'), Z = (await import('../src/zeros.json')).default; const s = sieve(1e6), count = n => { let c = 0; for (let i = 2; i <= n; i++) if (!s[i]) c++; return c; };
  assert.deepEqual([100, 1e3, 1e4, 1e5, 1e6].map(count), [25, 168, 1229, 9592, 78498]); close(Li(1e6), 78627.549, .01);
  close(Z[0], 14.134725, 1e-6); close(Z[1], 21.02204, 1e-6); close(Z[2], 25.010858, 1e-6); for (const z of Z.slice(0, 5)) assert.ok(Math.hypot(...zeta(z)) < 1e-5); close(zeta(0)[0], -1.4603545088, 1e-8);
  for (const x of [6.5, 10.5, 15, 21.5, 28.5]) close(psi(x, Z), stairs(x), .35);
});
test('light by a black hole', async () => {
  const { light } = await S('curved'), D = 180 / Math.PI; close(light(300, 3e4).bend, 2 / 300, 2e-4);                 // Einstein's 4GM/c²b, far away
  assert.ok(light(2.59).fell); assert.ok(!light(2.61).fell); close(light(3).bend * D, 98.51369, .02); close(light(4).bend * D, 49.2016, .02);      // worked out separately with elliptic integrals; edge at 3√3/2 = 2.598
});
test('curved surfaces', async () => {
  const { corner, SOLIDS, gaps, carry, slerp, dot } = await S('curved'), X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1]; close(corner(X, Y, Z) + corner(Y, Z, X) + corner(Z, X, Y), 270, 1e-9);
  assert.deepEqual(SOLIDS.map(s => Math.round(gaps(s[1]).reduce((a, b) => a + b))), [720, 720, 720, 720, 0]); assert.equal(SOLIDS[3][1].F.length, 20);
  let v = Y, p = X; for (const [a, b] of [[X, Y], [Y, Z], [Z, X]]) for (let i = 1; i <= 50; i++) { const q = slerp(a, b, i / 50); v = carry(v, p, q); p = q; } close(dot(v, Y), 0, 1e-9); close(Math.hypot(...v), 1, 1e-9);
});
test('the electron keeps its size, speed and leak', async () => {
  const { Wave, colour, MEASURED } = await S('quantum'); const w = new Wave(26, 3, 2), a = w.mean(); w.step(1000); close(w.total(), 1, 1e-9); close(w.mean() - a, 20, .02);
  const slow = new Wave(26, 6, 1.2); for (let i = 0; i < 1024; i++) { const x = i * 100 / 1024; slow.V[i] = x >= 50 && x < 51.0001 ? 1.4 : 0; } slow.step(3300); let T = 0, W = 0; for (let k = .6; k < 1.65; k += .005) { const g = Math.exp(-2 * 36 * (k - 1.2) ** 2), q = Math.sqrt(2.8 - k * k); T += g / (1 + (1.4 ** 2 * Math.sinh(q * 1.0742) ** 2) / (4 * (k * k / 2) * (1.4 - k * k / 2))); W += g; } close(slow.total(51.1, 100), T / W, .02);
  for (const n in MEASURED) close(colour(+n), MEASURED[n], .06);
});
test('groups: 17 patterns that close up, and leftovers', async () => {
  const { GROUPS, compose, shuffles, leftovers } = await L('groups'); assert.equal(GROUPS.length, 17); const norm = m => m.slice(0, 4).map(v => v || 0) + '|' + m.slice(4).map(v => ((v % 1) + 1) % 1);
  for (const [n, , G] of GROUPS) { const s = new Set(G.map(norm)); assert.equal(s.size, G.length, n); for (const a of G) for (const b of G) assert.ok(s.has(norm(compose(a, b))), n); }
  assert.deepEqual(GROUPS.map(g => g[2].length), [1, 2, 2, 2, 4, 4, 4, 4, 8, 4, 8, 8, 3, 6, 6, 6, 12]);
  const chain = n => { const o = []; let G = shuffles(n); for (let i = 0; i < 4; i++) { o.push(G.length); G = leftovers(G); } return o; }; assert.deepEqual([2, 3, 4, 5].map(chain), [[2, 1, 1, 1], [6, 3, 1, 1], [24, 12, 4, 1], [120, 60, 60, 60]]);
});
test('Arnold: the formula comes home, the five answers don’t', async () => {
  const { Walk, coefs, HOME } = await L('roots'); const one = new Walk(0, 1); while (!one.done) one.step(1 / 400); one.k.forEach((z, i) => assert.ok(C.dist(z, one.k0[i]) < 1e-9)); 
  for (const d of [1, 2, 3, 4]) { const w = new Walk(d); assert.equal(w.w.length, 4 ** d); let jump = 0; while (!w.done) { const a = w.rad; w.step(); w.rad.forEach((z, i) => { jump = Math.max(jump, C.dist(z, a[i])); }); } w.rad.forEach((z, i) => assert.ok(C.dist(z, w.rad0[i]) < 1e-6, `depth ${d}, root ${i}`)); assert.equal(w.who.filter((v, i) => v !== i).length, 3); assert.ok(jump < .4, 'a root jumped ' + jump); }
  close(C.abs(coefs(HOME)[4]), HOME.reduce((a, z) => a * C.abs(z), 1), 1e-12);
});
test('bells and heat', async () => {
  const { sums, stats, gap, spread, cdf } = await S('heat'); close(sums([1, 1, 1, 1, 1, 1], 2)[5], 6 / 36); const { m, sd } = stats(sums([1, 1, 1, 1, 1, 1], 10)); close(m + 10, 35); close(sd, Math.sqrt(10 * 35 / 12)); assert.ok(gap(sums([3, 0, 0, 0, 0, 3], 40)) < .035); assert.ok(gap(sums([1, 0, 0, 0, 0, 0], 40)) > .9); close(cdf(1.96), .975, 1e-4);
  let u = Array(301).fill(0); u[150] = 1; const wide = v => Math.sqrt(v.reduce((s, x, i) => s + x * (i - 150) ** 2, 0)); for (let i = 0; i < 400; i++) u = spread(u); const a = wide(u); for (let i = 0; i < 1200; i++) u = spread(u); close(wide(u) / a, 2, .01);
});
test('Cantor’s number is on no row, and the path misses no fraction', async () => {
  const { ROWS, other, zig } = await S('infinity'); ROWS.forEach(([d], i) => assert.notEqual(+other(d[i]), +d[i])); assert.equal(new Set(zig(120).map(String)).size, 120); assert.ok(zig(120).some(z => z + '' === '7,7'));
});
test('matrices, eigenvectors, learning, hares', async () => {
  const { mul2, det, rank, loadDigits, pca } = await S('matrix'); const A = [1, 2, 3, 4], B = [0, 5, -1, 2]; close(det(mul2(A, B)), det(A) * det(B)); const r = rank(3, [[0, 1], [1, 2], [2, 0]]); r.forEach(v => close(v, 1 / 3, 1e-9)); const D = loadDigits(); assert.equal(D.n, 1797); const p = pca(D); close((p.L[0] + p.L[1]) / p.tot, .2851, .01);
  const { misfit, rk4, hunt, lorenz } = await S('future'); assert.ok(misfit(.55, .8) < .4); assert.ok(misfit(.8, 1.3) > .6); let y = [40, 9]; const H = ([x, z]) => .024 * x - .8 * Math.log(x) + .028 * z - .55 * Math.log(z), h0 = H(y); for (let i = 0; i < 4000; i++) y = rk4(hunt(.55, .8), y, .01); close(H(y), h0, 1e-6);
});
test('the zoom, the waves in a photo', async () => {
  const { fft } = await L('fft'); const n = 64, a = Array.from({ length: n }, (_, i) => Math.cos(5 * TAU * i / n)), b = Array(n).fill(0); const o = [...a]; fft(a, b); close(a[5], 32); fft(a, b, true); a.forEach((v, i) => close(v, o[i], 1e-12));
});
