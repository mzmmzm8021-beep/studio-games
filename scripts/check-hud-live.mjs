// بوابة الـHUD الحقيقية: تفتح اللعبة في متصفح، تقرا نص #hud عند ٤ث وعند ١٣ث، وتقارن.
// لو فيه عدّاد وقت والنصين متطابقين → أحمر. (الدرس: عدّاد متجمّد عدّى علينا لأننا كنا بنقيس متغيّرات مش الشاشة)
// محتاج متصفح: puppeteer-core + كروم. لو مش متاح بيتخطى بصوت عالي (مش بيدّعي النجاح).
const BASE = process.env.HUD_BASE || 'https://mzmmzm8021-beep.github.io/studio-games';
const GAMES = (process.env.HUD_GAMES || 'race.html,coach.html,puzzle.html,speed.html,memory.html,quiz.html').split(',').map((s) => s.trim()).filter(Boolean);

let puppeteer = null;
try { puppeteer = (await import('puppeteer-core')).default; }
catch (e) { console.log('⚠ تخطّي فحص الـHUD الحقيقي — puppeteer-core مش مثبت (npm i puppeteer-core)'); process.exit(0); }
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
try { await (await import('node:fs/promises')).access(CHROME); }
catch (e) { console.log('⚠ تخطّي فحص الـHUD — مفيش متصفح (' + CHROME + ')'); process.exit(0); }

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const hudText = (page) => page.evaluate(() => { const e = document.getElementById('hud'); return e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : ''; });
const bad = [];
for (const g of GAMES) {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844 });
  try {
    await page.goto(BASE + '/' + g, { waitUntil: 'domcontentloaded', timeout: 30000 });
    // لازم ندوس زرار البداية الصح — أول زرار ممكن يكون «شارك» فيفضل العدّاد على صفر
    const clicked = await page.evaluate(() => {
      const btns = [...document.querySelectorAll('button')];
      const start = btns.find((b) => /^(ابدأ|العب|يلا)/.test((b.innerText || '').trim()));
      const target = start || btns[0];
      if (!target) return false;
      target.click();
      return (target.innerText || '').trim();
    });
    if (!clicked) console.log('⚠ ' + g + ' — مفيش زرار بداية');
    await new Promise((r) => setTimeout(r, 4000));
    const a = await hudText(page);
    await new Promise((r) => setTimeout(r, 9000));
    const b = await hudText(page);
    const clockish = /الوقت|\d+:\d+/.test(a);
    if (a && b && clockish && a === b) bad.push(g + ' — عدّاد متجمّد: ' + a.slice(0, 70));
    else if (!a || !b) bad.push(g + ' — مقدرتش أقرا #hud');
  } catch (e) { bad.push(g + ' — ' + String(e.message || e).slice(0, 80)); }
  finally { await page.close(); }
}
await browser.close();
console.log('✓ فحص الـHUD الحقيقي: ' + GAMES.length + ' لعبة · ' + (bad.length ? 'مشاكل: ' + bad.join(' | ') : 'صفر عدّادات متجمّدة'));
if (bad.length) process.exit(1);
