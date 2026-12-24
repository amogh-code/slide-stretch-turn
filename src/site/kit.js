// Shared by the pages around the journey: a canvas that only draws when it is on screen and something moved.
import { Spring, calm } from '../lib.js';
export const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
const toys = [];
export class Toy {
  constructor(cv) {
    this.cv = cv; this.g = cv.getContext('2d'); this.springs = []; this.on = false; this.dirty = true; toys.push(this);
    new IntersectionObserver(e => { this.on = e[e.length - 1].isIntersecting; }, { threshold: .02 }).observe(cv); new ResizeObserver(() => this.size()).observe(cv);
  }
  sp(v, k, c) { const s = new Spring(v, k, c); this.springs.push(s); return s; }
  size() { const d = Math.min(2, devicePixelRatio || 1); this.w = this.cv.clientWidth; this.h = this.cv.clientHeight; this.cv.width = this.w * d; this.cv.height = this.h * d; this.d = d; this.dirty = true; }
  // f(x, y) while a pointer is down. A finger that lands on the handle, grip(x, y), moves it; a finger anywhere else still scrolls the page.
  hold(f, grip) { this.cv.addEventListener('touchstart', e => { const r = this.cv.getBoundingClientRect(), t = e.touches[0]; if (e.touches.length === 1 && e.cancelable && grip(t.clientX - r.left, t.clientY - r.top)) e.preventDefault(); }, { passive: false }); let id = null; const at = e => { const r = this.cv.getBoundingClientRect(); f(e.clientX - r.left, e.clientY - r.top); this.dirty = true; }, c = this.cv; c.addEventListener('pointerdown', e => { id = e.pointerId; c.setPointerCapture(id); at(e); }); c.addEventListener('pointermove', e => { if (e.pointerId === id) at(e); }); const up = () => { if (id !== null) { id = null; this.dirty = true; } }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); }
  tick(dt) { let live = this.dirty || this.busy; for (const s of this.springs) { if (!s.still) live = true; s.tick(dt); } if (this.step?.(dt)) live = true; if (live && this.w) { this.dirty = false; const g = this.g; g.setTransform(this.d, 0, 0, this.d, 0, 0); g.clearRect(0, 0, this.w, this.h); this.draw(g, this.w, this.h); } }
}
let last = 0; const frame = now => { requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; for (const t of toys) if (t.on) t.tick(dt); };
export const go = () => { requestAnimationFrame(frame); document.fonts?.ready.then(() => toys.forEach(t => { t.dirty = true; })); };
addEventListener('keydown', e => { if (e.key === 'Enter' && !e.target.closest('a,button,summary,input') && !e.metaKey && !e.ctrlKey) location.href = 'play.html'; });
export { calm };
