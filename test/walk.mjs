// Plays the whole journey in a real browser with "Show me", at laptop and phone size.
// node test/walk.mjs [only,these,stops] : set CHROME, PLAYWRIGHT and PICS if yours live elsewhere.
import { createRequire } from 'node:module'; const require = createRequire(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/x.js');
import { existsSync, readFileSync, mkdirSync } from 'node:fs';
import { serve } from '../tools/serve.mjs';
const { chromium } = require('playwright'), only = process.argv[2]?.split(','), PICS = process.env.PICS; if (PICS) mkdirSync(PICS, { recursive: true });
const web = await serve(), br = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const sig = '/tmp/sig/site/signature.js', SIG = existsSync(sig) ? readFileSync(sig, 'utf8') : '';
let bad = 0, n = 0;
async function walk(size, ids) {
  const [w, h] = size === 'L' ? [1440, 900] : [390, 844], pg = await br.newPage({ viewport: { width: w, height: h }, reducedMotion: process.env.CALM ? 'reduce' : 'no-preference' });
  let where = ''; const fail = m => { bad++; console.log('FAIL', size, where, m); };
  pg.on('pageerror', e => fail(e.message)); await pg.route('https://amogh-code.github.io/**', r => r.request().url().endsWith('signature.js') ? r.fulfill({ body: SIG, contentType: 'text/javascript' }) : r.abort());
  await pg.goto(web.url + 'play.html#' + ids[0]); await pg.waitForTimeout(300); await pg.evaluate(() => { document.fonts.ready; window.sst.manual(); });
  for (const id of ids) {
    const steps = await pg.evaluate(id => { const s = window.sst; s.start(s.stops.findIndex(x => x.id === id)); return s.stops[s.at].steps.length; }, id);
    for (let k = 0; k < steps; k++) {
      where = id + ' ' + k; n++;
      const r = await pg.evaluate(async k => { const s = window.sst; if (s.step !== k) s.enter(k); await s.run(.7); const early = s.solved || s.stops[s.at].steps[k].goal(s.scene); s.show(); let t = 0; while (!s.solved && t < 40) { await s.run(.5, 24); t += .5; } await s.run(.4); const o = document.querySelector('#say').getBoundingClientRect(), wide = document.documentElement.scrollWidth > innerWidth + 1; return { early, ok: s.solved, t, wide, say: o.right > innerWidth + 1 }; }, k);
      if (r.early) fail('solved before anyone touched it'); if (!r.ok) fail('"Show me" does not finish it'); if (r.wide || r.say) fail('runs off the side');
      if (PICS) await pg.screenshot({ path: `${PICS}/${id}-${k}-${size}.png` });
      await pg.evaluate(() => window.sst.next());
    }
    if (await pg.evaluate(() => document.getElementById('end').hidden)) fail('no ending'); if (PICS) await pg.screenshot({ path: `${PICS}/${id}-end-${size}.png` });
  }
  await pg.close();
}
const pg = await br.newPage(); await pg.goto(web.url + 'play.html'); const all = (await pg.evaluate(() => window.sst.stops.map(s => s.id))).filter(i => !only || only.includes(i)); await pg.close();
const parts = 3, jobs = []; for (const size of ['L', 'S']) for (let i = 0; i < parts; i++) { const q = all.filter((_, k) => k % parts === i); if (q.length) jobs.push(walk(size, q)); }
await Promise.all(jobs); await br.close(); web.close(); console.log(`${n} steps walked, ${bad} problems`); process.exit(bad ? 1 : 0);
