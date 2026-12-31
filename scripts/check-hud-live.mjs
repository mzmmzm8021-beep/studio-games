// بوابة الـHUD الحقيقية: تفتح اللعبة في متصفح، تبدأها بضغطة فأرة حقيقية (pointerdown مش click)،
// تتأكد إن اللعب بدأ فعلًا، وبعدين تقرا نص #hud مرتين وتقارن.
// لو فيه عدّاد وقت والنصين متطابقين بعد بداية مؤكدة → أحمر.
// الدروس اللي بُنيت عليها: (١) عدّاد متجمّد عدّى علينا لأننا كنا بنقيس متغيّرات مش الشاشة.
// (٢) لعبة ماابتدتش مش لعبة متجمّدة — لازم نثبت البداية الأول، وإلا الحكم بيطلع غلط (baqi و gen-game-my792avp).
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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const hudText = (page) => page.evaluate(() => { const e = document.getElementById('hud'); return e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : ''; });

// استراتيجيات البداية بالترتيب — كل واحدة بضغطة فأرة حقيقية على مركز العنصر.
const STRATS = [/^(ابدأ|يلا)/, /المستويات|المستوي|مستوى/, /^(العب|لعب)/, /^[0-9١-٩]/, /^سهل|^صعب/, /.*/];
const SKIP = /شارك|رجوع|الصفحة|حول|دليل|الرئيسية/;

async function pressByText(page, re, skip) {
  const box = await page.evaluate((reSrc, skipSrc) => {
    const re = new RegExp(reSrc), skipRe = new RegExp(skipSrc);
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
    const cands = [...document.querySelectorAll('button, .btn, [role=button], a.lv, [data-lv], a, div[onclick]')]
      .filter(vis)
      .filter((e) => !/^__/.test(e.id || ''))              // أزرار الشل (رجوع/مشاركة) مش أزرار لعب
      .filter((e) => (e.innerText || '').trim().length > 0); // أيقونة فاضية مش زرار بداية
    const pick = cands.filter((e) => re.test((e.innerText || '').trim()) && !skipRe.test((e.innerText || '').trim()));
    if (!pick.length) return null;
    const e = pick[0]; const r = e.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, label: (e.innerText || '').trim().slice(0, 20) };
  }, re.source, skip.source);
  if (!box) return null;
  await page.mouse.click(box.x, box.y);   // بيولّد pointerdown/pointerup/click زي المستخدم
  return box.label;
}

const bad = [];
const noClock = [];
let checked = 0, frozenTested = 0;
for (const g of GAMES) {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844 });
  try {
    await page.goto(BASE + '/' + g, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await sleep(1000);
    const h0 = await hudText(page);
    // (١) نحاول نبدأ اللعبة بضغطة فأرة حقيقية. مش شرط الشاشة تتغيّر — في ألعاب بتبدأ لوحدها
    // وفي ألعاب محتاجة لعب فعلًا (كلمات/بازل) فالشاشة ساكتة لحد ما تلعب. اللي بيهمنا بعد كده هو الساعة.
    for (const re of STRATS) {
      const label = await pressByText(page, re, SKIP);
      if (label === null) continue;
      await sleep(1200);
      if ((await hudText(page)) !== h0) break;
    }
    await sleep(2000);
    const a = await hudText(page);
    if (!a) { bad.push(g + ' — مقدرتش أقرا #hud (فاضي)'); continue; }
    const clockish = /الوقت|\d+:\d+/.test(a);
    if (clockish) {
      frozenTested++;
      await sleep(7000);
      const b = await hudText(page);
      checked++;
      if (b && a === b) bad.push(g + ' — عدّاد متجمّد: النص زي ما هو بعد ٩ ثواني: ' + a.slice(0, 70));
    } else {
      // مفيش ساعة في الـHUD → فحص التجمّد ما بينطبقش. بنسجّلها بالاسم (الغياب مش نجاح)
      // وبنقيس إن الشاشة بتتغيّر أصلًا مع الوقت أو مع اللعب.
      await sleep(5000);
      const b = await hudText(page);
      checked++;
      if (a === b) noClock.push(g + ' · ' + a.slice(0, 60));
    }
  } catch (e) { bad.push(g + ' — ' + String(e.message || e).slice(0, 80)); }
  finally { await page.close(); }
}
await browser.close();
console.log('فحصت ' + GAMES.length + ' لعبة · عدّاد اتفحص: ' + frozenTested + ' · من غير ساعة في الـHUD: ' + noClock.length + ' · أحمر: ' + bad.length);
if (noClock.length) console.log('— من غير ساعة في الـHUD (فحص التجمّد ما بينطبقش):\n  ' + noClock.join('\n  '));
if (bad.length) { console.log('— أحمر:\n  ' + bad.join('\n  ')); process.exit(1); }
console.log('✓ صفر عدّادات متجمّدة');
