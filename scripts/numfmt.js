/* تنسيق الأرقام: أي رقم بيتعرض للمستخدم (نص في الصفحة أو على canvas) بيتحوّل بأرقام عربية من هنا وبس */
(function () {
  var AR = '٠١٢٣٤٥٦٧٨٩';
  function arNum(v) {
    if (v === null || v === undefined) return v;
    return String(v).replace(/[0-9]/g, function (d) { return AR[+d]; });
  }
  window.arNum = arNum;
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
        if (this.canvas && this.canvas.closest && this.canvas.closest('[data-keep-digits]')) return orig.apply(this, arguments);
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
