// يبني نسخة ستاتيك من الاستوديو وشاعر داخل الريبو نفسه (بيتشغل من GitHub Actions)
// الاستخدام: node scripts/build.mjs   (من جذر الريبو)
import { mkdir, writeFile, readFile } from 'node:fs/promises';

const STUDIO = 'https://studio.mzmmzm8021.workers.dev';
const SHAER_SRC = 'https://shaer-cors.mzmmzm8021.workers.dev';
const SHAER_BASE = '/studio-games/shaer';

const TYPES = [
  ['race', 'سباق الطريق', '🏎️'],
  ['coach', 'كرة المدرب', '⚽'],
  ['speed', 'تحدي السرعة', '⚡'],
  ['memory', 'لعبة الذاكرة', '🃏'],
  ['quiz', 'أسئلة كرة القدم', '🏆'],
  ['puzzle', 'بازل الترتيب', '🧩'],
  ['words', 'كلمات عربية', '🔤'],
];
const BEST = {
  race: ['race_best_easy', 'race_best_normal', 'race_best_hard'],
  speed: ['speed_total_best'],
  memory: ['memory_best'],
  quiz: ['quiz_best'],
  puzzle: ['puzzle_best_3', 'puzzle_best_4', 'puzzle_best_5'],
  words: ['words_best_easy', 'words_best_hard'],
};

