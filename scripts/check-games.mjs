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
  // الكود المشترك بقى ملف واحد — كل صفحة لازم تتلينك بيه بمسار نسبي صح (مسار غلط = صفحة من غير أرقام ولا مشاركة)
  const P = '../'.repeat(p.split('/').length - 1);
  if (page.indexOf('src="' + P + 'assets/studio.js') < 0) shimBad.push(p + ' مش متلينك بالكود المشترك');
  if (page.indexOf('href="' + P + 'assets/studio.css') < 0) shimBad.push(p + ' مش متلينك بستايل الحبّة');
  // أي شريط نصي مثبّت تحت أقل من ٦٤px بيتغطّى بحبّة التنقل (MISTAKES #48)
  for (const mm of page.matchAll(/position:fixed;left:0;right:0;bottom:calc\((\d+)px/g)) {
    if (+mm[1] < 60) shimBad.push(p + ' نص مثبّت تحت ' + mm[1] + 'px بيتغطّى بالحبّة');
  }
  const hits = BANNED.filter((ch) => page.indexOf(ch) >= 0);
  // html بـ display:flex بيخلي body عنصر مرن بعرض المحتوى = صفر، والصفحة كلها بتطلع فاضية (MISTAKES #50)
  if (/html,body\{[^}]*display:flex/.test(page)) shimBad.push(p + ' html,body بـ display:flex = عرض صفر');
  // أي كتابة في التخزين لازم تكون جوه try: سفاري في التصفح الخاص بيرمي، والسطر اللي بعده مايتنفذش (شاشة النهاية بتقفل)
  page.split('\n').forEach((ln, i) => {
    if (ln.indexOf('localStorage.setItem') >= 0 && ln.indexOf('try') < 0) shimBad.push(p + ':' + (i + 1) + ' كتابة تخزين من غير try');
  });
  // أي AudioContext لازم يترجع لو معلّق: iOS بيسيبه معلّق يعنى صوت ساكت للأبد (باقي كانت الوحيدة الناقصة)
  if (page.indexOf('AudioContext') >= 0 && page.indexOf("state==='suspended'") < 0 && page.indexOf('state=="suspended"') < 0) shimBad.push(p + ' AudioContext من غير resume');
  if (hits.length) shimBad.push(p + ' إيموجي: ' + hits.map((c) => 'U+' + c.codePointAt(0).toString(16)).join(','));
}
// الملف المشترك نفسه لازم يكون موجود وسليم — الفحص القديم كان بيقرا الكود من جوه الصفحة
try {
  const studio = await readFile('assets/studio.js', 'utf8');
  if (!/arNum/.test(studio) || !/Math\.min\(r\.right/.test(studio)) shimBad.push('assets/studio.js ناقص');
  try { new Function(studio); } catch (e) { shimBad.push('assets/studio.js فيه خطأ: ' + e.message); }
  const studioCss = await readFile('assets/studio.css', 'utf8');
  if (!/#__navPill/.test(studioCss)) shimBad.push('assets/studio.css ناقص');
} catch (e) { shimBad.push('assets/studio.js مش موجود'); }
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
// مفاتيح التقدم: كل لعبة بتكتب/تقرا مفاتيحها هي بس — ومفتاح «أحسن نتيجة» اللي الفهرس بيقراه لازم اللعبة تكتبه
// (MISTAKES #20 و#39: لعبتين بيتشاركوا نفس المفتاح = رقم لعبة بيتنسب للتانيا)
const keyOwner = {};
for (const card of html.matchAll(/<a class="card"[\s\S]*?<\/a>/g)) {
  const blk = card[0];
  const h = blk.match(/href="\.\/([^"]+\.html)"/);
  const k = blk.match(/data-keys='(\[[^']*\])'/);
  if (!h || !k) continue;
  if (h[1] === 'quality.html') continue; // صفحة الجودة بتعرض مفاتيح كل الألعاب — مش لعبة
  try { keyOwner[h[1]] = JSON.parse(k[1]); } catch (e) {}
}
for (const p of pages) {
  let page = '';
  try { page = await readFile(p, 'utf8'); } catch (e) { continue; }
  const own = keyOwner[p] || [];
  // المفتاح ممكن يتبني بالتركيب ('x_' + lv) فبنفحص وجود اسمه في الصفحة نفسها مش استدعاء localStorage حرفي
  const touches = (k) => page.indexOf(k) >= 0 || (k.lastIndexOf('_') > 0 && page.indexOf(k.slice(0, k.lastIndexOf('_') + 1)) >= 0);
  for (const k of own) {
    if (!touches(k)) shimBad.push(p + ' الفهرس بيقرا ' + k + ' واللعبة مش بتلمسه');
  }
  for (const [other, keys] of Object.entries(keyOwner)) {
    if (other === p) continue;
    for (const k of keys) if (k.indexOf('_') > 0 && touches(k)) shimBad.push(p + ' بتلمس مفتاح لعبة تانية: ' + k + ' (بتاع ' + other + ')');
  }
}
// صورة معاينة افتراضية = اللعبة بلا صورة خاصة بيها
const md5 = (buf) => createHash('md5').update(buf).digest('hex');
let defHash = null;
try { defHash = md5(await readFile('og/_default.png')); } catch (e) {}
// صورة الكارت (thumb) لازم تكون صورة اللعبة نفسها مش الافتراضية — الفحص القديم كان على og بس (MISTAKES #42)
let thumbDef = null;
try { thumbDef = md5(await readFile('thumb/_default.jpg')); } catch (e) {}
if (thumbDef) {
  for (const p of pages) {
    const slug = p.replace(/[^a-zA-Z0-9]/g, '_');
    try {
      if (md5(await readFile('thumb/' + slug + '.jpg')) === thumbDef) shimBad.push(p + ' صورة الكارت افتراضية');
    } catch (e) { shimBad.push(p + ' مفيش صورة كارت'); }
  }
}
if (defHash) {
  for (const p of pages) {
    const slug = p.replace(/[^a-zA-Z0-9]/g, '_');
    try {
      if (md5(await readFile('og/' + slug + '.png')) === defHash) shimBad.push(p + ' صورة معاينة افتراضية');
    } catch (e) { shimBad.push(p + ' مفيش صورة معاينة'); }
  }
}
// بوابة اللقطة: لو صفحة الجودة اتغيّر شكلها لازم تكون فيه لقطة ٣٩٠px متسجّلة بعد التغيير (MISTAKES #51)
try {
  const { createHash } = await import('node:crypto');
  const q = await readFile('quality.html', 'utf8');
  const { norm, normStruct, h } = await import('./shot-record.mjs');
  const qh = h(norm(q)), qs = h(normStruct(q));
  const rec = JSON.parse(await readFile('qa/quality-390.json', 'utf8'));
  // إعفاء محدود: تغيير نص شارة التغطية بس (من غير أي CSS ولا صف/عمود جديد) مش محتاج لقطة
  if (rec.hash !== qh && !(rec.hashStruct && rec.hashStruct === qs)) {
    shimBad.push('quality.html اتغيّر في الشكل من غير لقطة ٣٩٠px جديدة (شغّل scripts/shot-record.mjs بعد اللقطة)');
  }
  await readFile(rec.shot);
} catch (e) { shimBad.push('مفيش لقطة مسجّلة لصفحة الجودة: ' + e.message); }
console.log(ok + '/' + pages.length + ' لعبة عدّت الفحص الذاتي ١٥/١٥' + (bad.length ? ' · مشاكل: ' + bad.join(' | ') : ' · صفر مشاكل'));
if (shimBad.length) console.log('مشاكل في دالة الأرقام: ' + shimBad.join(' | '));
if (bad.length || shimBad.length) process.exit(1);
