// المسح البصري: بياخد قياسات حقيقية من متصفح (لكل صفحة في الفهرس على ٣٩٠px) ويطلّع الحكم
// الاستخدام: node scripts/sweep.mjs [raw.json]   (الافتراضي /tmp/sweep-raw.json)
// raw.json = [{page, bodyW, cover, hasControl}]
// القاعدة: فشل لو عرض body أقل من ٣٠٠px · أو تغطية أقل من ٢٠٪ ومفيش زرار/كانفس ظاهر
// السبب: العيب القاتل الحقيقي كان body بعرض صفر (صفحة فاضية). شاشة بداية فيها HUD وزرار مش عيب.
import { readFile, writeFile } from 'node:fs/promises';

const src = process.argv[2] || '/tmp/sweep-raw.json';
const raw = JSON.parse(await readFile(src, 'utf8'));
const verdictOf = (x) => (x.bodyW < 300 || (x.cover < 0.2 && !x.hasControl) ? 'fail' : 'pass');
const rows = raw.map((x) => ({
  page: x.page,
  bodyW: x.bodyW,
  cover: x.cover,
  hasControl: x.hasControl ? 1 : 0,
  verdict: verdictOf(x),
}));
const failed = rows.filter((r) => r.verdict === 'fail');
await writeFile('visual-sweep.json', JSON.stringify(rows, null, 1) + '\n');

const pct = (n) => Math.round(n * 100) + '%';
console.log('المسح البصري — ' + rows.length + ' صفحة على ٣٩٠px');
for (const r of rows.sort((a, b) => a.cover - b.cover)) {
  console.log('  ' + (r.verdict === 'fail' ? '✗' : '·') + ' ' + r.page.padEnd(34) + ' عرض ' + String(r.bodyW).padStart(4) + ' · تغطية ' + pct(r.cover).padStart(4) + (r.hasControl ? '' : ' · مفيش عنصر تفاعلي'));
}
console.log((rows.length - failed.length) + '/' + rows.length + ' عدّت' + (failed.length ? ' · فشلت: ' + failed.map((f) => f.page).join(' · ') : ' · صفر فشل'));
if (failed.length) {
  console.log('لقطات مطلوبة للفاشلة بس:');
  for (const f of failed) console.log('  https://mzmmzm8021-beep.github.io/studio-games/' + f.page.replace(/^\.\//, ''));
  process.exit(1);
}
