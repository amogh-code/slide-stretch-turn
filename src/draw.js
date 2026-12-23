// The look: a slide rule. Yellow stock, black engraving, white parts move.
import { TAU, fmt } from './lib.js';
export const INK = '#000', PAPER = '#F5E76B', PALE = '#FAF2AC', WHITE = '#FFF';
export const SLIDE = '#0B3BDB', STRETCH = '#D0112B', TURN = '#00734D', FAINT = 'rgba(0,0,0,.16)', SOFT = 'rgba(0,0,0,.45)';
export const FACE = '"Routed Gothic", KaTeX_Main, sans-serif', WIDE = '"Routed Gothic Wide", KaTeX_Main, sans-serif';

export function line(g, pts, color = INK, w = 2, close = false, dash) {
  if (pts.length < 2) return;
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  if (close) g.closePath();
  g.strokeStyle = color; g.lineWidth = w; g.lineCap = g.lineJoin = 'round';
  if (dash) g.setLineDash(dash); g.stroke(); if (dash) g.setLineDash([]);
}
export function fill(g, pts, color) {
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath(); g.fillStyle = color; g.fill();
}
export function disc(g, x, y, r, color = INK, ring, w = 2.5) {
  g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU);
  if (color) { g.fillStyle = color; g.fill(); }
  if (ring) { g.strokeStyle = ring; g.lineWidth = w; g.stroke(); }
}
export function text(g, s, x, y, o = {}) {
  const { size = 17, color = INK, align = 'center', base = 'middle', face = FACE, halo, rot } = o;
  g.save(); g.translate(x, y); if (rot) g.rotate(rot);
  g.font = `${size}px ${face}`; g.textAlign = align; g.textBaseline = base;
  if (halo) { g.strokeStyle = halo; g.lineWidth = size * .34; g.lineJoin = 'round'; g.strokeText(s, 0, 0); }
  g.fillStyle = color; g.fillText(s, 0, 0); g.restore();
}
export function arrow(g, x1, y1, x2, y2, color = INK, w = 4, head) {
  const d = Math.hypot(x2 - x1, y2 - y1); if (d < 1) return;
  const h = Math.min(head || w * 3.4, d * .7), ux = (x2 - x1) / d, uy = (y2 - y1) / d, bx = x2 - ux * h, by = y2 - uy * h;
  line(g, [[x1, y1], [bx, by]], color, w);
  fill(g, [[x2, y2], [bx - uy * h * .52, by + ux * h * .52], [bx + uy * h * .52, by - ux * h * .52]], color);
}
// A hop from a to b above (or below) a line, with an arrowhead: one move on the number line.
export function hop(g, x1, x2, y, h, color, w = 4) {
  if (Math.abs(x2 - x1) < 3) return;
  const mx = (x1 + x2) / 2, pts = [];
  for (let i = 0; i <= 28; i++) { const t = Math.PI * i / 28; pts.push([mx - Math.cos(t) * (x2 - x1) / 2 * 1, y - Math.sin(t) * h]); }
  line(g, pts.slice(0, 27), color, w);
  const a = pts[24], b = pts[28], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d, s = w * 2.6;
  fill(g, [[b[0], b[1]], [b[0] - ux * s - uy * s * .6, b[1] - uy * s + ux * s * .6], [b[0] - ux * s + uy * s * .6, b[1] - uy * s - ux * s * .6]], color);
}
export function round(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

// Engraved ruler ticks. pos(n) gives the screen x of number n.
export function ticks(g, pos, x0, x1, y, dir, unit, o = {}) {
  const { color = INK, size = 19, h = 26, from = -1e9, to = 1e9, label = fmt, max = 4000, gap = 46, min = 0 } = o;
  const steps = [1, 2, 5]; let step = 1, k = 0;
  const px = Math.abs(unit);
  if (px < 1e-9) return;
  // choose label spacing so numbers never touch
  let p = Math.pow(10, Math.floor(Math.log10(gap / px))); step = p;
  while (step * px < gap) { k++; step = p * steps[k % 3] * Math.pow(10, Math.floor(k / 3)); }
  if (step < min) step = min;
  const sub = step / (Math.round(step / Math.pow(10, Math.floor(Math.log10(step) + 1e-9))) === 2 ? 4 : 10);
  const inv = X => (X - pos(0)) / unit;
  let a = inv(x0), b = inv(x1); if (a > b) [a, b] = [b, a];
  a = Math.max(a, from); b = Math.min(b, to);
  const i0 = Math.ceil(a / sub - 1e-6), i1 = Math.floor(b / sub + 1e-6); if (i1 - i0 > max) return;
  const per = Math.round(step / sub), dec = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  g.strokeStyle = color; g.lineCap = 'butt';
  for (let i = i0; i <= i1; i++) {
    const X = pos(i * sub), main = i % per === 0, half = per % 2 === 0 && i % (per / 2) === 0;
    if (sub * px < 3.2 && !main && !half) continue;
    g.lineWidth = main ? 2.4 : 1.3;
    g.beginPath(); g.moveTo(X, y); g.lineTo(X, y + dir * h * (main ? 1 : half ? .66 : .4)); g.stroke();
    if (main) text(g, label(i * sub, dec), X, y + dir * (h + size * .78), { size, color });
  }
}
export function ruler(g, x, y, w, h, color) {
  g.save(); g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = 0; g.shadowOffsetY = 4 * (window.devicePixelRatio || 1);
  round(g, x, y, w, h, 5); g.fillStyle = color; g.fill(); g.restore();
  round(g, x, y, w, h, 5); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
}
export function grid(g, v, b, color = FAINT, step = 1, w = 1) {
  b = { x: -4, y: -4, w: innerWidth + 8, h: innerHeight + 8 };
  const x0 = Math.floor((b.x - v.cx) / v.s / step) * step, x1 = (b.x + b.w - v.cx) / v.s, y0 = Math.floor((v.cy - b.y - b.h) / v.s / step) * step, y1 = (v.cy - b.y) / v.s;
  g.strokeStyle = color; g.lineWidth = w; g.beginPath();
  for (let x = x0; x <= x1 + step; x += step) { const X = v.cx + x * v.s; g.moveTo(X, b.y); g.lineTo(X, b.y + b.h); }
  for (let y = y0; y <= y1 + step; y += step) { const Y = v.cy - y * v.s; g.moveTo(b.x, Y); g.lineTo(b.x + b.w, Y); }
  g.stroke();
}
export function axes(g, v, b, o = {}) {
  b = { x: -4, y: -4, w: innerWidth + 8, h: innerHeight + 8 };
  line(g, [[b.x, v.cy], [b.x + b.w, v.cy]], INK, 2.2); if (!o.flat) line(g, [[v.cx, b.y], [v.cx, b.y + b.h]], INK, 2.2);
}
export const mix = (a, b, t) => {
  const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b);
  return '#' + A.map((x, i) => Math.round(x + (B[i] - x) * Math.max(0, Math.min(1, t))).toString(16).padStart(2, '0')).join('');
};
export const hue = (a, l = .56, c = .17) => `oklch(${l} ${c} ${a * 360 / TAU + 145})`;
// One line of text in several colours, centred on x.
export function runs(g, parts, x, y, size = 40, face = FACE, max = 1e9) {
  g.save(); g.font = `${size}px ${face}`; g.textBaseline = 'middle'; g.textAlign = 'left';
  let w = 0; for (const p of parts) w += g.measureText(p[0]).width;
  if (w > max) { size *= max / w; w = max; g.font = `${size}px ${face}`; }
  let X = x - w / 2; for (const p of parts) { g.fillStyle = p[1] || INK; g.fillText(p[0], X, y); X += g.measureText(p[0]).width; }
  g.restore(); return w;
}
