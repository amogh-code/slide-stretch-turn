// node tools/shot.mjs <stop> <step|end|page> [w] [h] [show] : one picture of one step, for looking at.
import { createRequire } from 'node:module'; const require = createRequire('/opt/node22/lib/node_modules/x.js');
import { readFileSync } from 'node:fs';
import { serve } from './serve.mjs';
const { chromium } = require('playwright');
const jobs = process.argv.slice(2).map(j => j.split(','));
const web = await serve();
const SIG = readFileSync('/tmp/sig/site/signature.js', 'utf8');
const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
await Promise.all(jobs.map(async ([id, step, size = 'L', act = 'show', secs = '3']) => {
  const [w, h] = size === 'L' ? [1440, 900] : [390, 844];
  const pg = await br.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }); pg.on('pageerror', e => console.log(id, step, 'ERR', e.message)); pg.on('console', m => m.type() === 'error' && console.log(id, step, 'CON', m.text()));
  await pg.route('https://amogh-code.github.io/**', r => r.request().url().endsWith('signature.js') ? r.fulfill({ body: SIG, contentType: 'text/javascript' }) : r.fulfill({ path: '/tmp/sig/site/fonts/ui.woff2', contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' } }));
  await pg.goto(web.url + (id === 'home' ? '' : '#' + id)); await pg.waitForTimeout(350);
  await pg.evaluate(async ([id, step, act, secs]) => {
    await document.fonts.ready; const s = window.sst; s.manual();
    if (id === 'home') { await s.run(1); return; }
    if (step === 'page') { s.openPage(false); return; }
    if (step === 'end') { s.enter(0); s.finish(); await s.run(.5); return; }
    s.jump(+step); await s.run(.8); if (act === 'show') { s.show(); await s.run(+secs); }
  }, [id, step, act, secs]);
  await pg.waitForTimeout(150); await pg.screenshot({ path: `/tmp/shots/${id}-${step}-${size}-${act}.png` }); await pg.close();
}));
await br.close(); web.close();
