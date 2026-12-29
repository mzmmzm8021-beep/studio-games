// بيسجّل بصمة صفحة الجودة بعد ما تتلقط صورتها على ٣٩٠px — البوابة في check-games بتقارن بيها
// الاستخدام: node scripts/shot-record.mjs [qa/quality-390.png]
// في بصمتين: hash (كل حاجة) و hashStruct (كل حاجة ما عدا نص شارة التغطية) — الإعفاء المحدود لقرار المدير:
// تغيير نص الشارة بس مش محتاج لقطة، وأي حاجة تانية (CSS/عمود/صف) محتاجة.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

export const norm = (t) => t.replace(/\?v=[0-9a-f]+/g, '?v=');
export const normStruct = (t) => norm(t).replace(/<div class="k"><b class="(?:good|mid|bad)">[^<]*<\/b><\/div>/g, '<div class="k">@@</div>');
export const h = (s) => createHash('md5').update(s).digest('hex').slice(0, 12);

const shot = process.argv[2] || 'qa/quality-390.png';
if (process.argv[1] && process.argv[1].endsWith('shot-record.mjs')) {
  await readFile(shot);
  const q = await readFile('quality.html', 'utf8');
  await writeFile('qa/quality-390.json', JSON.stringify({ page: 'quality.html', hash: h(norm(q)), hashStruct: h(normStruct(q)), shot, at: new Date().toISOString() }, null, 1) + '\n');
  console.log('اتسجّلت اللقطة: ' + shot + ' · بصمة ' + h(norm(q)) + ' · هيكل ' + h(normStruct(q)));
}