// درجات مدير المنصة — المصدر الوحيد للدرجة المعروضة
let SCORES = {};
try {
  const j = JSON.parse(await readFile('public-scores.json', 'utf8'));
  for (const g of (j.games || [])) {
    if (!g || !g.link || typeof g.score !== 'number') continue;
    const l = String(g.link);
    const k = l.indexOf('/t/') === 0 ? 'tpl-' + l.slice(3)
        : l.indexOf('games/') >= 0 ? l.slice(l.indexOf('games/'))
        : l.replace(/^\/g\//, '');
    SCORES[k] = g.score;
  }
} catch (e) { console.log('scores skip', e.message); }
// مفاتيح أحسن نتيجة لكل لعبة متولّدة (زي ما اللعبة نفسها بتكتبها)
const GEN_BEST = { my5whszl1ilkes: ['fakka_best'], my5vb8e0l1ilx0: ['qareb_best'], my5v6ykg4lqoqr: ['dynamo_best'] };
// أرقام الدرجات بنفس شكل باقي الموقع (٠-٩) بدل ما تختلط في نفس السطر
// الأرقام كلها غربية في كل حاجة (قرار محمود 14:48) — مفيش تحويل لأرقام عربية
const arNum = (n) => String(n);
const mgrScore = (k) => (SCORES[k] != null ? SCORES[k] : null);

const slug = (f) => String(f).replace(/[^a-zA-Z0-9]/g, '_');

const get = async (u) => {
  const r = await fetch(u, { headers: { 'cache-control': 'no-cache' } });
  if (!r.ok) throw new Error(u + ' -> ' + r.status);
  return await r.text();
};

// 1) الألعاب السبعة
for (const [t] of TYPES) {
  const html = await get(STUDIO + '/t/' + t);
  await writeFile(t + '.html', html);
  console.log('tpl', t, html.length);
  // إتاحة الكيبورد لأي منطقة لعب معمولة div (زي #tap في تحدي السرعة)
  try {
    let fixed = await (await import('node:fs/promises')).readFile(t + '.html', 'utf8');
    const before = fixed;
    fixed = fixed.replace(/<div id="(tap|area|play)"(?![^>]*tabindex)([^>]*)>/g, '<div id="$1"$2 tabindex="0" role="button">');
    // زرار «تحدي صاحبك» جاي من الاستوديو بارتفاع ٢٧px — نرفعه لـ٤٤px عشان ينفع بالصباع
    fixed = fixed.replace(/(b\.style\.cssText='[^']*)padding:6px 14px;([^']*)display:inline-block/,
      '$1padding:10px 14px;min-height:44px;box-sizing:border-box;$2display:inline-flex;align-items:center;justify-content:center');
    // أي شريط نصي عريض مثبّت تحت (زي تلميح «تحدي السرعة» و«سباق السيارات») بيتغطّى بحبّة التنقل (٤٤px + ١٠px)
    // بنرفعه لفوق الحبّة — الحل في البناء مش تعديل بإيدي على القالب (MISTAKES #35)
    fixed = fixed.replace(/(position:fixed;left:0;right:0;bottom:)calc\((\d+)px \+ env\(safe-area-inset-bottom\)\)/g,
      (m, pre, n) => pre + 'calc(' + Math.max(64, +n) + 'px + env(safe-area-inset-bottom))');
    // زرار شاشة النهاية «ابدأ» مابيوصّفش إن دي إعادة لعب
    fixed = fixed.replace(/(<button id="again"[^>]*>)\s*ابدأ\s*(<\/button>)/, '$1العب تاني$2');
    fixed = fixed.replace(/(<button id="again"[^>]*>)\s*تاني\s*(<\/button>)/, '$1العب تاني$2');
    // شاشة النهاية: رسالة «أحسن» واحدة بس، ووحدات موحّدة، وصفر بدري تتحول لكلام
    if (t === 'memory') {
      fixed = fixed.replace("extra=' · أحسن زمن جديد ⏱';", "extra='';");
      fixed = fixed.replace("'الوقت: '+secs+' ثانية · أحسن زمن: '+(bestTime||secs)+' ث'+extra",
        "'الوقت: '+secs+' ثانية · أحسن زمن: '+(bestTime||secs)+' ثانية'");
    }
    if (t === 'speed') {
      fixed = fixed.replace("'<br>محاولات بدري: '+early", "(early? '<br>محاولات بدري: '+early : '<br>ولا محاولة بدري')");
    }
    if (t === 'puzzle') {
      fixed = fixed.replace("'حليتها! المستوى '+(li+1)+' خلص — جاي '+(SIZES[li+1])+'×'+(SIZES[li+1])",
        "'حليتها! '+(SIZES[li])+'×'+(SIZES[li])+' خلص — جاي '+(SIZES[li+1])+'×'+(SIZES[li+1])");
    }
    if (fixed !== before) { await writeFile(t + '.html', fixed); console.log('a11y patch', t); }
  // شاشة النهاية: «أحسن نتيجة» مايعديش سقف الجولة (MISTAKES #57)، وجملة النتيجة تبقى قصيرة ومقروءة
  if (t === 'words' || t === 'quiz') {
    try {
      const fsp = await import('node:fs/promises');
      let h = await fsp.readFile(t + '.html', 'utf8');
      const b0 = h;
      if (t === 'words') {
        h = h.replace("try{ best=Number(localStorage.getItem('words_best_'+TIER)||0)||0; }catch(e){}",
          "try{ best=Number(localStorage.getItem('words_best_'+TIER)||0)||0; }catch(e){}\nif(!(best>=0&&best<=ROUND)){ best=0; try{ localStorage.removeItem('words_best_'+TIER); }catch(e){} }");
        h = h.replace("elBs.textContent = best? best+' نقطة' : '—';",
          "elBs.textContent = (best>0&&best<=ROUND)? best+' من '+ROUND : '—';");
        h = h.replace("document.getElementById('res').textContent=net+' نقطة ('+score+' صح − '+hintsUsed+' تلميح) من '+WORDS.length;",
          "document.getElementById('res').textContent=net+' من '+WORDS.length;");
        h = h.replace("  if(net>0 && (!best||net>best)){ best=net; try{ localStorage.setItem('words_best_'+TIER,String(best)); }catch(e){} msg='أحسن نتيجة جديدة 🎉'; }\n  else msg = best? ('أحسن نتيجة: '+best+' نقطة') : 'لسه مفيش نتيجة محفوظة';\n  document.getElementById('msg').textContent=msg;",
          "  if(!(best>=0&&best<=ROUND)) best=0;\n  var fresh=false;\n  if(net>0 && net>best){ best=net; fresh=true; try{ localStorage.setItem('words_best_'+TIER,String(best)); }catch(e){} }\n  var msg=(hintsUsed? hintsUsed+' تلميح' : 'بدون تلميح');\n  if(best>0) msg+=' · أحسن: '+best+' من '+ROUND;\n  if(fresh) msg='أحسن نتيجة جديدة 🎉 · '+msg;\n  document.getElementById('msg').textContent=msg;");
      } else {
        h = h.replace('#over.hide{display:none}', '#over.hide{display:none}\n#res{direction:ltr;unicode-bidi:isolate;font-variant-numeric:tabular-nums}');
        h = h.replace("try{ best=Number(localStorage.getItem('quiz_best')||0)||0; }catch(e){}",
          "try{ best=Number(localStorage.getItem('quiz_best')||0)||0; }catch(e){}\nif(!(best>=0&&best<=ROUND_SIZE)){ best=0; try{ localStorage.removeItem('quiz_best'); }catch(e){} }");
      }
      h = h.replace(/(<button id="again"[^>]*>)\s*ابدأ\s*(<\/button>)/, '$1العب تاني$2');
      h = h.replace("  else msg='أحسن نتيجة: '+best+'/'+QS.length;", "  else msg=best>0? ('أحسن نتيجة: '+best+'/'+QS.length) : 'أول جولة';");
      if (h.indexOf('#over.hide{display:none}') >= 0 && h.indexOf('cfdcf2') < 0)
        h = h.replace('#over.hide{display:none}', '#over.hide{display:none}\n#msg{color:#cfdcf2;font-size:16px;line-height:1.8}');
      if (h !== b0) { await fsp.writeFile(t + '.html', h); console.log('end-screen patch', t); }
    } catch (e) { console.log('end-screen skip', t, e.message); }
  }

  } catch (e) { console.log('a11y skip', t, e.message); }
}

// 1.8) سباق: تيسير المستوى الأول — عربيات أقل وانحناء أخف (قرار المدير ٣٠ ديسمبر ٩:١٨)
try {
  let h = await readFile('race.html', 'utf8');
  const a0 = "easy:{max:7200, accel:2500, traffic:6, curve:2.0}";
  const a1 = "easy:{max:7200, accel:2500, traffic:3, curve:1.3}";
  if (h.indexOf(a0) >= 0) { h = h.replace(a0, a1); await writeFile('race.html', h); console.log('race easy tuned'); }
} catch (e) { console.log('race easy skip', e.message); }

// 1.82) كوتش: ماتش ٣٠ ثانية + قرار واحد في نص الشوط (قرار المدير ٣٠ ديسمبر ٩:١٨)
try {
  let h = await readFile('coach.html', 'utf8');
  let ch = false;
  if (h.indexOf("if(t*1.5>=90 && screen==='match')") >= 0) {
    h = h.replace("if(t*1.5>=90 && screen==='match')", "if(t*1.5>=45 && screen==='match')");
    ch = true;
  }
  // 1.86 — ملعب كوتش 2D + إخفاء بادج التحدي وقت الماتش
  // 1.87 — شريط الماتش أرقام غربية + بانر الأحداث فوق الملعب
  if (h.indexOf('__coachHud') < 0) {
    const fm = "var names={'433':'٤-٣-٣','4231':'٤-٢-٣-١','352':'٣-٥-٢'}";
    const fmNew = "var names={'433':'4-3-3','4231':'4-2-3-1','352':'3-5-2'}";
    if (h.indexOf(fm) >= 0) { h = h.replace(fm, fmNew); ch = true; }
    // الأرقام الغربية جوه نص عربي بتتقلب في العرض (4-3-3 ظهرت 3-3-4) — لازم dir=ltr
    const fb = '<button class="fb" data-f="433">\u0664-\u0663-\u0663</button>';
    const fbN = '<button class="fb" data-f="433"><span dir="ltr">4-3-3</span></button>';
    if (h.indexOf(fb) >= 0) { h = h.replace(fb, fbN); ch = true; }
    const fb2 = '<button class="fb" data-f="4231">\u0664-\u0662-\u0663-\u0661</button>';
    const fb2N = '<button class="fb" data-f="4231"><span dir="ltr">4-2-3-1</span></button>';
    if (h.indexOf(fb2) >= 0) { h = h.replace(fb2, fb2N); ch = true; }
    const fb3 = '<button class="fb" data-f="352">\u0663-\u0665-\u0662</button>';
    const fb3N = '<button class="fb" data-f="352"><span dir="ltr">3-5-2</span></button>';
    if (h.indexOf(fb3) >= 0) { h = h.replace(fb3, fb3N); ch = true; }
    const fs = '<div id="foot">تشكيلة \u0664-\u0663-\u0663 · الماتش شغال</div>';
    const fsN = '<div id="foot">تشكيلة <span dir="ltr">4-3-3</span> · الماتش شغال</div>';
    if (h.indexOf(fs) >= 0) { h = h.replace(fs, fsN); ch = true; }
    const fo = "if(f) f.textContent='تشكيلة '+(names[form]||form)+' · الماتش شغال';";
    const fn = "if(f) f.innerHTML='تشكيلة <span dir=\"ltr\">'+(names[form]||form)+'</span> · الماتش شغال';";
    if (h.indexOf(fo) >= 0) { h = h.replace(fo, fn); ch = true; }
    const lv = "var e=document.getElementById('lvTag'); if(e) e.textContent='مستوى '+level;";
    if (h.indexOf(lv) >= 0) { h = h.replace(lv, "var e=document.getElementById('lvTag'); if(e) e.innerHTML='مستوى <span data-keep-digits>'+level+'</span>';"); ch = true; }
    if (h.indexOf('id="clock">') >= 0) { h = h.replace('id="clock">', 'id="clock" data-keep-digits>'); ch = true; }
    const evo = '.ev{position:fixed;top:44%;left:0;right:0;padding:0 14px;text-align:center;font-size:clamp(16px,3vw,24px);';
    const evn = '.ev{position:fixed;top:calc(62px + env(safe-area-inset-top));left:0;right:0;padding:9px 14px;background:#ffd166;color:#171100;text-align:center;font-size:clamp(17px,3.4vw,23px);font-weight:800;text-shadow:none;';
    if (h.indexOf(evo) >= 0) { h = h.replace(evo, evn); ch = true; }
    if (h.indexOf('<span class="tag" id="lvTag">') >= 0) h = h.replace('<span class="tag" id="lvTag">مستوى 1</span>', '<span class="tag" id="lvTag">مستوى <span data-keep-digits>1</span></span>');
    h = h.replace('</style>', '/*__coachHud*/</style>');
    console.log('coach hud digits + banner');
  }
  if (h.indexOf('__mpos') < 0) {
    const at = 'function tickClock(){';
    const add = [
"function mrect(){ return {x0:W*0.06,x1:W*0.94,y0:H*0.18,y1:H-140}; }",
"function __mpos(x,z){",
"  var r=mrect(), cy=(r.y0+r.y1)/2, cx=(r.x0+r.x1)/2;",
"  var sy=(r.y1-r.y0)/2/L;",
"  var sx=Math.min((r.x1-r.x0)/2/Wd, sy*1.5);",
"  return {x:cx+x*sx, y:cy-z*sy};",
"}",
"render = function(){",
"  var cb0=document.getElementById('__chBtn'); if(cb0) cb0.style.display='none';",
"  var i, p;",
"  ctx.clearRect(0,0,W,H);",
"  ctx.fillStyle='#07130d'; ctx.fillRect(0,0,W,H);",
"  var a=__mpos(-Wd,L), b=__mpos(Wd,-L);",
"  var g=ctx.createLinearGradient(0,a.y,0,b.y); g.addColorStop(0,'#1a5f34'); g.addColorStop(1,'#0d3a20');",
"  ctx.fillStyle=g; ctx.fillRect(a.x,a.y,b.x-a.x,b.y-a.y);",
"  ctx.strokeStyle='rgba(255,255,255,.55)'; ctx.lineWidth=1.5;",
"  ctx.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);",
"  var m1=__mpos(-Wd,0), m2=__mpos(Wd,0), c0=__mpos(0,0);",
"  ctx.beginPath(); ctx.moveTo(m1.x,m1.y); ctx.lineTo(m2.x,m2.y); ctx.stroke();",
"  var hh=(b.y-a.y)/2, ww=(b.x-a.x)/2;",
"  ctx.beginPath(); ctx.ellipse(c0.x,c0.y,ww*0.176,hh*0.176,0,0,Math.PI*2); ctx.stroke();",
"  ctx.strokeRect(c0.x-ww*0.28,a.y,ww*0.56,hh*0.20);",
"  ctx.strokeRect(c0.x-ww*0.28,b.y-hh*0.20,ww*0.56,hh*0.20);",
"  for(i=0;i<players.length;i++){",
"    p=players[i]; var q=__mpos(p.x,p.z);",
"    ctx.beginPath(); ctx.ellipse(q.x,q.y+4,6,2.4,0,0,Math.PI*2); ctx.fillStyle='rgba(0,0,0,.35)'; ctx.fill();",
"    ctx.beginPath(); ctx.arc(q.x,q.y,7,0,Math.PI*2);",
"    ctx.fillStyle = p.team===0?'#3ddc84':'#ff6b5b'; ctx.fill();",
"    ctx.strokeStyle='#04170c'; ctx.lineWidth=2; ctx.stroke();",
"  }",
"  var bp=__mpos(ball.x,ball.z);",
"  ctx.beginPath(); ctx.arc(bp.x,bp.y,4,0,Math.PI*2); ctx.fillStyle='#fff'; ctx.fill();",
"  ctx.strokeStyle='#c9c9c9'; ctx.lineWidth=1; ctx.stroke();",
"};",
""
    ].join('\n');
    if (h.indexOf(at) >= 0) { h = h.replace(at, add + at); ch = true; console.log('coach 2d field'); }
    const df = 'function drawForm(){';
    if (h.indexOf(df) >= 0) h = h.replace(df, "function drawForm(){\n  var cb1=document.getElementById('__chBtn'); if(cb1) cb1.style.display='';");
    const fo = '#foot{position:fixed;left:0;right:0;bottom:calc(64px + env(safe-area-inset-bottom));';
    const fn = '#foot{position:fixed;left:0;right:0;bottom:calc(122px + env(safe-area-inset-bottom));';
    if (h.indexOf(fo) >= 0) h = h.replace(fo, fn);
  }
  if (h.indexOf('__coachRole') < 0) {
    const ah = '<div class="hint">اسحب اللاعبين في الملعب وحدد مراكزهم</div>';
    const bh = '<div class="hint" style="font-size:15px;color:#eaf6ff;font-weight:800">إنت المدرب: اختار خطة، اسحب اللاعبين لو عايز، واضغط «ابدأ الماتش».</div>\n  <div class="hint">اسحب اللاعبين في الملعب وحدد مراكزهم</div>';
    if (h.indexOf(ah) >= 0) { h = h.replace(ah, bh); ch = true; console.log('coach role line'); }
  }
  if (h.indexOf('__halfTime') < 0) {
    const a0 = '  t+=dt;';
    const b0 = "  t+=dt;\n  // __halfTime: قرار واحد في نص الشوط\n  if(screen==='match' && t>=15 && !document.getElementById('orders').getAttribute('data-half')){ document.getElementById('orders').setAttribute('data-half','1'); document.getElementById('orders').classList.remove('hide'); flash('نص الشوط — تقدر تغيّر الخطة'); }";
    if (h.indexOf(a0) >= 0) { h = h.replace(a0, b0); ch = true; }
    const a2 = "  document.getElementById('orders').classList.remove('hide');\n  screen='match';";
    const b2 = "  document.getElementById('orders').classList.remove('hide');\n  document.getElementById('orders').removeAttribute('data-half');\n  screen='match';";
    if (h.indexOf(a2) >= 0) { h = h.replace(a2, b2); ch = true; }
    const a1 = '    order=b.getAttribute(\'data-o\');';
    const b1 = a1 + "\n    if(document.getElementById('orders').getAttribute('data-half')==='1') document.getElementById('orders').classList.add('hide');";
    if (h.indexOf(a1) >= 0) { h = h.replace(a1, b1); ch = true; }
  }
  if (ch) { await writeFile('coach.html', h); console.log('coach halftime + 30s'); }
} catch (e) { console.log('coach patch skip', e.message); }

// 1.85) كوتش: هوك يفتح شاشة النهاية على طول (شكل الشاشة بس)
try {
  let h = await readFile('coach.html', 'utf8');
  if (h.indexOf('__qaEnd') < 0) {
    const a1 = '\n})();\n</script>';
    const hk = "\n// هوك الفحص الآلي: #__qa?end=1&scoreA=3&scoreB=0\n(function(){var hh=location.hash||''; if(hh.indexOf('__qa')<0 || !/[?&]end=1/.test(hh)) return; var A=parseInt((hh.match(/[&?]scoreA=(\\d+)/)||[])[1]||'0',10), B=parseInt((hh.match(/[&?]scoreB=(\\d+)/)||[])[1]||'0',10); scoreA=A; scoreB=B; possA=60; possB=40; shotsA=12; shotsB=4; document.getElementById('sA').textContent=A; document.getElementById('sB').textContent=B; document.getElementById('panel').classList.add('hide'); endMatch();})();__qaEnd\n})();\n</script>";
    if (h.indexOf(a1) >= 0) { h = h.replace(a1, hk); await writeFile('coach.html', h); console.log('qa hook coach'); }
    else console.log('qa hook coach: anchor not found');
  }
} catch (e) { console.log('qa hook coach skip', e.message); }

// 1.9) حالة مخفية للفحص الآلي في «سباق» (بيتولّد من قالب، فالتعديل لازم هنا)
try {
  let h = await readFile('race.html', 'utf8');
  if (h.indexOf('__qa') < 0) {
    const a0 = '  update(dt);\n  render();\n  requestAnimationFrame(loop);';
    const hk = "  update(dt);\n  render();\n  window.__qaT=(window.__qaT||0)+1;\n  if(window.__qaT%5===0){ var q=document.getElementById('__qa'); if(!q){ q=document.createElement('div'); q.id='__qa'; q.style.display='none'; document.body.appendChild(q); } q.setAttribute('data-s', JSON.stringify({state:state,pos:Math.round(position),len:Math.round(raceLen),px:Math.round(playerX*100)/100,speed:Math.round(speed),elapsed:Math.round(elapsed*10)/10,best:Math.round(best*10)/10,cars:cars.length,near:cars.filter(function(c){return Math.abs(c.z-position)<15000;}).map(function(c){return [Math.round(c.offset*100)/100, Math.round(c.z-position)];})})); }\n  requestAnimationFrame(loop);";
    if (h.indexOf(a0) >= 0) { h = h.replace(a0, hk); await writeFile('race.html', h); console.log('qa hook race'); }
    else console.log('qa hook race: anchor not found');
  }
} catch (e) { console.log('qa hook race skip', e.message); }

// 2) ألعاب متولّدة
let generated = [];
try {
  const page = await get(STUDIO + '/games');
  const blocks = page.split('<a class="card" href="/g/').slice(1);
  for (const b of blocks) {
    const id = (b.match(/^([a-z0-9]+)"/) || [])[1];
    const title = (b.match(/<div class="title">([^<]*)<\/div>/) || [])[1];
    const type = (b.match(/<span class="type">([^<]*)<\/span>/) || [])[1];
    if (id) generated.push({ id: id, title: title || ('لعبة ' + id.slice(-4)), type: type || '' });
  }
} catch (e) {
  console.log('games skip', e.message);
}
// نسخ اتدفعت محليًا (مش من الاستوديو) — البناء ميعيد تنزيلهاش ويسيب النسخة اللي في الريبو
const PINNED_LOCAL = new Set(['my5vb8e0l1ilx0', 'my5v6ykg4lqoqr']);
// ألعاب متشالة من الصفحة العامة بقرار المدير (ميكانيكا مكررة) — البناء ميعيدهاش
const HIDDEN_IDS = new Set(['my8mv37t']);
const okGenerated = [];
for (const g of generated) {
  if (HIDDEN_IDS.has(g.id)) { console.log('game hidden', g.id); continue; }
  if (PINNED_LOCAL.has(g.id)) {
    try {
      const raw = await readFile('game-' + g.id + '.html', 'utf8');
      // نفس شبكة الأمان للصفحات المثبّتة: البناء مابينزّلهاش، فلو فيها «ولا واحد» بتفضل للأبد
      const cleaned = raw.split('ولا واحد').join('0');
      if (cleaned !== raw) { await writeFile('game-' + g.id + '.html', cleaned); console.log('pinned cleaned', g.id); }
      okGenerated.push(g); console.log('game pinned', g.id); continue;
    }
    catch (e) { console.log('pinned missing, downloading', g.id); }
  }
  try {
    let patchedFix;
    const html = await get(STUDIO + '/g/' + g.id);
    if (/jsdelivr|three\.min|three\.js|cdn\./i.test(html)) { console.log('game blocked(cdn)', g.id); continue; }
    if (html.indexOf('اللعبة دي اتشالت') >= 0) { console.log('game removed', g.id); continue; }
    // نفس قاعدة الحبّة: أي نص مثبّت تحت أقل من ٦٤px بيترفع فوقها (البناء بينزّل الصفحة كل مرة فالتعديل لازم هنا)
    const patched = html.replace(/(position:fixed;left:0;right:0;bottom:)calc\((\d+)px \+ env\(safe-area-inset-bottom\)\)/g,
      (m, pre, n) => pre + 'calc(' + Math.max(64, +n) + 'px + env(safe-area-inset-bottom))');
    // شاشة النهاية كانت شبه شفافة فالعملات بتعدي من ورا النص
    patchedFix = patched.replace('background:rgba(6,10,18,.94)', 'background:#0a0f18');
    // توحيد زرار النهاية في الألعاب المتولّدة كمان
    patchedFix = patchedFix.replace(/(<button id="againBtn"[^>]*>)\s*(?:تاني|ابدأ)\s*(<\/button>)/, '$1العب تاني$2');
    patchedFix = patchedFix.replace('elFinal.textContent=String(S.steals);', "elFinal.textContent=(S.steals?String(S.steals):'0');");
    patchedFix = patchedFix.replace('<b id="final">0</b>', '<b id="final">0</b>');
    patchedFix = patchedFix.replace('<b id="best">0</b>', '<b id="best">0</b>');
    patchedFix = patchedFix.replace('<b id="st">0</b>', '<b id="st">0</b>');

    patchedFix = patchedFix.replace(/(<button id="again"[^>]*>)\s*تاني\s*(<\/button>)/, '$1العب تاني$2');
    patchedFix = patchedFix.replace(/(<button id="again"[^>]*>)\s*ابدأ\s*(<\/button>)/, '$1العب تاني$2');
    // قرار: العدادات بتكتب صفر غربي «0» — الصفر العربي بيتقري كأنه فراغ، والكلمة «0» اتشالت خالص
    patchedFix = patchedFix.replace('elServed.textContent=String(S.served);', "elServed.textContent=(S.served?String(S.served):'0');");
    patchedFix = patchedFix.replace('elFinal.textContent=String(S.served);', "elFinal.textContent=(S.served?String(S.served):'0');");
    patchedFix = patchedFix.replace("elBestEnd.textContent=String(S.best)+(S.daily?' (عميل النهاردة ×٢)':'');", "elBestEnd.textContent=(S.best?String(S.best):'0')+(S.daily?' (عميل النهاردة ×٢)':'');");
    // نفس القاعدة في القيم الابتدائية وفي reset
    patchedFix = patchedFix.replace('elServed.textContent=\'0\';', "elServed.textContent='0';");
    patchedFix = patchedFix.replace('<b id="served">0</b>', '<b id="served">0</b>');
    patchedFix = patchedFix.replace('<b id="final">0</b>', '<b id="final">0</b>');
    patchedFix = patchedFix.replace('<b id="bestEnd">0</b>', '<b id="bestEnd">0</b>');
    // رقم النتيجة في شاشة النهاية يبقى كبير زي باقي اللعب
    if (patchedFix.indexOf('#final{') < 0) patchedFix = patchedFix.replace('h1{margin:0;font-size:30px}', 'h1{margin:0;font-size:30px}\n#final{font-size:46px;font-weight:900;color:#2ee6a8;line-height:1.1}');

    // شبكة أمان: أي كلمة «ولا واحد» جاية من الستوديو نفسه بتتحول لصفر غربي قبل الكتابة
    if (typeof patchedFix === 'string') patchedFix = patchedFix.split('ولا واحد').join('0');
    await writeFile('game-' + g.id + '.html', typeof patchedFix === 'string' ? patchedFix : patched);
    okGenerated.push(g);
    console.log('game', g.id, patched.length);
  } catch (e) {
    console.log('game skip', g.id, e.message);
  }
}
generated = okGenerated;

// 2.2) حالة عامة: درجات وباني كل لعبة
let st = { games: [], counts: { total: 0, distinct: 0 }, lastSyncAt: null };
try {
  st = JSON.parse(await get(STUDIO + '/status?from=mirror'));
} catch (e) { console.log('status skip', e.message); }
const stById = {};
for (const g of (st.games || [])) stById[g.id] = g;

// 2.5) ألعاب إضافية مكتوبة يدويًا في مجلد games/
let extra = [];
try {
  const { readdir } = await import('node:fs/promises');
  const files = await readdir('games');
  for (const f of files) {
    if (!f.endsWith('.html')) continue;
    const txt = await (await import('node:fs/promises')).readFile('games/' + f, 'utf8');
    const m = txt.match(/<title>([^<]*)<\/title>/);
    extra.push({ file: 'games/' + f, title: (m && m[1]) || f.replace('.html', '') });
  }
} catch (e) {
  console.log('no games dir');
}

// وصف قصير لكل لعبة (الاسم موجود في صورة المعاينة، فالنص تحت الصورة وصف مش تكرار)
const DESC = {
  race: 'سوق بين العربيات ووصل بأسرع وقت',
  coach: 'اختار الخطة وبدّل واقرأ الماتش',
  speed: 'اضغط أول ما الإشارة تظهر',
  memory: 'افتكر مكان الكروت وطابق الأزواج',
  quiz: 'أسئلة كورة — جاوب أسرع',
  puzzle: 'حرّك القطع لحد ما ترتّبها',
  words: 'كوّن كلمات من الحروف'
};
// مؤلف الكارت: تصحيح بالدليل لما سجل الاستوديو غلط (MISTAKES #٣٦)
// الدليل على my5whszl1ilkes: عنوان الصفحة «الفكة — لمّ الباقي قبل ما العميل يزهق» + مفتاح fakka_best + نص «احسب الباقي بنفسك»،
// ونسخة وكيل الأفكار المنفصلة هي games/baqi.html «باقي — احسب الفكة بإيدك».
// أي معرّف داخلي (agent-/todo-/wake-) بيتشال من أي نص بيتعرض للجمهور
const noIds = (s) => String(s == null ? '' : s)
  .replace(/\s*\(\s*(?:agent|todo|wake|wakeschedule)-[0-9A-Za-z]{10,}\s*\)/g, '')
  .replace(/\b(?:agent|todo|wakeschedule)-[0-9A-Z]{26}\b/g, '')
  .trim();

const BUILDER_OVERRIDE = { 'my5whszl1ilkes': 'وكيل منافس الألعاب' };
const EXTRA_DESC = { 'games/mohtaqeq.html': 'غرفة واحدة و١٢ سؤال — ذاكرة الشاهد هي شريط الطاقة', 'games/star-catch.html': 'حرّك صباعك واجمع النجوم في ٤٥ ثانية', 'games/ink-color.html': 'دوس على لون الحبر مش على الكلمة', 'games/big-fish.html': 'كُل الأصغر منك واهرب من الأكبر', 'games/tower.html': 'دوس في الوقت الصح وكبّر البرج', 'games/baqi.html': 'احسب الباقي وكوّنه من أزرار الفلوس', 'games/noor.html': 'النور بيهرب من صباعك — نوّر ٣ فوانيس', 'games/mady.html': 'مسارك القديم بيبقى جدار في الجولة اللي بعدها', 'games/hams.html': 'اتحرك على قد ما تسمع — الجري بيفضحك', 'games/watar.html': 'اسحب من المركز — كل ما الشد يزيد النقاط أسرع', 'games/gen-game-my792avp.html': 'اضغط الدايرة فور ما تظهر — ٣٠ ثانية', 'games/dafa.html': 'الحاجة اللي بتدور عليها مش شايفها — دوّر بالصوت', 'games/zilli.html': 'العدو هو اللي كنت فيه — اهرب من ماضيك', 'games/mizan.html': 'لمّ اللي بيقع من غير ما تميل', 'games/qofl.html': 'حلقات متشابكة — افتح القفل' };
const EXTRA_BEST = { 'games/mohtaqeq.html': ['det_best'], 'games/star-catch.html': ['star_best'], 'games/ink-color.html': ['stroop_best'], 'games/big-fish.html': ['fish_best'], 'games/tower.html': ['tower_best'], 'games/baqi.html': ['baqi_best'], 'games/noor.html': ['noor_best'], 'games/mady.html': ['madi_best'], 'games/hams.html': ['hams_best'], 'games/watar.html': ['watar_best'], 'games/gen-game-my792avp.html': ['rx_best'], 'games/dafa.html': ['dafa_best_v2'], 'games/zilli.html': ['zilli_best'], 'games/mizan.html': ['mizan_best'], 'games/qofl.html': ['qofl_best'] };
const GEN_DESC = {
  my5whszl1ilkes: 'لمّ الباقي الصح قبل ما العميل يزهق',
  my5vb8e0l1ilx0: 'خليك جوّه الحلقة حوالين الكورة واجمع وقت',
  my5v6ykg4lqoqr: 'لفّ صباعك في دايره عشان تنوّر',
  my792avp: 'اضغط الدايرة فور ما تظهر — ٣٠ ثانية'
};

const genTitles = {};
for (const g of generated) genTitles[String(g.title || '').trim()] = 1;
extra = extra.filter((x) => !genTitles[String(x.title || '').trim()]);
// الألعاب اللي مدير المنصة رفضها (rejected في ملف الدرجات) مش بتظهر على الفهرس العام
// لحد ما تتصلح وتتقاس تاني — المصدر ملف المدير نفسه مش لستة بإيدي
const rejectedLinks = new Set();
try {
  const sc = JSON.parse(await readFile('public-scores.json', 'utf8'));
  for (const r of (sc.rejected || [])) if (r && r.link) rejectedLinks.add(String(r.link).replace(/^\.\//, ''));
} catch (e) { console.log('rejected skip', e.message); }
extra = extra.filter((x) => {
  if (rejectedLinks.has(x.file)) { console.log('rejected hidden', x.file); return false; }
  return true;
});

// بصمة قصيرة لصورة الكارت — عشان أي تحديث للصورة يوصل للزائر فورًا بدل ما الكاش يعرض القديمة
const { createHash } = await import('node:crypto');
async function thumbV(slugName) {
  try {
    const buf = await readFile('thumb/' + slugName + '.jpg');
    return '?v=' + createHash('md5').update(buf).digest('hex').slice(0, 8);
  } catch (e) { return ''; }
}
const thumbVs = {};
for (const x of extra) thumbVs[slug(x.file)] = await thumbV(slug(x.file));
const cards = (await Promise.all(TYPES.map(async ([t, label, icon]) => `<a class="card" data-name="${label}" href="./${t}.html">
  <img class="thumb" src="./thumb/${slug(t + '.html')}.jpg${await thumbV(slug(t + '.html'))}" alt="${label}" loading="lazy" decoding="async" width="600" height="315">
  <div class="top"><span class="icon">${icon}</span><span class="type">قالب</span></div>
  <div class="desc">${DESC[t] || 'العب على طول'}</div>
  <div class="meta">دوس والعب على طول${mgrScore('tpl-' + t) != null ? ' · درجة ' + arNum(mgrScore('tpl-' + t)) + ' من ١٠٠' : ''}</div>
  <div class="best" data-keys='${JSON.stringify(BEST[t] || [])}' style="display:none">أحسن نتيجة على الجهاز: —</div>
  <div class="play">العب</div></a>`))).join('\n');

const gcards = (await Promise.all(generated.map(async (g) => {
  const meta = stById[g.id] || {};
  return `<a class="card" data-name="${g.title}" href="./game-${g.id}.html">
  <img class="thumb" src="./thumb/${slug('game-' + g.id + '.html')}.jpg${await thumbV(slug('game-' + g.id + '.html'))}" alt="${g.title}" loading="lazy" decoding="async" width="600" height="315">
  <div class="top"><span class="icon">🎮</span><span class="type">متولّدة</span></div>
  <div class="desc">${GEN_DESC[g.id] || (meta.note ? String(meta.note).slice(0, 70) : 'لعبة من الاستوديو')}</div>
  <div class="meta">${noIds(BUILDER_OVERRIDE[g.id] || meta.builder || 'غير محدد')} · درجة ${mgrScore(g.id) != null ? mgrScore(g.id) : (meta.score != null ? meta.score : '—')}</div>
  ${GEN_BEST[g.id] ? `<div class="best" data-keys='${JSON.stringify(GEN_BEST[g.id])}' style="display:none">أحسن نتيجة على الجهاز: —</div>` : ''}
  <div class="play">العب</div></a>`;
}))).join('\n');

const index = `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>كل الألعاب</title>
<meta property="og:title" content="كل الألعاب — العب من غير تحميل">
<meta property="og:description" content="ألعاب عربية تلعبها على طول من المتصفح، من غير تحميل.">
<meta property="og:type" content="website">
<style>
*{box-sizing:border-box}
body{margin:0 auto;max-width:1080px;background:#0b1220;color:#e8eefc;font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;padding:18px 14px 40px}
h1{font-size:22px;margin:6px 0 4px}
.sub{color:#8fa3c8;font-size:14px;margin:0 0 16px}
h2{font-size:16px;margin:20px 0 10px;color:#c9d8f5}
.grid{display:grid;gap:12px;grid-template-columns:1fr}
@media(min-width:520px){.grid{grid-template-columns:1fr 1fr}}
@media(min-width:900px){.grid{grid-template-columns:1fr 1fr 1fr}.card{padding:12px}}
.card{display:block;text-decoration:none;color:inherit;background:#131c31;border:1px solid #24304d;border-radius:16px;padding:14px}
.card:active{background:#1a2540}
.thumb{display:block;width:100%;height:auto;aspect-ratio:1200/630;object-fit:cover;border-radius:12px;margin-bottom:10px;background:#0b1220;border:1px solid #1d2740}
.top{display:flex;align-items:center;gap:8px;margin-bottom:6px}
.icon{font-size:20px}
.type{font-size:12px;color:#7fd1a8;background:#12301f;padding:3px 8px;border-radius:999px}
.title{font-size:17px;font-weight:700;margin-bottom:4px}
.desc{font-size:15px;font-weight:700;margin-bottom:4px}
.meta{font-size:12px;color:#8fa3c8}
.best{font-size:13px;color:#ffd166;margin-top:6px}
.play{margin-top:10px;background:#2f6bff;color:#fff;text-align:center;padding:9px;border-radius:10px;font-weight:700;font-size:14px}
</style></head>
<body>
<h1>كل الألعاب</h1>
<p class="sub">دوس على أي لعبة وهتلعبها على طول من غير تحميل.</p>
<p class="sub"><a href="./quality.html" style="color:#ffd166">صفحة الجودة — كل لعبة بدرجتها</a></p>\n<p class="sub">آخر مزامنة: ${st.lastSyncAt ? st.lastSyncAt.replace("T"," ").slice(0,16) : "لسه"} · ${TYPES.length + extra.length + generated.length} لعبة على الصفحة</p>
<h2>القوالب (${TYPES.length})</h2>
<div class="grid">
${cards}
</div>
${extra.length ? '<h2>ألعاب إضافية</h2>\n<div class="grid">\n' + extra.map((x) => '<a class="card" data-name="' + x.title + '" href="./' + x.file + '">\n  <img class="thumb" src="./thumb/' + slug(x.file) + '.jpg' + (thumbVs[slug(x.file)] || '') + '" alt="' + x.title + '" loading="lazy" decoding="async" width="600" height="315">\n  <div class="top"><span class="icon">🎯</span><span class="type">جديدة</span></div>\n  <div class="meta">' + (mgrScore(x.file) != null ? 'درجة ' + arNum(mgrScore(x.file)) + ' من ١٠٠' : '') + '</div>\n  <div class="desc">' + (EXTRA_DESC[x.file] || x.title) + '</div>\n  ' + (EXTRA_BEST[x.file] ? '<div class="best" data-keys=\'' + JSON.stringify(EXTRA_BEST[x.file]) + '\' style="display:none">أحسن نتيجة على الجهاز: —</div>' : '') + '\n  <div class="play">العب</div></a>').join('\n') + '\n</div>' : ''}
${gcards ? '<h2>ألعاب متولّدة (' + generated.length + ')</h2>\n<div class="grid">\n' + gcards + '\n</div>' : ''}
<script>
document.querySelectorAll(".best[data-keys]").forEach(function(e){
  var ks=[]; try{ ks=JSON.parse(e.getAttribute("data-keys")); }catch(x){}
  for(var i=0;i<ks.length;i++){ try{ var v=localStorage.getItem(ks[i]); if(v!==null&&String(v).trim()!==""){ var num=parseFloat(v); var txt="—"; if(isFinite(num)&&num>0){ txt = (Math.abs(num-Math.round(num))<1e-9) ? String(Math.round(num)) : num.toFixed(1); } e.textContent="أحسن نتيجة على الجهاز: "+txt; e.style.display=""; break; } }catch(x){} }
});
</script>
</body></html>
`;
await writeFile('index.html', index);

// 4.0) المسح البصري: قياس حقيقي لكل صفحة على ٣٩٠px (بيتكتب من scripts/sweep.mjs)
// القاعدة: عرض body أقل من ٣٠٠ = فشل · أو مفيش أي عنصر تفاعلي ظاهر وتغطية أقل من ٢٠٪ = فشل
let sweepHtml = '';
try {
  const sw = JSON.parse(await (await import('node:fs/promises')).readFile('visual-sweep.json', 'utf8'));
  const failed = sw.filter((x) => x.verdict === 'fail');
  // أسماء عربية بدل مسارات الملفات: مسار زي games/gen-game-my792avp.html مش حاجة المستخدم يقراها، وطويل بيكسر الصف
  const nameOf = (f) => {
    const hit = TYPES.find(([t]) => f === t + '.html');
    if (hit) return hit[1];
    const ex = extra.find((x) => x.file === f);
    if (ex) return ex.title;
    const ge = generated.find((g) => f === 'game-' + g.id + '.html');
    if (ge) return ge.title;
    if (f === 'quality.html') return 'صفحة الجودة';
    return f;
  };
  sweepHtml = '<h2 style="margin-top:34px">المسح البصري (٣٩٠px)</h2>'
    + '<p class="sub">كل صفحة اتفتحت واتقاست لايف: عرض الصفحة وتغطية الشاشة بعناصر حقيقية (نص/زرار/كانفس). '
    + sw.length + ' صفحة · <b class="' + (failed.length ? 'bad' : 'good') + '">' + (sw.length - failed.length) + ' عدّت</b>'
    + (failed.length ? ' · ' + failed.length + ' فشلت: ' + failed.map((f) => nameOf(f.page)).join(' · ') : ' · صفر فشل')
    + '</p><table><thead><tr><th>اللعبة</th><th>عرض</th><th>تغطية</th><th>النتيجة</th></tr></thead><tbody>'
    + sw.map((x) => '<tr><td style="overflow-wrap:anywhere">' + nameOf(x.page) + '</td><td class="sc2" style="white-space:nowrap">' + x.bodyW + '</td><td class="sc2" style="white-space:nowrap">' + Math.round(x.cover * 100) + '%</td><td class="' + (x.verdict === 'fail' ? 'bad' : 'good') + '">' + (x.verdict === 'fail' ? 'فشل' : 'عدّت') + '</td></tr>').join('')
    + '</tbody></table>';
} catch (e) { console.log('sweep skip', e.message); }

// 4) صفحة الجودة — مقياس آلي
const fsp = await import('node:fs/promises');
// مواصفة الدرجة في مكان واحد — الفحص والنص اللي على الصفحة الاتنين بيتولدوا منها
// سقف الحجم بقى ٦٠ كيلو لكود اللعبة نفسها (قرار المدير ٢٩ ديسمبر ٢:٥٤) — الكود المشترك بيتقاس لوحده في assets/studio.*
const SIZE_LIMIT_KB = 60;
const MECH_SPEC = [
  { name: 'بوابة القواعد (من غير CDN + عنوان + viewport)', max: 40, test: (s) => !/jsdelivr|three\.min|three\.js|unpkg|cdn\./i.test(s) && /<title>/.test(s) && /name="viewport"/.test(s) },
  { name: 'شريط #hud', max: 6, test: (s) => /id\s*=\s*["\']hud["\']/i.test(s) },
  { name: 'زرار بداية', max: 6, test: (s) => /ابدأ|start/i.test(s) },
  { name: 'عرض نتيجة (نقاط/مجموع/مللي/أحسن)', max: 6, test: (s) => /نقاط|score|نتيجة|مجموع|مللي|أحسن|أفضل/i.test(s) },
  { name: 'أحسن نتيجة محفوظة', max: 6, test: (s) => /localStorage/i.test(s) },
  { name: 'حلقة لعب', max: 6, test: (s) => /requestAnimationFrame|setInterval/i.test(s) },
  { name: 'نهاية/وقت', max: 6, test: (s) => /setTimeout|الوقت|timeLeft|timer|id=["']over["']|function die\(|الوقت خلص|الأرواح خلصت|لمست نفسك/i.test(s) }, // البند اسمه «نهاية/وقت» — كان بيدوّر على مؤقّت بس، فأي لعبة بتخلص بموت أو أرواح كانت بتتحسب ناقصة
  { name: 'أهداف لمس ≥٤٤px', max: 6, shared: true, test: (s) => /min-height:\s*(4[4-9]|[5-9]\d)px/i.test(s) },
  { name: 'مساحة آمنة للموبايل (safe-area)', max: 6, shared: true, test: (s) => /safe-area-inset/i.test(s) },
  { name: 'احترام تقليل الحركة (reduced-motion)', max: 6, test: (s) => /prefers-reduced-motion/i.test(s) },
  { name: 'حجم ≤ ' + SIZE_LIMIT_KB + ' كيلو', max: 6, test: (s) => s.length <= SIZE_LIMIT_KB * 1024 },
];

// الستايل المشترك (assets/studio.css) بيتحمّل فعلاً في الصفحة اللي بتتلينك بيه، فبنندرج محتواه
// في البنود اللي بتقيس CSS — من غير ما نضيفه لبند الحجم (الحجم بيتقاس على الصفحة نفسها بس)
let SHARED_CSS = '';
try { SHARED_CSS = await fsp.readFile('assets/studio.css', 'utf8'); } catch (e) {}
function mechScore(html) {
  const s = String(html || '');
  const shared = /assets\/studio\.css/.test(s) ? SHARED_CSS : '';
  const items = MECH_SPEC.map((it) => ({ name: it.name, pts: it.test(it.shared ? s + shared : s) ? it.max : 0, max: it.max }));
  return { score: items.reduce((a, b) => a + b.pts, 0), items };
}

// وصف المقياس على صفحة الجودة — متولّد من نفس المواصفة مش مكتوب بإيد
const MECH_TEXT = (function () {
  const gate = MECH_SPEC[0];
  const rest = MECH_SPEC.slice(1);
  return arNum(gate.max) + ' ' + gate.name + '، و' + arNum(rest[0].max) + ' لكل بند من ' + arNum(rest.length) + ': ' + rest.map((r) => r.name).join('، ') + '.';
})();
const scored = [];
for (const [t, label] of TYPES) {
  try { const h = await fsp.readFile(t + '.html', 'utf8'); scored.push({ file: t + '.html', title: label, kind: 'قالب', key: 'tpl-' + t, ...mechScore(h) }); } catch (e) {}
}
for (const g of generated) {
  try { const h = await fsp.readFile('game-' + g.id + '.html', 'utf8'); scored.push({ file: 'game-' + g.id + '.html', title: g.title, kind: 'لعبة', key: g.id, ...mechScore(h) }); } catch (e) {}
}
for (const x of extra) {
  try { const h = await fsp.readFile(x.file, 'utf8'); scored.push({ file: x.file, title: x.title, kind: 'إضافية', key: x.file, ...mechScore(h) }); } catch (e) {}
}
// تغطية كل لعبة بدورة كاملة: آلي · يدوي · مش مغطّى (من play-profiles.json)
let profiles = {};
try { profiles = JSON.parse(await (await import('node:fs/promises')).readFile('play-profiles.json', 'utf8')); } catch (e) {}
const coverOf = (f) => {
  const p = profiles[f];
  // أربع حالات: دورة كاملة مجرّبة · شاشة نهاية متأكدة بس · يدوي · مش مغطّى
  if (p && p.coverage === 'auto' && p.proven) return { txt: 'آلي مجرّب', cls: 'good' };
  if (p && p.coverage === 'manual') return { txt: 'يدوي', cls: 'mid' };
  if (p && p.endVerified) return { txt: 'نهاية متأكدة', cls: 'good' };
  if (p && p.coverage === 'auto') return { txt: 'آلي (لسه)', cls: 'mid' };
  return { txt: 'مش مغطّى', cls: 'bad' };
};
scored.sort((a, b) => b.score - a.score);
const avg = scored.length ? Math.round(scored.reduce((a, b) => a + b.score, 0) / scored.length) : 0;
const rowsHtml = scored.map((g, i) => {
  const weak = g.items.filter((it) => it.pts === 0).map((it) => it.name);
  return '<tr><td><a href="./' + g.file + '">' + g.title + '</a><div class="k">' + g.kind + '</div><div class="k"><b class="' + coverOf(g.file).cls + '">' + coverOf(g.file).txt + '</b></div></td>' +
    '<td class="sc ' + (g.score >= 90 ? 'good' : (g.score >= 70 ? 'mid' : 'bad')) + '">' + arNum(g.score) + '</td>' +
    '<td class="sc2">' + (mgrScore(g.key) != null ? arNum(mgrScore(g.key)) : '—') + '</td>' +
    '<td class="k">' + (weak.length ? 'ناقص: ' + weak.join(' · ') : 'مفيش') + '</td>' +
    '</tr>';
}).join('\n');
const quality = `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>درجات الألعاب — مقياس آلي</title>
<meta property="og:title" content="درجات الألعاب — مقياس آلي">
<style>
*{box-sizing:border-box}
body{margin:0;background:#0b1220;color:#e8eefc;font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;padding:18px 14px 40px}
h1{font-size:21px;margin:6px 0 6px}
.sub{color:#8fa3c8;font-size:13px;line-height:1.7;margin:0 0 14px}
.big{display:block;font-size:34px;line-height:1.15;font-weight:800;color:#7fd1a8;margin:2px 0 8px}
table{width:100%;border-collapse:collapse;font-size:14px}
th{text-align:right;color:#8fa3c8;font-size:12px;font-weight:600;padding:6px 8px;border-bottom:1px solid #24304d}
td{padding:10px 8px;border-bottom:1px solid #1b2440;vertical-align:top}
a{color:#cfe0f2;text-decoration:none}
td a{display:flex;align-items:center;min-height:44px}
.k{font-size:11.5px;color:#7d8fb0;margin-top:3px}
.sc{font-weight:800;font-size:17px}
.sc2{font-weight:800;font-size:17px;color:#9fb6ff}
.good{color:#7fd1a8}.mid{color:#ffd166}.bad{color:#ff7b7b}
.back{display:inline-flex;align-items:center;justify-content:center;min-height:44px;margin-top:18px;background:#2f6bff;color:#fff;padding:10px 20px;border-radius:10px;font-weight:700;text-decoration:none}
</style></head>
<body>
<h1>درجات الألعاب</h1>
<p class="sub"><b>عمودين درجات:</b> «الفحص الآلي» محسوب من كود اللعبة عندنا، و«درجة المنصة» هي الدرجة اللي بتظهر على الكروت وجاية من ملف مدير المنصة (public-scores.json).</p>
<p class="sub">الفحص الآلي محسوب من كود كل لعبة: ${MECH_TEXT}</p>
<table><thead><tr><th>اللعبة</th><th>الفحص الآلي</th><th>درجة المنصة</th><th>الناقص</th></tr></thead><tbody>
${rowsHtml}
</tbody></table>
<a class="back" href="./index.html">كل الألعاب</a>
${sweepHtml}
</body></html>
`;
await writeFile('quality.html', quality);
console.log('quality', scored.length, 'avg', avg);

// 5) صور المعاينة (OG) + وسوم المشاركة لكل لعبة
const slugOf = (f) => String(f).replace(/[^a-zA-Z0-9]/g, '_');
const manifest = scored.map((g) => ({ file: g.file, title: g.title, slug: slugOf(g.file), key: g.key }));
await writeFile('og-manifest.json', JSON.stringify(manifest, null, 1));
// أي لعبة جديدة مالها صورة معاينة → تاخد الصورة الافتراضية بدل 404
for (const m of manifest) {
  const img = 'og/' + m.slug + '.png';
  try { await fsp.access(img); }
  catch (e) { try { await fsp.copyFile('og/_default.png', img); console.log('og fallback', m.slug); } catch (e2) {} }
  // نفس الحكاية للصورة المصغّرة: مفيش صورة -> الافتراضية بدل صورة مكسورة على الكارت
  const th = 'thumb/' + m.slug + '.jpg';
  try { await fsp.access(th); }
  catch (e) { try { await fsp.copyFile('thumb/_default.jpg', th); console.log('thumb fallback', m.slug); } catch (e2) {} }
}
const SITE = 'https://mzmmzm8021-beep.github.io/studio-games/';
const OG_BASE = SITE + 'og/';
for (const m of manifest) {
  try {
    let html = await fsp.readFile(m.file, 'utf8');
    // نشيل أي وسوم مشاركة قديمة الأول (مكتوبة بالإيد أو من بناء أقدم) — عشان البناء يبقى متكرر بنفس النتيجة
    const before = html;
    html = html.replace(/<meta (?:property|name)="(?:og:[^"]+|twitter:card)"[^>]*>\s*/g, '')
               .replace(/<link rel="canonical"[^>]*>\s*/g, '');
    const abs = SITE + m.file;
    const meta = '<meta property="og:title" content="' + m.title + '">' +
      '<meta property="og:description" content="العب ' + m.title + ' على طول من غير تحميل.">' +
      '<meta property="og:image" content="' + OG_BASE + m.slug + '.png">' +
      '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">' +
      '<meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">' +
      '<meta property="og:url" content="' + abs + '"><link rel="canonical" href="' + abs + '">';
    if (html.indexOf('</head>') >= 0) { html = html.replace('</head>', meta + '</head>'); }
    if (html !== before) await fsp.writeFile(m.file, html);
  } catch (e) { console.log('og skip', m.file, e.message); }
}
console.log('og tags', manifest.length);




// 6) صفحة عامة لكل لعبة (لينك يتشارك + صورة معاينة + زرار لعب)
await fsp.mkdir('p', { recursive: true });
for (const m of manifest) {
  const page = `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${m.title} — العب من غير تحميل</title>
<meta property="og:title" content="${m.title}">
<meta property="og:description" content="العب ${m.title} على طول من غير تحميل.">
<meta property="og:image" content="${OG_BASE}${m.slug}.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">
<meta property="og:url" content="${SITE}p/${m.slug}.html"><link rel="canonical" href="${SITE}p/${m.slug}.html">
<style>
*{box-sizing:border-box}
body{margin:0;background:#0b1220;color:#e8eefc;font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:22px}
.card{max-width:460px;width:100%;background:#131c31;border:1px solid #24304d;border-radius:20px;overflow:hidden}
.card img{display:block;width:100%;height:auto}
.body{padding:18px}
h1{font-size:23px;margin:0 0 6px}
p{color:#8fa3c8;font-size:14px;line-height:1.7;margin:0 0 16px}
.sc{color:#9fb6ff;font-weight:800;font-size:15px}
a.play{display:block;text-align:center;background:#2f6bff;color:#fff;text-decoration:none;padding:14px;border-radius:14px;font-weight:800;font-size:17px}
a.more{display:flex;align-items:center;justify-content:center;min-height:44px;text-align:center;color:#8fa3c8;font-size:14px;margin-top:6px;text-decoration:none}
</style></head>
<body>
<div class="card">
  <img src="../og/${m.slug}.png" alt="${m.title}">
  <div class="body">
    <h1>${m.title}</h1>
    <p>لعبة عربية تشتغل على الموبايل والكمبيوتر من غير تحميل ومن غير تسجيل.</p>
    ${mgrScore(m.key) != null ? '<p class="sc">درجة اللعبة: ' + arNum(mgrScore(m.key)) + ' من ١٠٠</p>' : ''}
    <a class="play" href="../${m.file}">العب</a>
    <a class="more" href="../index.html">كل الألعاب</a>
  </div>
</div>
</body></html>
`;
  await fsp.writeFile('p/' + m.slug + '.html', page);
}
console.log('landing pages', manifest.length);
// نسخ الألعاب القديمة (اتشالت من الاستوديو) ما تفضلش على المرآة كصفحات ميتة
try {
  const live = new Set(generated.map((g) => 'game-' + g.id + '.html'));
  if (live.size >= 3) {
    for (const f of await fsp.readdir('.')) {
      if (!/^game-[a-z0-9]+\.html$/.test(f) || live.has(f)) continue;
      await fsp.unlink(f);
      console.log('pruned stale game page', f);
    }
  }
} catch (e) { console.log('game prune skip', e.message); }
// صفحات الهبوط القديمة (اسم اتغيّر) تتشال عشان ما تفضلش لينكات مكسورة
try {
  const keep = new Set(manifest.map((m) => m.slug + '.html'));
  if (keep.size < 15) throw new Error('مانيفست صغير — مش هشيل حاجة');
  for (const f of await fsp.readdir('p')) {
    if (!f.endsWith('.html') || keep.has(f)) continue;
    await fsp.unlink('p/' + f);
    console.log('pruned stale landing', f);
  }
} catch (e) { console.log('prune skip', e.message); }

// 7) زرار «شارك» في كل صفحة لعبة (بيشارك لينك الصفحة العامة اللي فيها صورة)
// الكود المشترك (المنطق + الستايل) بقى ملف واحد متخزّن: assets/studio.js و assets/studio.css
// الصفحة بتاخد الماركب بس (data-share-url/title) — المنطق كله في الملف المشترك
const SHARE_BASE = 'https://mzmmzm8021-beep.github.io/studio-games/p/';
const HOME_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10.5V20h13v-9.5"/></svg>';
const SHARE_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.4 10.8 15.6 6.4"/><path d="M8.4 13.2 15.6 17.6"/></svg>';
const escAttr = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
for (const m of manifest) {
  try {
    let html = await fsp.readFile(m.file, 'utf8');
    // نشيل أي نسخة قديمة (الشكل الجديد المعلّم، أو الشكل القديم اللي كان فيه سكريبت جوّه)
    html = html.replace(/<!--pill-->[\s\S]*?<!--\/pill-->\s*/g, '');
    html = html.replace(/<div id="__navPill"[\s\S]*?<\/script>\s*/g, '');
    const url = SHARE_BASE + m.slug + '.html';
    const homeHref = m.file.indexOf('games/') === 0 ? '../index.html' : 'index.html';
    const snippet = '<!--pill--><div id="__navPill" data-share-url="' + escAttr(url) + '" data-share-title="' + escAttr(m.title) + '">' +
      '<a id="__homeBtn" href="' + homeHref + '" aria-label="كل الألعاب">' + HOME_SVG + '</a>' +
      '<button id="__shareBtn" type="button" aria-label="شارك اللعبة">' + SHARE_SVG + '<span id="__shareLbl">شارك</span></button></div><!--/pill-->';
    if (html.indexOf('</body>') >= 0) { html = html.replace('</body>', snippet + '</body>'); await fsp.writeFile(m.file, html); }
  } catch (e) { console.log('share skip', m.file, e.message); }
}
console.log('share buttons', manifest.length);

// 3) شاعر
let html = await get(SHAER_SRC + '/');
const css = await get(SHAER_SRC + '/style.css');
let js = await get(SHAER_SRC + '/app.mjs');
let icon = '';
try { icon = await get(SHAER_SRC + '/favicon.svg'); } catch (e) {}

js = js.replace(
  "const path=location.pathname;",
  "const path=((function(){var p=location.pathname.replace('/studio-games/shaer','');while(p.length>1&&p.charAt(p.length-1)==='/'){p=p.slice(0,-1);}return p||'/';})());const API=(location.hostname==='shaer.mzmmzm8021.workers.dev')?'':'https://shaer-cors.mzmmzm8021.workers.dev';"
);
js = js.replace("fetch('/api/config')", "fetch('/studio-games/shaer/api/config')");
js = js.replace("const m=document.querySelector('main');", "const BASE='/studio-games/shaer';const m=document.querySelector('main');");
js = js.replace(/location\.href='\//g, "location.href=BASE+'/");
js = js.replace("const link=(text,href,cl)=>{const n=e('a',text,cl);n.href=href;", "const link=(text,href,cl)=>{const n=e('a',text,cl);n.href=(href&&href.charAt(0)==='/')?(BASE+href):href;");
js = js.replace("fetch('/api'+url,", "fetch(API+'/api'+url,");
js = js.replace("const r=await fetch(API+'/api'+url,", "const __t=headers.Authorization?String(headers.Authorization).slice(7):'';const __u=API?(API+'/api'+url+(__t?((url.indexOf('?')>=0?'&':'?')+'__t='+encodeURIComponent(__t)):'')):('/api'+url);const r=await fetch(__u,");

html = html
  .replace(/href="\/style\.css"/g, 'href="' + SHAER_BASE + '/style.css"')
  .replace(/src="\/app\.mjs"/g, 'src="' + SHAER_BASE + '/app.mjs?v=11"')
  .replace(/href="\/favicon\.svg"/g, 'href="' + SHAER_BASE + '/favicon.svg"')
  .replace(/href="\/"/g, 'href="' + SHAER_BASE + '/"')
  .replace(/href="\/rank"/g, 'href="' + SHAER_BASE + '/rank/"')
  .replace(/href="\/account"/g, 'href="' + SHAER_BASE + '/account/"')
  .replace(/href="\/write"/g, 'href="' + SHAER_BASE + '/write/"');

await mkdir('shaer/api', { recursive: true });
await writeFile('shaer/index.html', html);
await writeFile('shaer/style.css', css);
await writeFile('shaer/app.mjs', js);
if (icon) await writeFile('shaer/favicon.svg', icon);
try {
  const cfg = await get(SHAER_SRC + '/api/config');
  await writeFile('shaer/api/config', cfg);
} catch (e) { console.log('config skip', e.message); }
for (const route of ['rank', 'account', 'write']) {
  await mkdir('shaer/' + route, { recursive: true });
  await writeFile('shaer/' + route + '/index.html', html);
}
// 1.95 — أرقام الواجهة غربية في ألعاب اللعب (كوتش · سباق · القفل) + مكافأة القفل + صورة ٣ حلقات
{
  // إيموجي مش متحقق الرسم على أي جهاز — سباق بيستخدم كلمات بدل الرموز
  {
    let h = await readFile('race.html', 'utf8');
    const b = h;
    h = h.replace("'وصلت 🏁'", "'وصلت'").replace("'خبطة 💥'", "'خبطة'");
    const drift = 'playerX-=seg.curve*(speed/maxSpeed)*dt*0.42;';
    const pullVal = '0.35';
    h = h.replace(/playerX-=playerX\*[0-9.]+\*dt; \/\*__centerPull\*\//, 'playerX-=playerX*' + pullVal + '*dt; /*__centerPull*/');
    if (h.indexOf('__centerPull') < 0 && h.indexOf(drift) >= 0) {
      h = h.replace(drift, drift + ' playerX-=playerX*' + pullVal + '*dt; /*__centerPull*/');
    }
    if (h.indexOf('__centerPull') >= 0) console.log('race center pull', pullVal);
    if (h !== b) { await writeFile('race.html', h); console.log('race emoji removed'); }
  }
  const targets = ['coach.html', 'race.html', 'games/qofl.html'];
  for (const f of targets) {
    let h = await readFile(f, 'utf8');
    const before = h;
    h = h.replace(/<body([^>]*)>/, (m, a) => (a.indexOf('data-keep-digits') >= 0 ? m : '<body' + a + ' data-keep-digits>'));
    if (f === 'games/qofl.html') {
      // صورة البداية: تلات حلقات بدل واحدة
      const oldSvg = /<svg class="arcpic"[\s\S]*?<\/svg>/;
      const newSvg = '<svg class="arcpic" viewBox="0 0 120 120" width="104" height="104" aria-hidden="true">'
        + '<circle cx="60" cy="62" r="40" fill="none" stroke="#22304a" stroke-width="5"/>'
        + '<circle cx="60" cy="62" r="28" fill="none" stroke="#22304a" stroke-width="5"/>'
        + '<circle cx="60" cy="62" r="16" fill="none" stroke="#22304a" stroke-width="5"/>'
        + '<path d="M37 29 A40 40 0 0 1 83 29" fill="none" stroke="#2ee6a8" stroke-width="5" stroke-linecap="round"/>'
        + '<circle cx="60" cy="22" r="5" fill="#9ad8ff"/>'
        + '<circle cx="60" cy="34" r="4.5" fill="#ff9ad8"/>'
        + '<circle cx="60" cy="46" r="4" fill="#ffd166"/>'
        + '</svg>';
      if (oldSvg.test(h)) h = h.replace(oldSvg, newSvg);
      // سطر التعليمات أوضح + هوك __qa لعرض المكافأة
      h = h.replace("g.fillStyle='#93a8c8'; g.font='600 15px", "g.fillStyle='#e6efff'; g.font='700 17px");
      // مسافة بين «أقفال» والرقم
      h = h.replace('<div class="card">أقفال<b id="score">', '<div class="card">أقفال <b id="score">');
      // هوك __qa بينده نفس كود المكافأة الحقيقي (مش نسخة تانية)
      if (h.indexOf('function __lockOpened') < 0) {
        const mm = h.match(/if\(allFrozen\(\) && aligned\(\)\)\{([\s\S]*?)\n  \}/);
        if (mm) {
          const body = mm[1];
          h = h.replace(mm[0], 'if(allFrozen() && aligned()){ __lockOpened(); }');
          h = h.replace('function update(dt){', 'function __lockOpened(){' + body + '\n}\nwindow.__reward=__lockOpened;/*__qoflQA*/\nfunction update(dt){');
          h = h.replace(/window\.__reward=function\(\)\{[^\n]*\};\/\*__qoflQA\*\/\n/g, '');
        }
      }
      // مكافأة: العداد ينط + وميض أخضر
      if (h.indexOf('__qoflReward') < 0) {
        h = h.replace('</style>', '@keyframes __qBump{0%{transform:scale(1)}35%{transform:scale(1.7);color:#2ee6a8}100%{transform:scale(1)}}#score{display:inline-block;transform-origin:center}#score.__bump{animation:__qBump .5s ease-out}/*__qoflReward*/</style>');
        const a1 = "elScore.textContent=String(S.score);";
        if (h.indexOf(a1) >= 0) h = h.replace(a1, a1 + " elScore.classList.remove('__bump'); void elScore.offsetWidth; elScore.classList.add('__bump');");
        const a2 = "  // مركز";
        if (h.indexOf(a2) >= 0) h = h.replace(a2, "  if(S.flash>0){ g.fillStyle='rgba(46,230,168,'+(0.30*Math.min(1,S.flash/0.4)).toFixed(3)+')'; g.fillRect(0,0,W,H); }\n" + a2);
      }
    }
    if (h !== before) { await writeFile(f, h); console.log('play-ui digits', f); }
  }
}
// 1.97 — try/catch حول كتابة localStorage في الألعاب المولّدة (كراش في الوضع الخاص)
{
  const { readdir } = await import('node:fs/promises');
  for (const f of await readdir('games').catch(() => [])) {
    if (!/^gen-game-.*\.html$/.test(f)) continue;
    const rel = 'games/' + f;
    let h = await readFile(rel, 'utf8');
    const b = h;
    h = h.replace(/^(\s*)localStorage\.setItem\(([^;\n]+)\);/gm, (m, ind, args) => (ind + 'try{localStorage.setItem(' + args + ')}catch(e){}'));
    // أرقام الواجهة غربية + الصفر «0» — النص العربي بره الواجهة مش بيتأثر
    h = h.replace(/<body([^>]*)>/, (m, a) => {
      if (a.indexOf('data-keep-digits') >= 0 && a.indexOf('data-keep-zero') >= 0) return m;
      let na = a;
      if (na.indexOf('data-keep-digits') < 0) na += ' data-keep-digits';
      if (na.indexOf('data-keep-zero') < 0) na += ' data-keep-zero';
      return '<body' + na + '>';
    });
    if (h !== b) { await writeFile(rel, h); console.log('storage try', rel); }
  }
}
console.log('done');

// 7) الكود المشترك: ملف واحد متخزّن (assets/studio.js + assets/studio.css) بيتحمّل مرة واحدة ويفضل في الكاش
// الصفحة بتاخد تاجين صغيرين بس، ومفيش نسخة جوّه الصفحة — مصدر واحد لكل الصفحات
// بصمة إصدار للملفات المشتركة — عشان أي تعديل فيها يوصل فورًا بدل ما الكاش يعرض القديم
const ASSET_V = { js: '', css: '' };
try { ASSET_V.js = '?v=' + createHash('md5').update(await readFile('assets/studio.js')).digest('hex').slice(0,8); } catch (e) {}
try { ASSET_V.css = '?v=' + createHash('md5').update(await readFile('assets/studio.css')).digest('hex').slice(0,8); } catch (e) {}
const htmlFiles = [];
async function collectHtml(dir) {
  for (const e of await fsp.readdir(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules') continue;
    if (dir === '.' && e.name === 'shaer') continue; // شاعر تطبيق مستقل — مش جزء من الألعاب
    if (dir === '.' && e.name === 'assets') continue; // الملفات المشتركة نفسها
    const p = dir === '.' ? e.name : dir + '/' + e.name;
    if (e.isDirectory()) await collectHtml(p);
    else if (e.name.endsWith('.html')) htmlFiles.push(p);
  }
}
await collectHtml('.');
let numInjected = 0;
for (const f of htmlFiles) {
  let html = await fsp.readFile(f, 'utf8');
  const before = html;
  const P = '../'.repeat(f.split('/').length - 1);
  html = html.replace(/<!--sa-->[\s\S]*?<!--\/sa-->\s*/g, '');
  html = html.replace(/<script data-numfmt>[\s\S]*?<\/script>\s*/g, '');
  // زرار النهاية موحّد في كل الصفحات — حتى اللي بتتولّد من قوالب الاستوديو (سباق · كوتش)
  html = html.replace(/(<button[^>]*id="again"[^>]*>)\s*(?:تاني|ابدأ|ابدأ الماتش|ماتش جديد)\s*(<\/button>)/g, '$1العب تاني$2');
  // النتيجة في كوتش رقم مش كلمة — الصفر يفضل «٠» زي باقي الأرقام في نفس الشاشة
  html = html.replace(/<b id="(sA|sB)"(?: data-keep-digits| data-keep-zero)?>/g, '<b id="$1" data-keep-digits>');
  // سطر النتيجة في الماتشات بأرقام غربية (العُرف) — الصفر العربي بيتقري نقطة
  html = html.replace(/<b id="(rA|rB)"(?: data-keep-digits| data-keep-zero)?>/g, '<b id="$1" data-keep-digits>');
  // رقم المستوى بأرقام غربية كمان (العربي «٤» بيتقري «٠» على الحجم ده)
  html = html.replace(/\(مستوى '\+level\+'\)/g, "(مستوى <span data-keep-digits>'+level+'</span>)");
  const css = html.indexOf('__navPill') >= 0 ? '<link rel="stylesheet" href="' + P + 'assets/studio.css' + ASSET_V.css + '">' : '';
  const block = '<!--sa-->' + css + '<script src="' + P + 'assets/studio.js' + ASSET_V.js + '" data-numfmt></script><!--/sa-->';
  if (html.indexOf('</head>') >= 0) html = html.replace('</head>', block + '</head>');
  // أي رقم عربي-هندي (٠-٩) في أي صفحة يتحوّل لغربي — نفس قاعدة الشاشات، مفيش استايلين
  html = html.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660));
  if (html !== before) { await fsp.writeFile(f, html); numInjected++; }
}
console.log('shared assets', numInjected, 'of', htmlFiles.length);

// 1.98 — مفيش نص مقصوص على 390px: سطر القدم في كوتش كان تحت شريط المشاركة، وتلميح سباق كان تحت العربية
try {
  let h = await readFile('coach.html', 'utf8');
  const a = "#foot{position:fixed;left:0;right:0;bottom:calc(122px + env(safe-area-inset-bottom));text-align:center;font-size:12px;opacity:.75;pointer-events:none}";
  const b = "#foot{position:fixed;left:0;right:0;bottom:calc(200px + env(safe-area-inset-bottom));text-align:center;font-size:13px;color:#eaf6ff;opacity:.95;text-shadow:0 1px 3px #000;pointer-events:none}";
  if (h.indexOf(a) >= 0) { h = h.replace(a, b); await writeFile('coach.html', h); console.log('coach foot clear of nav'); }
} catch (e) { console.log('coach foot skip', e.message); }
try {
  let h = await readFile('race.html', 'utf8');
  const a = "#hint{position:fixed;left:0;right:0;bottom:calc(64px + env(safe-area-inset-bottom));text-align:center;font-size:13px;opacity:.9;pointer-events:none;transition:opacity .4s}";
  const b = "#hint{position:fixed;left:28px;right:28px;bottom:calc(150px + env(safe-area-inset-bottom));text-align:center;font-size:13px;color:#dff1ff;background:rgba(8,13,22,.72);border-radius:99px;padding:5px 10px;opacity:.95;pointer-events:none;transition:opacity .4s}";
  if (h.indexOf(a) >= 0) { h = h.replace(a, b); }
  // التلميح يتخفي طول ما شاشة البداية ظاهرة — مش نص ورا العربية
  if (h.indexOf('__hintGate') < 0 && h.indexOf('</body>') >= 0) {
    h = h.replace('</body>', '<script>/*__hintGate*/(function(){var o=document.getElementById("start"),t=document.getElementById("hint");if(!o||!t)return;function s(){var hid=o.classList.contains("hide")||getComputedStyle(o).display==="none";t.style.visibility=hid?"visible":"hidden";}new MutationObserver(s).observe(o,{attributes:true,attributeFilter:["class","style"]});s();})();</script>\n</body>');
  }
  await writeFile('race.html', h); console.log('race hint moved up + gate');
} catch (e) { console.log('race hint skip', e.message); }

// 1.99 — مساحة آمنة تحت: شريط المشاركة كان مدفون فوق أزرار آخر الصفحة (بوابة التقاطع)
try {
  const SAFE = {
    'coach.html': '#panel{padding-bottom:calc(60px + env(safe-area-inset-bottom))!important}',
    'games/baqi.html': '#till{margin-bottom:calc(56px + env(safe-area-inset-bottom))!important} .tot{transform:translateX(16px)}',
    'games/ink-color.html': '#opts{padding-bottom:calc(70px + env(safe-area-inset-bottom))!important}',
    'games/star-catch.html': '#tip{bottom:calc(64px + env(safe-area-inset-bottom))!important}',
  };
  for (const [f, css] of Object.entries(SAFE)) {
    let h = await readFile(f, 'utf8');
    if (h.indexOf('</head>') < 0) continue;
    h = h.replace(/<style id="__safeBottom">[\s\S]*?<\/style>/g, '');
    h = h.replace('</head>', '<style id="__safeBottom">' + css + '</style></head>');
    await writeFile(f, h);
    console.log('safe bottom', f);
  }
} catch (e) { console.log('safe bottom skip', e.message); }
