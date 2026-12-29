// بيسجّل بصمة صفحة الجودة بعد ما تتلقط صورتها على ٣٩٠px — البوابة في check-games بتقارن بيها
// الاستخدام: node scripts/shot-record.mjs [qa/quality-390.png]
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const shot = process.argv[2] || 'qa/quality-390.png';
await readFile(shot);
const h = createHash('md5').update((await readFile('quality.html', 'utf8')).replace(/\?v=[0-9a-f]+/g, '?v=')).digest('hex').slice(0, 12);
await writeFile('qa/quality-390.json', JSON.stringify({ page: 'quality.html', hash: h, shot, at: new Date().toISOString() }, null, 1) + '\n');
console.log('اتسجّلت اللقطة: ' + shot + ' · بصمة ' + h);
