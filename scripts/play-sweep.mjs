// الدورات الكاملة: كل لعبة بتلعب دورة بضغطات حقيقية (في متصفح) والنتيجة بتتحكم هنا
// الاستخدام:
//   node scripts/play-sweep.mjs --pick 5        يطلّع اللي بيتلعب الأسبوع ده (المتغيّر + ٥ بالتدوير)
//   node scripts/play-sweep.mjs /tmp/play-raw.json   يحكم على النتايج ويحدّث الدوران
// raw.json = [{page, started, endScreen, score, errs}]
// فشل = اللعبة مااشتغلتش · مفيش شاشة نهاية · النتيجة فضلت صفر · فيه خطأ كونسول
import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const ROT = 'play-rotation.json';
let rot = {};
try { rot = JSON.parse(await readFile(ROT, 'utf8')); } catch (e) {}
// بروفايل الإدخال: من غير بروفايل مجرّب، الدورة بتتخطى بسبب مكتوب مش بتتحسب فشل
let profiles = {};
try { profiles = JSON.parse(await readFile('play-profiles.json', 'utf8')); } catch (e) {}

// بصمة محتوى اللعبة نفسها: بنشيل ?v=<hex> بتاع الملفات المشتركة، لأن البناء بيعيد كتابة كل صفحة كل مرة
// فمن غير كده كل لعبة تبان «اتغيّرت» كل ساعة والتدوير مايبقاش ليه معنى.
const hashOf = async (f) => {
  const t = await readFile(f, 'utf8');
  return createHash('md5').update(t.replace(/\?v=[0-9a-f]+/g, '?v=')).digest('hex').slice(0, 12);
};

const html = await readFile('index.html', 'utf8');
const pages = [...new Set([...html.matchAll(/href="\.\/([^"]+\.html)"/g)].map((m) => m[1]))]
  .filter((p) => p !== 'quality.html' && p !== 'index.html');

if (process.argv.includes('--pick')) {
  const n = +(process.argv[process.argv.indexOf('--pick') + 1] || 5);
  // ١) أي لعبة اتغيّر محتواها من آخر دورة = إلزامي
  const changed = [];
  for (const p of pages) {
    const h = await hashOf(p);
    if (rot[p] && rot[p].h && rot[p].h !== h) changed.push(p);
  }
  // ٢) أقل ٥ لعب اتلعبوا (الأقدم الأول) — كل لعبة تاخد دورة مرة في الشهر على الأقل
  const rest = pages.filter((p) => !changed.includes(p))
    .sort((a, b) => ((rot[a] && rot[a].at) || '').localeCompare((rot[b] && rot[b].at) || '') || a.localeCompare(b));
  const pick = [...changed, ...rest.slice(0, n)];
  console.log('اللي بيتلعب الأسبوع ده (' + pick.length + '):');
  for (const p of pick) {
    const pr = profiles[p];
    const state = !pr ? 'مفيش بروفايل' : (pr.proven ? 'بروفايل مجرّب' : 'بروفايل مش مجرّب: ' + (pr.note || ''));
    console.log('  ' + p + (rot[p] && rot[p].at ? '  آخر دورة: ' + rot[p].at.slice(0, 10) : '  (عمرها ماتلعبتش دورة كاملة)') + (changed.includes(p) ? '  ← اتغيّر محتواها' : '') + '  · ' + state);
  }
  console.log('URL: https://mzmmzm8021-beep.github.io/studio-games/' + pick.join(' https://mzmmzm8021-beep.github.io/studio-games/'));
  process.exit(0);
}

const src = process.argv[2] || '/tmp/play-raw.json';
const raw = JSON.parse(await readFile(src, 'utf8'));
const why = (x) => {
  // لو المشغّل نفسه ماعرفش يلعب اللعبة (محتاجة سحب/إجابة صح) ده مش فشل للعبة — ده دورة مالهاش دليل
  if (x.driver === 'cannot') return '';
  if (!x.started) return 'مااشتغلتش';
  if (!x.endScreen) return 'مفيش شاشة نهاية';
  if (!(x.score > 0)) return 'النتيجة فضلت صفر';
  if (x.errs > 0) return 'خطأ كونسول (' + x.errs + ')';
  return '';
};
const rows = raw.map((x) => {
  const skipped = x.driver === 'cannot';
  const reason = why(x);
  return { page: x.page, started: !!x.started, endScreen: !!x.endScreen, score: x.score || 0, errs: x.errs || 0, verdict: skipped ? 'skip' : (reason ? 'fail' : 'pass'), why: skipped ? (x.note || 'المشغّل ماعرفش يلعبها') : reason };
});
const failed = rows.filter((r) => r.verdict === 'fail');
const now = new Date().toISOString();
for (const r of rows) if (r.verdict === 'pass') rot[r.page] = { at: now, h: await hashOf(r.page) };
await writeFile(ROT, JSON.stringify(rot, null, 1) + '\n');
await writeFile('play-sweep.json', JSON.stringify({ at: now, rows }, null, 1) + '\n');
console.log('الدورات الكاملة — ' + rows.length + ' لعبة');
for (const r of rows) console.log('  ' + (r.verdict === 'fail' ? '✗' : r.verdict === 'skip' ? '?' : '·') + ' ' + r.page.padEnd(30) + ' نتيجة ' + String(r.score).padStart(3) + ' · ' + (r.verdict === 'fail' ? 'فشل: ' + r.why : r.verdict === 'skip' ? 'اتخطّت: ' + r.why : 'عدّت'));
const skipped = rows.filter((r) => r.verdict === 'skip');
console.log((rows.length - failed.length - skipped.length) + '/' + rows.length + ' عدّت · ' + skipped.length + ' اتخطّت · ' + failed.length + ' فشلت' + (failed.length ? ': ' + failed.map((f) => f.page).join(' · ') : ''));
if (failed.length) { for (const f of failed) console.log('لقطة مطلوبة: https://mzmmzm8021-beep.github.io/studio-games/' + f.page); process.exit(1); }
