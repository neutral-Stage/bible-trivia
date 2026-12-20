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
  root.UI = { bn: bn, esc: esc, shape: shape, TROPHY: TROPHY, $: function (id) { return document.getElementById(id); } };
})(typeof self !== "undefined" ? self : this);
