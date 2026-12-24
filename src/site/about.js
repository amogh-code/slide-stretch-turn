import { $, all } from './kit.js';
// ---------- five people who struggled: slide the year
const who = all('#year article'), T = who.map(a => +a.dataset.y), when = $('#when'), show = v => { let k = 0; T.forEach((t, i) => { if (Math.abs(t - v) < Math.abs(T[k] - v)) k = i; }); who.forEach((a, i) => { a.hidden = i !== k; }); all('#years button').forEach((b, i) => b.classList.toggle('on', i === k)); when.setAttribute('aria-valuetext', `${T[k]}, ${who[k].querySelector('b').textContent}`); return k; };
$('#years').append(...T.map(t => { const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.textContent = t; b.style.setProperty('--x', (t - 1500) / 450); b.onclick = () => { when.value = t; show(t); }; return b; }));
when.addEventListener('input', () => show(+when.value)); when.addEventListener('change', () => { when.value = T[show(+when.value)]; });
when.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (d) { e.preventDefault(); const k = Math.max(0, Math.min(T.length - 1, show(+when.value) + d)); when.value = T[k]; show(T[k]); } }); show(+when.value);
