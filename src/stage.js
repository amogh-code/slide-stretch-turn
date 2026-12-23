// The stage: one canvas, springs, grabbable white parts, and the "show me" hand.
import { Spring, ease, clamp, calm, TAU } from './lib.js';
import { WHITE, INK, disc } from './draw.js';

export class Stage {
  constructor(cv) {
    this.cv = cv; this.g = cv.getContext('2d'); this.w = this.h = 1; this.dpr = 1;
    this.box = { x: 0, y: 0, w: 1, h: 1 }; this.goalBox = null;
    this.scene = null; this.held = null; this.p = null; this.tweens = []; this.touched = 0; this.time = 0;
    this.onTray = () => {}; this.onTouch = () => {};
    const at = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    cv.addEventListener('pointerdown', e => { if (e.button) return; try { cv.setPointerCapture(e.pointerId); } catch {} this.down(at(e)); });
    cv.addEventListener('pointermove', e => this.move(at(e)));
    const up = e => this.up(at(e));
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { if (this.scene?.wheel) { e.preventDefault(); this.scene.wheel(clamp(-e.deltaY / 300, -.6, .6), at(e)); this.touch(); } }, { passive: false });
    cv.addEventListener('keydown', e => this.key(e)); cv.addEventListener('keyup', e => { if (e.key === ' ') this.lift(); }); cv.addEventListener('blur', () => this.lift());
  }
  // The keyboard. Handles: arrows nudge, space hops to the next. No handles: arrows move a blue hand, and holding space is a finger pressed down.
  key(e) {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], s = this.scene, space = e.key === ' '; if (!s || (!d && !space)) return; e.preventDefault();
    const ks = s.live(), i = Math.max(0, ks.indexOf(this.last)), k = ks[i];
    if (k && space) { if (e.repeat) return; this.keys = true; this.last = ks[(i + (ks.includes(this.last) ? 1 : 0)) % ks.length]; this.last.size.u = 9; }
    else if (k) { const [x, y] = k.at(), n = e.shiftKey ? 24 : 6; this.touch(); this.keys = true; k.grab?.(); k.drag(x + d[0] * n, y + d[1] * n); this.last = k; }
    else if (d && s.nudge && s.nudge(d[0] - d[1]) !== false) this.touch();
    else {
      const b = this.box, h = this.hand ||= { x: b.x + b.w / 2, y: b.y + b.h / 2 }, n = e.shiftKey ? 40 : 14; h.seen = this.time;
      if (space) { if (!e.repeat) { h.on = true; this.down(h); } return; }
      h.x = clamp(h.x + d[0] * n, 4, this.w - 4); h.y = clamp(h.y + d[1] * n, 4, this.h - 4); if (h.on) this.move({ x: h.x, y: h.y });
    }
  }
  lift() { const h = this.hand; if (h?.on) { h.on = false; this.up({ x: h.x, y: h.y }); } }
  touch() { if (this.auto) { this.auto.dead = true; this.auto = null; this.tweens = []; } this.touched++; this.onTouch(); }
  find(p) {
    let best = null, bd = 1e9;
    for (const k of this.scene.live()) { const [x, y] = k.at(), d = Math.hypot(p.x - x, p.y - y); if (d < Math.max(k.r + 20, 40) && d < bd) { bd = d; best = k; } }
    return best;
  }
  down(p) {
    if (!this.scene) return; this.keys = false; this.p = p; this.touch();
    const k = this.find(p);
    if (k) { this.held = this.last = k; const [x, y] = k.at(); this.off = [x - p.x, y - p.y]; k.size.to(1.32); k.grab?.(); }
    else this.free = this.scene.down?.(p) !== false;
  }
  move(p) {
    this.p = p; if (!this.scene) return;
    if (this.held) { this.off[0] *= .9; this.off[1] *= .9; this.held.drag(p.x + this.off[0], p.y + this.off[1]); }
    else if (this.free) this.scene.move?.(p);
    this.cv.style.cursor = this.held ? 'grabbing' : this.find(p) ? 'grab' : this.scene.cursor || 'default';
  }
  up(p) {
    if (this.held) { this.held.size.to(1); this.held.drop?.(); this.held = null; navigator.vibrate?.(6); }
    else if (this.free) this.scene?.up?.(p);
    this.free = false;
  }
  get busy() { return !!(this.held || this.free); }
  use(scene) { this.scene = scene; this.hand = null; this.held = null; this.tweens = []; this.auto = null; }
  tick(dt) {
    this.time += dt;
    for (const w of [...this.tweens]) { w.t += dt; w.f(clamp(w.t / w.s, 0, 1)); if (w.t >= w.s) { this.tweens.splice(this.tweens.indexOf(w), 1); w.done(); } }
    if (this.goalBox) { const k = calm ? 1 : 1 - Math.exp(-dt * 11); for (const a of 'xywh') this.box[a] += (this.goalBox[a] - this.box[a]) * k; }
    const s = this.scene; if (!s) return;
    for (const p of s.springs) p.tick(dt); for (const k of s.knobs) k.size.tick(dt);
    s.T += dt; s.tick(dt);
  }
  draw() {
    const g = this.g, s = this.scene; g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.clearRect(0, 0, this.w, this.h);
    if (!s) return; s.draw(g, this.box);
    const calls = !this.stepTouched && !calm;
    for (const k of s.live()) {
      const [x, y] = k.at(), r = k.r * k.size.v;
      if (calls || this.auto) { const q = (this.time * .75) % 1.6; if (q < 1) { g.globalAlpha = (1 - q) * .8; disc(g, x, y, r + 26 * q, null, k.color || INK, 3); g.globalAlpha = 1; } }
      g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.arc(x, y + 3 * k.size.v, r, 0, TAU); g.fill();
      if (this.keys && k === this.last) disc(g, x, y, r + 8, null, '#0B3BDB', 4);
      disc(g, x, y, r, WHITE, INK, 2.6); disc(g, x, y, r * .42, k.color || INK);
      k.after?.(g, x, y, r);
    }
    const h = this.hand; if (h && this.time - h.seen < 8) { disc(g, h.x, h.y, h.on ? 13 : 18, 'rgba(255,255,255,.7)', '#0B3BDB', 4); disc(g, h.x, h.y, 3, '#0B3BDB'); }
  }
  // Smooth beats sharp: if frames keep coming late or take too long to draw, use fewer pixels.
  pace(ms, dt) {
    this.slow = (this.slow || 0) * .95 + (ms > 10 || dt > .024 ? .05 : 0); if (this.slow < .28 || this.held || this.sure) return;
    if (this.fine > 1) { this.fine = this.fine > 1.5 ? 1.5 : 1; this.slow = 0; this.cut = true; this.resize(this.w, this.h); }
    else if (this.cut && this.slow > .93) { this.sure = true; this.fine = undefined; this.resize(this.w, this.h); }        // a phone saving power runs at 30 whatever we do, so give the pixels back
  }
  resize(w, h) {
    this.fine ??= Math.min(2, window.devicePixelRatio || 1); this.w = w; this.h = h; this.dpr = this.fine;
    this.cv.width = Math.round(w * this.dpr); this.cv.height = Math.round(h * this.dpr); this.scene?.resized?.();
  }
}

