// A radix-2 Fourier transform, forwards or back, in place.
export function fft(re, im, inv) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let L = 2; L <= n; L <<= 1) { const a = (inv ? 2 : -2) * Math.PI / L, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += L) { let r = 1, s = 0; for (let k = 0; k < L / 2; k++) { const p = i + k, q = p + L / 2, x = re[q] * r - im[q] * s, y = re[q] * s + im[q] * r; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; const t = r * wr - s * wi; s = r * wi + s * wr; r = t; } } }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
// Two dimensions: every row, then every column. `parts` does the same and pauses every 16 lines.
export function fft2(re, im, N, inv) { for (const _ of fft2.parts(re, im, N, inv)); }
fft2.parts = function* (re, im, N, inv) {
  const a = new Float64Array(N), b = new Float64Array(N);
  for (let y = 0; y < N; y++) { a.set(re.subarray(y * N, y * N + N)); b.set(im.subarray(y * N, y * N + N)); fft(a, b, inv); re.set(a, y * N); im.set(b, y * N); if (y % 16 === 15) yield; }
  for (let x = 0; x < N; x++) { for (let y = 0; y < N; y++) { a[y] = re[y * N + x]; b[y] = im[y * N + x]; } fft(a, b, inv); for (let y = 0; y < N; y++) { re[y * N + x] = a[y]; im[y * N + x] = b[y]; } if (x % 16 === 15) yield; }
};
