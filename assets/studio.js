/* كود مشترك لكل صفحات الاستوديو — بيتحمّل من assets/studio.js مرة واحدة ويفضل في الكاش لكل الصفحات.
   فيه: ١) تنسيق الأرقام (نفس دالة scripts/numfmt.js) ٢) زرار المشاركة ٣) الحبّة بتتحرك لو غطّت زر ٤) Enter/مسافة يكبس الأزرار */
(function () {
  var AR = '٠١٢٣٤٥٦٧٨٩';
  function arNum(v) {
    if (v === null || v === undefined) return v;
    return String(v).replace(/[0-9]/g, function (d) { return AR[+d]; });
  }
  window.arNum = arNum;
  // شاشة النهاية معتمة في كل الصفحات — الأرقام اللي ورا النص بتخليها تتقري غلط
  var st = document.createElement('style');
  st.textContent = '#over{background:#0a0f18 !important;background-image:none !important}';
  (document.head || document.documentElement).appendChild(st);
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, CODE: 1, PRE: 1 };
  function allowed(node) {
    var p = node.parentNode;
    if (!p || p.nodeType !== 1 || SKIP[p.nodeName]) return false;
    if (p.closest && p.closest('[data-keep-digits]')) return false;
    return true;
  }
  function fixText(node) {
    var t = node.nodeValue;
    if (!t || !/[0-9]/.test(t) || !allowed(node)) return;
    // الصفر العربي «٠» بيتقري كأنه فراغ — أي عداد قيمته صفر بيتكتب «ولا واحد»
    if (/^\s*0\s*$/.test(t) && !(node.parentNode.closest && node.parentNode.closest('[data-keep-zero]'))) { node.nodeValue = 'ولا واحد'; return; }
    node.nodeValue = arNum(t);
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { fixText(root); return; }
    if (root.nodeType !== 1 || SKIP[root.nodeName]) return;
    if (root.closest && root.closest('[data-keep-digits]')) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) fixText(n);
  }
  // نص مرسوم على canvas (نتيجة/وقت جوه اللعبة) — بيتحوّل وقت الرسم نفسه
  if (window.CanvasRenderingContext2D) {
    var proto = CanvasRenderingContext2D.prototype;
    ['fillText', 'strokeText'].forEach(function (k) {
      var orig = proto[k];
      if (!orig) return;
      proto[k] = function (text) {
        if (typeof text === 'string') { var a = [].slice.call(arguments); a[0] = arNum(text); return orig.apply(this, a); }
        return orig.apply(this, arguments);
      };
    });
  }
  function boot() {
    walk(document.body || document.documentElement);
    var mo = new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === 'characterData') fixText(m.target);
        else for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
      }
    });
    mo.observe(document.body || document.documentElement, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

(function () {
  function init() {
    var pill = document.getElementById('__navPill');
    var b = document.getElementById('__shareBtn');
    if (b && pill) {
      var u = pill.getAttribute('data-share-url') || location.href;
      var t = pill.getAttribute('data-share-title') || document.title;
      b.addEventListener('click', function () {
        try { if (navigator.share) { navigator.share({ title: t, text: t + ' — العب من غير تحميل', url: u }); return; } } catch (e) {}
        try {
          navigator.clipboard.writeText(u);
          var L = document.getElementById('__shareLbl');
          if (L) L.textContent = 'اتنسخ';
          setTimeout(function () { if (L) L.textContent = 'شارك'; }, 1800);
        } catch (e) { b.textContent = u; }
      });
    }
    var off = 0;
    function lift() {
      var bb = document.getElementById('__navPill');
      if (!bb || off >= 336) return;
      var r = bb.getBoundingClientRect();
      // الملاعب اللي من نوع div[role=button] (زي «تحدي السرعة») كانت مش داخلة الفحص، فالحبّة كانت بتغطيها
      var cs = document.querySelectorAll('button,a,input,[role="button"],[tabindex]');
      for (var i = 0; i < cs.length; i++) {
        var c = cs[i];
        if (bb.contains(c)) continue;
        var s2 = c.getBoundingClientRect();
        if (!s2.width || !s2.height) continue;
        // ملعب بيملا الشاشة (زي «تحدي السرعة») مش زرار — تحريك الحبّة عشانه بيدخّلها نص الشاشة من غير فايدة
        if (s2.width * s2.height > innerWidth * innerHeight * 0.55) continue;
        var ox = Math.min(r.right, s2.right) - Math.max(r.left, s2.left), oy = Math.min(r.bottom, s2.bottom) - Math.max(r.top, s2.top);
        if (ox > 4 && oy > 4) { off += 56; bb.style.bottom = (10 + off) + 'px'; return; }
      }
    }
    setTimeout(lift, 700);
    setInterval(lift, 2000);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var t = e.target;
      if (!t || (t.tagName !== 'BUTTON' && t.getAttribute('role') !== 'button')) return;
      e.preventDefault();
      try { t.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, isPrimary: true })); } catch (x) {}
      try { t.click(); } catch (x) {}
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
