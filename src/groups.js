// The 17 ways to repeat a drawing, from the International Tables for Crystallography.
// Each move is [a, b, c, d, e, f]: (x, y) goes to (ax + by + e, cx + dy + f), in cell units.
const I = [1, 0, 0, 1, 0, 0], h = .5, half = [-1, 0, 0, -1, 0, 0], mx = [-1, 0, 0, 1, 0, 0], my = [1, 0, 0, -1, 0, 0];
const P4 = [I, half, [0, -1, 1, 0, 0, 0], [0, 1, -1, 0, 0, 0]], P3 = [I, [0, -1, 1, -1, 0, 0], [-1, 1, -1, 0, 0, 0]], M1 = [[0, -1, -1, 0, 0, 0], [-1, 1, 0, 1, 0, 0], [1, 0, 1, -1, 0, 0]], M2 = [[0, 1, 1, 0, 0, 0], [1, -1, 0, -1, 0, 0], [-1, 0, -1, 1, 0, 0]], neg = L => L.map(m => m.map(v => -v || 0)), cen = L => [...L, ...L.map(m => [...m.slice(0, 4), m[4] + h, m[5] + h])];
export const GROUPS = [
  ['p1', 'o', [I]], ['p2', 'o', [I, half]], ['pm', 'r', [I, mx]], ['pg', 'r', [I, [-1, 0, 0, 1, 0, h]]], ['cm', 'r', cen([I, mx])], ['pmm', 'r', [I, half, mx, my]], ['pmg', 'r', [I, half, [-1, 0, 0, 1, h, 0], [1, 0, 0, -1, h, 0]]], ['pgg', 'r', [I, half, [-1, 0, 0, 1, h, h], [1, 0, 0, -1, h, h]]], ['cmm', 'r', cen([I, half, mx, my])],
  ['p4', 's', P4], ['p4m', 's', [...P4, mx, my, [0, 1, 1, 0, 0, 0], [0, -1, -1, 0, 0, 0]]], ['p4g', 's', [...P4, [-1, 0, 0, 1, h, h], [1, 0, 0, -1, h, h], [0, 1, 1, 0, h, h], [0, -1, -1, 0, h, h]]],
  ['p3', 'h', P3], ['p3m1', 'h', [...P3, ...M1]], ['p31m', 'h', [...P3, ...M2]], ['p6', 'h', [...P3, ...neg(P3)]], ['p6m', 'h', [...P3, ...neg(P3), ...M1, ...M2]],
];
export const CELL = { o: [1, 0, 1 / 3, .92], r: [1.18, 0, 0, .86], s: [1, 0, 0, 1], h: [1.08, 0, -.54, 1.08 * Math.sqrt(3) / 2] };      // two edges of the cell
export const compose = (p, q) => [p[0] * q[0] + p[1] * q[2], p[0] * q[1] + p[1] * q[3], p[2] * q[0] + p[3] * q[2], p[2] * q[1] + p[3] * q[3], p[0] * q[4] + p[1] * q[5] + p[4], p[2] * q[4] + p[3] * q[5] + p[5]];
// Shuffles of n things: p[i] is where the thing in place i goes.
export const after = (p, q) => p.map(i => q[i]);
export const back = p => { const o = []; p.forEach((v, i) => { o[v] = i; }); return o; };
export const leftover = (a, b) => after(after(after(a, b), back(a)), back(b));
export function shuffles(n) { let o = [[]]; for (let k = 0; k < n; k++) o = o.flatMap(p => Array.from({ length: k + 1 }, (_, i) => [...p.slice(0, i), k, ...p.slice(i)])); return o; }
export function leftovers(G) { const S = new Map(); for (const a of G) for (const b of G) { const c = leftover(a, b); S.set(c.join(''), c); } let grew = true; while (grew) { grew = false; for (const a of [...S.values()]) for (const b of [...S.values()]) { const c = after(a, b), k = c.join(''); if (!S.has(k)) { S.set(k, c); grew = true; } } } return [...S.values()]; }
