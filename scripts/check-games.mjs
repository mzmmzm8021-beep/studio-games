// يشغّل الفحص الذاتي (١٥ بند) على كل صفحة لعبة متلينكة من الفهرس — ويفشل لو أي لعبة ناقصة
// الاستخدام: node scripts/check-games.mjs
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const html = await readFile('index.html', 'utf8');
const pages = [...new Set([...html.matchAll(/href="\.\/([^"]+\.html)"/g)].map((m) => m[1]))]
  .filter((p) => p !== 'quality.html' && p !== 'index.html');
if (!pages.length) { console.log('مفيش صفحات ألعاب في الفهرس'); process.exit(1); }
let ok = 0; const bad = [];
// القاعدة #١٧: كل صفحة لازم يكون فيها دالة تنسيق الأرقام (مصدرها scripts/numfmt.js) مرة واحدة بالظبط
const shimBad = [];
// ممنوع إيموجي كأيقونة: الخطوط اللي من غير إيموجي بترسمه مربع فاضي (MISTAKES #٣٢)
const BANNED = ['\u{1F517}', '\u2302', '\u2705'];
for (const p of pages) {
  const page = await readFile(p, 'utf8');
  const n = (page.match(/data-numfmt/g) || []).length;
  if (n !== 1) shimBad.push(p + ' (' + n + ')');
  const hits = BANNED.filter((ch) => page.indexOf(ch) >= 0);
  if (hits.length) shimBad.push(p + ' إيموجي: ' + hits.map((c) => 'U+' + c.codePointAt(0).toString(16)).join(','));
}
for (const p of pages) {
  try {
    const out = execFileSync(process.execPath, ['scripts/selfcheck.mjs', p], { encoding: 'utf8' });
    const line = out.trim().split('\n').pop() || '';
    if (/\b15\/15\b/.test(line)) ok++;
    else bad.push(line || p);
  } catch (e) {
    const out = (e.stdout || '').trim().split('\n');
    bad.push(out.pop() || p);
  }
}
// صورة معاينة افتراضية = اللعبة بلا صورة خاصة بيها
const md5 = (buf) => createHash('md5').update(buf).digest('hex');
let defHash = null;
try { defHash = md5(await readFile('og/_default.png')); } catch (e) {}
if (defHash) {
  for (const p of pages) {
    const slug = p.replace(/[^a-zA-Z0-9]/g, '_');
    try {
      if (md5(await readFile('og/' + slug + '.png')) === defHash) shimBad.push(p + ' صورة معاينة افتراضية');
    } catch (e) { shimBad.push(p + ' مفيش صورة معاينة'); }
  }
}
console.log(ok + '/' + pages.length + ' لعبة عدّت الفحص الذاتي ١٥/١٥' + (bad.length ? ' · مشاكل: ' + bad.join(' | ') : ' · صفر مشاكل'));
if (shimBad.length) console.log('مشاكل في دالة الأرقام: ' + shimBad.join(' | '));
if (bad.length || shimBad.length) process.exit(1);
