{
  const { bn, esc, shape, TROPHY, $ } = UI;
  const toEn = (s) => String(s).replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d)).replace(/\D/g, "");
  let conn = null, me = null, my = null, code = "", st = null, shownQid = "", shownAt = 0, picked = -1, joinTimer = null, ansTimer = null, lastView = "";
  // me = {id, name} (who I am); my = my own info from the host {n, sc, rk, aq, rq, ok, pts}

  const status = (s) => { const el = $("status"); el.classList.remove("hide"); el.textContent = s === "online" ? "সংযুক্ত" : "আবার সংযোগ হচ্ছে…"; el.className = "status" + (s === "online" ? "" : " bad"); };

  const params = new URLSearchParams(location.search);
  // The QR link is ".../?853086"; older links use "?c=853086"
  const linkCode = toEn(params.get("c") || (/^\?[0-9০-৯]{6}$/.test(location.search) ? location.search.slice(1) : ""));
  if (linkCode) $("code").value = bn(linkCode);
  // The name box always starts empty: children often play on a parent's phone.
  try { localStorage.removeItem("bt_name"); } catch (e) {}
  $("name").value = "";
  setTimeout(() => { try { if (!$("joinForm").classList.contains("hide")) { const t = linkCode.length !== 6 ? $("code") : !$("name").value ? $("name") : null; if (t) t.focus(); } } catch (e) {} }, 300);

  $("joinForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const c = toEn($("code").value), name = $("name").value.replace(/\s+/g, " ").trim();
    if (c.length !== 6) return ($("err").textContent = "৬ অঙ্কের কোড দিন");
    if (!name) return ($("err").textContent = "আপনার নাম লিখুন");
    $("err").textContent = ""; $("joinBtn").disabled = true; $("joinBtn").textContent = "যুক্ত হচ্ছে…";
    await join(c, name);
  });

  async function join(c, name) {
    code = c;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem("bt_p_" + c) || "null"); } catch (x) {}
    // Same name typed again on this phone = the same player (keeps the score after a lost tab). A new name = a new player.
    me = saved && saved.id && saved.name === name ? { id: saved.id, name } : { id: Net.uid(), name };
    try { localStorage.setItem("bt_p_" + c, JSON.stringify(me)); } catch (x) {}
    try { sessionStorage.setItem("bt_cur_" + c, JSON.stringify(me)); } catch (x) {}
    try {
      if (conn) conn.close();
      conn = await Net.open(c, status, ["s", "m/" + me.id]);
    } catch (e) {
      $("joinBtn").disabled = false; $("joinBtn").textContent = "যোগ দিন";
      $("err").textContent = "সংযোগ হচ্ছে না। ইন্টারনেট চালু আছে কিনা দেখে আবার চেষ্টা করুন।";
      return;
    }
    conn.on(onMsg);
    sendJoin();
    clearInterval(joinTimer);
    joinTimer = setInterval(() => { if (!my) sendJoin(); else clearInterval(joinTimer); }, 2500);
    $("joinForm").classList.add("hide");
    $("screen").classList.remove("hide");
    view(`<div class="center"><p class="msg">গেমের সাথে যুক্ত হচ্ছে…<br>বড় পর্দার কোডের সাথে মিলিয়ে নিন: ${bn(code)}</p></div>`, "connecting");
  }
  function sendJoin() { conn.pub("j", { id: me.id, name: me.name }); }

  function onMsg(sub, m) {
    if (!m || m.v !== 2) return;
    if (sub === "s") {
      if (st && m.seq < st.seq && m.qid === st.qid && m.ph === st.ph) return; // older copy
      st = m;
    } else if (sub === "m/" + me.id) {
      my = m;
    } else return;
    render();
  }

  let celebrated = "";
  function view(html, key) { if (key && key === lastView) return; lastView = key || ""; $("screen").innerHTML = html; }

  function statBox() {
    return `<div class="card stat"><div><b>${bn(my.sc)}</b><span>মোট নম্বর</span></div><div><b>${bn(my.rk)} / ${bn(st.np)}</b><span>আপনার স্থান</span></div></div>`;
  }

  function render() {
    if (!st) return;
    if (!my) { view(`<div class="center"><p class="msg">আপনাকে খেলায় যুক্ত করা হচ্ছে…</p></div>`, "joining"); return; }
    if (st.ph === "lobby") {
      view(`<div class="center"><div><p class="big">আপনি যুক্ত হয়েছেন!</p><p class="msg">${esc(my.n)}</p>
        ${st.dd ? '<p class="msg">অনুশীলন শেষ! এবার আসল খেলা শুরু হবে।</p>' : '<p class="msg">বড় পর্দার দিকে তাকিয়ে থাকুন। প্রথমে খেলার নিয়ম আর অনুশীলন, তারপর আসল খেলা।</p>'}
        <p class="msg">এখন পর্যন্ত ${bn(st.np)} জন</p>
        <button class="linkbtn" id="rename" type="button" style="margin-top:14px">এটা আমার নাম নয়? নতুন নামে ঢুকুন</button></div></div>`, "lobby:" + st.np + my.n + st.dd);
      const rn = $("rename");
      if (rn) rn.onclick = () => { try { sessionStorage.removeItem("bt_cur_" + code); } catch (e) {} try { if (conn) conn.close(); } catch (e) {} location.replace(location.pathname + "?" + code); };
      return;
    }
    if (st.ph === "question") {
      if (shownQid !== st.qid) { shownQid = st.qid; shownAt = performance.now(); picked = -1; clearInterval(ansTimer); }
      const answered = picked >= 0 || my.aq === st.qid;
      const pic = st.img && typeof PICTURES !== "undefined" && PICTURES[st.img];
      view(`<div class="ptop"><span>${st.demo ? "অনুশীলন" : "প্রশ্ন"} ${bn(st.qi + 1)} / ${bn(st.n)}</span><span class="badges">${UI.kindBadge(st.k)}${st.dbl ? '<span class="badge">দ্বিগুণ নম্বর</span>' : ""}</span></div>
        ${pic ? `<div class="ppic">${UI.fxPic(pic, st.k, st.fo, st.sec || 20, performance.now() - shownAt, !answered)}</div>` : ""}
        <div class="pq">${esc(st.q)}</div>${st.tip ? `<p class="ptip">${esc(st.tip)}</p>` : ""}
        <div class="pbtns ${answered ? "locked" : ""}" id="btns">${st.o.map((o, i) => `<button class="o${i} ${i === picked ? "pick" : ""}" data-i="${i}" ${answered ? "disabled" : ""}>${shape(i)}<span>${esc(o)}</span></button>`).join("")}</div>
        ${answered ? '<p class="msg">উত্তর পাঠানো হয়েছে। অপেক্ষা করুন…</p>' : ""}`, "q:" + st.qid + ":" + answered + ":" + picked);
      if (!answered) $("btns").querySelectorAll("button").forEach((b) => b.onclick = () => pick(+b.dataset.i));
      return;
    }
    clearInterval(ansTimer);
    if (st.ph === "reveal") {
      const mine = my.rq === st.qid;
      const ok = mine ? my.ok : -2, cls = ok === 1 ? "ok" : ok === 0 ? "bad" : "none";
      const head = ok === 1 ? "সঠিক!" : ok === 0 ? "ভুল উত্তর" : ok === -1 ? "সময় শেষ" : "ফলাফল আসছে…";
      const pts = ok === 1 ? "+" + bn(my.pts) + " নম্বর" + (st.demo ? " (অনুশীলন)" : "") : ok === -2 ? "" : "এবার কোনো নম্বর নেই";
      view(`<div class="result ${cls}"><p class="big">${head}</p><p class="pts">${pts}</p></div>
        <div class="card"><p class="msg" style="margin:0">সঠিক উত্তর</p><p class="pq" style="margin:6px 0 0">${esc(st.o[st.a])}</p>${st.ref ? `<p class="msg" style="margin:4px 0 0">${esc(st.ref)}</p>` : ""}${st.x ? `<p class="why" style="margin:8px 0 0"><b>সূত্র:</b> ${esc(st.x)}</p>` : ""}</div>
        ${st.demo ? '<p class="msg">এটা অনুশীলন, তাই নম্বর গোনা হবে না।</p>' : statBox()}`, "r:" + st.qid + ":" + ok + ":" + my.sc + ":" + my.rk);
      return;
    }
    if (st.ph === "board") { view(`<p class="big">অর্ধেক পথ শেষ!</p>${statBox()}<p class="msg">বড় পর্দায় সেরা ৫ জনকে দেখুন।</p>`, "b:" + my.sc + ":" + my.rk); return; }
    if (st.ph === "final") {
      const fs = st.fs || 0, top = st.top || [];
      const mine = my.rk >= 1 && my.rk <= 3 && !!top[my.rk - 1]; // my place has been announced on the big screen
      const won = top.map((t, i) => t ? `<div class="row" style="font-size:20px;padding:8px 14px;margin-bottom:6px"><span class="r">${bn(i + 1)}</span><span class="nm">${esc(t[0])}</span><span class="sc">${bn(t[1])}</span></div>` : "").join("");
      let html;
      if (mine) html = `<div class="trophy">${TROPHY}</div><p class="big">অভিনন্দন!<br>আপনি ${bn(my.rk)} নম্বর স্থানে!</p>${statBox()}`;
      else if (fs < 4) html = `<p class="big">ফলাফল ঘোষণা চলছে…</p><p class="msg">বড় পর্দার দিকে তাকান!</p>`;
      else html = `<p class="big">খেলা শেষ!</p>${statBox()}`;
      if (won) html += `<div class="card"><p class="msg" style="margin:0 0 8px">বিজয়ী</p>${won}</div>`;
      if (fs >= 4) html += `<p class="msg">অংশ নেওয়ার জন্য ধন্যবাদ। ঈশ্বর আপনাকে আশীর্বাদ করুন।</p>`;
      view(html, "f:" + fs + ":" + (mine ? 1 : 0) + ":" + my.sc + ":" + my.rk);
      if (mine && celebrated !== st.qid && window.Confetti) {
        celebrated = st.qid;
        Confetti.burst({ x: 0.5, y: 0.45, count: my.rk === 1 ? 220 : 140, power: 1.1, spread: 2 });
        if (navigator.vibrate) try { navigator.vibrate([60, 60, 120]); } catch (e) {}
      }
    }
  }

  function pick(i) {
    if (picked >= 0 || st.ph !== "question") return;
    picked = i;
    const ms = Math.round(performance.now() - shownAt), qid = st.qid;
    const send = () => conn.pub("a", { id: me.id, q: qid, c: i, ms });
    send();
    clearInterval(ansTimer);
    ansTimer = setInterval(() => { if (!st || st.qid !== qid || st.ph !== "question" || (my && my.aq === qid)) clearInterval(ansTimer); else send(); }, 2000);
    if (navigator.vibrate) try { navigator.vibrate(30); } catch (e) {}
    render();
  }

  // Rejoin automatically after a refresh of this same tab (sessionStorage). Opening the link anew starts with an empty name.
  const pc = linkCode;
  if (pc.length === 6 && params.get("n")) { $("name").value = params.get("n"); join(pc, params.get("n").slice(0, 20)); }
  else if (pc.length === 6) { try { const s = JSON.parse(sessionStorage.getItem("bt_cur_" + pc) || "null"); if (s && s.id && s.name) { $("name").value = s.name; join(pc, s.name); } } catch (e) {} }
}
