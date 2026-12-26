// مولّد ألعاب محلي/على GitHub Actions — مش محتاج Cloudflare خالص.
// بياخد طلب من: --prompt "..." أو ملف games-queue.json (أول عنصر) أو فكرة افتراضية.
// بيطلع ملف HTML واحد في games/ وبس.
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';

const KEY = process.env.APMIX_KEY || process.env.GEMINI_KEY || '';
const MODEL = process.env.GEN_MODEL || 'hy4.1-flash-free';
const ENDPOINT = process.env.GEN_ENDPOINT || 'https://api.apmix.ai/v1/chat/completions';

const argPrompt = process.argv.slice(2).join(' ').trim();
let prompt = argPrompt;
if (!prompt) {
  try {
    const q = JSON.parse(await readFile('games-queue.json', 'utf8'));
    if (Array.isArray(q) && q.length) prompt = String(q[0].prompt || q[0]);
  } catch (e) {}
}
if (!prompt) prompt = 'لعبة رد فعل بسيطة: اضغط الدايرة اللي تظهر بسرعة، ٣٠ ثانية، نتيجة وأحسن نتيجة.';

const RULES = `اكتب ملف HTML واحد كامل، ستاتيك بالكامل:
- ابدأ بـ<!DOCTYPE html> وانهِ بـ</html>. مفيش markdown ولا شرح.
- ممنوع أي CDN أو مكتبة أو صورة أو خط خارجي. كل حاجة جوّه الملف.
- موبايل 390x844، dir="rtl"، نصوص عربية، بدون scroll.
- لازم يكون فيه <div class="hud" id="hud"> فيه النتيجة.
- تحكم باللمس: pointerdown/pointermove/pointerup.
- أحسن نتيجة تتحفظ في localStorage.
- أقل من ٢٠ كيلوبايت.`;

async function callModel(p) {
  const r = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { authorization: 'Bearer ' + KEY, 'content-type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: 'system', content: 'إنت مبرمج ألعاب ويب. بتخرج ملف HTML واحد بس.' },
        { role: 'user', content: 'اللعبة المطلوبة: ' + p + '\n\n' + RULES },
      ],
      max_tokens: 16000,
      temperature: 0.5,
    }),
  });
  const t = await r.text();
  let j = null;
  try { j = JSON.parse(t); } catch (e) {}
  if (!j || !j.choices) throw new Error('bad response: ' + t.slice(0, 200));
  return (j.choices[0].message && j.choices[0].message.content) || '';
}

function clean(s) {
  return String(s || '')
    .replace(/^\s*```[a-z]*\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
}

function check(code) {
  const e = [];
  if (code.length < 1200) e.push('الملف قصير جدًا');
  if (!/<!doctype html/i.test(code)) e.push('مفيش doctype');
  if (!/<\/html>\s*$/i.test(code.trim())) e.push('الملف مقطوع');
  if (!/(pointerdown|touchstart|click)/i.test(code)) e.push('مفيش تحكم باللمس');
  if (!/id="hud"/.test(code)) e.push('مفيش hud');
  if (code.length > 40000) e.push('الملف كبير');
  if (/<script[^>]+src=|@import|cdn\./i.test(code)) e.push('فيه اعتماد خارجي');
  return e;
}

function slug(s) {
  return (s || 'game').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 28) || 'game';
}

let out = '';
let errs = [];
for (let i = 0; i < 2; i++) {
  const raw = await callModel(prompt);
  out = clean(raw);
  errs = check(out);
  console.log('attempt', i + 1, 'len', out.length, 'errors', errs.join(' | ') || 'none');
  if (!errs.length) break;
}
if (errs.length) {
  console.log('فشل التوليد: ' + errs.join(' | '));
  process.exit(0);
}

await mkdir('games', { recursive: true });
const name = 'gen-' + slug(prompt) + '-' + Date.now().toString(36) + '.html';
await writeFile('games/' + name, out);
console.log('wrote games/' + name + ' (' + out.length + ' bytes)');

// شيل الطلب من الطابور لو كان منه
try {
  const q = JSON.parse(await readFile('games-queue.json', 'utf8'));
  if (Array.isArray(q) && q.length) {
    q.shift();
    await writeFile('games-queue.json', JSON.stringify(q, null, 2));
  }
} catch (e) {}
