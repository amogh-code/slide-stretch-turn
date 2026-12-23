// Stop 8: going round. Pi, sine, sound.
import { Scene } from '../stage.js';
import { clamp, fmt, near, TAU } from '../lib.js';
import { INK, PAPER, WHITE, SLIDE, STRETCH, TURN, SOFT, FAINT, line, disc, text, arrow, hop, runs } from '../draw.js';
import { Tone } from '../sound.js';

const SWEET = [[6, 5], [5, 4], [4, 3], [3, 2], [5, 3], [2, 1]];
class Circle extends Scene {
  constructor(st) {
    super(st); this.a = this.sp(.5, 240, 19); this.mode = 'walk'; this.reach = 0; this.freq = 220; this.ratio = 1.41; this.spin = 0; this.on = false; this.tones = [];
    this.knob({ r: 17, color: TURN, show: () => this.mode === 'walk' || this.mode === 'wave', at: () => { const { x, y, R } = this.o; return [x + R * Math.cos(this.a.v), y - R * Math.sin(this.a.v)]; }, drag: (X, Y) => { const { x, y } = this.o; let d = Math.atan2(y - Y, X - x) - this.a.t; d -= Math.round(d / TAU) * TAU; this.a.to(clamp(this.a.t + d, this.mode === 'walk' ? 0 : -40, this.mode === 'walk' ? TAU : 90)); this.reach = Math.max(this.reach, Math.abs(this.a.t)); }, drop: () => { if (this.mode === 'walk' && Math.abs(this.a.t - Math.PI) < .1) this.a.to(Math.PI); } });
  }
  leave() { this.hush(); }
  hush() { for (const t of this.tones) t.stop(); this.tones = []; this.on = false; }
  sing(on) { this.hush(); this.on = on; if (on) { this.tones = [new Tone(this.freq)]; if (this.mode === 'two') this.tones.push(new Tone(this.freq * this.ratio)); } }
  get o() { const b = this.b, w = b.w > b.h; if (this.mode === 'walk') { const R = Math.min(b.h * .3, b.w * .27); return { R, x: b.x + b.w / 2, y: b.y + R + 24 }; } const R = Math.min(b.h * .34, b.w * (w ? .17 : .21)); return { R, x: b.x + R + (w ? 40 : 8), y: b.y + b.h * .5 }; }
  tick(dt) { if (this.mode === 'wave') this.reach = Math.max(this.reach, Math.abs(this.a.t)); if (this.mode === 'tone' || this.mode === 'two') this.spin += dt * (this.mode === 'two' ? 1.1 : this.freq / 160); }
  draw(g, b) {
    const { x, y, R } = this.o, sm = b.w < 600;
    if (this.mode === 'two') return this.two(g, b);
    const a = this.mode === 'tone' ? this.spin : this.a.v, px = x + R * Math.cos(a), py = y - R * Math.sin(a);
    disc(g, x, y, R, WHITE, INK, 3); line(g, [[x - R, y], [x + R, y]], FAINT, 2); line(g, [[x, y], [px, py]], INK, 4);
    if (this.mode === 'walk') {
      const pts = []; for (let i = 0; i <= 60; i++) pts.push([x + R * Math.cos(a * i / 60), y - R * Math.sin(a * i / 60)]); line(g, pts, TURN, 8);
      const Y = y + R + (sm ? 74 : 84), U = Math.min(R, (b.w - 20) / 6.5), X0 = b.x + (b.w - U * 6.3) / 2; line(g, [[X0, Y], [X0 + U * 6.3, Y]], INK, 2.5);
      for (let i = 0; i <= 6; i++) { line(g, [[X0 + i * U, Y], [X0 + i * U, Y + 15]], INK, 2.5); text(g, i, X0 + i * U, Y + 34, { size: sm ? 20 : 26 }); if (i) for (let k = 1; k < 5; k++) line(g, [[X0 + (i - k / 5) * U, Y], [X0 + (i - k / 5) * U, Y + 8]], INK, 1.3); }
      line(g, [[X0, Y - 8], [X0 + a * U, Y - 8]], TURN, 9); disc(g, X0 + a * U, Y - 8, 8, INK); text(g, fmt(this.a.still ? this.a.t : a), X0 + a * U, Y - 36, { size: sm ? 28 : 36, color: TURN, halo: PAPER });
      const m = [(x + px) / 2, (y + py) / 2]; text(g, 'one arm', m[0], m[1] - 14, { size: sm ? 17 : 21, halo: WHITE });
    } else {
      const X0 = x + R + (sm ? 26 : 60), X1 = this.st.w + 10, k = this.mode === 'tone' ? 3.4 * 160 / this.freq * (sm ? .7 : 1) : 1, L = R * k * .8;
      line(g, [[X0, y], [X1, y]], SOFT, 2); const pts = []; for (let X = X0; X <= X1; X += 2) { const t = a - (X - X0) / L; if (this.mode === 'wave' && t < 0) break; pts.push([X, y - R * Math.sin(t)]); }
      line(g, pts, TURN, 6); line(g, [[px, py], [X0, py]], INK, 2, false, [4, 6]); line(g, [[px, y], [px, py]], SLIDE, 5); disc(g, X0, py, 8, INK); if (this.mode === 'tone') disc(g, px, py, 14, WHITE, INK, 2.6);
      if (this.mode === 'tone') text(g, Math.round(this.freq) + ' turns a second', b.x + b.w / 2, b.y + 18, { size: sm ? 24 : 34 });
    }
  }
  two(g, b) {
    const R = Math.min(b.w, b.h) * .4, x = b.x + b.w / 2, y = b.y + b.h / 2, r = this.ratio, n = this.sweet ? 700 : 800, near1 = this.sweet, turns = near1 ? near1[1] : 16, ph = near1 ? .5 : this.T * .22, pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n * TAU * turns; pts.push([x + R * 1.5 * Math.min(1, b.w / b.h) * Math.sin(t), y - R * Math.sin(r * t + ph)]); }
    if (near1) line(g, pts, TURN, 6); else { g.strokeStyle = INK; g.lineWidth = 1.4; g.lineJoin = 'bevel'; g.lineCap = 'butt'; for (let i = 0; i < n; i += 40) { g.beginPath(); g.moveTo(...pts[i]); for (let k = i + 1; k <= i + 40; k++) g.lineTo(...pts[k]); g.stroke(); } } const t = this.spin * 1.3; disc(g, x + R * 1.5 * Math.min(1, b.w / b.h) * Math.sin(t), y - R * Math.sin(r * t + ph), 13, WHITE, INK, 2.6);
  }
  get sweet() { return SWEET.find(([p, q]) => near(this.ratio, p / q, .004)); }
}
export default {
  id: 'circle', name: 'Go round', reads: 'across and up, after a turn of θ',
  know: ['Half way round is 3.14 arms of walking. That’s π.', 'A turn seen from the side is a wave, and a wave can be a sound.', '“Sine” is a translation mistake: a Sanskrit word misread as “bosom”.'],
  from: ['how jya became sinus', 'https://en.wikipedia.org/wiki/Sine_and_cosine'],
  make: st => new Circle(st),
  steps: [
    { say: 'Walk the dot exactly half way round. How far is that?', said: s => `${fmt(s.a.t)} arms.`, goal: s => near(s.a.t, Math.PI, .02), show: (s, a) => a.to(s.a, Math.PI, 2.4), won: '3.14 arms. Half a turn is called π.' },
    { say: 'Keep turning. Watch the blue height.', enter: s => { s.mode = 'wave'; s.a.set(.4); s.reach = 0; }, goal: s => s.reach > TAU * 2, show: (s, a) => a.to(s.a, TAU * 2.3, 4), won: 'A turn seen from the side is a wave. It’s called sine.' },
    { say: 'You can hear a turn. Speed it up to 440.', enter: s => { s.mode = 'tone'; s.freq = 220; s.tray([{ btn: () => s.on ? 'Stop' : 'Play sound', on: () => s.on, fn: () => { s.sing(!s.on); s.heard = true; } }, { range: 'Speed', min: 110, max: 880, log: true, get: () => s.freq, set: v => { s.freq = Math.abs(v - 440) < 7 ? 440 : v; s.tones[0]?.f(s.freq); } }]); }, goal: s => near(s.freq, 440, 2), show: async (s, a) => { if (!s.on) await a.press(0); await a.range(1, 440, 2.5); }, won: 'That’s A, the note orchestras tune to.' },
    { say: 'Two turns at once. Find a speed where the picture goes calm.', enter: s => { const was = s.on; s.mode = 'two'; s.freq = 262; s.ratio = 1.41; s.sing(was); s.tray([{ btn: () => s.on ? 'Stop' : 'Play sound', on: () => s.on, fn: () => s.sing(!s.on) }, { range: 'Second turn', min: 1.05, max: 2, get: () => s.ratio, set: v => { const q = SWEET.find(([p, k]) => Math.abs(v - p / k) < .011); s.ratio = q ? q[0] / q[1] : v; s.tones[1]?.f(s.freq * s.ratio); } }]); }, said: s => s.sweet ? `${s.sweet[0]} turns for every ${s.sweet[1]}. Sweet.` : 'Never quite repeats. Sour.', goal: s => !!s.sweet, show: (s, a) => a.range(1, 1.5, 2.5), won: 'Sweet sounds are simple fractions. That’s harmony.' },
  ],
};
