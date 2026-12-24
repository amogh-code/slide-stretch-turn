import { TAU, clamp, C } from '../lib.js'; import { INK, PALE, WHITE, SLIDE, STRETCH, TURN, FAINT, SOFT, line, disc, text, round } from '../draw.js';
import { light } from '../stops/curved.js'; import { Walk, HOME } from '../roots.js'; import { $, Toy, go, calm } from './kit.js';
// ---------- one frame, timed on this device
const f = new Toy($('#frame')), y = f.sp(3.1, 150, 13); let finger = 3.1, cost = [0, 0, 0], n = 0;
f.busy = true; const aim = v => { finger = clamp(v, 1.6, 7); y.to(finger); $('#frame').setAttribute('aria-valuenow', finger.toFixed(1)); }; const U = () => Math.min(f.h / 15, f.w / 15);
f.hold((X, Y) => aim((f.h / 2 - Y) / U()), X => X < Math.max(80, f.w * .3)); $('#frame').addEventListener('keydown', e => { const d = { ArrowUp: .25, ArrowRight: .25, ArrowDown: -.25, ArrowLeft: -.25 }[e.key]; if (d) { e.preventDefault(); aim(finger + d); } });
f.draw = (g, w, h) => {
  const t0 = performance.now(), r = light(Math.max(.02, y.v), 30), t1 = performance.now(), u = U(), x = w * .58, c = h / 2, P = ([a, b]) => [x + a * u, c - b * u];
  disc(g, x, c, u * 2.6, null, FAINT, 2); disc(g, x, c, u, INK); line(g, r.path.map(P), STRETCH, 6); const hx = Math.max(26, w * .07), s = P([0, y.v])[1], F = P([0, finger])[1]; line(g, [[hx, F], [hx, s]], SOFT, 2, false, [4, 6]); disc(g, hx, s + 3, 17, 'rgba(0,0,0,.3)'); disc(g, hx, s, 17, WHITE, INK, 3); disc(g, hx, s, 7, STRETCH);
  text(g, r.fell ? 'it fell in' : `bent ${Math.round(r.bend * 360 / TAU)}°`, w - 16, 30, { size: w < 500 ? 24 : 32, align: 'right', color: STRETCH }); cost[0] += t1 - t0; cost[1] += performance.now() - t1; if (++n >= 45) { const ms = (cost[0] + cost[1]) / n; $('#spent').innerHTML = `Your device just used <b>${ms < .1 ? 'under 0.1' : ms.toFixed(1)} ms</b> of 16.7. The rest is spare.`; $('#spentBar').style.width = clamp(ms / 16.7 * 100, .6, 100) + '%'; cost = [0, 0, 0]; n = 0; f.dirty = true; if (calm) f.busy = false; }
};
// ---------- Arnold's proof, walking
const p = new Toy($('#proof')), DOT = [SLIDE, STRETCH, TURN, INK, WHITE]; let W = new Walk(2), rest = 0, said = '';
p.step = dt => { if (calm && !W.done) while (!W.done) one(); if (W.done) { if (!said) { said = 1; $('#proofSay').textContent = 'The roots are home. Three answers aren’t. So no formula of roots can be right.'; } rest += dt; if (rest > 5 && !calm) { W = new Walk(2); rest = 0; said = ''; $('#proofSay').textContent = 'Five answers walk round each other. Green shows the formula’s roots.'; } return rest < .1; } const k = Math.max(1, Math.round(16 * 240 * dt / 13)); for (let i = 0; i < k && !W.done; i++) one(); return true; };
let q = 0; const one = () => { W.step(); if (q++ % 5 === 0) W.rad.forEach((z, k) => W.trail[k].push(z)); };
p.draw = (g, w, h) => {
  const wide = w > h, box = wide ? [[0, 0, w * .5 - 8, h], [w * .5 + 8, 0, w * .5 - 8, h]] : [[0, 0, w, h * .56 - 7], [0, h * .56 + 7, w, h * .44 - 7]]; for (const b of box) { round(g, b[0] + 1.5, b[1] + 1.5, b[2] - 3, b[3] - 3, 9); g.fillStyle = PALE; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); }
  const [a, b] = box, s = Math.min(a[2], a[3]) / 3.9, x = a[0] + a[2] / 2, y = a[1] + a[3] / 2, r = clamp(s * .16, 9, 19), P = z => [x + z[0] * s, y - z[1] * s]; HOME.forEach((z, i) => { disc(g, ...P(z), r * 1.65, null, INK, 6); disc(g, ...P(z), r * 1.65, null, DOT[i], 3); }); W.R.forEach((z, i) => disc(g, ...P(z), r, DOT[i], INK, 3));
  W.rad.forEach((z, k) => { const cw = b[2] / 2, X = b[0] + cw * (k + .5), Y = b[1] + b[3] / 2, T = W.trail[k], m = Math.max(1.1, ...T.map(C.abs)), S = Math.min(cw, b[3]) * .4 / m, Z = z => [X + z[0] * S, Y - z[1] * S]; line(g, [[X - cw * .42, Y], [X + cw * .42, Y]], FAINT, 2); line(g, T.map(Z), TURN, 2.5); disc(g, ...Z(W.rad0[k]), r * 1.4, null, INK, 5); disc(g, ...Z(W.rad0[k]), r * 1.4, null, TURN, 2.5); disc(g, ...Z(z), r * .85, TURN, INK, 2.5); });
  text(g, 'the five answers', a[0] + 16, a[1] + 24, { size: w < 600 ? 18 : 23, align: 'left' }); text(g, 'the formula’s roots', b[0] + 16, b[1] + 24, { size: w < 600 ? 18 : 23, align: 'left', color: TURN });
};
go();
