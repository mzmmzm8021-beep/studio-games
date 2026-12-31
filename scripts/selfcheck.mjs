// بوابة المنصة: بيفحص ملف لعبة واحد ويطلع PASS/FAIL + درجة، بنفس الشروط اللي الاستوديو بيفرضها
// الاستخدام: node scripts/selfcheck.mjs games/star-catch.html
import { readFile } from 'node:fs/promises';
const f = process.argv[2];
if (!f) { console.error('محتاج مسار ملف اللعبة'); process.exit(2); }
const s = await readFile(f, 'utf8');
const size = Buffer.byteLength(s);
const checks = [];
const add = (name, ok, detail) => checks.push({ name, ok: !!ok, detail: detail || '' });
// وسوم المشاركة (meta) فيها لينكات صور معاينة مش مورد بيتحمّل في اللعبة — بتتشال قبل الفحص
const body = s.replace(/<meta[^>]*>/gi, '')
  .replace(/<link[^>]+rel=["'](?:canonical|alternate|prev|next)["'][^>]*>/gi, '');
// المورد اللي بيتحمّل فعلاً بس هو اللي يهم: سكريبت/ستايل/صورة/خط/import — مش وسوم الميتا
const ext = body.match(/(jsdelivr|unpkg|cdnjs|three\.min|three\.js|<script[^>]+src=["'](?:https?:)?\/\/|<link[^>]+href=["']https?:|<img[^>]+src=["']https?:|@import|<link[^>]+rel=["']stylesheet[^>]*href=["'](?:https?:)?\/\/)/i);
add('مفيش ملفات خارجية', !ext, ext ? 'لقيت: ' + ext[0] : '');
add('عنوان <title>', /<title>[^<]{3,}<\/title>/.test(s));
add('viewport للموبايل', /name="viewport"[^>]*width=device-width/.test(s));
add('شريط نتيجة #hud', /id="hud"/.test(s));
add('زرار بداية', /(ابدأ|العب|يلا|سهل|متوسط|صعب|مستوى)/.test(s) && /<button/.test(s));
add('عرض نتيجة', /(نقاط|مجموع|نتيجة|مسافة|كم\/س|حركة|صح|نجوم|فوانيس|همس|خدمت|جولات|كلمة|أزواج|دقة|أهداف|نقط|لمّيت|أقفال|صيد)/.test(s));
add('حفظ أحسن نتيجة', /localStorage\.setItem/.test(s));
// حلقة اللعب: يا إطار متحرك/مؤقت، يا لعبة دورية بتتفاعل مع الدوس
add('حلقة لعب', /requestAnimationFrame|setInterval|addEventListener\(['"]click/.test(s));
add('نهاية أو وقت', /(setTimeout|الوقت|timeLeft|timer|id="over"|خلص|انتهت)/i.test(s));
add('عربي RTL', /lang="ar"/.test(s) && /dir="rtl"/.test(s));
add('أهداف لمس ≥٤٤px', /min-height:4[4-9]px|padding:1[4-9]px/.test(s), 'فحص نصي مبدئي');
add('الحجم أقل من ٦٠KB', size < 60000, Math.round(size / 1024) + 'KB');
// كل <script> لازم يتحلل من غير أخطاء — سكريبت مشاركة مكسور كان بيموت بصمت
const inline = [...s.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
let badScript = '';
for (const code of inline) {
  if (!code.trim()) continue;
  try { new Function(code); } catch (e) { badScript = e.message; break; }
}
add('كل سكريبت داخلي سليم', !badScript, badScript);
// صفحة اللعبة لازم يبقى فيها طريق رجوع للفهرس + حبّة بتتحرك لو غطّت زر
add('طريق رجوع للفهرس', /id="__homeBtn"[^>]*href="[^"]*index\.html"/.test(s));
add('حبّة ثابتة بتتجنّب الأزرار', /__navPill/.test(s) && (/Math\.min\(r\.right/.test(s) || /assets\/studio\.js/.test(s)), 'فحص نصي');
const okN = checks.filter((c) => c.ok).length;
const score = Math.round((okN / checks.length) * 100);
for (const c of checks) console.log((c.ok ? '✓' : '✗') + ' ' + c.name + (c.detail ? '  (' + c.detail + ')' : ''));
console.log('---');
console.log(f + ' → ' + okN + '/' + checks.length + ' · درجة ' + score + ' · ' + (score === 100 ? 'PASS' : 'FAIL'));
process.exit(score === 100 ? 0 : 1);
