// بوابة: ممنوع أي معرّف داخلي (agent-/todo-/wake-/wakeschedule-/ULID) في صفحة بتوصل للجمهور
import { readFile, readdir } from 'node:fs/promises';

const PATTERNS = [
  /\bagent-[0-9A-Z]{26}\b/g,
  /\btodo-[0-9A-Z]{26}\b/g,
  /\bwakeschedule-[0-9A-Z]{26}\b/g,
  /\bwake-[0-9a-zA-Z]{16,}\b/g,
  /\b(?:todo|wake|agent|schedule)_[0-9A-Z]{20,}\b/g,
];

const files = [];
for (const f of await readdir('.')) if (f.endsWith('.html')) files.push(f);
try { for (const f of await readdir('games')) if (f.endsWith('.html')) files.push('games/' + f); } catch (e) {}
try { for (const f of await readdir('p')) if (f.endsWith('.html')) files.push('p/' + f); } catch (e) {}

const bad = [];
for (const f of files) {
  const s = await readFile(f, 'utf8');
  for (const p of PATTERNS) {
    const m = s.match(p);
    if (m) bad.push(f + ' → ' + [...new Set(m)].join('، '));
  }
}
if (bad.length) {
  console.log('✗ معرّفات داخلية في ' + bad.length + ' موضع:');
  for (const b of bad) console.log('   ' + b);
  process.exit(1);
}
console.log('✓ مفيش معرّفات داخلية في ' + files.length + ' صفحة');
