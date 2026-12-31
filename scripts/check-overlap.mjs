// بوابة «تقاطع وقص» — بتقيس الهندسة في متصفح حقيقي على 390px.
// ١) أي عنصرين ثابتين فيهم نص ومستطيلاتهم بتتقاطع = عيب.
// ٢) أي نص أطول من حاويته أو خارج حاوية بتقص = عيب.
// ٣) اختبار ذاتي: صفحة qa/overlap-fixture.html فيها عيبين متعمدين — لو مطلعهمش، الحاجز نفسه باظ.
// الاستخدام: node scripts/check-overlap.mjs   (محتاج: npm i puppeteer-core في /workspace/studio + جوجل كروم)
// لو مفيش متصفح بيقول ⚠ تخطّي بصوت عالي — مش بيفشل بصمت.
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
// puppeteer-core اختياري: لو مش مثبت (زي CI من غير node_modules) بنتخطى بصوت عالي بدل ما نفشل
// مفيش «تخطّي» في بوابة نشر: يا عدّى، يا فشل، يا «مش قادر أفحص» — والتالت فشل.
let puppeteer = null;
try { puppeteer = (await import('puppeteer-core')).default; }
catch (e) { console.log('✗ تقاطع وقص — مش قادر أفحص: puppeteer-core مش مثبت (npm i puppeteer-core)'); process.exit(1); }

const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json' };

const server = createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const buf = await readFile('.' + p);
    res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' });
    res.end(buf);
  } catch { res.writeHead(404); res.end('404'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + server.address().port + '/';

// الفحص اللي بيتنفّذ جوه الصفحة
function probe() {
  const vw = innerWidth, vh = innerHeight;
  const label = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/)[0] : '') + ' «' + (e.textContent || '').trim().slice(0, 22) + '»';
  const visible = (e) => {
    const cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false;
    const r = e.getBoundingClientRect();
    return r.width >= 8 && r.height >= 8 && r.bottom > 0 && r.top < vh;
  };
  const hasText = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim().length > 1);
  const isOverlay = (e) => {
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    return r.width > vw * 0.7 && r.height > vh * 0.55 && cs.backgroundColor !== 'rgba(0, 0, 0, 0)';
  };
  const els = [...document.querySelectorAll('body *')].filter(visible);
  // طبقة معتمة بتغطي أغلب الشاشة = اللي تحتها مش ظاهر أصلاً، فالتقاطع تحتها مش عيب
  const covers = els.filter((e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); const bg = cs.backgroundColor; const m = bg.match(/rgba?\(([^)]+)\)/); const op = m ? (m[1].split(',').length < 4 ? 1 : parseFloat(m[1].split(',')[3])) : 0; return r.width > vw * 0.6 && r.height > vh * 0.5 && op >= 0.6; });
  const coveredBy = (ra, rb) => covers.some((c) => { if (c === ra.el || c === rb.el) return false; const rc = c.getBoundingClientRect(); const hit = (r) => Math.min(rc.right, r.right) > Math.max(rc.left, r.left) && Math.min(rc.bottom, r.bottom) > Math.max(rc.top, r.top); return hit(ra.r) && hit(rb.r); });
  const out = { overlaps: [], clips: [] };

  // العنصر «خارج التدفق» لو هو أو أي أب ليه position fixed/absolute — ده اللي بيقع فوق غيره فعلاً
  const outOfFlow = (e) => { let n = e; while (n && n !== document.body) { const p = getComputedStyle(n).position; if (p === 'fixed' || p === 'absolute') return true; n = n.parentElement; } return false; };
  const opaque = (e) => { const bg = getComputedStyle(e).backgroundColor; if (!bg || bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') return false; const m = bg.match(/rgba?\(([^)]+)\)/); if (!m) return false; const parts = m[1].split(',').map((x) => parseFloat(x)); return parts.length < 4 || parts[3] >= 0.6; };
  const textEls = els.filter(hasText);
  const fixed = textEls.filter(outOfFlow);
  for (let i = 0; i < fixed.length; i++) {
    for (let j = i + 1; j < fixed.length; j++) {
      const a = fixed[i], b = fixed[j];
      if (a.contains(b) || b.contains(a)) continue;
      if (isOverlay(a) || isOverlay(b)) continue;
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      const w = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
      const h = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (w > 4 && h > 4) out.overlaps.push({ a: label(a), b: label(b), area: Math.round(w * h) });
    }
  }
  // عنصر ثابت بخلفية معتمة فوق أي نص (حتى لو النص في التدفق) = النص مدفون
  for (const a of fixed) {
    if (!opaque(a)) continue;
    const ra = a.getBoundingClientRect();
    for (const b of textEls) {
      if (a === b || a.contains(b) || b.contains(a)) continue;
      const rb = b.getBoundingClientRect();
      const w = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
      const h = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (w > 4 && h > 4 && !coveredBy({ el: a, r: ra }, { el: b, r: rb })) out.overlaps.push({ a: label(a), b: label(b), area: Math.round(w * h) });
    }
  }
  // شريط التنقل (__navPill · __homeBtn · __shareBtn) ممنوع أي نص يقع تحته
  const navs = els.filter((e) => e.id && e.id.indexOf('__') === 0);
  for (const nav of navs) {
    const rn = nav.getBoundingClientRect();
    for (const b of textEls) {
      if (b === nav || nav.contains(b) || b.contains(nav)) continue;
      const rb = b.getBoundingClientRect();
      const w = Math.min(rn.right, rb.right) - Math.max(rn.left, rb.left);
      const h = Math.min(rn.bottom, rb.bottom) - Math.max(rn.top, rb.top);
      if (w > 4 && h > 4) out.overlaps.push({ a: 'شريط التنقل ' + label(nav), b: label(b), area: Math.round(w * h) });
    }
  }
  for (const e of els) {
    if (!hasText(e)) continue;
    const cs = getComputedStyle(e);
    if ((cs.overflow !== 'visible' || cs.overflowY !== 'visible') && (e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2)) {
      out.clips.push({ el: label(e), why: 'scroll ' + e.scrollHeight + '>' + e.clientHeight });
    }
    let p = e.parentElement;
    while (p && p !== document.body) {
      const pcs = getComputedStyle(p);
      if (pcs.overflow !== 'visible' || pcs.overflowY !== 'visible') {
        const re = e.getBoundingClientRect(), rp = p.getBoundingClientRect();
        if (re.bottom > rp.bottom + 2 || re.top < rp.top - 2 || re.right > rp.right + 2 || re.left < rp.left - 2) out.clips.push({ el: label(e), why: 'outside ' + label(p) });
        break;
      }
      p = p.parentElement;
    }
  }
  return out;
}

try { await readFile(CHROME); } catch { console.log('✗ تقاطع وقص — مش قادر أفحص: مفيش متصفح (' + CHROME + ')'); process.exit(1); }
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

async function scan(url) {
  await page.goto(url, { waitUntil: 'load', timeout: 20000 });
  await new Promise((r) => setTimeout(r, 350));
  return page.evaluate(probe);
}

const problems = [];
// حالات بعد بدء اللعب: عناصر الشاشة الوسطى بتظهر وقت الماتش بس
const STATES = {
  'coach.html': async () => { await page.evaluate(() => { const f = document.querySelector('.fb[data-f="433"]'); if (f) f.click(); const s = document.getElementById('startBtn'); if (s) s.click(); }); await new Promise((r) => setTimeout(r, 1200)); },
  'race.html': async () => { await page.evaluate(() => { const b = document.getElementById('playBtn'); if (b) b.click(); }); await new Promise((r) => setTimeout(r, 1200)); },
  'games/qofl.html': async () => { await page.evaluate(() => { const b = document.getElementById('startBtn'); if (b) b.click(); }); await new Promise((r) => setTimeout(r, 800)); },
  'games/watar.html': async () => { await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /ابدأ|العب/.test(x.textContent || '')); if (b) b.click(); }); await new Promise((r) => setTimeout(r, 800)); },
};

