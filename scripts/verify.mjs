// طقم التحقق الكامل قبل أي دفع: بناء + درجات + لينكات + صفحات يتيمة + فحص كل لعبة
// الاستخدام: node scripts/verify.mjs [--online]   (--online بيضيف فحص المعاينات على اللايف)
import { execFileSync } from 'node:child_process';

const steps = [
  ['بناء', ['scripts/build.mjs']],
  ['درجات', ['scripts/check-scores.mjs']],
  ['لينكات', ['scripts/check-links.mjs']],
  ['صفحات يتيمة', ['scripts/check-orphans.mjs']],
  ['فحص كل لعبة', ['scripts/check-games.mjs']],
  ['تقاطع وقص', ['scripts/check-overlap.mjs']],
  ['أرقام بالحروف', ['scripts/check-numwords.mjs']],
  ['شاشة النهاية', ['scripts/check-endscreen.mjs']],
  ['معرّفات داخلية', ['scripts/check-ids.mjs']],
  ['HUD بيتغيّر (حقيقي)', ['scripts/check-hud-live.mjs']],
];
if (process.argv.includes('--online')) steps.push(['معاينات لايف', ['scripts/check-og.mjs']]);

let ok = 0; const bad = [];
for (const [name, args] of steps) {
  let out = '';
  try {
    out = execFileSync(process.execPath, args, { encoding: 'utf8' });
    ok++;
    console.log('✓ ' + name + ' — ' + (out.trim().split('\n').pop() || ''));
  } catch (e) {
    out = ((e.stdout || '') + (e.stderr || '')).trim();
    bad.push(name);
    console.log('✗ ' + name + ' — ' + (out.split('\n').pop() || 'فشل'));
  }
}
console.log('الطقم: ' + ok + '/' + steps.length + ' نجح' + (bad.length ? ' · فشل: ' + bad.join('، ') : ' · كله تمام'));
if (bad.length) {
  console.log('⛔ البوابة حمراء: ' + bad.join('، ') + ' — النشر متوقف لحد ما تتصلح (التفاصيل في سطور ✗ فوق).');
  process.exit(1);
}
