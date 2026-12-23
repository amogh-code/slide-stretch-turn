// Real RSA on big whole numbers. Small keys: fine for a demonstration, far too small for real secrets.
export const powmod = (b, e, n) => { let r = 1n; b %= n; while (e > 0n) { if (e & 1n) r = r * b % n; b = b * b % n; e >>= 1n; } return r; };
export function inverse(a, m) { let [x, y, u, v] = [a % m, m, 1n, 0n]; while (x) { const q = y / x; [x, y] = [y - q * x, x]; [u, v] = [v - q * u, u]; } return (v % m + m) % m; }
export function isPrime(n) {
  for (const p of [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n]) { if (n === p) return true; if (n % p === 0n) return false; }
  if (n < 2n) return false; let d = n - 1n, s = 0; while (!(d & 1n)) { d >>= 1n; s++; }
  next: for (const a of [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n]) { let x = powmod(a, d, n); if (x === 1n || x === n - 1n) continue; for (let i = 1; i < s; i++) { x = x * x % n; if (x === n - 1n) continue next; } return false; }
  return true;
}
const random = bits => { const a = crypto.getRandomValues(new Uint8Array(bits / 8)); a[0] |= 192; a[a.length - 1] |= 1; return a.reduce((n, b) => n << 8n | BigInt(b), 0n); };
export function prime(bits = 128) { for (;;) { const p = random(bits); if (p % 65537n !== 1n && isPrime(p)) return p; } }
export function keys(bits = 128) { const p = prime(bits); let q = prime(bits); while (q === p) q = prime(bits); return { p, q, n: p * q, e: 65537n, d: inverse(65537n, (p - 1n) * (q - 1n)) }; }
export const pack = s => new TextEncoder().encode(s).reduce((n, b) => n << 8n | BigInt(b), 2n);     // a leading 2 keeps empty and zero bytes
export function unpack(n) { const o = []; while (n > 255n) { o.unshift(Number(n & 255n)); n >>= 8n; } return new TextDecoder().decode(Uint8Array.from(o)); }
