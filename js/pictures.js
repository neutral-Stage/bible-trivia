/* ছবি (pictures) for picture questions. Simple original drawings, no words in them,
   so the picture never gives away the answer. Use in questions.js as img: "name". */
var PICTURES = (function () {
  var V = 'viewBox="0 0 400 260" xmlns="http://www.w3.org/2000/svg" role="img"';
  var night = '<rect width="400" height="260" fill="#14224a"/><g fill="#fff" opacity=".8"><circle cx="40" cy="30" r="1.6"/><circle cx="120" cy="18" r="1.2"/><circle cx="210" cy="40" r="1.5"/><circle cx="300" cy="22" r="1.2"/><circle cx="360" cy="56" r="1.6"/><circle cx="80" cy="70" r="1.1"/><circle cx="250" cy="80" r="1"/></g>';
  var day = '<rect width="400" height="260" fill="#bfe3f7"/>';
  var person = function (x, y, robe, s) { s = s || 1; return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')"><path d="M-14 0 L14 0 L20 46 L-20 46Z" fill="' + robe + '"/><circle cx="0" cy="-10" r="11" fill="#c98a5a"/><path d="M-11 -14 Q0 -26 11 -14 L11 -8 Q0 -14 -11 -8Z" fill="#3b2a1e"/></g>'; };
  return {
    rooster: '<svg ' + V + '>' + night +
      '<path d="M310 40a22 22 0 1 0 14 38 18 18 0 1 1-14-38z" fill="#f6e7a8"/>' +
      '<rect y="210" width="400" height="50" fill="#2b3a2a"/>' +
      '<g transform="translate(90,205)"><rect x="-34" y="-6" width="68" height="10" rx="5" fill="#6b4226" transform="rotate(12)"/><rect x="-34" y="-6" width="68" height="10" rx="5" fill="#7a4b2b" transform="rotate(-12)"/>' +
      '<path d="M0 -70 C22 -44 26 -24 12 -6 L-12 -6 C-26 -24 -18 -46 0 -70z" fill="#f08a24"/><path d="M0 -46 C10 -32 12 -20 6 -8 L-6 -8 C-12 -20 -8 -32 0 -46z" fill="#ffd34d"/></g>' +
      '<g transform="translate(260,120)"><path d="M70 30 C100 0 90 -40 60 -50 C80 -20 70 10 50 20z" fill="#2e6b3f"/><path d="M78 24 C112 6 112 -30 92 -44 C100 -14 92 8 66 22z" fill="#c23b22"/>' +
      '<ellipse cx="20" cy="30" rx="50" ry="36" fill="#b5651d"/><circle cx="-20" cy="-10" r="20" fill="#b5651d"/>' +
      '<path d="M-30 -30 q4 -14 10 -2 q4 -12 10 0 q4 -10 8 4z" fill="#d8262c"/><path d="M-40 -12 l-18 6 l18 4z" fill="#f4b400"/><path d="M-36 0 q4 14 10 2z" fill="#d8262c"/>' +
      '<circle cx="-24" cy="-14" r="3" fill="#111"/><path d="M0 64 v26 M30 64 v26" stroke="#f4b400" stroke-width="5"/>' +
      '<path d="M-64 -22 q-10 -4 -18 -14 M-66 -8 q-12 0 -22 -6 M-64 4 q-10 4 -20 6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></g></svg>',

    ladder: '<svg ' + V + '>' + night +
      '<ellipse cx="300" cy="40" rx="90" ry="34" fill="#fff6cf" opacity=".9"/><ellipse cx="300" cy="40" rx="140" ry="54" fill="#fff6cf" opacity=".25"/>' +
      '<rect y="215" width="400" height="45" fill="#4a3b2a"/>' +
      '<g stroke="#e8c07a" stroke-width="6" stroke-linecap="round"><line x1="120" y1="215" x2="270" y2="50"/><line x1="150" y1="222" x2="300" y2="56"/>' +
      '<line x1="132" y1="200" x2="160" y2="207"/><line x1="155" y1="175" x2="183" y2="182"/><line x1="178" y1="150" x2="206" y2="157"/><line x1="201" y1="125" x2="229" y2="132"/><line x1="224" y1="100" x2="252" y2="107"/><line x1="247" y1="75" x2="275" y2="82"/></g>' +
      '<g fill="#fff"><g transform="translate(178,120)"><path d="M-8 0 L8 0 L12 28 L-12 28Z"/><circle cy="-8" r="7"/><path d="M-8 4 q-22 -6 -18 18 q8 -10 18 -8z M8 4 q22 -6 18 18 q-8 -10 -18 -8z" opacity=".85"/></g>' +
      '<g transform="translate(242,64) scale(.8)"><path d="M-8 0 L8 0 L12 28 L-12 28Z"/><circle cy="-8" r="7"/><path d="M-8 4 q-22 -6 -18 18 q8 -10 18 -8z M8 4 q22 -6 18 18 q-8 -10 -18 -8z" opacity=".85"/></g></g>' +
      '<rect x="20" y="214" width="34" height="18" rx="6" fill="#8b8b8b"/><path d="M44 228 q50 -20 110 0 v10 h-110z" fill="#8a5a3b"/><circle cx="46" cy="214" r="12" fill="#c98a5a"/></svg>',

    coins: '<svg ' + V + '><rect width="400" height="260" fill="#3a2a1f"/><rect y="190" width="400" height="70" fill="#6b4a2f"/>' +
      '<path d="M120 190 C90 150 110 90 160 80 L150 60 Q175 50 200 60 L190 80 C240 90 260 150 230 190Z" fill="#8a5a33"/><path d="M150 66 Q175 76 198 66" stroke="#4a2f1a" stroke-width="6" fill="none"/>' +
      '<g fill="#d9dde4" stroke="#9aa3b2" stroke-width="2"><ellipse cx="250" cy="200" rx="18" ry="7"/><ellipse cx="275" cy="210" rx="18" ry="7"/><ellipse cx="300" cy="198" rx="18" ry="7"/><ellipse cx="262" cy="190" rx="18" ry="7"/><ellipse cx="288" cy="186" rx="18" ry="7"/><ellipse cx="320" cy="212" rx="18" ry="7"/><ellipse cx="236" cy="214" rx="18" ry="7"/><ellipse cx="276" cy="176" rx="18" ry="7"/></g>' +
      '<g fill="#e9edf3" stroke="#9aa3b2" stroke-width="2"><circle cx="340" cy="160" r="16"/><circle cx="90" cy="214" r="14"/></g></svg>',

    ram: '<svg ' + V + '>' + day +
      '<path d="M0 170 L90 80 L170 150 L250 70 L400 190 V260 H0z" fill="#9aa86a"/><rect y="200" width="400" height="60" fill="#c2a46a"/>' +
      '<g fill="#8f8f8f" stroke="#666" stroke-width="2"><rect x="60" y="170" width="44" height="26" rx="4"/><rect x="104" y="170" width="44" height="26" rx="4"/><rect x="82" y="146" width="44" height="26" rx="4"/><rect x="60" y="196" width="88" height="22" rx="4"/></g>' +
      '<g stroke="#7a4b2b" stroke-width="7" stroke-linecap="round"><line x1="70" y1="140" x2="140" y2="132"/><line x1="72" y1="132" x2="138" y2="142"/></g>' +
      '<g fill="#3f7a3a"><circle cx="290" cy="190" r="34"/><circle cx="330" cy="180" r="30"/><circle cx="310" cy="160" r="28"/><circle cx="350" cy="200" r="26"/></g>' +
      '<g transform="translate(270,170)"><ellipse cx="0" cy="0" rx="40" ry="24" fill="#f4f1e8"/><circle cx="-36" cy="-14" r="14" fill="#f4f1e8"/><circle cx="-40" cy="-16" r="2.5" fill="#222"/>' +
      '<path d="M-30 -26 c14 -10 24 4 14 12 c-6 4 -10 -2 -6 -4" fill="none" stroke="#a07a4a" stroke-width="6" stroke-linecap="round"/><path d="M-20 22 v20 M12 22 v20" stroke="#ccc" stroke-width="6"/></g>' +
      '<g stroke="#2f5d2c" stroke-width="4" fill="none"><path d="M240 160 q20 10 26 -10"/><path d="M250 140 q10 20 30 4"/></g>' +
      person(200, 172, '#3d6fb6', .9) + person(176, 182, '#d9a441', .6) + '</svg>',

    calf: '<svg ' + V + '><rect width="400" height="260" fill="#f2d6a2"/><path d="M220 140 L300 30 L380 140z" fill="#a37a52"/><ellipse cx="300" cy="40" rx="70" ry="22" fill="#6d6d7a" opacity=".85"/>' +
      '<rect y="200" width="400" height="60" fill="#d8b47a"/><rect x="110" y="160" width="140" height="42" rx="4" fill="#9a8a75"/>' +
      '<g transform="translate(180,120)" fill="#e8b923" stroke="#b8860b" stroke-width="3"><ellipse cx="0" cy="0" rx="52" ry="26"/><path d="M-40 18 v24 M-20 20 v22 M20 20 v22 M40 18 v24" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M44 -6 q22 -24 36 -8 q8 12 -6 22 q-14 6 -28 -2z"/><path d="M66 -24 q-4 -14 -14 -14 M76 -22 q6 -14 16 -12" fill="none" stroke-width="5" stroke-linecap="round"/><path d="M-50 -4 q-16 6 -10 24" fill="none" stroke-width="4"/></g>' +
      '<g fill="#f08a24"><path d="M70 200 c12 -20 6 -34 0 -46 c-10 14 -18 28 0 46z"/><path d="M290 200 c12 -20 6 -34 0 -46 c-10 14 -18 28 0 46z"/></g>' +
      person(40, 158, '#7b4fa3', .8) + person(350, 160, '#2f8f6b', .8) + '</svg>',

    ark: '<svg ' + V + '>' + day +
      '<g fill="none" stroke-width="12"><path d="M20 200 A180 160 0 0 1 380 200" stroke="#e53935"/><path d="M32 200 A168 148 0 0 1 368 200" stroke="#fb8c00"/><path d="M44 200 A156 136 0 0 1 356 200" stroke="#fdd835"/><path d="M56 200 A144 124 0 0 1 344 200" stroke="#43a047"/><path d="M68 200 A132 112 0 0 1 332 200" stroke="#1e88e5"/><path d="M80 200 A120 100 0 0 1 320 200" stroke="#8e24aa"/></g>' +
      '<rect y="200" width="400" height="60" fill="#3a7bbf"/><path d="M0 210 q20 -8 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="#9fd0f5" stroke-width="3" fill="none"/>' +
      '<path d="M70 170 H330 L300 220 H100Z" fill="#8a5a33"/><rect x="130" y="130" width="140" height="42" fill="#a26b3d"/><path d="M120 132 L200 104 L280 132z" fill="#6b4226"/>' +
      '<g fill="#5c3a1e"><rect x="150" y="142" width="18" height="16"/><rect x="190" y="142" width="18" height="16"/><rect x="230" y="142" width="18" height="16"/></g>' +
      '<g fill="#e8b04a"><rect x="292" y="104" width="10" height="64" rx="5"/><ellipse cx="300" cy="102" rx="12" ry="8"/></g><circle cx="304" cy="100" r="2" fill="#222"/>' +
      '<g transform="translate(110,150)"><ellipse rx="18" ry="14" fill="#9e9e9e"/><circle cx="-14" cy="-8" r="9" fill="#9e9e9e"/><path d="M-20 -6 q-12 10 -6 24" stroke="#9e9e9e" stroke-width="6" fill="none"/></g>' +
      '<path d="M340 70 q10 -10 22 0 q-10 4 -22 0z M350 70 q8 -12 4 -20" fill="#fff" stroke="#fff" stroke-width="2"/></svg>',

    david: '<svg ' + V + '>' + day +
      '<path d="M0 190 Q100 160 200 186 T400 180 V260 H0z" fill="#b9a46a"/>' +
      '<g transform="translate(300,80)"><path d="M-36 40 L36 40 L44 170 L-44 170Z" fill="#7d6b4f"/><rect x="-40" y="40" width="80" height="60" rx="8" fill="#9aa0a6"/>' +
      '<circle cx="0" cy="18" r="24" fill="#c98a5a"/><path d="M-26 14 Q0 -22 26 14 L22 4 Q0 -10 -22 4Z" fill="#9aa0a6"/><path d="M-18 30 q18 16 36 0 v12 q-18 10 -36 0z" fill="#3b2a1e"/>' +
      '<line x1="58" y1="-40" x2="58" y2="170" stroke="#6b4226" stroke-width="7"/><path d="M50 -40 L58 -64 L66 -40z" fill="#9aa0a6"/><rect x="-74" y="60" width="30" height="64" rx="12" fill="#b08d57"/></g>' +
      '<g transform="translate(90,150)"><path d="M-12 0 L12 0 L16 44 L-16 44Z" fill="#d9a441"/><circle cy="-10" r="10" fill="#c98a5a"/><path d="M-10 -14 Q0 -24 10 -14 L10 -9 Q0 -14 -10 -9Z" fill="#6b3f22"/>' +
      '<path d="M8 6 L30 -30" stroke="#c98a5a" stroke-width="6" stroke-linecap="round"/><path d="M30 -30 q30 -30 40 6" stroke="#5a3d22" stroke-width="3" fill="none"/><circle cx="70" cy="-22" r="5" fill="#777"/></g></svg>',

    basket: '<svg ' + V + '>' + day +
      '<rect y="150" width="400" height="110" fill="#3f8fc9"/><path d="M0 170 q25 -8 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0" stroke="#a7d6f5" stroke-width="3" fill="none"/>' +
      '<g stroke="#4c8c3a" stroke-width="5" stroke-linecap="round"><path d="M30 230 V120 M44 230 V100 M58 230 V130 M330 230 V110 M346 230 V96 M362 230 V126 M376 230 V112"/></g>' +
      '<g fill="#6d4c2e"><ellipse cx="44" cy="96" rx="5" ry="14"/><ellipse cx="346" cy="92" rx="5" ry="14"/><ellipse cx="330" cy="106" rx="5" ry="12"/></g>' +
      '<path d="M130 180 Q200 230 270 180 L262 166 H138Z" fill="#c8994e"/><g stroke="#8b6431" stroke-width="3"><path d="M150 170 q50 30 100 0"/><path d="M146 182 q54 32 108 0"/><path d="M160 166 v34 M180 166 v40 M200 166 v42 M220 166 v40 M240 166 v34"/></g>' +
      '<ellipse cx="200" cy="166" rx="66" ry="12" fill="#e9d3a6"/><circle cx="186" cy="158" r="14" fill="#e0a77a"/><circle cx="182" cy="156" r="1.8" fill="#222"/><circle cx="190" cy="156" r="1.8" fill="#222"/><path d="M182 163 q4 3 8 0" stroke="#a0522d" stroke-width="2" fill="none"/></svg>',

    coat: '<svg ' + V + '><rect width="400" height="260" fill="#f3e6cf"/><rect y="220" width="400" height="40" fill="#c9a77a"/>' +
      '<defs><clipPath id="cc"><path d="M150 40 L250 40 L320 90 L296 120 L268 100 L276 236 H124 L132 100 L104 120 L80 90Z"/></clipPath></defs>' +
      '<g clip-path="url(#cc)"><rect x="60" y="30" width="280" height="30" fill="#e53935"/><rect x="60" y="60" width="280" height="30" fill="#fb8c00"/><rect x="60" y="90" width="280" height="30" fill="#fdd835"/><rect x="60" y="120" width="280" height="30" fill="#43a047"/><rect x="60" y="150" width="280" height="30" fill="#1e88e5"/><rect x="60" y="180" width="280" height="30" fill="#8e24aa"/><rect x="60" y="210" width="280" height="30" fill="#e53935"/></g>' +
      '<path d="M150 40 L250 40 L320 90 L296 120 L268 100 L276 236 H124 L132 100 L104 120 L80 90Z" fill="none" stroke="#5a3d22" stroke-width="4"/><path d="M180 40 Q200 70 220 40" fill="#f3e6cf" stroke="#5a3d22" stroke-width="4"/></svg>',

    star: '<svg ' + V + '>' + night +
      '<g fill="#ffe27a"><path d="M200 18 L210 50 L242 60 L210 70 L200 102 L190 70 L158 60 L190 50Z"/></g><path d="M200 60 L120 210 M200 60 L280 210" stroke="#ffe27a" stroke-width="2" opacity=".35"/>' +
      '<rect y="210" width="400" height="50" fill="#3b3326"/><path d="M110 210 V140 L200 100 L290 140 V210Z" fill="#6b4a2f"/><path d="M96 146 L200 96 L304 146" stroke="#4a3220" stroke-width="10" fill="none" stroke-linecap="round"/>' +
      '<rect x="160" y="170" width="80" height="30" fill="#8a5a33"/><path d="M156 172 q44 -22 88 0" fill="#e7c25a"/><circle cx="200" cy="164" r="11" fill="#e0a77a"/><ellipse cx="200" cy="164" rx="30" ry="20" fill="#fff3b0" opacity=".35"/>' +
      person(140, 168, '#2f6fdc', .7) + person(260, 168, '#a0522d', .7) + '</svg>',

    tree: '<svg ' + V + '>' + day +
      '<rect y="210" width="400" height="50" fill="#d8b47a"/><path d="M190 260 L196 120 L214 120 L222 260Z" fill="#7a4b2b"/><path d="M204 150 L150 110 M206 140 L268 104" stroke="#7a4b2b" stroke-width="12" stroke-linecap="round"/>' +
      '<g fill="#3f8a3a"><circle cx="150" cy="90" r="46"/><circle cx="210" cy="64" r="54"/><circle cx="272" cy="92" r="46"/><circle cx="200" cy="110" r="40"/></g>' +
      '<g transform="translate(236,112) scale(.75)"><path d="M-14 0 L14 0 L20 30 L-20 30Z" fill="#c23b22"/><circle cy="-10" r="11" fill="#c98a5a"/><path d="M-11 -14 Q0 -26 11 -14 L11 -8 Q0 -14 -11 -8Z" fill="#3b2a1e"/><path d="M-12 4 l-20 -18 M12 4 l18 -16" stroke="#c98a5a" stroke-width="6" stroke-linecap="round"/></g>' +
      person(70, 196, '#3d6fb6', .9) + person(110, 200, '#d9a441', .9) + person(310, 198, '#7b4fa3', .9) + person(350, 196, '#2f8f6b', .9) + person(150, 204, '#ffffff', .95) + '</svg>',

    boat: '<svg ' + V + '><rect width="400" height="260" fill="#2c3e57"/><path d="M0 0 H400 V90 Q300 60 200 90 T0 80Z" fill="#1d2a3d"/><path d="M300 20 l-14 30 h12 l-10 28" stroke="#ffe27a" stroke-width="4" fill="none"/>' +
      '<rect y="170" width="400" height="90" fill="#24578a"/><path d="M0 180 q25 -24 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0" fill="#2f6aa3" stroke="#bfe0ff" stroke-width="3"/>' +
      '<path d="M40 166 H200 L180 200 H64Z" fill="#7a4b2b"/><line x1="120" y1="166" x2="120" y2="70" stroke="#5a3d22" stroke-width="5"/><path d="M124 74 L180 150 H124Z" fill="#e9e3d0"/>' +
      person(80, 140, '#c23b22', .55) + person(150, 140, '#2f8f6b', .55) +
      '<g transform="translate(300,124)"><path d="M-16 0 L16 0 L22 52 L-22 52Z" fill="#f5f5f5"/><circle cy="-12" r="12" fill="#c98a5a"/><path d="M-12 -16 Q0 -28 12 -16 L12 -6 Q0 -12 -12 -6Z" fill="#3b2a1e"/><path d="M-14 6 l-22 10 M14 6 l22 10" stroke="#f5f5f5" stroke-width="7" stroke-linecap="round"/><ellipse cy="54" rx="34" ry="5" fill="#bfe0ff" opacity=".6"/></g></svg>',

    loaves: '<svg ' + V + '><rect width="400" height="260" fill="#f3e6cf"/><rect y="200" width="400" height="60" fill="#c9a77a"/>' +
      '<path d="M70 150 Q200 250 330 150 L318 120 H82Z" fill="#c8994e"/><g stroke="#8b6431" stroke-width="3" fill="none"><path d="M96 140 q104 70 208 0"/><path d="M90 156 q110 76 220 0"/><path d="M120 124 v60 M160 124 v74 M200 124 v78 M240 124 v74 M280 124 v60"/></g>' +
      '<g fill="#d99a4e" stroke="#a8682a" stroke-width="3"><ellipse cx="120" cy="112" rx="34" ry="20"/><ellipse cx="175" cy="100" rx="34" ry="20"/><ellipse cx="230" cy="104" rx="34" ry="20"/><ellipse cx="282" cy="114" rx="34" ry="20"/><ellipse cx="200" cy="74" rx="34" ry="20"/></g>' +
      '<g fill="#8fb3c9" stroke="#5f7f94" stroke-width="3"><path d="M120 214 q40 -26 80 0 q-40 26 -80 0z M200 214 l18 -14 v28z"/><path d="M220 236 q40 -26 80 0 q-40 26 -80 0z M300 236 l18 -14 v28z"/></g><circle cx="134" cy="210" r="3" fill="#222"/><circle cx="234" cy="232" r="3" fill="#222"/></svg>',

    tomb: '<svg ' + V + '><rect width="400" height="260" fill="#f7c98b"/><circle cx="330" cy="200" r="60" fill="#ffe08a"/><rect y="200" width="400" height="60" fill="#7d9a5a"/>' +
      '<path d="M60 220 Q70 70 210 60 Q320 70 320 220Z" fill="#9b8b78"/><path d="M130 220 V160 Q160 120 190 160 V220Z" fill="#2a2420"/>' +
      '<circle cx="250" cy="186" r="40" fill="#b5a692" stroke="#7d705f" stroke-width="4"/><path d="M226 170 q24 -10 46 6" stroke="#7d705f" stroke-width="3" fill="none"/>' +
      '<path d="M150 206 q14 -6 30 0 v8 h-30z" fill="#f4f1e8"/><g fill="#e65b7a"><circle cx="40" cy="214" r="5"/><circle cx="356" cy="230" r="5"/></g>' +
      person(360, 176, '#7b4fa3', .7) + '</svg>'
  };
})();
if (typeof module !== "undefined") module.exports = PICTURES;
