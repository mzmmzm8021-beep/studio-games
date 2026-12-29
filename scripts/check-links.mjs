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
console.log(`checked ${checked} internal links in ${files.length} pages, broken ${broken}`);
if (broken) process.exit(1);
