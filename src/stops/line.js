// Stops 1 to 3: one number line and a white ruler that slides, stretches and flips.
import { Scene } from '../stage.js';
import { clamp, fmt, near, snap } from '../lib.js';
import { INK, PAPER, PALE, WHITE, SLIDE, STRETCH, TURN, SOFT, line, disc, text, hop, ticks, ruler, runs, round } from '../draw.js';

const NICE = [0, 1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4, 1, 4 / 3, 3 / 2, 2, 5 / 2, 3, 4, 5];
export const frac = k => { const s = k < 0 ? '−' : '', a = Math.abs(k); for (const [n, d] of [[1, 4], [1, 3], [1, 2], [2, 3], [3, 4], [4, 3], [3, 2], [5, 2]]) if (near(a, n / d, 1e-6)) return `${s}${n}/${d}`; return fmt(k); };

export class Rule extends Scene {
  constructor(st, o = {}) {
    super(st); this.o = { across: 11, zero: .34, ...o };
    this.off = this.sp(0, 190, 15); this.k = this.sp(1, 190, 14); this.zoom = this.sp(0, 60, 15); this.z0 = this.sp(this.o.zero, 90, 16); this.wide = this.sp(this.o.across, 90, 18);
    this.top = this.sp(1, 120, 15); this.mode = 'slide'; this.hair = this.sp(2, 260, 20); this.showHair = false; this.reads = new Set(); this.focus = 0;
    this.eye = this.knob({ r: 14, color: STRETCH, show: () => this.showHair, at: () => [this.P(this.hair.v), this.y + this.H + 62], drag: X => { this.hair.to(clamp(this.inv(X), -6, 12)); }, drop: () => { this.hair.to(Math.round(this.hair.t)); } });
  }
  get u() { return this.b.w / this.wide.v * Math.pow(10, this.zoom.v); }
  get x0() { return this.b.x + this.b.w * this.z0.v - this.focus * (this.u - this.b.w / this.wide.v); }
  get y() { return this.b.y + this.b.h * .56; }
  get H() { return clamp(this.b.h * .2, 62, 116); }
  F(n) { return this.x0 + n * this.u; }                       // fixed ruler
  P(n) { return this.F(this.k.v * n + this.off.v); }          // white ruler
  inv(X) { return ((X - this.x0) / this.u - this.off.v) / (this.k.v || 1e-9); }
  onRuler(p) { return p.y > this.y - this.H - 44 && p.y < this.y + 40; }
  down(p) {
    if (this.lock || !this.onRuler(p)) return false;
    if (this.mode === 'slide') this.g0 = p.x - this.off.t * this.u;
    else if (this.crushed) this.tug = 1;
    else { this.m = this.inv(p.x); if (Math.abs(this.m) < .35) this.m = this.k.t < 0 ? -1 : 1; if (Math.abs(this.k.v) < .02) this.m = 1; }
  }
  nudge(d) { if (this.mode !== 'slide' || this.lock) return false; this.off.to(clamp(Math.round(this.off.t) + d, -9, 12)); }
  move(p) {
    if (this.mode === 'slide') this.off.to(clamp((p.x - this.g0) / this.u, -9, 12));
    else if (this.crushed) { this.pull = p; }
    else { const k = (p.x - this.F(this.off.v)) / (this.u * this.m); this.k.to(clamp(this.positive ? Math.max(0, k) : k, -5, 6)); }
  }
  up() {
    if (this.mode === 'slide') this.off.to(snap(this.off.t, 1, .3));
    else if (this.crushed) { if (this.tug) { this.pulls = (this.pulls || 0) + 1; this.tug = 0; this.pull = null; } }
    else { const s = Math.sign(this.k.t) || 1, a = Math.abs(this.k.t), n = NICE.find(q => Math.abs(q - a) < (q === 0 ? .12 : .07 * Math.max(1, q))); if (n !== undefined) this.k.to(s * n || 0); }
  }
  tick() { if (this.showHair && this.hair.still) this.reads.add(Math.round(this.hair.t)); if (this.crushable && !this.st.busy && near(this.k.t, 0) && Math.abs(this.k.v) < .05) this.crushed = true; }
  draw(g, b) {
    const y = this.y, H = this.H, k = this.k.v, o = this.off.v, sm = b.w < 600, gap = { gap: sm ? 22 : 34, size: sm ? 21 : 32, min: this.zoom.v < .15 ? 1 : 0 }, th = H * .34;
    // fixed ruler, engraved straight into the page
    line(g, [[-20, y], [this.st.w + 20, y]], INK, 3); ticks(g, n => this.F(n), -40, this.st.w + 40, y, 1, this.u, { ...gap, h: th, max: 6000 });
    // white ruler
    const drop = (1 - this.top.v) * -(y + 200), hh = H / clamp(Math.pow(Math.abs(k), .3), .8, 1.35);
    if (this.top.v > .01) {
      const a = this.P(-12.4), c = this.P(14.4), L = clamp(Math.min(a, c), -60, this.st.w + 60), R = clamp(Math.max(a, c), -60, this.st.w + 60);
      g.save(); g.translate(0, drop);
      if (R - L > 6) { ruler(g, L, y - hh - 2, R - L, hh, WHITE); g.save(); round(g, L, y - hh - 2, R - L, hh, 5); g.clip(); if (!this.blank) ticks(g, n => this.P(n), L, R, y - 2, -1, this.u * k, { ...gap, h: th * .9, min: Math.abs(k) > .3 ? 1 : 0, from: -12, to: 14 }); g.restore(); }
      if (this.mode !== 'slide') { const X = this.F(o); line(g, [[X, y - hh - 16], [X, y + 8]], INK, 5); disc(g, X, y - hh - 18, 8, INK); }
      g.restore();
    }
    // the move itself
    if (this.mode === 'slide' && this.top.v > .5 && Math.abs(o) > .04) { hop(g, this.F(0), this.F(o), y - H - 12, 46, SLIDE, 5); text(g, (o > 0 ? '+' : '−') + fmt(Math.abs(o), 1), (this.F(0) + this.F(o)) / 2, y - H - 78, { size: 28, color: SLIDE }); }
    if (this.mode === 'stretch' && !this.crushed && Math.abs(k) > .02) {
      const m = this.mark || 1; hop(g, this.F(o + m), this.P(m), y - H - 26, 44, STRETCH, 5);
      if (!this.quiet) runs(g, [['×', STRETCH], [frac(this.k.still ? this.k.t : +k.toFixed(2)), STRETCH]], b.x + b.w / 2, Math.max(b.y + 24, y - H - 124), sm ? 38 : 52);
    }
    if (this.crushed) {
      const X = this.F(0), p = this.pull; let q = [X, y - 26];
      if (p) { const d = Math.hypot(p.x - X, p.y - y), f = 60 * (1 - Math.exp(-d / 160)); q = [X + (p.x - X) / (d || 1) * f, y - 26 + (p.y - y) / (d || 1) * f]; }
      this.q ||= [X, y - 26]; this.q[0] += (q[0] - this.q[0]) * .35; this.q[1] += (q[1] - this.q[1]) * .35;
      line(g, [[X, y], this.q], INK, 4); disc(g, this.q[0], this.q[1], 17, WHITE, INK, 3); text(g, '0', this.q[0], this.q[1] + 1, { size: 20 });
      text(g, 'every number is in here', X, y - 92, { size: sm ? 19 : 24 });
    }
    if (this.showHair) {
      const n = this.hair.v, X = this.P(n), r = this.hair.still, N = Math.round(n), s = this.off.t;
      line(g, [[X, y - H - 20], [X, y + H + 62]], STRETCH, 3);
      if (r) runs(g, [[fmt(N) + ' '], [(s < 0 ? '− ' : '+ ') + fmt(Math.abs(s), 1), SLIDE], [' = ' + fmt(N + s, 1)]], b.x + b.w / 2, Math.max(b.y + 26, y - H - 136), sm ? 38 : 54);
    }
    this.extra?.(g, b);
  }
}

