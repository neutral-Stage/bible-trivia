(function (root) {
  var D = "০১২৩৪৫৬৭৮৯";
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return D[d]; }); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var SHAPES = [
    '<svg viewBox="0 0 24 24"><path d="M12 3 22 20H2z"/></svg>',
    '<svg viewBox="0 0 24 24"><path d="M12 2 22 12 12 22 2 12z"/></svg>',
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>',
    '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>'
  ];
  function shape(i) { return '<span class="shape">' + SHAPES[i] + "</span>"; }
  var TROPHY = '<svg viewBox="0 0 64 64" width="90" height="90" aria-hidden="true"><path fill="#f6b93b" d="M18 6h28v6h10v6c0 8-6 14-13 15-2 5-5 8-9 9v8h8v6H22v-6h8v-8c-4-1-7-4-9-9C14 32 8 26 8 18v-6h10zm-4 12c0 4 3 8 6 9-1-3-2-6-2-9zm36 0h-4c0 3-1 6-2 9 3-1 6-5 6-9z"/></svg>';
  // Question kinds: label shown on the big screen and phones; blur and zoom pictures clear up as the timer runs.
  var KINDS = { pic: "ছবির সূত্র", blur: "ঝাপসা ছবি", zoom: "জুম আউট", who: "কে বলেছিলেন?", num: "সংখ্যার খেলা", odd: "কোনটা ভুল?", first: "আগে না পরে?" };
  function kindBadge(k) { return KINDS[k] ? '<span class="badge kind k-' + k + '">' + KINDS[k] + "</span>" : ""; }
  // Wrap a picture; while the question runs, blur/zoom kinds animate over `sec` seconds, already `elapsedMs` in.
  function fxPic(pic, k, fo, sec, elapsedMs, live) {
    var fx = live && (k === "blur" || k === "zoom") ? " fx-" + k : "";
    var st = fx ? ' style="--dur:' + Math.max(1, sec * 0.85).toFixed(1) + "s;--delay:-" + (Math.max(0, elapsedMs) / 1000).toFixed(2) + "s" + (fo ? ";--fo:" + String(fo).replace(/[^0-9% .]/g, "") : "") + '"' : "";
    return '<div class="fxw' + fx + '"' + st + ">" + pic + "</div>";
  }
  root.UI = { bn: bn, esc: esc, shape: shape, TROPHY: TROPHY, KINDS: KINDS, kindBadge: kindBadge, fxPic: fxPic, $: function (id) { return document.getElementById(id); } };
})(typeof self !== "undefined" ? self : this);
