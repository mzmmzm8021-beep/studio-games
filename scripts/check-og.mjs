// يتأكد إن كل صفحة لعبة ليها وسوم مشاركة كاملة وصورة معاينة ١٢٠٠×٦٣٠ بتتحمّل فعلاً
// الاستخدام: node scripts/check-og.mjs
import { readFile } from 'node:fs/promises';
const manifest = JSON.parse(await readFile('og-manifest.json', 'utf8'));
const pngSize = (buf) => {
  if (buf.length < 24) return null;
  if (buf.readUInt32BE(0) !== 0x89504e47) return null;
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
};
let ok = 0; const bad = [];
for (const m of manifest) {
  const html = await readFile(m.file, 'utf8');
  const title = (html.match(/<meta property="og:title" content="([^"]*)"/) || [])[1];
  const img = (html.match(/<meta property="og:image" content="([^"]*)"/) || [])[1];
  const desc = (html.match(/<meta property="og:description" content="([^"]*)"/) || [])[1];
  const card = (html.match(/name="twitter:card" content="([^"]*)"/) || [])[1];
  // وسم مكرر = معاينة ممكن تطلع باسم غلط لو القيمة القديمة اتنست
  const dup = ['og:title','og:description','og:image','og:type','og:url']
    .filter((t) => (html.match(new RegExp('property="' + t + '"', 'g')) || []).length > 1);
  if (dup.length) { bad.push(m.file + ': وسوم مكررة ' + dup.join(',')); continue; }
  const url = (html.match(/<meta property="og:url" content="([^"]*)"/) || [])[1];
  const canon = (html.match(/<link rel="canonical" href="([^"]*)"/) || [])[1];
  if (!url || !canon || !url.endsWith(m.file) || canon !== url) { bad.push(m.file + ': og:url/canonical غلط'); continue; }
  if (!title || !img || !desc || card !== 'summary_large_image') { bad.push(m.file + ': وسوم ناقصة'); continue; }
  const r = await fetch(img, { headers: { 'cache-control': 'no-cache' } });
  if (!r.ok) { bad.push(m.file + ': الصورة ' + r.status); continue; }
  const type = r.headers.get('content-type') || '';
  const dim = pngSize(Buffer.from(await r.arrayBuffer()));
  if (!type.startsWith('image/png')) { bad.push(m.file + ': نوع الصورة ' + type); continue; }
  if (!dim || dim.w !== 1200 || dim.h !== 630) { bad.push(m.file + ': مقاس ' + (dim ? dim.w + 'x' + dim.h : 'مش PNG')); continue; }
  ok++;
}
// الصور المصغّرة اللي الكروت بتعرضها — لازم تكون موجودة وبترجّع 200
let thOk = 0; const thBad = [];
for (const m of manifest) {
  const url = 'https://mzmmzm8021-beep.github.io/studio-games/thumb/' + m.slug + '.jpg';
  try {
    const r = await fetch(url, { headers: { 'cache-control': 'no-cache' } });
    const t = r.headers.get('content-type') || '';
    if (!r.ok) thBad.push(m.file + ': ' + r.status);
    else if (!t.startsWith('image/jpeg')) thBad.push(m.file + ': نوع ' + t);
    else thOk++;
  } catch (e) { thBad.push(m.file + ': ' + e.message); }
}
console.log(thOk + '/' + manifest.length + ' صورة مصغّرة سليمة' + (thBad.length ? ' · مشاكل: ' + thBad.join(' | ') : ' · صفر مشاكل'));

console.log(ok + '/' + manifest.length + ' صفحة ليها معاينة سليمة (وسوم + صورة 1200x630)' + (bad.length ? ' · مشاكل: ' + bad.join(' | ') : ' · صفر مشاكل'));
if (bad.length || thBad.length) process.exit(1);