const good = (s, v) => near(s.off.t, v, .01) && Math.abs(s.off.v - v) < .05;
const kis = (s, v) => near(s.k.t, v, .002) && Math.abs(s.k.v - v) < .05;

export const slide = {
  id: 'slide', name: 'Slide', reads: '2, slid by 3, is 5',
  know: ['A plus is a slide. A minus is the same slide, undone.', 'Zoom in for ever and the numbers never run out.', 'In 1544 a leading mathematician called negative numbers “absurd”.'],
  from: ['Stifel called them numeri absurdi', 'https://en.wikipedia.org/wiki/Negative_number'],
  make: st => new Rule(st),
  steps: [
    { say: 'Slide the white 0 over to 3.', said: s => Math.abs(s.off.t) < .05 ? '' : `Every number moved by ${fmt(s.off.t, 1)}.`, goal: s => good(s, 3), show: (s, a) => a.to(s.off, 3, 1.4), won: 'Every number moved by 3. That’s adding.' },
    { say: 'Move the red line. Read the top, then the bottom.', enter: s => { s.showHair = true; s.off.to(3); s.reads.clear(); }, goal: s => s.reads.size >= 3, show: async (s, a) => { for (const n of [1, 0, -2]) { await a.to(s.hair, n, .7); await a.wait(.8); } }, won: 'One slide did every + 3 sum there is.' },
    { say: 'Now make the white 5 land on 1.', enter: s => { s.showHair = true; s.hair.to(5); s.off.to(3); }, said: s => near(s.off.t, 3, .01) ? '' : `5 landed on ${fmt(5 + s.off.t, 1)}.`, goal: s => good(s, -4), show: (s, a) => a.to(s.off, -4, 1.6), won: 'Sliding left takes away. 5 − 4 = 1.' },
    { say: 'Somebody slid it by 5. Put it back.', enter: s => { s.showHair = false; s.off.to(5); }, said: s => near(s.off.t, 5, .01) ? '' : `+5, then ${fmt(s.off.t - 5, 1)}, leaves ${fmt(s.off.t, 1)}.`, goal: s => good(s, 0), show: (s, a) => a.to(s.off, 0, 1.4), won: '−5 is + 5, undone. That’s all a negative is.' },
    { say: 'Zoom in between 2 and 3. Is there an end?', enter: s => { s.off.to(0); s.top.to(0); s.lock = true; s.focus = 2.4; s.z0.to(.5); s.wide.to(9); s.focus = 2.4; s.wheel = d => s.zoom.to(clamp(s.zoom.t + d, 0, 8)); s.tray([{ range: 'Zoom', min: 0, max: 8, get: () => s.zoom.t, set: v => s.zoom.to(v), fmt: v => '×' + fmt(Math.pow(10, v), 0).replace(/\B(?=(\d{3})+(?!\d))/g, ',') }]); }, goal: s => s.zoom.t >= 6, show: (s, a) => a.range(0, 7, 5), won: 'No end. There’s always room for more numbers.' },
  ],
};

