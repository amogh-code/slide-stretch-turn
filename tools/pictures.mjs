// Takes every real screenshot on the site, on both sizes. Run after a build, then build again.
import { createRequire } from 'node:module'; const require = createRequire(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/x.js');
import { writeFileSync } from 'node:fs'; import { serve } from './serve.mjs'; const { chromium } = require('playwright');
const web = await serve(), br = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] }), press = await br.newPage();
const save = async (png, name, w) => { const d = await press.evaluate(async ([b, w]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * i.height / i.width); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/webp', .86); }, [png.toString('base64'), w]); writeFileSync(`src/shots/${name}.webp`, Buffer.from(d.split(',')[1], 'base64')); };
const open = async (w, h, phone) => { const cx = await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: phone, hasTouch: phone }), pg = await cx.newPage(); await pg.route('https://amogh-code.github.io/**', r => r.abort()); await pg.goto(web.url + 'play.html#slide'); await pg.waitForTimeout(400); await pg.evaluate(() => window.sst.manual()); return pg; };
// the three beats: move it, miss it, get it
for (const [tag, w, h, phone, out] of [['', 960, 600, false, 1440], ['-p', 390, 640, true, 780]]) {
  const pg = await open(w, h, phone), snap = async (n, f) => { await pg.evaluate(f); await pg.waitForTimeout(80); await save(await pg.screenshot(), `do${n}${tag}`, out); };
  await snap(1, async () => { const s = window.sst; s.start(0); s.scene.off.to(2.4); s.st.stepTouched = true; await s.run(1.2); });
  await snap(2, async () => { const s = window.sst; s.start(1); s.st.touch(); const k = s.scene.live()[0], [x, y] = k.at(); k.drag(x + innerWidth * .15, y); await s.run(1.2); });
  await snap(3, async () => { const s = window.sst; s.start(11); s.finish(); await s.run(.2); await new Promise(r => setTimeout(r, 1200)); });
}
// one real moment from each stop: [stop, step, seconds of Show me; none means play it to the end]
const BEST = { slide: [1], stretch: [0], undo: [2], log: [1], i: [1], plane: [0], forever: [2], circle: [1], steep: [0], area: [1], e: [0], euler: [2], fourier: [0, 6.2], future: [2], matrix: [5], eigen: [3], learn: [2], lock: [3], infinity: [0], heat: [0], curved: [3], quantum: [1], primes: [2], symmetry: [1], quintic: [3, 3] };
for (const [tag, w, h, phone, out] of [['', 900, 562, false, 720], ['-p', 390, 560, true, 480]]) { const pg = await open(w, h, phone); for (const [id, [k, secs]] of Object.entries(BEST)) {
  await pg.evaluate(async ([id, k, secs]) => { const s = window.sst; s.start(s.stops.findIndex(x => x.id === id)); s.jump(k); await s.run(.6); s.show(); let t = 0; while (secs ? t < secs : !s.solved && t < 40) { await s.run(.25); t += .25; } if (!secs) await s.run(id === 'primes' ? 2 : .6); }, [id, k, secs]); await pg.waitForTimeout(60); await save(await pg.screenshot(), 'stop-' + id + tag, out);
} }
await br.close(); web.close();
