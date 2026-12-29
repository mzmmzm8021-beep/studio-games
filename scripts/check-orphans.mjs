// يفشل لو فيه صفحة لعبة على المرآة محدش بيلينك ليها من الفهرس (زي النسخ القديمة اللي سابت)
import { readFile, readdir } from 'node:fs/promises';

const index = await readFile('index.html', 'utf8');
const linked = new Set();
for (const m of index.matchAll(/href="\.\/([^"?#]+)"/g)) linked.add(m[1]);

const pages = [];
for (const dir of ['.', 'games']) {
  for (const f of await readdir(dir)) {
    if (!f.endsWith('.html')) continue;
    if (f === 'index.html' || f === 'quality.html' || f === '404.html') continue;
    pages.push(dir === '.' ? f : 'games/' + f);
  }
}

// الألعاب اللي مدير المنصة رفضها بتتشال من الفهرس عن قصد — مش صفحة يتيمة، دي صفحة موقوفة
const rejected = new Set();
try {
  const sc = JSON.parse(await readFile('public-scores.json', 'utf8'));
  for (const r of (sc.rejected || [])) if (r && r.link) rejected.add(String(r.link).replace(/^\.\//, ''));
} catch (e) {}
const orphans = pages.filter((p) => !linked.has(p) && !rejected.has(p));
// صفحات الهبوط p/*.html بتتوصل من زرار المشاركة مش من الفهرس
const landing = (await readdir('p').catch(() => [])).filter((f) => f.endsWith('.html')).length;

console.log('صفحات الألعاب: ' + pages.length + ' · متلينكة من الفهرس: ' + (pages.length - orphans.length) + ' · هبوط: ' + landing);
if (orphans.length) {
  console.log('صفحات محدش بيلينك ليها: ' + orphans.join(', '));
  process.exit(1);
}
console.log('صفر صفحات يتيمة');
