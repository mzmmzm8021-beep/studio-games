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

const orphans = pages.filter((p) => !linked.has(p));
// صفحات الهبوط p/*.html بتتوصل من زرار المشاركة مش من الفهرس
const landing = (await readdir('p').catch(() => [])).filter((f) => f.endsWith('.html')).length;

console.log('صفحات الألعاب: ' + pages.length + ' · متلينكة من الفهرس: ' + (pages.length - orphans.length) + ' · هبوط: ' + landing);
if (orphans.length) {
  console.log('صفحات محدش بيلينك ليها: ' + orphans.join(', '));
  process.exit(1);
}
console.log('صفر صفحات يتيمة');
