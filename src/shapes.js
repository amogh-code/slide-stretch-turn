// An auto-rickshaw to push around the plane, because it's obvious when it's tilted, leaning or backwards.
import { fill, line, INK, WHITE, disc } from './draw.js';
const BODY = [[-.95, .22], [-.95, .62], [.62, .62], [.98, .5], [.98, .22]], HOOD = [[-.95, .62], [-.93, 1.05], [-.78, 1.2], [.34, 1.2], [.62, .62]], GAP = [[-.3, .66], [-.3, 1.04], [.26, 1.04], [.46, .66]];
const ring = (x, y, r) => Array.from({ length: 21 }, (_, i) => [x + r * Math.cos(i * Math.PI / 10), y + r * Math.sin(i * Math.PI / 10)]);
export const RICK = [...BODY, ...HOOD];
export function rick(g, f, ghost) {
  const m = a => a.map(f);
  if (ghost) { for (const s of [BODY, HOOD, ring(-.6, .16, .19), ring(.72, .16, .19)]) line(g, m(s), INK, 2.2, true, [7, 7]); return; }
  fill(g, m(HOOD), INK); fill(g, m(BODY), WHITE); line(g, m(BODY), INK, 3, true); fill(g, m(GAP), WHITE); line(g, m(GAP), INK, 2, true);
  line(g, m([[-.95, .42], [.98, .4]]), INK, 2); for (const x of [-.6, .72]) { fill(g, m(ring(x, .16, .19)), INK); fill(g, m(ring(x, .16, .08)), WHITE); }
}
