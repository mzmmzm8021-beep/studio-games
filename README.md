# استوديو الألعاب — نسخة المرآة

نسخة ستاتيك من استوديو الألعاب، مستضافة على GitHub Pages. كل لعبة صفحة واحدة مستقلة، من غير تحميل ومن غير تسجيل ومن غير أي ملف خارجي.

**الموقع:** https://mzmmzm8021-beep.github.io/studio-games/
**الاستوديو الأصلي (Worker):** https://studio.mzmmzm8021.workers.dev

## اللي في الريبو

| المسار | إيه ده |
|---|---|
| `index.html` | صفحة كل الألعاب — كروت بصور معاينة ودرجات |
| `<اسم>.html` و`game-<id>.html` | صفحات الألعاب نفسها (بتتولّد من الاستوديو) |
| `p/<slug>.html` | صفحة عامة لكل لعبة — اللينك اللي يتشارك (صورة + زرار لعب) |
| `og/<slug>.png` | صورة المعاينة ١٢٠٠×٦٣٠ لكل لعبة |
| `quality.html` | درجة الفحص الآلي لكل لعبة + درجة المنصة |
| `public-scores.json` | درجات الكروت — ملف بيملكه مدير المنصة، وهو المصدر الوحيد للدرجة المعروضة |
| `scripts/build.mjs` | المولّد: بيجيب الألعاب من الاستوديو ويبني كل الصفحات فوق |
| `scripts/update-scores.mjs` | ينقل نسخة جديدة من ملف درجات المدير ويوري اللي اتغيّر قبل ما تبني |
| `scripts/check-scores.mjs` | يتأكد إن كل درجة على الكروت = اللي في ملف المدير (`--live` يفحص النسخة الحية) |
| `scripts/check-og.mjs` | يتأكد إن كل صفحة ليها وسوم مشاركة وصورة ١٢٠٠×٦٣٠ بتتحمّل |
| `scripts/check-links.mjs` | يفحص كل لينك داخلي |
| `qa/PLAY-AUDIT.md` | سجل فحص اللعب: كل لعبة اتلعبت ٥ ثواني + الكونسول + HUD |
| `DEPLOY.md` | خطوات نشر الاستوديو (Worker) لما جلسة Cloudflare تكون شغالة |

## إزاي تزوّد لعبة

اللعبة بتتضاف في الاستوديو الأول (Worker)، بعدها:

```bash
git fetch git@github.com:mzmmzm8021-beep/studio-games.git main
git reset --hard FETCH_HEAD          # فيه Action بيكوميت كل ساعة
node scripts/build.mjs               # يبني الصفحات والصور
node scripts/check-scores.mjs && node scripts/check-og.mjs && node scripts/check-links.mjs
git add -A && git commit -m "..." && git push git@github.com:mzmmzm8021-beep/studio-games.git HEAD:main
```

الـAction (`sync-studio`) بيشغّل نفس المولّد كل ساعة، فأي تعديل يدوي في صفحة مولّدة بيتمسح. عدّل `scripts/build.mjs` مش الناتج.

## قواعد ثابتة

- ممنوع أي CDN أو ملف خارجي: كل لعبة ملف واحد مستقل.
- كل لعبة لازم تعدي فحص اللعب: دوسة بداية + ٥ ثواني لعب فعلي + كونسول نضيف.
- الدرجة المعروضة بتيجي من `public-scores.json` بس.
