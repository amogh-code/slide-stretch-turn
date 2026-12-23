// Slide-and-square, repeated. Paints a picture coarse to fine, a few milliseconds per frame.
const STOPS = [[245, 231, 107], [255, 255, 255], [11, 59, 219], [6, 12, 70], [0, 115, 77], [245, 231, 107]];
const TABLE = new Uint32Array(1024);
for (let i = 0; i < 1024; i++) { const t = i / 1024 * (STOPS.length - 1), k = Math.floor(t), f = t - k, a = STOPS[k], b = STOPS[k + 1], m = j => Math.round(a[j] + (b[j] - a[j]) * f); TABLE[i] = 255 << 24 | m(2) << 16 | m(1) << 8 | m(0); }
export function escape(cx, cy, zx, zy, max) {            // smooth escape time, or -1 if it stays
  if (zx === 0 && zy === 0) { const q = (cx - .25) ** 2 + cy * cy; if (q * (q + cx - .25) <= .25 * cy * cy || (cx + 1) ** 2 + cy * cy <= .0625) return -1; }
  let x2 = zx * zx, y2 = zy * zy, n = 0, ox = zx, oy = zy, lim = 8;
  while (x2 + y2 <= 256 && n < max) { zy = 2 * zx * zy + cy; zx = x2 - y2 + cx; x2 = zx * zx; y2 = zy * zy; n++; if (zx === ox && zy === oy) return -1; if (n === lim) { ox = zx; oy = zy; lim *= 2; } }
  return n >= max ? -1 : n + 1 - Math.log2(Math.log2(x2 + y2) / 2);
}
export const shade = n => n < 0 ? 0xFF000000 : TABLE[Math.floor(1024 * ((.3 * Math.log(1 + Math.max(0, n - 1) * .5)) % 1))];
export class Picture {
  constructor() { this.cv = document.createElement('canvas'); this.g = this.cv.getContext('2d'); this.key = ''; this.done = true; }
  // v: {cx, cy, s} view in screen pixels; julia: null or [cx, cy]
  aim(w, h, v, julia, max) {
    const key = [w, h, v.cx, v.cy, v.s, julia, max].join(); if (key === this.key) return; this.key = key; w = Math.round(w); h = Math.round(h);
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; this.im = this.g.createImageData(w, h); this.px = new Uint32Array(this.im.data.buffer); }
    this.v = { cx: v.cx, cy: v.cy, s: v.s }; this.w = w; this.h = h; this.julia = julia; this.max = max; this.step = 16; this.y = 0; this.done = false; this.fresh = true;
  }
  work(ms = 11) {
    if (this.done) return; const t0 = performance.now(), { w, h, v, px, julia, max } = this;
    while (!this.done) {
      const k = this.step, half = k * 2, y = this.y;
      for (let x = 0; x < w; x += k) {
        if (k < 16 && x % half === 0 && y % half === 0) continue;
        const X = (x + .5 - v.cx) / v.s, Y = (v.cy - y - .5) / v.s, n = julia ? escape(julia[0], julia[1], X, Y, max) : escape(X, Y, 0, 0, max), c = shade(n);
        for (let j = y; j < Math.min(h, y + k); j++) for (let i = x, o = j * w; i < Math.min(w, x + k); i++) px[o + i] = c;
      }
      this.y += k; if (this.y >= h) { this.y = 0; if (k === 1) this.done = true; else this.step = k / 2; this.g.putImageData(this.im, 0, 0); this.wet = 0; this.shown = this.v; this.fresh = false; }
      if (performance.now() - t0 > ms) break;
    }
    if (!this.done && !this.fresh && (this.wet = (this.wet || 0) + 1) % 5 === 0) this.g.putImageData(this.im, 0, 0);
  }
  // draw the last finished picture, moved to sit under the current view
  draw(g, v) { const o = this.shown; if (!o) return; const k = v.s / o.s; g.imageSmoothingEnabled = k < 3; g.drawImage(this.cv, v.cx - o.cx * k, v.cy - o.cy * k, this.w * k, this.h * k); g.imageSmoothingEnabled = true; }
}
// How many spots does c settle between? 0 means it flew away, -1 means it never settled.
export function rhythm(cx, cy) {
  let x = 0, y = 0; for (let i = 0; i < 6000; i++) { const t = x * x - y * y + cx; y = 2 * x * y + cy; x = t; if (x * x + y * y > 16) return { flew: i + 1, n: 0 }; }
  const a = x, b = y; for (let n = 1; n <= 96; n++) { const t = x * x - y * y + cx; y = 2 * x * y + cy; x = t; if (Math.hypot(x - a, y - b) < 1e-5) return { n }; } return { n: -1 };
}
