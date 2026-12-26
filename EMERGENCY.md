# مسار الطوارئ — نشر لعبة من غير Cloudflare

لو الاستوديو على Cloudflare وقع أو خلصت حصته، اللعبة بتتعمل وتتنشر كده:

1. **اكتب اللعبة**: ملف HTML واحد، ستاتيك بالكامل — مفيش CDN ولا ملفات خارجية ولا صور من النت.
   - مقاس التليفون (390×844)، `viewport` مظبوط، `dir="rtl"`، لمس بـ`pointerdown/pointermove`.
   - لازم يكون فيه `<div class="hud" id="hud">` — الفحص الآلي بيدوّر عليه.
   - خلي الحجم صغير (أقل من ٢٠ ك.ب لو ينفع).

2. **اختبرها محليًا**: افتح الملف في المتصفح، جرّب اللمس، اتأكد إن مفيش خطأ في الكونسول وإن النتيجة بتتحفظ.

3. **حطها في الريبو**: `cp لعبتك.html /workspace/studio/site/games/`

4. **ارفعها** (من غير أي اعتماد على Cloudflare):
   ```
   bash /workspace/studio/mirror/sync.sh
   ```
   السكربت بيبني الفهرس ويرفع بـSSH على `github.com:mzmmzm8021-beep/studio-games` (المفتاح في `/workspace/.ssh/gh_games`).

5. **اتأكد**: افتح `https://mzmmzm8021-beep.github.io/studio-games/games/<اسم الملف>.html` — لازم تفتح وتلعب. GitHub Pages بياخد ~دقيقة يحدّث.

**ملاحظات**
- المزامنة التلقائية (GitHub Action `sync-studio`) بتشتغل كل ساعة وبتسحب آخر نسخة من Cloudflare — يعني لو Cloudflare رجعت، النسختين بيتطابقوا لوحدهم.
- الـAction بيعمل قراءات بس (GET)، مفيش كتابات KV.
- شاعر: نفس المبدأ — الشل في `shaer/`، والـAPI بيعدي على `shaer-cors` (محدود على دومين GitHub Pages).
