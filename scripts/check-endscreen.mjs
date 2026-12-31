// بوابة شاشة النهاية (بنيوي): على الألعاب اللي عندها عنصر نهاية منفصل ومُعلَن بس.
// اللعبة اللي عنصرها مشترك مع شاشة البداية أو مش معرّف بـ#over بتتسجّل استثناء في gates-exceptions.md
// والبديل عنها playtest بلعب حقيقي قبل النشر.
import { readFile, readdir } from 'node:fs/promises';

function block(src) {
  const m = /<([a-z]+)[^>]*id="over"[^>]*>/i.exec(src);
  if (!m) return null;
  const tag = m[1], start = m.index, re = new RegExp('<' + tag + '\\b|</' + tag + '>', 'gi');
  re.lastIndex = start;
  let d = 0, mm;
  while ((mm = re.exec(src))) {
    if (mm[0].charAt(1) === '/') { d--; if (d === 0) return src.slice(start, mm.index + mm[0].length); }
    else d++;
  }
  return null;
}

const base = ['coach.html', 'puzzle.html', 'race.html', 'speed.html', 'memory.html', 'quiz.html', 'words.html'];
let extra = [], gens = [];
try { extra = (await readdir('games')).filter((f) => f.endsWith('.html')).map((f) => 'games/' + f); } catch (e) {}
try { gens = (await readdir('.')).filter((f) => /^game-.*\.html$/.test(f)); } catch (e) {}
const pages = [...base, ...extra, ...gens];

// استثناءات معتمدة بسبب مكتوب — كلها محتاجة playtest بلعب حقيقي قبل النشر (gates-exceptions.md)
const KNOWN_EXCEPTIONS = {
  'games/baqi.html': 'بتخفي شاشتها بالـJS عند الإقلاع مش بكلاس في الماركب',
  'games/mohtaqeq.html': 'بتكتب في عناصر الشاشة عبر متغيرات مش getElementById مباشرة',
  'game-my5whszl1ilkes.html': 'نفس الحالة — كتابة عبر متغيرات',
};
const checked = [], skipped = [], failed = [];
for (const p of pages) {
  let s = '';
  try { s = await readFile(p, 'utf8'); } catch (e) { continue; }
  if (KNOWN_EXCEPTIONS[p]) { skipped.push(p + ' — ' + KNOWN_EXCEPTIONS[p]); continue; }
  const b = block(s);
  if (!b) { skipped.push(p + ' — مفيش عنصر #over معرّف'); continue; }
  const head = b.slice(0, b.indexOf('>') + 1);
  const shared = /<button[^>]*>\s*(ابدأ|يلا)\s*</.test(b);
  if (shared) { skipped.push(p + ' — العنصر مشترك مع شاشة البداية'); continue; }
  const why = [];
  if (!/class="[^"]*\bhide\b/.test(head) && !/display:\s*none/i.test(head)) why.push('مش مخفي في البداية');
  const ids = [...b.matchAll(/id="([A-Za-z0-9_-]+)"/g)].map((x) => x[1]).filter((x) => x !== 'over');
  const writesAny = /\.(textContent|innerHTML)\s*=/.test(s);
  const bound = ids.filter((id) => new RegExp('\\b' + id + '\\.(textContent|innerHTML)').test(s) || new RegExp("getElementById\\(\\s*'" + id + "'\\s*\\)").test(s));
  if (!ids.length) why.push('مفيش عنصر رقم جوه الشاشة');
  else if (!bound.length || !writesAny) why.push('مفيش كود بيكتب في عنصر الشاشة (' + ids.join(', ') + ')');
  if (!/classList\.(remove|add)\(\s*'(hide|show)'|style\.display\s*=\s*'(flex|block|grid)'/.test(s)) why.push('مفيش كود بيظهرها');
  if (why.length) failed.push(p + ' — ' + why.join(' · '));
  else checked.push(p);
}
console.log('✓ فحص شاشة النهاية: ' + checked.length + ' لعبة متفحّصة · ' + skipped.length + ' استثناء (playtest إجباري)');
if (failed.length) { for (const f of failed) console.log('✗ ' + f); process.exit(1); }
