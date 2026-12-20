{
  const { bn, esc, shape, $ } = UI;
  const KEY = "bt_host_v1";
  let conn = null, game = null, code = "", joinUrl = "", lastPhase = "", lastQi = -2, pubTimer = null, tick = null;

  const status = (s) => { const el = $("status"); el.textContent = s === "online" ? "সংযুক্ত" : "আবার সংযোগ হচ্ছে…"; el.className = "status" + (s === "online" ? "" : " bad"); };

  function save() { try { localStorage.setItem(KEY, JSON.stringify({ code, t: Date.now(), g: game.save() })); } catch (e) {} }
  function loadSaved() { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && Date.now() - d.t < 6 * 3600e3) return d; } catch (e) {} return null; }

  function publish() {
    if (pubTimer) return;
    pubTimer = setTimeout(() => { pubTimer = null; conn.pub("s", game.publicState(), true); }, 200);
  }

  function makeGame(setKey) {
    return new TriviaGame({ set: QUESTION_SETS[setKey], setKey, onChange: () => { save(); publish(); render(); } });
  }

  function buildJoinUrl() {
    let base;
    if (conn.mode === "local" && conn.info && conn.info.ips.length && /^(localhost|127\.)/.test(location.hostname)) base = "http://" + conn.info.ips[0] + ":" + conn.info.port + "/";
    else base = location.href.replace(/[#?].*$/, "").replace(/host\.html$/, "");
    joinUrl = base + "?c=" + code;
  }

  function qrInto(el) {
    try { const q = qrcode(0, "M"); q.addData(joinUrl); q.make(); el.innerHTML = q.createImgTag(8, 8); el.querySelector("img").alt = "QR কোড"; } catch (e) { el.textContent = ""; }
  }

  // ---------- screens ----------
  function lobby() {
    const sets = Object.keys(QUESTION_SETS).map(k => `<button data-set="${k}" class="${k === game.setKey ? "on" : ""}">${esc(QUESTION_SETS[k].title)} (${bn(QUESTION_SETS[k].questions.length)}টি প্রশ্ন)</button>`).join("");
    $("main").innerHTML = `
      <div class="lobby">
        <div class="joinbox">
          <div class="lbl">ফোনে QR স্ক্যান করুন বা কোড দিন</div>
          <div id="qr"></div>
          <div class="lbl">গেম কোড</div>
          <div class="code">${bn(code)}</div>
          <div class="url">${esc(joinUrl)}</div>
        </div>
        <div class="people">
          <div class="sets">${sets}</div>
          <h2 style="margin-top:22px"><span id="pcount"></span> জন যুক্ত হয়েছেন</h2>
          <div class="chips" id="chips"></div>
          <div style="margin-top:26px;display:flex;gap:12px;flex-wrap:wrap">
            <button class="btn" id="start">খেলা শুরু করুন</button>
          </div>
          <p class="msg" style="text-align:left">প্রতিটি প্রশ্নে ${bn(game.set.seconds)} সেকেন্ড। যত তাড়াতাড়ি সঠিক উত্তর, তত বেশি নম্বর।</p>
        </div>
      </div>`;
    qrInto($("qr"));
    $("main").querySelectorAll("[data-set]").forEach(b => b.onclick = () => {
      const players = game.players; game = makeGame(b.dataset.set); game.players = players; game.changed();
    });
    $("start").onclick = () => { if (Object.keys(game.players).length) game.start(); };
    lobbyPeople();
  }
  function lobbyPeople() {
    const ids = Object.keys(game.players);
    $("pcount").textContent = bn(ids.length);
    $("chips").innerHTML = ids.map(id => `<span>${esc(game.players[id].name)}</span>`).join("");
    $("start").disabled = !ids.length; $("start").style.opacity = ids.length ? 1 : .5;
  }

  function questionScreen() {
    const q = game.set.questions[game.qi], rev = game.phase === "reveal";
    const total = Object.keys(game.players).length;
    const max = Math.max(1, ...game.counts);
    $("main").innerHTML = `
      <div class="qhead">
        <p class="qtext">${esc(q.t)}</p>
        ${q.dbl ? '<span class="badge">দ্বিগুণ নম্বর</span>' : ""}
        ${rev ? "" : '<div class="timer" id="timer" style="--p:100"><b id="tnum"></b></div>'}
      </div>
      <div class="opts">${q.o.map((o, i) => `
        <div class="opt o${i} ${rev ? (i === q.a ? "right" : "dim") : ""}">${shape(i)}<span>${esc(o)}</span>
          ${rev ? `<span class="n">${bn(game.counts[i])} জন</span><span class="bar" style="width:${game.counts[i] / max * 100}%"></span>` : ""}
        </div>`).join("")}</div>
      <div class="foot">
        ${rev ? `<span class="ref">${esc(q.ref || "")}</span>` : `<span>উত্তর দিয়েছেন: <b id="acount">${bn(game.answeredCount())}</b> / ${bn(total)}</span>`}
        <span class="grow"></span>
        <button class="btn" id="next">${rev ? (game.qi >= game.n() - 1 ? "ফলাফল দেখুন" : "পরের প্রশ্ন") : "উত্তর দেখান"}</button>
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

  function finalScreen() {
    const r = game.ranking(), P = (k) => { const id = r[k - 1]; if (!id) return `<div class="pod p${k}"></div>`; const p = game.players[id];
      return `<div class="pod p${k}" id="pod${k}"><div class="nm">${esc(p.name)}</div><div class="sc">${bn(p.score)} নম্বর</div><div class="blk">${bn(k)}</div></div>`; };
    $("main").innerHTML = `<h2 style="text-align:center;font-size:44px;margin:0">বিজয়ী</h2>
      <div class="podium">${P(2)}${P(1)}${P(3)}</div>
      <div class="rest">${r.slice(3, 10).map((id, i) => `<span>${bn(i + 4)}. ${esc(game.players[id].name)} (${bn(game.players[id].score)})</span>`).join("")}</div>
      <div class="foot"><span class="grow"></span><button class="btn ghost" id="again">আবার খেলুন (একই খেলোয়াড়)</button></div>`;
    [3, 2, 1].forEach((k, i) => setTimeout(() => { const el = $("pod" + k); if (el) el.classList.add("show"); }, 600 + i * 1400));
    $("again").onclick = () => { if (confirmBox()) { const players = game.players; for (const id in players) Object.assign(players[id], { score: 0, totalMs: 0, ansQ: "", lastPts: 0, lastOk: -1 }); const k = game.setKey; game = makeGame(k); game.players = players; game.changed(); } };
  }
  function confirmBox() { return true; }

  function render() {
    $("title").textContent = game.set.title;
    $("meta").textContent = game.qi >= 0 && game.phase !== "lobby" && game.phase !== "final" ? `প্রশ্ন ${bn(game.qi + 1)} / ${bn(game.n())}` : `কোড ${bn(code)}`;
    const key = game.phase + ":" + game.qi;
    if (game.phase === "lobby" && lastPhase === "lobby" && $("chips") && game.setKey === lastSet) { lobbyPeople(); return; }
    if (game.phase === "question" && key === lastKey) { const a = $("acount"); if (a) a.textContent = bn(game.answeredCount()); return; }
    if (key === lastKey && game.phase !== "lobby") return;
    lastKey = key; lastPhase = game.phase; lastSet = game.setKey;
    if (game.phase === "lobby") lobby();
    else if (game.phase === "question" || game.phase === "reveal") questionScreen();
    else if (game.phase === "board") boardScreen();
    else if (game.phase === "final") finalScreen();
  }
  let lastKey = "", lastSet = "";

  function onMsg(sub, m) {
    if (!m || typeof m !== "object") return;
    if (sub === "j") game.join(String(m.id || ""), m.name);
    else if (sub === "a") game.answer(String(m.id || ""), m.q, m.c, m.ms);
  }

  document.addEventListener("keydown", (e) => {
    if (!game || e.target.tagName === "INPUT") return;
    if (e.key === " " || e.key === "Enter" || e.key === "ArrowRight") {
      if (game.phase === "lobby") { if (Object.keys(game.players).length) game.start(); }
      else if (game.phase !== "final") game.next();
      e.preventDefault();
    }
  });
  $("fs").onclick = () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch (e) {} };
  $("reset").onclick = () => {
    if (!resetArmed) { resetArmed = true; $("reset").textContent = "নিশ্চিত? আবার চাপুন"; setTimeout(() => { resetArmed = false; $("reset").textContent = "নতুন খেলা"; }, 3000); return; }
    try { conn && conn.pub("s", null, true); localStorage.removeItem(KEY); } catch (e) {}
    setTimeout(() => location.reload(), 300);
  };
  let resetArmed = false;

  async function boot() {
    const saved = loadSaved();
    try {
      if (saved) { conn = await Net.open(saved.code, status); code = saved.code; if (conn.mode === "local") conn.info = await Net.checkLocal(); }
      else { conn = await Net.hostOpen(status); code = conn.code; }
    } catch (e) {
      $("boot").textContent = "ইন্টারনেটের সাথে সংযোগ হচ্ছে না। নেট চেক করে পেজটি আবার খুলুন।";
      $("status").textContent = "সংযোগ নেই"; $("status").className = "status bad"; return;
    }
    status("online");
    buildJoinUrl();
    game = makeGame(saved ? saved.g.setKey : "adult");
    if (saved) game.load(saved.g);
    conn.on(onMsg);
    render(); publish();
    setInterval(() => conn.pub("s", game.publicState(), true), 5000); // heartbeat for phones that missed an update
  }
  boot();
}
