# استثناءات البوابة — شاشة النهاية

كل لعبة هنا **مستثناة من الفحص البنيوي** لشاشة النهاية، والسبب مكتوب.
**البديل الإجباري: playtest بلعب حقيقي قبل النشر** — اللعبة تتلعب للآخر، `reachedEnd: true`، صفر أخطاء كونسول، وسكرين شوت لشاشة النهاية.

| اللعبة | ليه مستثناة | البديل |
|---|---|---|
| `games/watar.html` | عنصر `#over` هو شاشة البداية والنهاية مع بعض — إضافة `hide` خلت اللعبة تبدأ من غير زرار بدء (اتجرب واترجّع) | playtest |
| `games/noor.html` | نفس التركيب — عنصر مشترك | playtest |
| `coach.html` | شاشة نهايتها `id="ev"` و`id="result"` مش `#over` | playtest |
| `games/baqi.html` | بتخفي شاشتها بالـJS عند الإقلاع مش بكلاس في الماركب | playtest |
| `games/mohtaqeq.html` | بتكتب في عناصر الشاشة عبر متغيرات مش `getElementById` مباشرة | playtest |
| `game-my5whszl1ilkes.html` | كتابة عبر متغيرات (نفس الحالة) | playtest |
| `games/gen-game-my792avp.html` | مفيش عنصر `#over` معرّف أصلاً | playtest |
| `games/hams.html` · `games/mady.html` · `game-my5v6ykg4lqoqr.html` | مفيش عنصر نهاية منفصل مُعلَن بـ`#over` | playtest |

**القاعدة:** الفحص البنيوي شبكة سريعة لـ١٥ لعبة؛ الـplaytest هو الفحص الحقيقي للباقي. والحل الدائم إن `playtest` يدخل البوابة نفسها في CI.
