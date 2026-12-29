import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
const root = process.cwd();
const files = [];
const walk = d => { for (const f of readdirSync(d)) { const p = join(d,f); const s = statSync(p); if (s.isDirectory()) { if (!['.git','node_modules'].includes(f)) walk(p); } else if (f.endsWith('.html')) files.push(p); } };
walk(root);
let broken = 0, checked = 0;
for (const f of files) {
  const html = readFileSync(f,'utf8');
  for (const m of html.matchAll(/(?:href|src)="([^"#?]+)(?:[?#][^"]*)?"/g)) {
    const u = m[1];
    if (/^(https?:|mailto:|tel:|data:|javascript:|#)/.test(u)) continue;
    checked++;
    const uu = u.replace(/^\/studio-games/, ''); const target = uu.startsWith('/') ? join(root, uu) : resolve(dirname(f), uu);
    const cands = [target, target + '.html', join(target,'index.html')];
    if (!cands.some(c => existsSync(c))) { broken++; console.log('BROKEN', f.replace(root+'/',''), '->', u); }
  }
}
// لينك المشاركة (data-share-url) مش href ولا src — فكان بره أي فحص، ولو الـslug اتغير اللينك بيموت بصمت
const rejectedFiles = new Set();
try {
  const sc = JSON.parse(readFileSync('public-scores.json','utf8'));
  for (const r of (sc.rejected || [])) if (r && r.link) rejectedFiles.add(String(r.link).replace(/^\.\//,''));
} catch (e) {}
for (const f of files) {
  const rel = f.replace(root + '/', '');
  if (rejectedFiles.has(rel)) continue; // صفحة موقوفة: مفيش لينك مشاركة منشور ليها
  const html = readFileSync(f,'utf8');
  for (const m of html.matchAll(/data-share-url="([^"]+)"/g)) {
    const u = m[1];
    checked++;
    if (!u.startsWith('https://mzmmzm8021-beep.github.io/studio-games/')) { broken++; console.log('SHARE-URL غريب', f.replace(root+'/',''), '->', u); continue; }
    const target = join(root, u.replace('https://mzmmzm8021-beep.github.io/studio-games/',''));
    if (!existsSync(target)) { broken++; console.log('BROKEN SHARE', f.replace(root+'/',''), '->', u); }
  }
}
console.log(`checked ${checked} internal links in ${files.length} pages, broken ${broken}`);
if (broken) process.exit(1);
