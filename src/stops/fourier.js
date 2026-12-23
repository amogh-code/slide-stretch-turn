// Stop 13: everything is circles.
import { Scene } from '../stage.js';
import { C, clamp, fmt, near, lerp, TAU, big } from '../lib.js';
import { INK, PAPER, PALE, WHITE, SLIDE, STRETCH, TURN, FAINT, SOFT, line, fill, disc, text, arrow, runs } from '../draw.js';
import { fft, fft2 } from '../fft.js';
import earth from '../earth.png';

const N = 256, NOTES = [3, 5, 8];
export const ELE = [[-1.05, .1], [-1.2, .55], [-1.0, .95], [-.55, 1.12], [-.1, 1.05], [.2, .98], [.35, 1.18], [.7, 1.25], [1.0, 1.05], [1.1, .7], [1.16, .3], [1.3, .02], [1.5, .05], [1.46, .2], [1.32, .22], [1.28, .45], [1.22, .7], [1.0, .42], [.78, .4], [.7, .1], [.68, -.5], [.42, -.5], [.4, 0], [-.35, .02], [-.38, -.5], [-.66, -.5], [-.7, .05], [-.95, .15], [-1.0, -.2]].map(p => [p[0] - .1, p[1] - .35]);
function resample(p, n) { const L = [0]; const q = [...p, p[0]]; for (let i = 1; i < q.length; i++) L.push(L[i - 1] + C.dist(q[i], q[i - 1])); const T = L[L.length - 1], o = []; let k = 0; for (let i = 0; i < n; i++) { const t = T * i / n; while (L[k + 1] < t) k++; const u = (t - L[k]) / (L[k + 1] - L[k] || 1); o.push([lerp(q[k][0], q[k + 1][0], u), lerp(q[k][1], q[k + 1][1], u)]); } return o; }
export function circles(pts) { const q = resample(pts, N), re = Float64Array.from(q, p => p[0]), im = Float64Array.from(q, p => p[1]); fft(re, im); return Array.from(re, (r, k) => ({ f: k > N / 2 ? k - N : k, a: [r / N, im[k] / N] })).sort((a, b) => C.abs(b.a) - C.abs(a.a)); }
export const wound = f => { let s = [0, 0]; const n = 480; for (let i = 0; i < n; i++) { const t = i / n * 4; s = C.add(s, C.mul(C.polar(1, -TAU * f * t), [signal(t), 0])); } return [s[0] / n, s[1] / n]; };
const known = new Map(), leans = n => known.get(n) || known.set(n, C.abs(wound(n))).get(n);
const signal = t => .55 + .2 * (Math.cos(TAU * NOTES[0] * t) + .85 * Math.cos(TAU * NOTES[1] * t) + .7 * Math.cos(TAU * NOTES[2] * t));

