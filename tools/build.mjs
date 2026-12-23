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
copyFileSync('src/index.html', 'docs/index.html');
for (const f of ['icon.svg', 'share.png']) if (existsSync('src/' + f)) copyFileSync('src/' + f, 'docs/' + f);
if (existsSync('src/shots')) { mkdirSync('docs/shots'); for (const f of readdirSync('src/shots')) copyFileSync('src/shots/' + f, 'docs/shots/' + f); }
W('docs/.nojekyll', '');
console.log('built', (R('docs/app.js').length / 1024 | 0) + ' KB js', (css.length / 1024 | 0) + ' KB css');
