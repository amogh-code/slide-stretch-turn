// Stop 18: clock maths, and the lock that guards the internet.
import { Scene } from '../stage.js';
import { C, clamp, fmt, TAU, Spring } from '../lib.js';
import { INK, PAPER, WHITE, SLIDE, STRETCH, TURN, FAINT, SOFT, line, disc, text, runs, round, hue, arrow } from '../draw.js';
import { keys, pack, unpack, powmod } from '../rsa.js';
const N = 200, DOTS = 221;

class Lock extends Scene {
  constructor(st) {
    super(st); this.mode = 'clock'; this.h = this.sp(9, 190, 15); this.m = this.sp(1, 120, 15); this.w = 9; this.dots = Array.from({ length: DOTS }, () => [new Spring(0, 120, 13), new Spring(0, 120, 13)]);
    this.msg = 'meet me at noon'; this.sh = this.sp(1, 260, 13); this.flip = this.sp(0, 60, 12); this.state = 'open'; this.done = new Set();
    this.knob({ r: 17, color: SLIDE, show: () => this.mode === 'clock', at: () => this.P(this.h.v, .56), drag: (X, Y) => { const [x, y] = this.o; let a = Math.atan2(X - x, y - Y) / TAU * 12, d = a - this.h.t; d -= Math.round(d / 12) * 12; this.h.to(clamp(this.h.t + d, 9, 40)); }, drop: () => this.h.to(Math.round(this.h.t)) });
  }
  get o() { const b = this.b; return [b.x + b.w / 2, b.y + b.h / 2]; } get R() { const b = this.b; return Math.min(b.w, b.h) * .46; }
  P(h, k) { const a = h / 12 * TAU, [x, y] = this.o; return [x + Math.sin(a) * this.R * k, y - Math.cos(a) * this.R * k]; }
  shut() { this.key ||= keys(); if (this.state !== 'open') return; this.secret = powmod(pack(this.msg), this.key.e, this.key.n); this.state = 'shut'; this.sh.to(0); this.flip.to(1); this.done.add('shut'); }
  open() { if (this.state !== 'shut') return; this.back = unpack(powmod(this.secret, this.key.d, this.key.n)); this.msg = this.back; this.state = 'open'; this.sh.to(1); this.flip.to(0); this.done.add('open'); }
  tick(dt) { if (this.mode === 'dots') { const b = this.b, w = this.w, rows = Math.ceil(DOTS / w), s = Math.min(b.w / (w + 1), b.h / (rows + 1), 46), x0 = b.x + b.w / 2 - (w - 1) * s / 2, y0 = b.y + Math.max(s, (b.h - rows * s) / 2); this.s = s; this.dots.forEach(([x, y], i) => { x.to(x0 + i % w * s); y.to(y0 + Math.floor(i / w) * s); if (!this.set) { x.set(x.t); y.set(y.t); } x.tick(dt); y.tick(dt); }); this.set = true; } }
  draw(g, b) {
    const sm = b.w < 600, [x, y] = this.o, R = this.R;
    if (this.mode === 'clock') {
      disc(g, x, y + 5, R, 'rgba(0,0,0,.28)'); disc(g, x, y, R, WHITE, INK, 4); for (let i = 0; i < 60; i++) line(g, [this.P(i / 5, .97), this.P(i / 5, i % 5 ? .93 : .88)], INK, i % 5 ? 1.5 : 4); for (let i = 1; i <= 12; i++) text(g, i, ...this.P(i, .77), { size: R * .17, color: i === (Math.round(this.h.v) - 1) % 12 + 1 ? INK : SOFT });
      const n = this.h.v, p = []; for (let i = 0; i <= 60; i++) p.push(this.P(9 + (n - 9) * i / 60, .38 + .02 * (n - 9) * i / 60)); if (n - 9 > .05) { line(g, p, SLIDE, 7); } line(g, [[x, y], this.P(9, .5)], SOFT, 4); line(g, [[x, y], this.P(n, .52)], INK, 9); disc(g, x, y, 12, INK);
      const k = Math.round(this.h.t - 9); runs(g, [['9'], [' + ' + k, SLIDE], [' = ' + ((9 + k - 1) % 12 + 1)]], x, y + R * .32, R * .15);
    }
    if (this.mode === 'web') {
      const m = this.m.v, Q = i => { const a = i / N * TAU - Math.PI; return [x + Math.cos(a) * R, y + Math.sin(a) * R]; }; disc(g, x, y, R, WHITE, INK, 3.5); g.lineWidth = 1.3; for (let i = 0; i < N; i++) { const a = Q(i), c = Q(i * m); g.strokeStyle = hue(i / N * TAU, .5, .17); g.beginPath(); g.moveTo(...a); g.lineTo(...c); g.stroke(); }
      for (let i = 0; i < N; i += 5) disc(g, ...Q(i), 2.6, INK);
    }
    if (this.mode === 'dots') { const f = DOTS % this.w === 0; for (let i = 0; i < DOTS; i++) disc(g, this.dots[i][0].v, this.dots[i][1].v, this.s * .4, f ? TURN : i >= DOTS - DOTS % this.w ? STRETCH : INK); }
    if (this.mode === 'lock') {
      const f = this.flip.v, W = Math.min(b.w, 660), S = Math.min(1, b.h / 420), cx = x, cy = b.y + b.h * .36, k = Math.min(120, b.h * .23) * (sm ? .8 : 1);
      const up = this.sh.v * k * .42; g.lineCap = 'butt'; g.strokeStyle = INK; g.lineWidth = k * .36; const arch = () => { g.beginPath(); g.moveTo(cx - k * .52, cy - up + (this.sh.v > .5 ? -k * .02 : k * .2)); g.lineTo(cx - k * .52, cy - k * .55 - up); g.arc(cx, cy - k * .55 - up, k * .52, Math.PI, 0); g.lineTo(cx + k * .52, cy + k * .2); g.stroke(); }; arch(); g.strokeStyle = WHITE; g.lineWidth = k * .24; arch();
      round(g, cx - k, cy - k * .1 + 6, k * 2, k * 1.5, 12); g.fillStyle = 'rgba(0,0,0,.3)'; g.fill(); round(g, cx - k, cy - k * .1, k * 2, k * 1.5, 12); g.fillStyle = f > .5 ? STRETCH : TURN; g.fill(); g.strokeStyle = INK; g.lineWidth = 3.5; g.stroke(); disc(g, cx, cy + k * .52, k * .17, INK); line(g, [[cx, cy + k * .55], [cx, cy + k * .95]], INK, k * .15);
      const s = f > .02 ? this.secret.toString() : '', per = sm ? 20 : 26, z = Math.min(W / per, 27), yy = cy + k * 1.75; if (f < .5) { g.save(); g.translate(cx, yy + 16); g.scale(1, Math.abs(1 - 2 * f)); runs(g, [[this.msg || '…']], 0, 0, sm ? 28 : 46, undefined, b.w - 8); g.restore(); } else { g.save(); g.translate(cx, yy + 16); g.scale(1, Math.abs(2 * f - 1)); for (let i = 0; i < s.length; i++) text(g, s[i], (i % per - (per - 1) / 2) * z, (Math.floor(i / per) - 1) * z * 1.25 + 8, { size: z * 1.05, color: STRETCH }); g.restore(); }
    }
  }
}
const DIG = s => s.state === 'shut' ? 'It’s just noise now. Even you can’t read it.' : '';
export default {
  id: 'lock', name: 'Clock maths', reads: 'lock with e, unlock with d, on a clock of size n',
  know: ['On a clock you go round and keep only the leftover.', 'Your bank is safe because nobody can quickly un-multiply huge numbers.', 'A British spy agency found this lock in 1973 and kept it secret until 1997.'],
  from: ['Clifford Cocks’s secret lock', 'https://en.wikipedia.org/wiki/Clifford_Cocks'],
  make: st => new Lock(st),
  steps: [
    { say: 'It’s 9 o’clock. Slide the hand 5 hours on.', said: s => { const k = Math.round(s.h.t - 9); return k > 5 ? `That’s ${k} hours on.` : ''; }, goal: s => Math.abs(s.h.t - 14) < .01 && Math.abs(s.h.v - 14) < .1, show: async (s, a) => { await a.to(s.h, 14, 2); }, won: '9 + 5 = 2. You already do this maths every day.' },
    { say: 'Each line joins a number to its multiple. Slide to ×2.', enter: s => { s.mode = 'web'; s.m.set(1.1); s.tray([{ range: 'Times', min: 1, max: 12, step: .02, get: () => s.m.t, set: v => { s.m.to(Math.abs(v - Math.round(v)) < .09 ? Math.round(v) : v); }, fmt: v => '×' + fmt(v) }]); }, goal: s => Math.abs(s.m.t - 2) < .011, show: async (s, a) => { await a.range(0, 2, 3); }, won: 'A heart! The same one from “Repeat”. Keep sliding.' },
    { say: '221 dots. Find a width with none left over.', enter: s => { s.mode = 'dots'; s.w = 9; s.set = false; s.tray([{ range: 'Width', min: 2, max: 24, step: 1, get: () => s.w, set: v => { s.w = Math.round(v); }, fmt: v => fmt(v) }]); }, said: s => DOTS % s.w ? `${DOTS % s.w} left over.` : 'A perfect fit.', goal: s => DOTS % s.w === 0, show: async (s, a) => { await a.range(0, 13, 3); }, won: '13 × 17. Now try a number 600 digits long. Nobody can.' },
    { say: 'Type a secret. Lock it, then unlock it.', enter: s => { s.mode = 'lock'; s.key = keys(); s.done.clear(); s.tray([{ input: 'Your secret', max: 24, get: () => s.msg, set: v => { if (s.state !== 'open') s.open(); while (new TextEncoder().encode(v).length > 30) v = [...v].slice(0, -1).join(''); s.msg = v; } }, { btn: 'Lock', off: () => s.state !== 'open' || !s.msg.trim(), fn: () => s.shut() }, { btn: 'Unlock', off: () => s.state !== 'shut', fn: () => s.open() }]); }, said: DIG, goal: s => s.done.has('shut') && s.done.has('open') && s.flip.v < .03, show: async (s, a) => { await a.press(1, 2.2); await a.press(2, 1.4); }, won: 'Anyone can shut it. Only the two secret primes open it.' },
  ],
};
