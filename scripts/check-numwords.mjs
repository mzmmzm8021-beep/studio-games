// بوابة: ممنوع «ولا واحد» في أي صفحة لعبة — العدادات لازم تكتب صفر غربي «0»
// السبب: العيب رجع مرتين؛ الصفر العربي «٠» بيتقري كأنه فراغ فحد كتب الكلمة، والكلمة نفسها بتكسر شكل الـHUD
import { readdir, readFile } from 'node:fs/promises';

const PHRASE = 'ولا واحد';
const files = (await readdir('.')).filter((f) => /^game-.*\.html$/.test(f));
try {
  const extra = (await readdir('games')).filter((f) => f.endsWith('.html'));
  for (const f of extra) files.push('games/' + f);
} catch (e) {}

const bad = [];
for (const f of files) {
  const t = await readFile(f, 'utf8');
  const n = t.split(PHRASE).length - 1;
  if (n) bad.push(f + ' ×' + n);
}
if (bad.length) {
  console.log('✗ أرقام بالحروف: ' + bad.join('، '));
  process.exit(1);
}
console.log('✓ أرقام بالحروف: نضيف في ' + files.length + ' صفحة');