// ١) الاختبار الذاتي: الحاجز لازم يوقع على حالة مصطنعة
const fx = await scan(base + 'qa/overlap-fixture.html');
if (!fx.overlaps.length || !fx.clips.length) {
  problems.push('الحاجز نفسه مش شغال: الصفحة المصطنعة (qa/overlap-fixture.html) مفيهاش تقاطع+قص متعمدين اتلقطوا (تقاطع ' + fx.overlaps.length + ' · قص ' + fx.clips.length + ')');
}

// ٢) الصفحات الحقيقية
const games = (await readdir('games')).filter((f) => f.endsWith('.html')).map((f) => 'games/' + f);
const pages = ['index.html', 'quality.html', 'coach.html', 'race.html', ...games];
for (const p of pages) {
  const r = await scan(base + p);
  for (const o of r.overlaps) problems.push(p + ' · تقاطع: ' + o.a + ' × ' + o.b + ' (' + o.area + 'px²)');
  for (const c of r.clips) problems.push(p + ' · قص: ' + c.el + ' — ' + c.why);
  if (STATES[p]) {
    const sig1 = await page.evaluate(() => document.body.innerText.length + '|' + document.querySelectorAll('body *').length);
    await STATES[p]();
    const sig2 = await page.evaluate(() => document.body.innerText.length + '|' + document.querySelectorAll('body *').length);
    if (sig1 === sig2) problems.push(p + ' · حالة اللعب ما اشتغلتش (' + sig1 + ') — فحص التقاطع وقت اللعب إلزامي مش اختياري');
    const r2 = await page.evaluate(probe);
    for (const o of r2.overlaps) problems.push(p + ' (بعد اللعب) · تقاطع: ' + o.a + ' × ' + o.b + ' (' + o.area + 'px²)');
    for (const c of r2.clips) problems.push(p + ' (بعد اللعب) · قص: ' + c.el + ' — ' + c.why);
  }
}

await browser.close();
server.close();

if (problems.length) {
  console.log(problems.join('\n'));
  console.log('⛔ البوابة حمراء: تقاطع وقص — ' + problems.length + ' عيب على 390px');
  process.exit(1);
}
console.log('صفر تقاطع وصفر قص على 390px في ' + pages.length + ' صفحة · الحاجز اتأكد على حالة مصطنعة');
