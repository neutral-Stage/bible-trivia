{
  const { bn, esc, shape, TROPHY, $ } = UI;
  const toEn = (s) => String(s).replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d)).replace(/\D/g, "");
  let conn = null, me = null, code = "", st = null, shownQid = "", shownAt = 0, picked = -1, joinTimer = null, ansTimer = null, lastView = "";

  const status = (s) => { const el = $("status"); el.classList.remove("hide"); el.textContent = s === "online" ? "সংযুক্ত" : "আবার সংযোগ হচ্ছে…"; el.className = "status" + (s === "online" ? "" : " bad"); };

  const params = new URLSearchParams(location.search);
  if (params.get("c")) $("code").value = bn(toEn(params.get("c")));
  try { const last = JSON.parse(localStorage.getItem("bt_name") || "null"); if (last) $("name").value = last; } catch (e) {}

  $("joinForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const c = toEn($("code").value), name = $("name").value.replace(/\s+/g, " ").trim();
    if (c.length !== 6) return ($("err").textContent = "৬ অঙ্কের কোড দিন");
    if (!name) return ($("err").textContent = "আপনার নাম লিখুন");
    $("err").textContent = ""; $("joinBtn").disabled = true; $("joinBtn").textContent = "যুক্ত হচ্ছে…";
    try { localStorage.setItem("bt_name", JSON.stringify(name)); } catch (x) {}
    await join(c, name);
  });

  async function join(c, name) {
    code = c;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem("bt_p_" + c) || "null"); } catch (x) {}
    me = saved && saved.id ? { id: saved.id, name } : { id: Net.uid(), name };
    try { localStorage.setItem("bt_p_" + c, JSON.stringify(me)); } catch (x) {}
    try {
      if (conn) conn.close();
      conn = await Net.open(c, status);
    } catch (e) {
      $("joinBtn").disabled = false; $("joinBtn").textContent = "যোগ দিন";
      $("err").textContent = "সংযোগ হচ্ছে না। ইন্টারনেট চালু আছে কিনা দেখে আবার চেষ্টা করুন।";
      return;
    }
    conn.on(onMsg);
    sendJoin();
    clearInterval(joinTimer);
    joinTimer = setInterval(() => { if (!st || !st.pl || !st.pl[me.id]) sendJoin(); }, 2000);
    $("joinForm").classList.add("hide");
    $("screen").classList.remove("hide");
    view(`<div class="center"><p class="msg">গেমের সাথে যুক্ত হচ্ছে…<br>বড় পর্দায় কোডটি ঠিক আছে কিনা মিলিয়ে নিন: ${bn(code)}</p></div>`, "connecting");
  }
  function sendJoin() { conn.pub("j", { id: me.id, name: me.name }); }

  function onMsg(sub, m) {
    if (sub !== "s" || !m || m.v !== 1) return;
    if (st && m.seq < st.seq && m.qid === st.qid && m.ph === st.ph) return; // stale
    st = m;
    render();
  }

  function view(html, key) { if (key && key === lastView) return; lastView = key || ""; $("screen").innerHTML = html; }

  function mine() { return st && st.pl ? st.pl[me.id] : null; } // [name, score, rank, answered, lastOk, lastPts]
  function total() { return st && st.pl ? Object.keys(st.pl).length : 0; }

  function statBox(p) {
    return `<div class="card stat"><div><b>${bn(p[1])}</b><span>মোট নম্বর</span></div><div><b>${bn(p[2])} / ${bn(total())}</b><span>আপনার স্থান</span></div></div>`;
  }

  function render() {
    const p = mine();
    if (!p) { if (st.ph !== "lobby") view(`<div class="center"><p class="msg">খেলা চলছে। আপনাকে যুক্ত করা হচ্ছে…</p></div>`, "late"); return; }
    if (st.ph === "lobby") {
      view(`<div class="center"><div><p class="big">আপনি যুক্ত হয়েছেন!</p><p class="msg">${esc(p[0])}</p>
        <p class="msg">বড় পর্দার দিকে তাকিয়ে থাকুন। খেলা শীঘ্রই শুরু হবে।</p><p class="msg">এখন পর্যন্ত ${bn(total())} জন</p></div></div>`, "lobby:" + total() + p[0]);
      return;
    }
    if (st.ph === "question") {
      if (shownQid !== st.qid) { shownQid = st.qid; shownAt = performance.now(); picked = -1; clearInterval(ansTimer); }
      const answered = picked >= 0 || p[3] === 1;
      view(`<div class="ptop"><span>প্রশ্ন ${bn(st.qi + 1)} / ${bn(st.n)}</span>${st.dbl ? '<span class="badge">দ্বিগুণ নম্বর</span>' : ""}</div>
        <div class="pq">${esc(st.q)}</div>
        <div class="pbtns ${answered ? "locked" : ""}" id="btns">${st.o.map((o, i) => `<button class="o${i} ${i === picked ? "pick" : ""}" data-i="${i}" ${answered ? "disabled" : ""}>${shape(i)}<span>${esc(o)}</span></button>`).join("")}</div>
        ${answered ? '<p class="msg">উত্তর পাঠানো হয়েছে। অপেক্ষা করুন…</p>' : ""}`, "q:" + st.qid + ":" + answered + ":" + picked);
      if (!answered) $("btns").querySelectorAll("button").forEach((b) => b.onclick = () => pick(+b.dataset.i));
      return;
    }
    clearInterval(ansTimer);
    if (st.ph === "reveal") {
      const ok = p[4], cls = ok === 1 ? "ok" : ok === 0 ? "bad" : "none";
      const head = ok === 1 ? "সঠিক!" : ok === 0 ? "ভুল উত্তর" : "সময় শেষ";
      view(`<div class="result ${cls}"><p class="big">${head}</p><p class="pts">${ok === 1 ? "+" + bn(p[5]) + " নম্বর" : "এবার কোনো নম্বর নেই"}</p></div>
        <div class="card"><p class="msg" style="margin:0">সঠিক উত্তর</p><p class="pq" style="margin:6px 0 0">${esc(st.o[st.a])}</p>${st.ref ? `<p class="msg" style="margin:4px 0 0">${esc(st.ref)}</p>` : ""}</div>
        ${statBox(p)}`, "r:" + st.qid + ":" + p[1]);
      return;
    }
    if (st.ph === "board") { view(`<p class="big">অর্ধেক পথ শেষ!</p>${statBox(p)}<p class="msg">বড় পর্দায় সেরা ৫ জনকে দেখুন।</p>`, "b:" + p[1]); return; }
    if (st.ph === "final") {
      const top3 = p[2] <= 3;
      view(`${top3 ? `<div class="trophy">${TROPHY}</div><p class="big">অভিনন্দন!<br>আপনি ${bn(p[2])} নম্বর স্থানে!</p>` : `<p class="big">খেলা শেষ!</p>`}
        ${statBox(p)}
        <div class="card"><p class="msg" style="margin:0 0 8px">বিজয়ী</p>${(st.top || []).slice(0, 3).map((id, i) => `<div class="row" style="font-size:20px;padding:8px 14px;margin-bottom:6px"><span class="r">${bn(i + 1)}</span><span class="nm">${esc(st.pl[id] ? st.pl[id][0] : "")}</span><span class="sc">${bn(st.pl[id] ? st.pl[id][1] : 0)}</span></div>`).join("")}</div>
        <p class="msg">অংশ নেওয়ার জন্য ধন্যবাদ। ঈশ্বর আপনাকে আশীর্বাদ করুন।</p>`, "f:" + p[1] + ":" + p[2]);
    }
  }

  function pick(i) {
    if (picked >= 0 || st.ph !== "question") return;
    picked = i;
    const ms = Math.round(performance.now() - shownAt), qid = st.qid;
    const send = () => conn.pub("a", { id: me.id, q: qid, c: i, ms });
    send();
    clearInterval(ansTimer);
    ansTimer = setInterval(() => { const p = mine(); if (!st || st.qid !== qid || st.ph !== "question" || (p && p[3] === 1)) clearInterval(ansTimer); else send(); }, 1500);
    if (navigator.vibrate) try { navigator.vibrate(30); } catch (e) {}
    render();
  }

  // Rejoin automatically after a refresh
  const pc = toEn(params.get("c") || "");
  if (pc.length === 6) { try { const s = JSON.parse(localStorage.getItem("bt_p_" + pc) || "null"); if (s && s.id && s.name) { $("name").value = s.name; join(pc, s.name); } } catch (e) {} }
}