export const stretch = {
  id: 'stretch', name: 'Stretch', reads: '2, stretched by 3, is 6',
  know: ['Times is a stretch, pinned at 0. A fraction is one too.', 'Dividing by 0 fails because there’s nothing left to pull.', 'Three giants, Brahmagupta, Mahāvīra and Bhāskara, all got dividing by 0 wrong.'],
  from: ['three early answers to dividing by zero', 'https://en.wikipedia.org/wiki/Division_by_zero'],
  make: st => { const s = new Rule(st, { zero: .3, across: 11 }); s.mode = 'stretch'; s.positive = true; s.grip = s.knob({ color: STRETCH, show: () => !s.crushed, at: () => [s.P(s.mark || 1), s.y - s.H / 2 - 40], drag: X => s.k.to(clamp((X - s.F(0)) / (s.u * (s.mark || 1)), 0, 6)), drop: () => s.up() }); return s; },
  steps: [
    { say: 'It’s elastic. Pull the 1 until it sits on 2.', said: s => near(s.k.t, 1, .01) ? '' : `3 went to ${fmt(3 * s.k.t)}.`, goal: s => kis(s, 2), show: (s, a) => a.to(s.k, 2, 1.4), won: 'Everything doubled. 3 landed on 6.' },
    { say: 'Now make 6 land on 2.', enter: s => { s.mark = 6; s.k.to(1); }, said: s => near(s.k.t, 1, .01) ? '' : `6 went to ${fmt(6 * s.k.t)}.`, goal: s => kis(s, 1 / 3), show: (s, a) => a.to(s.k, 1 / 3, 1.6), won: 'Dividing by 3 is a stretch that shrinks.' },
    { say: 'Make 2 land on 3.', enter: s => { s.mark = 2; s.k.to(1); }, said: s => near(s.k.t, 1, .01) ? '' : `2 went to ${fmt(2 * s.k.t)}.`, goal: s => kis(s, 1.5), show: (s, a) => a.to(s.k, 1.5, 1.4), won: 'That stretch is called 3/2. A fraction is a move.' },
    { say: 'Crush it. Push the 1 all the way to 0.', enter: s => { s.mark = 1; s.k.to(1); s.crushable = true; }, said: s => near(s.k.t, 1, .01) ? '' : `100 is now at ${fmt(100 * s.k.t, 0)}.`, goal: s => s.crushed, show: (s, a) => a.to(s.k, 0, 1.6), won: 'Times 0. Every number is in one spot.' },
    { say: 'Now pull them apart again.', enter: s => { s.k.set(0); s.crushed = true; s.pulls = 0; }, said: s => s.pulls ? 'They’re all the same point now.' : '', goal: s => s.pulls >= 2, show: async (s, a) => { const x = s.F(0), y = s.y; for (const d of [150, -150]) { await a.path(t => { s.pull = { x: x + d * t, y: y - 40 }; }, .8); s.pull = null; s.pulls++; await a.wait(.5); } }, won: 'You can’t. That’s why nobody can divide by 0.' },
  ],
};

