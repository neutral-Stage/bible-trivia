/* Small confetti burst on a full-screen canvas. No library, works offline.
   Confetti.burst({x, y, count, power}) — x, y are 0..1 of the screen. */
(function (root) {
  var COLORS = ["#f2a516", "#d9482b", "#2f5fb3", "#2a8a52", "#f7f0e2", "#e39b0b", "#ffffff"];
  var cv = null, ctx = null, parts = [], running = false, dpr = 1;
  var reduced = root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function setup() {
    if (cv) return;
    cv = document.createElement("canvas");
    cv.setAttribute("aria-hidden", "true");
    cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:50";
    document.body.appendChild(cv);
    try { ctx = cv.getContext("2d"); } catch (e) { ctx = null; }
    size();
    root.addEventListener("resize", size);
  }
  function size() {
    dpr = Math.min(root.devicePixelRatio || 1, 2);
    cv.width = Math.round(root.innerWidth * dpr);
    cv.height = Math.round(root.innerHeight * dpr);
  }

  function burst(o) {
    o = o || {};
    if (reduced) return;
    setup();
    if (!ctx) return;
    var W = root.innerWidth, H = root.innerHeight;
    var x = (o.x == null ? 0.5 : o.x) * W, y = (o.y == null ? 0.6 : o.y) * H;
    var count = Math.min(o.count || 140, 400), power = o.power || 1;
    var base = Math.max(W, H) * 0.012 * power;
    for (var i = 0; i < count; i++) {
      var ang = -Math.PI / 2 + (Math.random() - 0.5) * (o.spread || 1.6);
      var sp = base * (0.5 + Math.random());
      parts.push({
        x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
        w: 6 + Math.random() * 8, h: 4 + Math.random() * 6,
        r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.4,
        c: COLORS[(Math.random() * COLORS.length) | 0],
        round: Math.random() < 0.25, life: 0, max: 160 + Math.random() * 90
      });
    }
    if (!running) { running = true; requestAnimationFrame(tick); }
  }

  // Rain from the top edge, for the big moment.
  function rain(o) {
    o = o || {};
    var n = o.count || 120;
    for (var i = 0; i < 6; i++) burst({ x: (i + 0.5) / 6, y: -0.02, count: Math.round(n / 6), power: 0.35, spread: 2.6 });
  }

  function tick() {
    var H = root.innerHeight;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, root.innerWidth, H);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.life++;
      p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.32; // drag and gravity
      p.x += p.vx + Math.sin(p.life / 9) * 0.6;
      p.y += p.vy;
      p.r += p.vr;
      if (p.life > p.max || p.y > H + 40) { parts.splice(i, 1); continue; }
      var fade = p.life > p.max - 30 ? (p.max - p.life) / 30 : 1;
      ctx.globalAlpha = fade;
      ctx.fillStyle = p.c;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.h / 2, 0, 6.28); ctx.fill(); }
      else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.life / 6)) + 1);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (parts.length) requestAnimationFrame(tick);
    else { running = false; ctx.clearRect(0, 0, root.innerWidth, H); }
  }

  root.Confetti = { burst: burst, rain: rain };
})(window);
