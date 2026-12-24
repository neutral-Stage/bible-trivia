{
  const { bn, esc, shape, $ } = UI;
  const KEY = "bt_host_v2";
  let conn = null, game = null, code = "", joinUrl = "", joinAddr = "", tick = null;
  let lastKey = "", lastSet = "", lastPubKey = "", pubTimer = null, saveTimer = null, resetArmed = false;
  const meQueue = new Set(); let meTimer = null;

  const status = (s) => { const el = $("status"); el.textContent = s === "online" ? "সংযুক্ত" : "আবার সংযোগ হচ্ছে…"; el.className = "status" + (s === "online" ? "" : " bad"); };

  function save() {
    if (Net.SOLO || saveTimer) return;
    saveTimer = setTimeout(() => { saveTimer = null; try { localStorage.setItem(KEY, JSON.stringify({ code, t: Date.now(), g: game.save() })); } catch (e) {} }, 400);
  }
  function loadSaved() { if (Net.SOLO) return null; try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && Date.now() - d.t < 6 * 3600e3) return d; } catch (e) {} return null; }

  // Shared message: only when phones need it (phase, question, player count), throttled.
  function publishState(force) {
    const k = game.publicKey();
    if (!force && k === lastPubKey) return;
    if (pubTimer) return;
    pubTimer = setTimeout(() => { pubTimer = null; lastPubKey = game.publicKey(); conn.pub("s", game.publicState(), true); }, game.phase === "lobby" ? 400 : 120);
  }
  // Each player's own message goes to their own topic, sent in small batches.
  function queueMe(id) {
    meQueue.add(id);
    if (meTimer) return;
    meTimer = setTimeout(flushMe, 60);
  }
  function flushMe() {
    meTimer = null;
    let n = 0;
    for (const id of meQueue) {
      meQueue.delete(id);
      const m = game.personal(id);
      if (m) conn.pub("m/" + id, m, true);
      if (++n >= 30) break;
    }
    if (meQueue.size) meTimer = setTimeout(flushMe, 60);
  }

  // ---- Solo test: a few pretend players so the scores and top 3 look real ----
  const BOTS = ["রিনা", "সুমন", "প্রিয়া", "অনিক", "মিতা", "জয়", "তন্ময়"];
  // test.html?bots=100 fills the room with more pretend players, to see a full lobby
  const BOT_EXTRA = ["রাহুল", "পায়েল", "সঞ্জয়", "মৌমিতা", "অভিজিৎ", "সুপ্রিয়া", "দীপঙ্কর", "অনন্যা", "বিশ্বজিৎ", "শ্রাবন্তী", "প্রসেনজিৎ", "রুমা"];
  (function () {
    let want = 7;
    try { want = parseInt(new URLSearchParams(parent.location.search).get("bots"), 10) || 7; } catch (e) {}
    want = Math.max(1, Math.min(150, want));
    BOTS.length = Math.min(BOTS.length, want);
    for (let i = BOTS.length; i < want; i++) BOTS.push(BOT_EXTRA[i % BOT_EXTRA.length] + " " + bn(Math.floor(i / BOT_EXTRA.length) + 1));
  })();
  let botQid = "";
  function addBots() { const gap = BOTS.length > 20 ? 60 : 350; BOTS.forEach((n, i) => setTimeout(() => game.join("bot" + i, n), 400 + i * gap)); }
  function botsAnswer() {
    if (!Net.SOLO || game.phase !== "question" || game.qid === botQid) return;
    botQid = game.qid;
    const qid = game.qid, q = game.q(), lim = game.limitMs(), skill = game.set.age === "kids" ? 0.7 : 0.6;
    BOTS.forEach((n, i) => {
      const delay = 2000 + Math.random() * (lim - 5000);
      setTimeout(() => {
        if (game.qid !== qid || game.phase !== "question") return;
        const right = Math.random() < skill;
        const c = right ? q.a : [0, 1, 2, 3].filter(x => x !== q.a)[Math.floor(Math.random() * 3)];
        game.answer("bot" + i, qid, c, Date.now() - game.qStart);
      }, delay);
    });
  }

  function onGameChange(kind, id) {
    save();
    botsAnswer();
    if (kind === "player") { queueMe(id); renderLight(); return; }
    if (kind === "all") { Object.keys(game.players).forEach(queueMe); publishState(true); }
    else publishState(false);
    render();
  }

  // ---- Question sets: 3 for adults, 3 for kids. A set counts as played once its real game starts,
  // so after a problem the next game picks a set whose questions nobody has seen yet. ----
  const PLAYED_KEY = Net.SOLO ? "bt_played_test" : "bt_played", AGE_KEY = Net.SOLO ? "bt_age_test" : "bt_age";
  const playedMap = () => { try { return JSON.parse(localStorage.getItem(PLAYED_KEY) || "{}") || {}; } catch (e) { return {}; } };
  function markPlayed(k) { const m = playedMap(); if (!m[k]) { m[k] = Date.now(); try { localStorage.setItem(PLAYED_KEY, JSON.stringify(m)); } catch (e) {} } }
  const setsOf = (age) => Object.keys(QUESTION_SETS).filter(k => QUESTION_SETS[k].age === age);
  function nextSet(age) {
    const m = playedMap(), list = setsOf(age);
    return list.find(k => !m[k]) || list.slice().sort((a, b) => m[a] - m[b])[0];
  }
  function defaultSet() { let age = "adult"; try { age = localStorage.getItem(AGE_KEY) || "adult"; } catch (e) {} return nextSet(setsOf(age).length ? age : "adult"); }
  const setLabel = (s) => `${s.title} · সেট ${bn(s.set)}`;

  function makeGame(setKey) { return new TriviaGame({ set: QUESTION_SETS[setKey], setKey, onChange: onGameChange }); }

  function buildJoinUrl() {
    let base;
    if (conn.mode === "local" && conn.info && conn.info.ips.length && /^(localhost|127\.)/.test(location.hostname)) base = "http://" + conn.info.ips[0] + ":" + conn.info.port + "/";
    else base = location.href.replace(/[#?].*$/, "").replace(/host\.html$/, "");
    // A short link makes a smaller, coarser QR that phones read more easily from far away
    joinUrl = base + "?" + code;
    joinAddr = base.replace(/^https?:\/\//, "").replace(/\/$/, "");
  }

  function qrInto(el, cell) {
    // White border of 4 squares all round: scanners need it, especially on a projector
    try { const q = qrcode(0, "L"); q.addData(joinUrl); q.make(); el.innerHTML = q.createImgTag(cell || 10, (cell || 10) * 4); el.querySelector("img").alt = "QR কোড"; } catch (e) { el.textContent = ""; }
  }
  const enDigits = (s) => String(s);
  function joinHelp() {
    return `<div class="jaddr"><span class="lbl">QR না পড়লে ফোনের ব্রাউজারে লিখুন</span><b>${esc(joinAddr).replace("/", "/<wbr>")}</b></div>`;
  }
  // Huge QR over the whole screen, so people at the back of the hall can scan it
  let fsByQR = false;
  function bigQR(open) {
    let el = $("bigqr");
    if (!open) {
      if (el) el.remove();
      if (fsByQR && document.fullscreenElement) { try { document.exitFullscreen(); } catch (e) {} }
      fsByQR = false; return;
    }
    if (el) return;
    // Use the whole projector: switch the browser to full screen if it isn't already
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      try { const p = document.documentElement.requestFullscreen(); fsByQR = true; if (p && p.catch) p.catch(() => { fsByQR = false; }); } catch (e) { fsByQR = false; }
    }
    el = document.createElement("div"); el.id = "bigqr"; el.className = "bigqr";
    el.innerHTML = `<div class="bq-in"><div class="bq-qr" id="bqimg"></div>
      <div class="bq-side"><p class="bq-step"><b>১</b> ফোনের ক্যামেরা QR-এর দিকে ধরুন, লিংক এলে চাপুন।</p>
      <p class="bq-step"><b>২</b> না হলে ব্রাউজারে লিখুন:</p><p class="bq-addr">${esc(joinAddr).replace("/", "/<wbr>")}</p>
      <p class="bq-step"><b>৩</b> তারপর এই কোড দিন:</p><p class="bq-code">${bn(code)}</p><p class="bq-en">${enDigits(code)}</p>
      <p class="bq-count"><span id="bqcount">${bn(game.count())}</span> জন যুক্ত হয়েছেন</p><p class="bq-close">ফিরতে যেকোনো জায়গায় চাপুন</p></div></div>`;
    el.onclick = () => bigQR(false);
    document.body.appendChild(el);
    qrInto($("bqimg"), 16);
  }

  // ---------- screens ----------
  function lobby() {
    const played = playedMap();
    const row = (age, name) => {
      const keys = setsOf(age), allDone = keys.every(k => played[k]);
      return `<div class="setrow"><span class="setage">${name}</span>${keys.map(k => `<button data-set="${k}" class="${k === game.setKey ? "on" : ""} ${played[k] ? "done" : ""}" title="${played[k] ? "আগে খেলা হয়েছে" : "এখনও খেলা হয়নি"}">সেট ${bn(QUESTION_SETS[k].set)}${played[k] ? ' <small>✓ খেলা হয়েছে</small>' : ""}</button>`).join("")}${allDone ? '<small class="setnote">৩টা সেটই খেলা হয়েছে</small>' : ""}</div>`;
    };
    const anyPlayed = Object.keys(played).length > 0;
    const sets = row("adult", "বড়দের") + row("kids", "ছোটদের") +
      `<p class="setinfo">এখন: <b>${esc(setLabel(game.set))}</b> (${bn(game.set.questions.length)}টি প্রশ্ন)${played[game.setKey] ? ' <span class="warn">এই সেট আগে খেলা হয়েছে</span>' : ""}${anyPlayed ? ' <button class="linkbtn" id="clearplayed">খেলা সেটের চিহ্ন মুছুন</button>' : ""}</p>`;
    const hasDemo = (game.set.demo || []).length;
    $("main").innerHTML = `
      <div class="lobby">
        <div class="joinbox paper">
          <div class="lbl">ফোনের ক্যামেরায় QR স্ক্যান করুন</div>
          <div id="qr" class="qrbtn" title="বড় করে দেখান"></div>
          <button class="btn qrfull" id="qrbig">⛶ QR পুরো পর্দায় দেখান</button>
          <div class="jbtns"><button class="btn ghost small" id="copylink">লিংক কপি</button><button class="btn ghost small share-wa" id="sharewa">WhatsApp</button><button class="btn ghost small share-fb" id="sharefb">Facebook</button>${navigator.share ? '<button class="btn ghost small" id="sharenative">শেয়ার</button>' : ""}</div>
          ${joinHelp()}
          <div class="lbl">তারপর গেম কোড দিন</div>
          <div class="code">${bn(code)}</div>
          <div class="code-en">${enDigits(code)}</div>
        </div>
        <div class="people">
          <div class="sets">${sets}</div>
          <h2 style="margin-top:22px"><span id="pcount"></span> জন যুক্ত হয়েছেন</h2>
          <div class="chips" id="chips"></div>
          ${game.demoDone ? '<p class="ref" style="margin:18px 0 0">অনুশীলন শেষ! সবার নম্বর আবার শূন্য থেকে শুরু হবে। এবার আসল খেলা।</p>' : ""}
          <div class="actions">
            ${game.demoDone ? "" : `<button class="btn" id="howto">কীভাবে খেলবেন</button>`}
            ${hasDemo ? `<button class="btn ${game.demoDone ? "" : "ghost"}" id="practice">অনুশীলন (${bn(hasDemo)}টি প্রশ্ন)</button>` : ""}
            <button class="btn ${!game.demoDone ? "ghost" : ""}" id="start">আসল খেলা শুরু করুন</button>
          </div>
          <p class="msg" id="lmsg" style="text-align:left;margin-top:16px">প্রতিটি প্রশ্নে ${bn(game.set.seconds)} সেকেন্ড। যত তাড়াতাড়ি সঠিক উত্তর, তত বেশি নম্বর। অনুশীলনের নম্বর গোনা হবে না।</p>
        </div>
      </div>`;
    qrInto($("qr"));
    $("qr").onclick = $("qrbig").onclick = () => bigQR(true);
    const invite = "চার্চের বাইবেল কুইজে যোগ দিন! লিংকে চাপুন, নিজের নাম লিখে \"যোগ দিন\" চাপুন:";
    const openShare = (url) => { const w = window.open(url, "_blank", "noopener"); if (!w) location.href = url; };
    $("sharewa").onclick = () => openShare("https://wa.me/?text=" + encodeURIComponent(invite + "\n" + joinUrl));
    $("sharefb").onclick = () => openShare("https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(joinUrl));
    if ($("sharenative")) $("sharenative").onclick = () => { navigator.share({ title: "বাইবেল কুইজ", text: invite, url: joinUrl }).catch(() => {}); };
    $("copylink").onclick = async () => {
      const b = $("copylink");
      try { await navigator.clipboard.writeText(joinUrl); b.textContent = "কপি হয়েছে"; }
      catch (e) { try { prompt("এই লিংকটা কপি করুন:", joinUrl); } catch (x) {} }
      setTimeout(() => { if ($("copylink")) $("copylink").textContent = "লিংক কপি"; }, 2500);
    };
    if (typeof preloadPictures === "function") preloadPictures([].concat(game.set.demo || [], game.set.questions));
    $("main").querySelectorAll("[data-set]").forEach(b => b.onclick = () => {
      const k = b.dataset.set; try { localStorage.setItem(AGE_KEY, QUESTION_SETS[k].age); } catch (e) {}
      game.setQuestions(QUESTION_SETS[k], k); lastKey = ""; render();
    });
    if ($("clearplayed")) $("clearplayed").onclick = () => {
      if (!confirm("সব সেটের 'খেলা হয়েছে' চিহ্ন মুছে দেবেন?")) return;
      try { localStorage.removeItem(PLAYED_KEY); } catch (e) {} lastKey = ""; render();
    };
    $("start").onclick = () => { if (game.count()) game.start(false); };
    if ($("practice")) $("practice").onclick = () => { if (game.count()) game.start(true); };
    if ($("howto")) $("howto").onclick = () => { introStep = 0; lastIntro = -1; render(); };
    lobbyPeople();
  }
  // ---------- How to play: a few big, simple slides before the practice round ----------
  let introStep = -1, lastIntro = -1;
  const KIND_HELP = [
    ["pic", "ছবিটা উত্তর নয়, শুধু ইঙ্গিত। ছবি দেখে ঘটনাটা মনে করুন।"],
    ["blur", "ছবি ঝাপসা থেকে ধীরে ধীরে পরিষ্কার হয়। আগে চিনলে বেশি নম্বর।"],
    ["zoom", "ছবি খুব কাছ থেকে শুরু হয়ে ধীরে ধীরে পুরোটা দেখায়।"],
    ["who", "বাইবেলের একটা কথা দেওয়া থাকে। কে বলেছিলেন বাছুন।"],
    ["num", "উত্তরগুলো সংখ্যা। কাছাকাছি সংখ্যা থেকে ঠিকটা বাছুন।"],
    ["odd", "চারটার তিনটা ঠিক, একটা ভুল। ভুলটাই চাপুন।"],
    ["first", "কয়েকটা ঘটনা থেকে কোনটা আগে বা পরে ঘটেছিল বাছুন।"]
  ];
  function introSlides() {
    const sec = bn(game.set.seconds || 20), demo = bn((game.set.demo || []).length);
    return [
      ["১. যোগ দিন", `<div class="isteps"><div class="paper istep"><b>১</b><span>ফোনের ক্যামেরায় QR কোড স্ক্যান করুন। না হলে ব্রাউজারে ${esc(joinAddr)} লিখে ৬ অঙ্কের গেম কোডটা দিন।</span></div><div class="paper istep"><b>২</b><span>নিজের নাম লিখে "যোগ দিন" চাপুন।</span></div><div class="paper istep"><b>৩</b><span>বড় পর্দায় আপনার নাম উঠলেই আপনি খেলায় আছেন। এখন পর্যন্ত <span id="icount">${bn(game.count())}</span> জন।</span></div></div>`],
      ["২. কীভাবে উত্তর দেবেন", `<p class="ilead">প্রশ্ন আর ছবি বড় পর্দায় আসবে। ফোনে একই রং আর আকারের ৪টা বোতাম আসবে। ঠিক উত্তরের বোতামটা চাপুন।</p><div class="idemo">${[0, 1, 2, 3].map(i => `<div class="opt o${i}">${shape(i)}<span>${["লাল ত্রিভুজ", "নীল হীরা", "হলুদ গোল", "সবুজ চৌকো"][i]}</span></div>`).join("")}</div><p class="ilead">প্রতিটা প্রশ্নে ${sec} সেকেন্ড। একবার চাপলে আর বদলানো যায় না।</p>`],
      ["৩. নম্বর কীভাবে পাবেন", `<div class="isteps"><div class="paper istep"><b>✓</b><span>ঠিক উত্তরে ৫০০ থেকে ১০০০ নম্বর। যত তাড়াতাড়ি, তত বেশি।</span></div><div class="paper istep"><b>✗</b><span>ভুল উত্তর বা সময় শেষ হলে ০ নম্বর। কোনো নম্বর কাটা যায় না।</span></div><div class="paper istep"><b>২×</b><span>"দ্বিগুণ নম্বর" লেখা প্রশ্নে নম্বর দ্বিগুণ।</span></div><div class="paper istep"><b>=</b><span>নম্বর সমান হলে যিনি মোট কম সময়ে ঠিক উত্তর দিয়েছেন, তিনি এগিয়ে।</span></div></div>`],
      ["৪. ৭ রকম প্রশ্ন", `<div class="kinds">${KIND_HELP.map(([k, t]) => `<div class="paper kcard">${UI.kindBadge(k)}<span>${esc(t)}</span></div>`).join("")}</div>`],
      ["৫. শেষে ফলাফল", `<div class="isteps"><div class="paper istep"><b>½</b><span>খেলার অর্ধেকে বড় পর্দায় সেরা ৫ জনকে দেখানো হবে।</span></div><div class="paper istep"><b>🏆</b><span>শেষে একে একে তৃতীয়, দ্বিতীয়, প্রথম স্থান ঘোষণা, তারপর সবার তালিকা।</span></div><div class="paper istep"><b>▶</b><span>এখন ${demo}টা অনুশীলন প্রশ্ন, প্রতিটা এক রকম। অনুশীলনের নম্বর গোনা হবে না।</span></div></div>`]
    ];
  }
  function intro() {
    const sl = introSlides(); introStep = Math.min(introStep, sl.length - 1); lastIntro = introStep;
    const last = introStep === sl.length - 1;
    $("main").innerHTML = `<div class="intro">
      <div class="idots">${sl.map((_, i) => `<span class="${i === introStep ? "on" : ""}"></span>`).join("")}</div>
      <h2 class="ititle">${sl[introStep][0]}</h2>
      <div class="ibody">${sl[introStep][1]}</div>
      <div class="foot"><button class="btn ghost" id="iback">${introStep ? "পিছনে" : "লবিতে ফিরুন"}</button><span class="grow"></span>
        <button class="btn" id="inext">${last ? (game.count() ? "অনুশীলন শুরু করুন" : "লবিতে ফিরুন") : "পরের ধাপ"}</button></div></div>`;
    $("iback").onclick = () => { introStep = introStep ? introStep - 1 : -1; render(); };
    $("inext").onclick = introNext;
  }
  function introNext() {
    if (introStep < introSlides().length - 1) { introStep++; render(); return; }
    introStep = -1; lastKey = "";
    if (game.count() && (game.set.demo || []).length) game.start(true); else render();
  }

  function lobbyPeople() {
    const ids = Object.keys(game.players);
    $("pcount").textContent = bn(ids.length);
    if ($("bqcount")) $("bqcount").textContent = bn(ids.length);
    // Every joined name is shown. Only new chips are added, so just the newcomer pops in.
    const box = $("chips"), have = {};
    box.querySelectorAll("span[data-id]").forEach(el => { if (game.players[el.dataset.id]) have[el.dataset.id] = 1; else el.remove(); });
    ids.forEach(id => { if (!have[id]) { const el = document.createElement("span"); el.dataset.id = id; el.textContent = game.players[id].name; box.appendChild(el); } });
    if ($("lmsg")) $("lmsg").style.display = ids.length > 20 ? "none" : ""; // the rules line gives its room to the names in a full hall
    box.classList.toggle("dense", ids.length > 40);
    fitChips();
    ["start", "practice"].forEach(b => { const el = $(b); if (el) { el.disabled = !ids.length; el.style.opacity = ids.length ? "" : .5; } });
  }
  // On a wide projector screen, shrink the name chips until the whole lobby fits without scrolling.
  function fitChips() {
    const box = $("chips"); if (!box) return;
    box.style.removeProperty("--cf");
    const lobbyEl = box.closest(".lobby");
    if (!lobbyEl || getComputedStyle(lobbyEl).gridTemplateColumns.split(" ").length < 2) return; // stacked layout on phones scrolls normally
    const col = box.closest(".people") || box;
    const over = () => col.getBoundingClientRect().bottom + window.scrollY > window.innerHeight - 4;
    let f = parseFloat(getComputedStyle(box.querySelector("span") || box).fontSize) || 20;
    while (over() && f > 12) { f -= 1; box.style.setProperty("--cf", f + "px"); }
  }
  addEventListener("resize", () => { if (game.phase === "lobby" && $("chips")) fitChips(); });

  function questionScreen() {
    const q = game.q(), rev = game.phase === "reveal";
    const total = game.count();
    const max = Math.max(1, ...game.counts);
    const pic = q.img && typeof PICTURES !== "undefined" && PICTURES[q.img];
    const lastDemo = game.demo && game.qi >= game.n() - 1;
    $("main").innerHTML = `
      <div class="qhead">
        <p class="qtext">${esc(q.t)}</p>
        <span class="badges">${UI.kindBadge(q.k)}${game.demo ? '<span class="badge">অনুশীলন</span>' : ""}${q.dbl ? '<span class="badge">দ্বিগুণ নম্বর</span>' : ""}</span>
        ${rev ? "" : '<div class="timer" id="timer" style="--p:100"><b id="tnum"></b></div>'}
      </div>
      ${game.demo && q.tip ? `<p class="tip"><b>${esc(UI.KINDS[q.k] || "")}:</b> ${esc(q.tip)}</p>` : ""}
      <div class="qbody ${pic ? "" : "nopic"}">${pic ? `<div class="qpic">${UI.fxPic(pic, q.k, q.fo, game.set.seconds || 20, Date.now() - game.qStart, !rev)}</div>` : ""}
      <div class="opts">${q.o.map((o, i) => `
        <div class="opt o${i} ${rev ? (i === q.a ? "right" : "dim") : ""}">${shape(i)}<span>${esc(o)}</span>
          ${rev ? `<span class="n">${bn(game.counts[i])} জন</span><span class="bar" style="width:${game.counts[i] / max * 100}%"></span>` : ""}
        </div>`).join("")}</div></div>
      ${rev && q.x ? `<p class="why"><b>সূত্র:</b> ${esc(q.x)}</p>` : ""}
      <div class="foot">
        ${rev ? `<span class="ref">${esc(q.ref || "")}</span>` : `<span>উত্তর দিয়েছেন: <b id="acount">${bn(game.answeredCount())}</b> / ${bn(total)}</span>`}
        <span class="grow"></span>
        <button class="btn" id="next">${rev ? (lastDemo ? "অনুশীলন শেষ, আসল খেলায় যান" : game.qi >= game.n() - 1 ? "ফলাফল দেখুন" : "পরের প্রশ্ন") : "উত্তর দেখান"}</button>
      </div>`;
    $("next").onclick = () => game.next();
    if (!rev) startTick();
  }

  function startTick() {
    clearInterval(tick);
    const lim = game.limitMs();
    const upd = () => {
      if (game.phase !== "question") return clearInterval(tick);
      const left = Math.max(0, lim - (Date.now() - game.qStart));
      const t = $("tnum"); if (!t) return;
      t.textContent = bn(Math.ceil(left / 1000));
      $("timer").style.setProperty("--p", (left / lim * 100).toFixed(1));
    };
    upd(); tick = setInterval(upd, 200);
  }

  function rows(ids, from) {
    return ids.map((id, i) => { const p = game.players[id]; return `<div class="row"><span class="r">${bn(from + i)}</span><span class="nm">${esc(p.name)}</span><span class="sc">${bn(p.score)}</span></div>`; }).join("");
  }

  function boardScreen() {
    $("main").innerHTML = `<div class="board"><h2>অর্ধেক পথ শেষ! এখন সেরা ৫ জন</h2>${rows(game.ranking().slice(0, 5), 1)}
      <div class="foot" style="margin-top:12px"><span class="grow"></span><button class="btn" id="next">পরের প্রশ্ন</button></div></div>`;
    $("next").onclick = () => game.next();
  }

  // ---------- Results: one place at a time, confetti each time, then everyone ----------
  const PLACE_WORD = { 1: "প্রথম", 2: "দ্বিতীয়", 3: "তৃতীয়" };
  let drum = false, lastFin = -1, scrollTimer = null;

  function finalScreen() {
    lastFin = -1; drum = false; stopScroll();
    const r = game.ranking(), P = (k) => { const id = r[k - 1]; if (!id) return `<div class="pod p${k} empty"></div>`; const p = game.players[id];
      return `<div class="pod p${k}" id="pod${k}"><div class="who"><div class="q">?</div><div class="nm">${esc(p.name)}</div><div class="sc">${bn(p.score)} নম্বর</div></div><div class="blk">${bn(k)}</div></div>`; };
    $("main").innerHTML = `<h2 class="final-title" id="ftitle">ফলাফল ঘোষণা</h2>
      <div class="podium" id="podium">${P(2)}${P(1)}${P(3)}</div>
      <p class="announce" id="announce" aria-live="polite"></p>
      <div class="allwrap hide" id="allwrap"><h3>সবার ফলাফল</h3><div class="all" id="all"></div></div>
      <div class="foot"><span class="grow"></span><button class="btn" id="fnext"></button><button class="btn ghost hide" id="again">আবার খেলুন (একই খেলোয়াড়)</button></div>`;
    $("fnext").onclick = finalStep;
    $("again").onclick = () => game.restart();
    finalUpdate();
  }

  // Presenter presses the button (or Space): a short drumroll, then the name appears.
  function finalStep() {
    if (drum || !game || game.phase !== "final" || game.fin >= 4) return;
    const place = game.nextPlace();
    if (!place) { game.revealNext(); return; }
    drum = true;
    const el = $("pod" + place);
    if (el) el.classList.add("drum");
    $("announce").innerHTML = `${PLACE_WORD[place]} স্থান অধিকার করেছেন<span class="dots"><i>.</i><i>.</i><i>.</i></span>`;
    $("fnext").disabled = true;
    setTimeout(() => { drum = false; if (el) el.classList.remove("drum"); if (game.phase === "final") game.revealNext(); }, place === 1 ? 2600 : 1800);
  }

  function celebrate(k) {
    const el = $("pod" + k); if (!el || !window.Confetti) return;
    const b = el.getBoundingClientRect(), x = (b.left + b.width / 2) / innerWidth, y = (b.top + b.height * 0.35) / innerHeight;
    if (k === 1) { Confetti.burst({ x, y, count: 260, power: 1.4, spread: 2 }); setTimeout(() => Confetti.rain({ count: 180 }), 450); }
    else Confetti.burst({ x, y, count: 150, power: 1.05 });
  }

  function finalUpdate() {
    if (!$("podium") || game.fin === lastFin) return;
    const fresh = lastFin < 0; lastFin = game.fin;
    const r = game.ranking();
    let newest = 0;
    [1, 2, 3].forEach((k) => {
      const el = $("pod" + k); if (!el || !game.placeShown(k) || el.classList.contains("on")) return;
      el.classList.add("on"); newest = k;
      if (!fresh && game.fin <= 3) celebrate(k); // a reload mid-reveal shows names without confetti
    });
    const next = game.nextPlace(), btn = $("fnext");
    btn.disabled = false;
    if (game.fin === 0) $("announce").textContent = "কে কে জিতলেন? চলুন দেখি!";
    else if (game.fin <= 3 && newest) $("announce").innerHTML = `অভিনন্দন, <b>${esc(game.players[r[newest - 1]].name)}</b>!`;
    btn.textContent = next ? `${PLACE_WORD[next]} স্থান ঘোষণা করুন` : "সবার তালিকা দেখুন";
    if (game.fin >= 4) {
      $("ftitle").textContent = "বিজয়ীদের অভিনন্দন!";
      $("announce").classList.add("hide");
      $("podium").classList.add("small");
      btn.classList.add("hide"); $("again").classList.remove("hide");
      $("allwrap").classList.remove("hide");
      $("all").innerHTML = r.map((id, i) => `<div class="arow${i < 3 ? " top" : ""}" style="animation-delay:${Math.min(i, 40) * 35}ms"><b>${bn(i + 1)}</b><span>${esc(game.players[id].name)}</span><em>${bn(game.players[id].score)}</em></div>`).join("");
      startScroll();
    }
  }

  // A long list scrolls by itself on the projector, pausing at each end.
  function startScroll() {
    stopScroll();
    let wait = 90, dir = 1;
    scrollTimer = setInterval(() => {
      const el = $("all"); if (!el) return stopScroll();
      if (el.scrollHeight - el.clientHeight < 4) return;
      if (wait > 0) { wait--; return; }
      if (dir > 0) { el.scrollTop += 1; if (el.scrollTop + el.clientHeight >= el.scrollHeight - 1) { dir = -1; wait = 90; } }
      else { el.scrollTop = 0; dir = 1; wait = 90; }
    }, 33);
  }
  function stopScroll() { if (scrollTimer) clearInterval(scrollTimer); scrollTimer = null; }

  function setMeta() {
    if (!game.demo && game.phase !== "lobby" && game.qi >= 0) markPlayed(game.setKey);
    $("title").textContent = setLabel(game.set);
    $("meta").textContent = game.qi >= 0 && game.phase !== "lobby" && game.phase !== "final"
      ? (game.demo ? "অনুশীলন " : "প্রশ্ন ") + `${bn(game.qi + 1)} / ${bn(game.n())}` : `কোড ${bn(code)}`;
  }
  // Cheap update for answers and joins, no full redraw
  function renderLight() {
    if (game.phase === "question") { const a = $("acount"); if (a) a.textContent = bn(game.answeredCount()); }
    if (game.phase === "final") finalUpdate();
  }
  function render() {
    setMeta();
    if (game.phase === "lobby" && introStep >= 0) { if (introStep !== lastIntro) intro(); else { const c = $("icount"); if (c) c.textContent = bn(game.count()); } return; }
    if (lastIntro >= 0 || introStep >= 0) { introStep = -1; lastIntro = -1; lastKey = ""; }
    const key = game.phase + ":" + game.qi + ":" + game.demo + ":" + game.demoDone;
    if (game.phase === "lobby" && key === lastKey && $("chips") && game.setKey === lastSet) { lobbyPeople(); return; }
    if (key === lastKey && game.setKey === lastSet) { renderLight(); return; }
    lastKey = key; lastSet = game.setKey;
    if (game.phase !== "final") stopScroll();
    if (game.phase !== "lobby") bigQR(false);
    if (game.phase === "lobby") lobby();
    else if (game.phase === "question" || game.phase === "reveal") questionScreen();
    else if (game.phase === "board") boardScreen();
    else if (game.phase === "final") finalScreen();
  }

  function onMsg(sub, m) {
    if (!m || typeof m !== "object") return;
    if (sub === "j") game.join(String(m.id || ""), m.name);
    else if (sub === "a") game.answer(String(m.id || ""), m.q, m.c, m.ms);
  }

  document.addEventListener("keydown", (e) => {
    if (!game || e.target.tagName === "INPUT") return;
    if ($("bigqr")) { bigQR(false); e.preventDefault(); return; }
    if (e.key === " " || e.key === "Enter" || e.key === "ArrowRight") {
      if (game.phase === "lobby" && introStep >= 0) introNext();
      else if (game.phase === "lobby") { if (game.count()) game.start(!game.demoDone && (game.set.demo || []).length > 0); }
      else if (game.phase === "final") finalStep();
      else game.next();
      e.preventDefault();
    }
  });
  $("fs").onclick = () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch (e) {} };
  $("reset").onclick = () => {
    if (!resetArmed) { resetArmed = true; $("reset").textContent = "নিশ্চিত? আবার চাপুন"; setTimeout(() => { resetArmed = false; $("reset").textContent = "নতুন খেলা"; }, 3000); return; }
    try { conn && conn.pub("s", null, true); localStorage.removeItem(KEY); } catch (e) {}
    setTimeout(() => location.reload(), 300);
  };

  async function boot() {
    const saved = loadSaved();
    try {
      if (saved) { conn = await Net.open(saved.code, status, ["j", "a"]); code = saved.code; if (conn.mode === "local") conn.info = await Net.checkLocal(); }
      else { conn = await Net.hostOpen(status, ["j", "a"]); code = conn.code; }
    } catch (e) {
      $("boot").textContent = "ইন্টারনেটের সাথে সংযোগ হচ্ছে না। নেট চেক করে পেজটি আবার খুলুন।";
      $("status").textContent = "সংযোগ নেই"; $("status").className = "status bad"; return;
    }
    status("online");
    buildJoinUrl();
    game = makeGame(saved && QUESTION_SETS[saved.g.setKey] ? saved.g.setKey : defaultSet());
    if (saved) game.load(saved.g);
    conn.on(onMsg);
    render(); publishState(true);
    if (Net.SOLO) { addBots(); try { parent.postMessage({ bt: "code", code }, location.origin); } catch (e) {} }
    setInterval(() => conn.pub("s", game.publicState(), true), 5000); // heartbeat for phones that missed an update
  }
  boot();
}
