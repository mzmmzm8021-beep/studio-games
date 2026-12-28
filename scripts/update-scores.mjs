// ينقل نسخة جديدة من ملف درجات مدير المنصة للمرآة بأمان، ويوري اللي اتغيّر
// الاستخدام: node scripts/update-scores.mjs /downloads/public-scores-XXXX.json
import { readFile, writeFile } from 'node:fs/promises';
const src = process.argv[2];
if (!src) { console.error('محتاج مسار ملف الدرجات'); process.exit(2); }
const next = JSON.parse(await readFile(src, 'utf8'));
if (!Array.isArray(next.games) || !next.games.length) { console.error('الملف مفيهوش games'); process.exit(2); }
for (const g of next.games) {
  if (!g || !g.link || typeof g.score !== 'number') { console.error('صف ناقص:', JSON.stringify(g)); process.exit(2); }
}
let prev = { games: [] };
try { prev = JSON.parse(await readFile('public-scores.json', 'utf8')); } catch (e) {}
const old = {};
for (const g of prev.games || []) old[g.link] = g.score;
const changes = [];
for (const g of next.games) {
  if (old[g.link] !== g.score) changes.push(g.name + ': ' + (old[g.link] ?? '—') + ' → ' + g.score);
}
for (const link of Object.keys(old)) {
  if (!next.games.some((g) => g.link === link)) changes.push('اتشال من الملف: ' + link);
}
await writeFile('public-scores.json', JSON.stringify(next, null, 2) + '\n');
console.log('اتنقل ' + next.games.length + ' درجة (ملف المدير ' + (next.updated || '؟') + ')');
console.log(changes.length ? 'التغييرات: ' + changes.join(' | ') : 'مفيش أي تغيير في الأرقام');
console.log('الخطوة الجاية: node scripts/build.mjs && node scripts/check-scores.mjs && ادفع، وبعد النشر node scripts/check-scores.mjs --live');