export class Scene {
  constructor(st) { this.st = st; this.T = 0; this.springs = []; this.knobs = []; this.trayList = []; }
  sp(v, k, c) { const s = new Spring(v, k, c); this.springs.push(s); return s; }
  knob(o) { const k = { r: 15, size: new Spring(1, 320, 15), show: () => true, ...o }; this.knobs.push(k); return k; }
  live() { return this.knobs.filter(k => k.show()); }
  tray(list = []) { this.trayList = list; this.st.onTray(list); }
  get b() { return this.st.box; }
  // A square-unit view: [cx, cy] in units sits in the middle of the box; `span` units fit across the smaller side.
  view(span, cx = 0, cy = 0, b = this.b) {
    const s = Math.min(b.w, b.h) / span;
    return { s, cx: b.x + b.w / 2 - cx * s, cy: b.y + b.h / 2 + cy * s, X(p) { return [this.cx + p[0] * s, this.cy - p[1] * s]; }, U(x, y) { return [(x - this.cx) / s, (this.cy - y) / s]; } };
  }
  tick() {} draw() {}
}

// The hand that plays "Show me". Any touch from the person cancels it.
export class Auto {
  constructor(st) { this.st = st; this.dead = false; }
  hush() { this.dead = true; if (this.st.auto === this) this.st.auto = null; this.st.tweens = []; }
  run(secs, f, real) { return new Promise(done => { if (this.dead) return; this.st.tweens.push({ t: 0, s: Math.max(.001, calm && !real ? Math.min(secs, .4) : secs), f: t => { if (!this.dead) f(t); }, done: () => { if (!this.dead) done(); } }); }); }
  wait(s) { return this.run(s, () => {}, true); }
  to(spring, target, s = 1.1) { const a = spring.t; return this.run(s, t => spring.to(a + (target - a) * ease(t))); }
  set(o, k, target, s = 1.1) { const a = o[k]; return this.run(s, t => { o[k] = a + (target - a) * ease(t); }); }
  drag(knob, X, Y, s = 1.2) { const [x, y] = knob.at(); knob.grab?.(); return this.run(s, t => { const e = ease(t); knob.drag(x + (X - x) * e, y + (Y - y) * e); }).then(() => knob.drop?.()); }
  path(f, s = 2) { return this.run(s, t => f(ease(t)), true); }
  // tray controls
  item(i) { return this.st.scene.trayList[i]; }
  async press(i, gap = .5) { const it = this.item(i); it.el?.classList.add('down'); await this.wait(.14); it.fn(); it.el?.classList.remove('down'); await this.wait(gap); }
  range(i, target, s = 1.6) { const it = this.item(i), L = it.log, a = L ? Math.log(it.get()) : it.get(), b = L ? Math.log(target) : target; return this.run(s, t => { const v = a + (b - a) * ease(t); it.set(L ? Math.exp(v) : v); }).then(() => it.set(target)); }
}
