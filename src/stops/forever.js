// Stop 7: square it, slide it by c, repeat. The Mandelbrot set.
import { Scene } from '../stage.js';
import { clamp, fmt, big, C, complex } from '../lib.js';
import { INK, PAPER, WHITE, SLIDE, TURN, FAINT, line, disc, text, grid, axes } from '../draw.js';
import { Picture, rhythm } from '../fractal.js';

const DEEP = [-0.743643887037151, 0.131825904205330];
class Forever extends Scene {
  constructor(st) {
    super(st); this.mode = 'orbit'; this.cx = this.sp(-.2, 260, 19); this.cy = this.sp(.35, 260, 19); this.pic = new Picture(); this.small = new Picture(); this.mask = document.createElement('canvas'); this.painted = 0; this.cells = new Set(); this.flood = this.sp(0, 30, 11);
    this.zoom = this.sp(0, 38, 11); this.mx = -.6; this.my = 0; this.tx = -.6; this.ty = 0; this.r = rhythm(-.2, .35);
    this.knob({ r: 16, color: SLIDE, show: () => this.mode === 'orbit', at: () => this.v.X([this.cx.v, this.cy.v]), drag: (X, Y) => { const c = this.v.U(X, Y); this.c(c[0], c[1]); } });
  }
  c(x, y) { this.cx.to(clamp(x, -2.3, 1.2)); this.cy.to(clamp(y, -1.6, 1.6)); this.r = rhythm(this.cx.t, this.cy.t); }
  get full() { return { x: 0, y: 0, w: this.st.w, h: this.st.h }; }
  get v() { const b = this.b; if (this.mode !== 'dive') return this.view(b.w > b.h ? 2.9 : 3.3, b.w > b.h ? -.55 : -.62, 0); const s = Math.min(b.w, b.h) / 2.9 * Math.pow(10, this.zoom.v); return { s, cx: b.x + b.w / 2 - this.mx * s, cy: b.y + b.h / 2 + this.my * s, X(p) { return [this.cx + p[0] * s, this.cy - p[1] * s]; }, U(x, y) { return [(x - this.cx) / s, (this.cy - y) / s]; } }; }
  tick(dt) {
    if (this.mode === 'dive') { const k = 1 - Math.exp(-dt * 7) * 1, s0 = Math.pow(10, -this.zoom.v); this.mx += (this.tx - this.mx) * k; this.my += (this.ty - this.my) * k; if (Math.abs(this.mx - this.tx) < s0 * 1e-4) { this.mx = this.tx; this.my = this.ty; } }
    if (this.mode !== 'orbit') { const v = this.v, q = this.mode === 'dive' && !(this.zoom.still && this.mx === this.tx); if (!q || !this.pic.shown) this.pic.aim(this.st.w, this.st.h, v, null, Math.round(180 + 190 * this.zoom.t)); this.pic.work(this.pic.shown ? 4 : 40); }
  }
  brush(p) { const r = Math.max(46, Math.min(this.st.w, this.st.h) * .11), m = this.mask, g = m.getContext('2d'); if (m.width !== this.st.w) { m.width = this.st.w; m.height = this.st.h; } g.fillStyle = '#000'; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill(); if (this.lastP) { g.lineWidth = r * 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(this.lastP.x, this.lastP.y); g.lineTo(p.x, p.y); g.stroke(); } this.lastP = p; const c = this.v.U(p.x, p.y); if (Math.abs(c[0] + .6) < 1.6 && Math.abs(c[1]) < 1.2) this.cells.add(Math.round(c[0] * 3) + ',' + Math.round(c[1] * 3)); if (this.cells.size > 17) this.flood.to(1); }
  down(p) { if (this.mode === 'paint') { this.lastP = null; this.brush(p); } else if (this.mode === 'dive') { this.p0 = p; this.go(p); } else return false; }
  move(p) { if (this.mode === 'paint') this.brush(p); }
  go(p) { const c = this.v.U(p.x, p.y); this.tx = c[0]; this.ty = c[1]; this.zoom.to(clamp(this.zoom.t + .62, 0, 12.5)); }
  draw(g, b) {
    const v = this.v, sm = b.w < 600;
    if (this.mode === 'orbit') {
      grid(g, v, b, FAINT, .5); axes(g, v, b); disc(g, v.cx, v.cy, 2 * v.s, null, FAINT, 2);
      const c = [this.cx.v, this.cy.v]; let z = [0, 0]; const pts = [v.X(z)]; for (let i = 0; i < 220; i++) { z = C.add(C.mul(z, z), c); if (C.abs(z) > 40) break; pts.push(v.X(z)); }
      line(g, pts, TURN, 1.6); pts.forEach((p, i) => { if (i) disc(g, p[0], p[1], Math.max(2.6, 9 - i * .16), i < 2 ? SLIDE : TURN); });
      if (this.r.n > 0 && this.r.n < 20) { let w = [0, 0]; for (let i = 0; i < 3000; i++) w = C.add(C.mul(w, w), [this.cx.t, this.cy.t]); const loop = []; for (let i = 0; i < this.r.n; i++) { loop.push(v.X(w)); w = C.add(C.mul(w, w), [this.cx.t, this.cy.t]); } line(g, loop, INK, 3.5, true); for (const p of loop) disc(g, p[0], p[1], 8, INK); }
      disc(g, v.cx, v.cy, 7, INK); return;
    }
    if (this.mode === 'paint') {
      if (this.flood.v < .995) {
        axes(g, v, b); this.t ||= document.createElement('canvas'); const t = this.t; if (t.width !== this.st.w || t.height !== this.st.h) { t.width = this.st.w; t.height = this.st.h; } const q = t.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, t.width, t.height); if (this.mask.width === this.st.w) q.drawImage(this.mask, 0, 0); if (this.flood.v > .01) { q.fillStyle = '#000'; q.beginPath(); q.arc(this.st.w / 2, b.y + b.h / 2, this.flood.v * Math.hypot(this.st.w, this.st.h), 0, 7); q.fill(); } q.globalCompositeOperation = 'source-in'; this.pic.draw(q, v); g.drawImage(t, 0, 0);
        return;
      }
      this.pic.draw(g, v); return;
    }
    this.pic.draw(g, v); text(g, '×' + big(Math.pow(10, this.zoom.v)), b.x + b.w / 2, b.y + b.h - 20, { size: sm ? 30 : 44, halo: PAPER });
  }
}
const say = s => s.r.flew ? `Flew away after ${s.r.flew} hops.` : s.r.n === 1 ? 'Settles on one spot.' : s.r.n > 1 ? `Loops between ${s.r.n} spots.` : 'Never settles.';
export default {
  id: 'forever', name: 'Repeat', reads: 'square it, slide it, repeat', wash: true,
  know: ['Two simple moves, repeated, can make endless detail.', 'You can zoom in for ever and never run out of new shapes.', 'Nobody fully understands this edge. You just reached an open question.'],
  from: ['the open question about its edge', 'https://en.wikipedia.org/wiki/Mandelbrot_set'],
  make: st => new Forever(st),
  steps: [
    { say: 'Square it, slide it by the blue dot, repeat. Make it fly away.', said: say, goal: s => s.r.flew > 0 && s.touchedC, enter: s => { const c = s.c.bind(s); s.c = (x, y) => { s.touchedC = true; c(x, y); }; }, show: async (s, a) => { await a.path(t => s.c(-.2 + .75 * t, .35 + .35 * t), 2); }, won: 'Some blue dots send it flying. Some don’t.' },
    { say: 'Now trap it in a loop of three.', said: say, goal: s => s.r.n === 3, show: async (s, a) => { const x = s.cx.t, y = s.cy.t; await a.path(t => s.c(x + (-.122 - x) * t, y + (.745 - y) * t), 2.4); }, won: 'Same two moves, a totally different life.' },
    { say: 'Rub the sheet. Black is every dot that stays.', enter: s => { s.mode = 'paint'; }, goal: s => s.flood.v > .97, show: async (s, a) => { const v = s.v; s.lastP = null; await a.path(t => { const u = t * 5, r = Math.floor(u), f = u - r; const p = v.X([-2.05 + 2.8 * (r % 2 ? 1 - f : f), 1 - .5 * Math.min(4, r)]); s.brush({ x: p[0], y: p[1] }); }, 3.4); await a.wait(1); }, won: 'Nobody drew this. Two moves did.' },
    { say: 'Tap the edge to dive in. Look for the bottom.', enter: s => { s.mode = 'dive'; s.zoom.set(0); s.tray([{ btn: 'Back out', off: () => s.zoom.t < .05, fn: () => { s.zoom.to(Math.max(0, s.zoom.t - 1.3)); if (s.zoom.t < .3) { s.tx = -.6; s.ty = 0; } } }]); }, goal: s => s.zoom.t >= 3.4 && s.zoom.still, show: async (s, a) => { for (let i = 0; i < 7; i++) { s.tx = DEEP[0]; s.ty = DEEP[1]; s.zoom.to(s.zoom.t + .62); await a.wait(1.1); } }, won: 'There’s no bottom. It never gets simple.' },
  ],
};
