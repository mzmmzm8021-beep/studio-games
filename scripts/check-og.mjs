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
  if (!title || !img || !desc || card !== 'summary_large_image') { bad.push(m.file + ': وسوم ناقصة'); continue; }
  const r = await fetch(img, { headers: { 'cache-control': 'no-cache' } });
  if (!r.ok) { bad.push(m.file + ': الصورة ' + r.status); continue; }
  const type = r.headers.get('content-type') || '';
  const dim = pngSize(Buffer.from(await r.arrayBuffer()));
  if (!type.startsWith('image/png')) { bad.push(m.file + ': نوع الصورة ' + type); continue; }
  if (!dim || dim.w !== 1200 || dim.h !== 630) { bad.push(m.file + ': مقاس ' + (dim ? dim.w + 'x' + dim.h : 'مش PNG')); continue; }
  ok++;
}
console.log(ok + '/' + manifest.length + ' صفحة ليها معاينة سليمة (وسوم + صورة 1200x630)' + (bad.length ? ' · مشاكل: ' + bad.join(' | ') : ' · صفر مشاكل'));
if (bad.length) process.exit(1);
