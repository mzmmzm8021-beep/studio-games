// يتأكد إن كل درجة معروضة على صفحة الألعاب = الدرجة اللي في public-scores.json
// الاستخدام: node scripts/check-scores.mjs            (ملفات محلية)
//            node scripts/check-scores.mjs --live     (الصفحة الحية على المرآة)
import { readFile } from 'node:fs/promises';
const live = process.argv.includes('--live');
const base = live ? 'https://mzmmzm8021-beep.github.io/studio-games/' : './';
const getText = async (p) => {
  if (!live) return await readFile(p.replace(/^\.\//, ''), 'utf8');
  const r = await fetch(base + p.replace(/^\.\//, '') + (live ? '?v=' + Date.now() : ''), { headers: { 'cache-control': 'no-cache' } });
  if (!r.ok) throw new Error(p + ' -> ' + r.status);
  return await r.text();
};
const file = JSON.parse(await getText('./public-scores.json'));
const html = await getText('./index.html');
const cards = [...html.matchAll(/<div class="title">([^<]+)<\/div>([\s\S]{0,260}?)<div class="play">/g)]
  .map((m) => ({ title: m[1].trim(), score: (m[2].match(/درجة (\d+)/) || [])[1] }));
let ok = 0; const bad = [];
for (const g of file.games || []) {
  const c = cards.find((x) => x.title === g.name && x.score != null) || cards.find((x) => x.title === g.name);
  if (!c) { bad.push(g.name + ': مفيش كارت'); continue; }
  if (Number(c.score) !== g.score) { bad.push(g.name + ': الكارت ' + c.score + ' والملف ' + g.score); continue; }
  ok++;
}
console.log((live ? 'لايف' : 'محلي') + ': ' + ok + '/' + (file.games || []).length + ' درجة مطابقة للملف' + (bad.length ? ' · مشاكل: ' + bad.join(' | ') : ' · صفر اختلاف'));
if (bad.length) process.exit(1);