// A number is hidden under the white ruler. k·x + b = ball.
const eq = (k, b, x) => {
  const p = [], q = v => Math.abs(v - Math.round(v * 2) / 2) < .04 ? Math.round(v * 2) / 2 : +v.toFixed(1), kk = q(k), bb = q(b);
  p.push([kk === 1 ? '' : kk === -1 ? '−' : fmt(kk), STRETCH], ['x']); if (bb) p.push([(bb < 0 ? ' − ' : ' + ') + fmt(Math.abs(bb)), SLIDE]); p.push([' = ' + fmt(kk * x + bb)]); return p;
};
function hidden(s, k, b, x, zero, across) {
  s.mode = 'undo'; s.lock = true; s.x = x; s.blank = true; s.k.to(k); s.off.to(b); s.z0.to(zero); s.wide.to(across); s.top.to(1); s.two = null; s.k0 = k; s.b0 = b;
}
export const undo = {
  id: 'undo', name: 'Undo', reads: 'stretched by 3, slid by 2, landed on 11',
  know: ['Algebra is undoing moves until x is alone.', 'Minus times minus is two flips, so you end up home.', '“Algebra” comes from an old Arabic word for setting broken bones.'],
  from: ['al-jabr and bonesetting', 'https://en.wikipedia.org/wiki/Algebra'],
  make: st => {
    const s = new Rule(st, { zero: .5, across: 11 }); s.mode = 'stretch';
    s.knob({ color: STRETCH, show: () => s.mode === 'stretch', at: () => [s.P(1), s.y - s.H / 2 - 40], drag: X => s.k.to(clamp((X - s.F(0)) / s.u, -4, 4)), drop: () => s.up() });
    s.knob({ color: SLIDE, r: 17, show: () => s.mode === 'undo', at: () => [s.F(s.off.v), s.y - s.H - 26], drag: X => s.off.to(clamp((X - s.x0) / s.u, -12, 12)), drop: () => s.off.to(snap(s.off.t, 1, .35)) });
    s.knob({ color: STRETCH, r: 17, show: () => s.mode === 'undo', at: () => [s.P(1), s.y - s.H - 26 - (Math.abs(s.k.v * s.u) < 38 ? 44 : 0)], drag: X => s.k.to(clamp((X - s.F(s.off.v)) / s.u, -4, 5)), drop: () => { const n = [-3, -2, -1, -.5, .5, 1, 1.5, 2, 2.5, 3, 4].find(q => Math.abs(q - s.k.t) < .16); if (n) s.k.to(n); } });
    s.xk = s.sp(0, 190, 17);
    s.knob({ show: () => s.mode === 'meet', at: () => [s.F(s.xk.v), s.y], drag: X => s.xk.to(clamp((X - s.x0) / s.u, -1, 5)), drop: () => s.xk.to(snap(s.xk.t, 1, .2)) });
    s.extra = (g, b) => {
      const sm = b.w < 600;
      if (s.mode === 'undo') {
        const X = s.P(s.x), done = near(s.k.t, 1) && near(s.off.t, 0) && s.k.still;
        line(g, [[X, s.y - s.H / 2], [X, s.y + 36]], INK, 4); disc(g, X, s.y - s.H / 2, 24, INK); text(g, done ? fmt(s.x) : 'x', X, s.y - s.H / 2 + 1, { size: 30, color: WHITE });
        text(g, '0', s.F(s.off.v), s.y - s.H * .3, { size: sm ? 21 : 30 }); text(g, '1', s.P(1), s.y - s.H * .3, { size: sm ? 21 : 30 });
        runs(g, eq(s.k.v, s.off.v, s.x), b.x + b.w / 2, Math.max(b.y + 26, s.y - s.H - 150), sm ? 42 : 66);
        if (Math.abs(s.k.v - 1) > .02) { hop(g, s.F(s.off.v + s.x), X, s.y + s.H * .75, -30, STRETCH, 4); }
        if (Math.abs(s.off.v) > .02) hop(g, s.F(0), s.F(s.off.v), s.y - s.H - 50, 26, SLIDE, 4);
      }
      if (s.mode === 'meet') {
        const x = s.xk.v, A = 5 * x - 4, B = 2 * x + 5, hit = Math.abs(A - B) < .06;
        const track = (y, m, c, v, name) => { hop(g, s.F(x), s.F(m * x), y, 34, STRETCH, 4); hop(g, s.F(m * x), s.F(v), y, -20, SLIDE, 4); line(g, [[s.F(v), y], [s.F(v), s.y]], INK, 2.5, false, [5, 6]); disc(g, s.F(v), y, 14, hit ? TURN : INK); runs(g, name, clamp(s.F(v) + (sm ? 58 : 80), b.x + 60, b.x + b.w - 50), y + 2, sm ? 24 : 32); };
        track(s.y - (sm ? 170 : 230), 5, -4, A, [['5', STRETCH], ['x'], [' − 4', SLIDE]]); track(s.y - (sm ? 76 : 100), 2, 5, B, [['2', STRETCH], ['x'], [' + 5', SLIDE]]);
        text(g, 'x', s.F(x), s.y + 36, { size: 26, halo: PAPER });
      }
    };
    return s;
  },
  steps: [
    { say: 'Pull the 1 through the pin, out to −1.', said: s => s.k.t < -.02 ? `3 went to ${fmt(3 * s.k.t)}.` : '', goal: s => kis(s, -1), show: (s, a) => a.to(s.k, -1, 1.6), won: 'The whole line flipped over.' },
    { say: 'Flip it once more.', enter: s => { s.k.to(-1); s.seen = 0; }, goal: s => kis(s, 1), show: (s, a) => a.to(s.k, 1, 1.6), won: 'Two flips bring you home. −1 × −1 = 1.' },
    { say: 'x was stretched, then slid. Get 0 back to 0 and 1 to 1.', enter: s => hidden(s, 3, 2, 3, .14, 13.5), said: s => near(s.k.t, 3) && near(s.off.t, 2) ? '' : 'Still true, just simpler.', goal: s => near(s.k.t, 1) && near(s.off.t, 0) && s.k.still, show: async (s, a) => { await a.to(s.off, 0, 1.3); await a.wait(.4); await a.to(s.k, 1, 1.5); }, won: 'x was 3 all along. Undoing: that’s algebra.' },
    { say: 'This x was flipped as well. Find it.', enter: s => hidden(s, -2, 4, 5, .5, 14), said: s => near(s.k.t, -2) && near(s.off.t, 4) ? '' : 'Still true, just different.', goal: s => near(s.k.t, 1) && near(s.off.t, 0) && s.k.still, show: async (s, a) => { await a.to(s.off, 0, 1.3); await a.wait(.4); await a.to(s.k, 1, 1.6); }, won: 'Same trick. x was 5.' },
    { say: 'Two recipes for one x. Drag x until they agree.', enter: s => { s.mode = 'meet'; s.top.to(0); s.z0.to(.24); s.wide.to(22); s.off.to(0); s.k.to(1); s.xk.set(0); }, said: s => { const x = s.xk.t; return `${fmt(5 * x - 4)} and ${fmt(2 * x + 5)}`; }, goal: s => near(s.xk.t, 3, .03), show: (s, a) => a.to(s.xk, 3, 2.2), won: 'They meet at 3. That’s all an equation asks.' },
  ],
};
