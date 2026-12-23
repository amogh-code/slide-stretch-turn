// Takes the three pictures on the How it works page. Run after a build, then build again.
import { createRequire } from 'node:module'; const require = createRequire(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/x.js');
import { serve } from './serve.mjs'; const { chromium } = require('playwright');
const web = await serve(), br = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const snap = async (n, f) => { const pg = await br.newPage({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 1.5 }); await pg.route('https://amogh-code.github.io/**', r => r.abort()); await pg.goto(web.url + 'play.html#slide'); await pg.waitForTimeout(400); await pg.evaluate(f); await pg.screenshot({ path: `src/shots/how${n}.png` }); await pg.close(); };
await snap(1, async () => { const s = window.sst; s.manual(); s.start(0); s.scene.off.to(2.4); s.st.stepTouched = true; await s.run(1.2); });
await snap(2, async () => { const s = window.sst; s.manual(); s.start(1); s.st.touch(); for (const k of s.scene.live()) { const [x, y] = k.at(); k.drag(x + 150, y); } await s.run(1.2); });
await snap(3, async () => { const s = window.sst; s.start(1); s.finish(); await new Promise(r => setTimeout(r, 1400)); });
await br.close(); web.close();