const SIGNAL = Float64Array.from({ length: 1001 }, (_, i) => signal(i / 250));
class Four extends Scene {
  constructor(st) {
    super(st); this.mode = 'draw'; this.cs = null; this.ink = null; this.k = N; this.u = 0; this.trace = []; this.w = 1; this.ws = this.sp(1, 160, 18); this.spec = new Float32Array(241).fill(NaN); this.hit = new Set(); this.keep = 100;
    this.im = new Image(); this.im.onload = () => this.prep(); this.im.src = earth;
  }
  prep() { const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.drawImage(this.im, 0, 0, S, S); const d = g.getImageData(0, 0, S, S).data; this.re = new Float64Array(S * S); this.ii = new Float64Array(S * S); for (let i = 0; i < S * S; i++) this.re[i] = d[i * 4]; fft2(this.re, this.ii, S); this.mag = Float64Array.from(this.re, (r, i) => Math.hypot(r, this.ii[i])).sort().reverse(); this.pic = c; this.shot = null; }
  // The whole photo is rebuilt from its waves, a few rows each frame.
  *render() { const S = 256, keep = this.keep, n = Math.max(1, Math.round(S * S * keep / 100)), t = this.mag[Math.min(n, S * S - 1)], a = Float64Array.from(this.re), b = Float64Array.from(this.ii); for (let i = 0; i < S * S; i++) if (Math.hypot(a[i], b[i]) < t) a[i] = b[i] = 0; yield; yield* fft2.parts(a, b, S, true); const g = this.pic.getContext('2d'), d = g.createImageData(S, S); for (let i = 0; i < S * S; i++) { d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = clamp(a[i], 0, 255); d.data[i * 4 + 3] = 255; } g.putImageData(d, 0, 0); this.shot = keep; this.n = n; }
  get v() { const b = this.b; return this.view(b.w > b.h ? 2.7 : 3.3, 0, 0); }
  begin(p) { this.cs = circles(p); this.k = this.mode === 'draw' ? N : this.k; this.u = 0; this.trace = []; }
  down(p) { if (this.mode === 'draw') { this.ink = [this.v.U(p.x, p.y)]; this.cs = null; } else return false; }
  move(p) { const q = this.v.U(p.x, p.y), l = this.ink[this.ink.length - 1]; if (C.dist(q, l) > .012) this.ink.push(q); }
  up() { let L = 0; for (let i = 1; i < this.ink.length; i++) L += C.dist(this.ink[i], this.ink[i - 1]); if (L > 1) { this.begin(this.ink); this.own = true; } this.ink = null; }
  tick(dt) {
    if (this.cs && (this.mode === 'draw' || this.mode === 'few')) { const n = Math.max(1, Math.round(dt * 55)); for (let i = 0; i < n; i++) { this.u += 1 / N / 1.2; this.trace.push(this.tip()); } const max = Math.round(N * 1.2); if (this.trace.length > max) this.trace.splice(0, this.trace.length - max); if (this.u >= 1) this.once = true; }
    if (this.mode === 'wind') { const i = Math.round((this.ws.v - 1) * 24); for (let k = Math.min(i, this.li ?? i); k <= Math.max(i, this.li ?? i); k++) if (k >= 0 && k <= 240) this.spec[k] = C.abs(wound(1 + k / 24)); this.li = i; for (const n of NOTES) if (Math.abs(this.ws.v - n) < .06 && Math.abs(this.w - n) < .06) this.hit.add(n); }
    if (this.mode === 'photo' && this.re && (this.job || this.shot !== this.keep)) { this.job ||= this.render(); const t0 = performance.now(); do { if (this.job.next().done) { this.job = null; break; } } while (performance.now() - t0 < 3); }
  }
  tip(out) { let z = [0, 0]; const n = Math.min(this.k, this.cs.length); for (let i = 0; i < n; i++) { const { f, a } = this.cs[i], q = C.add(z, C.mul(a, C.polar(1, TAU * f * this.u))); out?.push([z, q]); z = q; } return z; }
  draw(g, b) {
    const v = this.v, sm = b.w < 600;
    if (this.mode === 'draw' || this.mode === 'few') {
      if (this.ink) line(g, this.ink.map(p => v.X(p)), INK, 5);
      if (!this.ink && !this.cs) { const p = ELE.map(p => v.X(p)); g.globalAlpha = .35; line(g, p, INK, 3, true, [6, 9]); g.globalAlpha = 1; }
      if (this.cs) { const o = []; this.tip(o); line(g, this.trace.map(p => v.X(p)), INK, 5.5); for (const [a, c] of o.slice(0, 60)) { const A = v.X(a), Q = v.X(c), r = Math.hypot(Q[0] - A[0], Q[1] - A[1]); if (r < .8) continue; disc(g, ...A, r, null, 'rgba(0,115,77,.45)', 1.6); line(g, [A, Q], TURN, Math.min(4, 1 + r / 22)); } const e = v.X(o[o.length - 1][1]); disc(g, ...e, 9, WHITE, INK, 2.6); }
    }
    if (this.mode === 'wind') {
      const w = b.w > b.h, R = Math.min(b.h * (w ? .4 : .25), b.w * (w ? .24 : .42)), x = w ? b.x + R + 20 : b.x + b.w / 2, y = w ? b.y + b.h * .5 : b.y + R + 78, f = this.ws.v;
      const sx = w ? x + R + 60 : b.x, sw = w ? b.x + b.w - sx : b.w, sy = w ? b.y + b.h * .2 : b.y + 34, sh = w ? b.h * .15 : 30, p = []; for (let i = 0; i <= 500; i++) p.push([sx + sw * i / 500, sy - (signal(i / 500 * 2) - .55) * sh * 1.7]); line(g, p, INK, 3);
      const q = []; for (let i = 0; i <= 1000; i++) { const t = i / 1000 * 4, z = C.polar(SIGNAL[i], -TAU * f * t); q.push([x + z[0] * R * .95, y - z[1] * R * .95]); } disc(g, x, y, R, WHITE, INK, 2.5); line(g, q, TURN, 1.6); const c = wound(f), m = [x + c[0] * R * 4.4, y - c[1] * R * 4.4]; arrow(g, x, y, m[0], m[1], STRETCH, 6); disc(g, x, y, 6, INK); disc(g, ...m, 11, STRETCH, INK, 2.5);
      const X = k => sx + 14 + (k - 1) / 10 * (sw - 28), y0 = w ? b.y + b.h * .92 : b.y + b.h - 34, H = w ? b.h * .42 : Math.max(60, y0 - (y + R) - 26); line(g, [[sx, y0], [sx + sw, y0]], INK, 2.5); for (let k = 1; k <= 11; k++) { line(g, [[X(k), y0], [X(k), y0 + 8]], INK, 2); text(g, k, X(k), y0 + 22, { size: sm ? 17 : 22 }); }
      let r = []; for (let i = 0; i <= 240; i++) if (this.spec[i] === this.spec[i]) r.push([X(1 + i / 24), y0 - this.spec[i] * 9.4 * H]); else { if (r.length > 1) line(g, r, STRETCH, 5); r = []; } if (r.length > 1) line(g, r, STRETCH, 5); line(g, [[X(f), y0 - H], [X(f), y0]], SOFT, 1.5, false, [4, 6]); for (const n of this.hit) disc(g, X(n), y0 - leans(n) * 9.4 * H, 10, INK);
    }
    if (this.mode === 'photo' && this.pic) {
      const S = Math.min(b.h - 54, b.w), x = b.x + (b.w - S) / 2, y = b.y; g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x, y + 6, S, S); g.imageSmoothingQuality = 'high'; g.drawImage(this.pic, x, y, S, S); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(x, y, S, S);
      runs(g, [[big(this.n || 65536), TURN], [' waves of 65,536']], b.x + b.w / 2, y + S + 32, sm ? 24 : 34);
    }
  }
}
export default {
  id: 'fourier', name: 'Find the circles', reads: 'wind the signal round, and see where it leans',
  know: ['Any shape or sound is a pile of circles turning at different speeds.', 'Throw away most of a photo’s waves and you still recognise it.', 'Fourier announced this in 1807. The great Lagrange never believed him.'],
  from: ['Fourier’s 1807 memoir and Lagrange', 'https://mathshistory.st-andrews.ac.uk/Biographies/Fourier'],
  make: st => new Four(st),
  steps: [
    { say: 'Draw anything, in one line.', goal: s => s.cs && s.once, show: async (s, a) => { const p = resample(ELE, 150); s.ink = [p[0]]; s.cs = null; await a.path(t => { s.ink = p.slice(0, 1 + Math.floor(t * 149)); }, 2); s.ink = null; s.begin(ELE); await a.wait(6); }, won: 'Circles on circles drew it back.' },
    { say: 'How few circles can you get away with?', enter: s => { s.mode = 'few'; if (!s.cs) s.begin(ELE); s.k = 100; s.tray([{ range: 'Circles', min: 1, max: 100, log: true, step: 1, get: () => Math.min(100, s.k), set: v => { s.k = Math.max(1, Math.round(v)); }, fmt: v => fmt(v, 0) }]); }, goal: s => s.k <= 12, show: async (s, a) => { await a.range(0, 10, 3); await a.wait(3); }, won: 'A handful gets the idea. The rest is detail.' },
    { say: 'Three notes hide in this sound. Wind it round to find them.', enter: s => { s.mode = 'wind'; s.w = 1; s.ws.set(1); s.tray([{ range: 'Winding', min: 1, max: 11, get: () => s.w, set: v => { const n = NOTES.find(n => Math.abs(n - v) < .09); s.w = n || v; s.ws.to(s.w); }, fmt: v => fmt(v, 1) }]); }, said: s => s.hit.size ? `Found ${[...s.hit].sort().join(', ')}.` : 'Watch the red arrow.', goal: s => s.hit.size === 3, show: async (s, a) => { for (const n of [3, 5, 8]) { await a.range(0, n, 1.6); await a.wait(.8); } }, won: 'At the right speed, it all leans one way.' },
    { say: 'A photo is waves too. Keep as few as you can.', enter: s => { s.mode = 'photo'; s.keep = 100; s.tray([{ range: 'Keep', min: .5, max: 100, log: true, get: () => s.keep, set: v => { s.keep = v; }, fmt: v => fmt(v, v < 10 ? 1 : 0) + '%' }]); }, goal: s => s.keep <= 6, show: (s, a) => a.range(0, 4, 3), won: 'Earthrise, on a few percent. That’s how photos fit on phones.' },
  ],
};
