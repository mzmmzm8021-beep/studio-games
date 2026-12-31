// بوابة الـHUD الحقيقية: تفتح اللعبة في متصفح، تقرا نص #hud عند ٤ث وعند ١٣ث، وتقارن.
// لو فيه عدّاد وقت والنصين متطابقين → أحمر. (الدرس: عدّاد متجمّد عدّى علينا لأننا كنا بنقيس متغيّرات مش الشاشة)
// محتاج متصفح: puppeteer-core + كروم. لو مش متاح بيتخطى بصوت عالي (مش بيدّعي النجاح).
const BASE = process.env.HUD_BASE || 'https://mzmmzm8021-beep.github.io/studio-games';
// القائمة بتتولّد من الفهرس نفسه — مش مكتوبة بالإيد. الغياب مش نجاح: أي لعبة في الفهرس ومش قادرة تتفحص = حمراء.
async function listFromIndex() {
  const res = await fetch(BASE + '/index.html');
  if (!res.ok) { console.log('✗ مش قادر أقرا الفهرس (' + res.status + ')'); process.exit(1); }
  const html = await res.text();
  const hrefs = [...html.matchAll(/<a class="card"[^>]*href="\.\/([^"]+\.html)"/g)].map((m) => m[1]);
  return [...new Set(hrefs)].filter((h) => !/^(index|quality)\.html$/.test(h));
}
const GAMES = process.env.HUD_GAMES
  ? process.env.HUD_GAMES.split(',').map((s) => s.trim()).filter(Boolean)
  : await listFromIndex();
if (!GAMES.length) { console.log('✗ الفهرس رجع صفر ألعاب — مش هعدّي على قائمة فاضية'); process.exit(1); }

let puppeteer = null;
try { puppeteer = (await import('puppeteer-core')).default; }
catch (e) { console.log('✗ مش قادر أفحص الـHUD — puppeteer-core مش مثبت (npm i puppeteer-core)'); process.exit(1); }
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
try { await (await import('node:fs/promises')).access(CHROME); }
catch (e) { console.log('✗ مش قادر أفحص الـHUD — مفيش متصفح (' + CHROME + ')'); process.exit(1); }

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const hudText = (page) => page.evaluate(() => { const e = document.getElementById('hud'); return e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : ''; });
const bad = [];
for (const g of GAMES) {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844 });
  try {
    await page.goto(BASE + '/' + g, { waitUntil: 'domcontentloaded', timeout: 30000 });
    // استراتيجيات البداية بالترتيب — لعبة واقفة مش لعبة سليمة، فلو مفيش بداية بنفشل
    const clicked = await page.evaluate(() => {
      const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
      const btns = [...document.querySelectorAll('button, .btn, [role=button], a.lv, [data-lv]')].filter(vis);
      const tries = [/^(ابدأ|يلا)/, /المستويات|المستوي|مستوى/, /^(العب|لعب)/];
      for (const re of tries) {
        const t = btns.find((b) => re.test((b.innerText || '').trim()));
        if (t) { t.click(); return (t.innerText || '').trim(); }
      }
      // أي زرار رقم (اختيار مستوى) أو أول زرار ظاهر مش «شارك»
      const lvl = btns.find((b) => /^[0-9١-٩]/.test((b.innerText || '').trim()));
      if (lvl) { lvl.click(); return lvl.innerText.trim(); }
      const first = btns.find((b) => !/شارك|رجوع|الصفحة|حول/.test((b.innerText || '')));
      if (first) { first.click(); return first.innerText.trim(); }
      return '';
    });
    // مفيش زرار بداية مش عيب بحد ذاته — في ألعاب بتبدأ لوحدها. الحكم النهائي بعد قراءة الـHUD مرتين.
    await new Promise((r) => setTimeout(r, 4000));
    const a = await hudText(page);
    await new Promise((r) => setTimeout(r, 9000));
    const b = await hudText(page);
    const clockish = /الوقت|\d+:\d+/.test(a);
    if (a && b && clockish && a === b) bad.push(g + ' — ' + (clicked ? 'عدّاد متجمّد: ' : 'مش قادر أبدأ اللعبة دي (مفيش زرار بداية مفهوم) — والـHUD ثابت: ') + a.slice(0, 70));
    else if (!a || !b) bad.push(g + ' — مقدرتش أقرا #hud');
  } catch (e) { bad.push(g + ' — ' + String(e.message || e).slice(0, 80)); }
  finally { await page.close(); }
}
await browser.close();
console.log('✓ فحص الـHUD الحقيقي: ' + GAMES.length + ' لعبة · ' + (bad.length ? 'مشاكل: ' + bad.join(' | ') : 'صفر عدّادات متجمّدة'));
if (bad.length) process.exit(1);
