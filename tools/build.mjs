// Bundles the site into docs/. Formulas are typeset here, so the page ships no maths library.
import { build } from 'esbuild';
import katex from 'katex';
import { readFileSync as R, writeFileSync as W, mkdirSync, copyFileSync, readdirSync, rmSync, existsSync } from 'node:fs';
import page from '../src/page.js';
rmSync('docs', { recursive: true, force: true }); mkdirSync('docs/fonts', { recursive: true });
const html = {};
for (const [k, v] of Object.entries(page)) html[k] = katex.renderToString(v, { trust: true, strict: false, output: 'html', displayMode: false }).replace(/ style=""/g, '');
W('src/page.gen.js', '// Made by tools/build.mjs\nexport default ' + JSON.stringify(html) + ';\n');
await build({ entryPoints: ['src/app.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', outfile: 'docs/app.js', loader: { '.txt': 'text', '.json': 'json', '.jpg': 'dataurl', '.png': 'dataurl' }, legalComments: 'none' });
const used = /KaTeX_(Main-Regular|Main-Italic|Math-Italic|AMS-Regular|Size1-Regular|Size2-Regular|Size3-Regular)/;
let css = R('node_modules/katex/dist/katex.css', 'utf8').replace(/@font-face\s*\{[^}]*\}/g, f => used.test(f) ? f.replace(/src:[^;]*;/, m => 'src: ' + m.match(/url\([^)]*woff2\)/)[0] + ' format("woff2"); font-display: block;') : '');
css = (await build({ stdin: { contents: css + '\n' + R('src/style.css', 'utf8'), loader: 'css' }, minify: true, write: false, bundle: false, target: ['chrome115', 'safari16', 'firefox115'] })).outputFiles[0].text;
W('docs/app.css', css);
for (const f of readdirSync('node_modules/katex/dist/fonts')) if (f.endsWith('.woff2') && used.test(f)) copyFileSync('node_modules/katex/dist/fonts/' + f, 'docs/fonts/' + f);
for (const f of readdirSync('src/fonts')) copyFileSync('src/fonts/' + f, 'docs/fonts/' + f);
copyFileSync('src/play.html', 'docs/play.html');
// ---------- the start page and How it works: small, and they never load the journey itself
await build({ entryPoints: ['src/start/start.js'], bundle: true, minify: true, treeShaking: true, format: 'iife', target: 'es2020', outfile: 'docs/start.js', define: { STOPS: JSON.stringify(Object.keys(page)) }, loader: { '.txt': 'text', '.json': 'json', '.jpg': 'dataurl', '.png': 'dataurl' }, legalComments: 'none' });
const kat = css.slice(0, css.lastIndexOf('@font-face{font-family:Routed Gothic;'));
W('docs/start.css', (await build({ stdin: { contents: R('src/start/start.css', 'utf8'), loader: 'css' }, minify: true, write: false, target: ['chrome115', 'safari16', 'firefox115'] })).outputFiles[0].text + kat);
const tex = k => `<span>${html[k].replace('class="katex"', 'class="katex" aria-hidden="true"')}</span>`, about = JSON.parse(R('project.json', 'utf8')), esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const facts = Object.fromEntries(readdirSync('src/stops').flatMap(f => [...R('src/stops/' + f, 'utf8').matchAll(/id: '(\w+)', name: '([^']+)'[\s\S]*?from: \['([^']+)', '([^']+)'\]/g)].map(m => [m[1], m.slice(2)])));
const li = (t, u) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(t)}</a></li>`;
W('docs/index.html', R('src/start/index.html', 'utf8').replace('{{few}}', ['euler', 'primes', 'quantum'].map(tex).join('')).replace('{{lines}}', Object.keys(page).map(tex).join('')));
W('docs/how.html', R('src/start/how.html', 'utf8').replace('{{research}}', about.research.map(r => `<li>${esc(r.text)} <a href="${r.url}" target="_blank" rel="noopener">${esc(r.source)}</a></li>`).join('')).replace('{{facts}}', Object.keys(page).filter(k => facts[k]).map(k => li(facts[k][0] + ': ' + facts[k][1], facts[k][2])).join('')));
for (const f of ['icon.svg', 'share.png']) if (existsSync('src/' + f)) copyFileSync('src/' + f, 'docs/' + f);
if (existsSync('src/shots')) { mkdirSync('docs/shots'); for (const f of readdirSync('src/shots')) copyFileSync('src/shots/' + f, 'docs/shots/' + f); }
W('docs/.nojekyll', '');
console.log('start page', (R('docs/start.js').length / 1024 | 0) + ' KB,', Object.keys(facts).length, 'facts'); console.log('built', (R('docs/app.js').length / 1024 | 0) + ' KB js', (css.length / 1024 | 0) + ' KB css');
