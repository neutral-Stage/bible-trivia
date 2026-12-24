/* Game engine: runs on the host screen only. Pure logic, also runs in Node for tests.
   onChange(kind, id): kind "state" = the shared screen changed, "player" = one player's own info
   changed (id given), "all" = shared screen and every player's own info changed. */
(function (root) {
  function Game(opts) {
    this.set = opts.set;               // {title, seconds, questions, demo}
    this.setKey = opts.setKey;
    this.now = opts.now || function () { return Date.now(); };
    this.onChange = opts.onChange || function () {};
    this.timer = opts.timer || { set: function (f, ms) { return setTimeout(f, ms); }, clear: function (h) { clearTimeout(h); } };
    this.phase = "lobby";
    this.demo = false;      // practice round
    this.demoDone = false;
    this.qi = -1;
    this.qid = "";
    this.qStart = 0;
    this.counts = [0, 0, 0, 0];
    this.players = {};
    this.boardShown = false;
    this.fin = 0;           // results reveal step: 0 nothing shown, 1-3 one place each (see REVEAL), 4 full list
    this.seq = 0;
    this._t = null;
  }
  var G = Game.prototype;
  var MAX_PLAYERS = 300;
  var REVEAL = [3, 2, 1]; // order the places are announced in
  Game.REVEAL = REVEAL;

  G.qs = function () { return this.demo ? (this.set.demo || []) : this.set.questions; };
  G.n = function () { return this.qs().length; };
  G.q = function () { return this.qi >= 0 ? this.qs()[this.qi] : null; };
  G.half = function () { return Math.ceil(this.n() / 2) - 1; };
  G.limitMs = function () { return (this.set.seconds || 20) * 1000; };
  G.changed = function (kind, id) { this.seq++; this.onChange(kind || "state", id); };
  G.count = function () { return Object.keys(this.players).length; };

  G.join = function (id, name) {
    if (!id || typeof id !== "string" || id.length > 40) return;
    name = String(name || "").replace(/\s+/g, " ").trim().slice(0, 20) || "খেলোয়াড়";
    var p = this.players[id];
    if (p) {
      if (p.name !== name && !this.nameTaken(name, id)) p.name = name;
      return this.changed("player", id); // re-send their info (they may have refreshed)
    }
    if (this.count() >= MAX_PLAYERS) return;
    var base = name, k = 2;
    while (this.nameTaken(name, id)) name = base + " " + k++;
    this.players[id] = { name: name, score: 0, totalMs: 0, joinAt: this.now(), ansQ: "", choice: -1, ms: 0, lastPts: 0, lastOk: -1, rank: 0 };
    this.rerank();
    this.changed("state");
    this.changed("player", id);
  };
  G.nameTaken = function (name, exceptId) {
    for (var id in this.players) if (id !== exceptId && this.players[id].name === name) return true;
    return false;
  };

  G.setQuestions = function (set, setKey) { if (this.phase !== "lobby") return; var sameAge = this.set && set && this.set.age && this.set.age === set.age; this.set = set; this.setKey = setKey; if (!sameAge) this.demoDone = false; this.changed("all"); };

  G.start = function (practice) {
    if (this.phase !== "lobby") return;
    this.demo = !!practice && !!(this.set.demo && this.set.demo.length);
    this.boardShown = false;
    if (!this.demo) this.resetScores();
    this.question(0);
  };

  G.resetScores = function () {
    for (var id in this.players) { var p = this.players[id]; p.score = 0; p.totalMs = 0; p.ansQ = ""; p.lastPts = 0; p.lastOk = -1; }
    this.rerank();
  };

  G.question = function (i) {
    var self = this;
    this.phase = "question";
    this.qi = i;
    this.qStart = this.now();
    this.qid = (this.demo ? "d" : "") + i + "-" + this.qStart.toString(36);
    this.counts = [0, 0, 0, 0];
    for (var id in this.players) { var p = this.players[id]; p.choice = -1; p.ms = 0; p.lastPts = 0; p.lastOk = -1; }
    this.timer.clear(this._t);
    this._t = this.timer.set(function () { self.reveal(); }, this.limitMs() + 1200);
    this.changed("state");
  };

  G.answer = function (id, qid, choice, ms) {
    var p = this.players[id];
    if (!p || this.phase !== "question" || qid !== this.qid) return false;
    if (p.ansQ === this.qid) { this.changed("player", id); return false; } // repeat: just ack again
    choice = choice | 0;
    if (choice < 0 || choice > 3) return false;
    var lim = this.limitMs();
    var hostMs = this.now() - this.qStart;
    if (hostMs > lim + 1500) return false;    // too late
    ms = Number(ms);
    if (!(ms >= 0)) ms = hostMs;
    ms = Math.min(ms, hostMs, lim);
    p.ansQ = this.qid; p.choice = choice; p.ms = ms;
    this.counts[choice]++;
    this.changed("player", id);
    if (this.answeredCount() >= this.count()) {
      var self = this;
      this.timer.clear(this._t);
      this._t = this.timer.set(function () { self.reveal(); }, 800);
    }
    return true;
  };

  G.answeredCount = function () {
    var c = 0; for (var id in this.players) if (this.players[id].ansQ === this.qid) c++;
    return c;
  };

  G.reveal = function () {
    if (this.phase !== "question") return;
    this.timer.clear(this._t);
    var q = this.q(), lim = this.limitMs();
    for (var id in this.players) {
      var p = this.players[id];
      if (p.ansQ !== this.qid) { p.lastOk = -1; p.lastPts = 0; continue; }
      if (p.choice === q.a) {
        var pts = Math.round(1000 * (1 - (p.ms / lim) / 2)) * (q.dbl ? 2 : 1);
        p.lastOk = 1; p.lastPts = pts;
        if (!this.demo) { p.score += pts; p.totalMs += p.ms; }
      } else { p.lastOk = 0; p.lastPts = 0; }
    }
    this.rerank();
    this.phase = "reveal";
    this.changed("all");
  };

  G.next = function () {
    if (this.phase === "question") return this.reveal();
    if (this.phase === "reveal") {
      if (this.qi >= this.n() - 1) {
        if (this.demo) { // practice over: back to the lobby, scores start from zero
          this.demo = false; this.demoDone = true; this.phase = "lobby"; this.qi = -1; this.qid = "";
          this.resetScores();
          return this.changed("all");
        }
        this.phase = "final"; this.fin = 0; return this.changed("all");
      }
      if (!this.demo && this.qi === this.half() && !this.boardShown) { this.boardShown = true; this.phase = "board"; return this.changed("state"); }
      return this.question(this.qi + 1);
    }
    if (this.phase === "board") return this.question(this.qi + 1);
    if (this.phase === "final") return this.revealNext();
  };

  // Results: announce one place per step, skipping places nobody holds, then the full list.
  G.revealNext = function () {
    if (this.phase !== "final" || this.fin >= 4) return false;
    var n = this.count();
    do { this.fin++; } while (this.fin <= 3 && REVEAL[this.fin - 1] > n);
    this.changed("state");
    return true;
  };
  // Next place to be announced, or 0 when the next step is the full list.
  G.nextPlace = function () {
    var n = this.count();
    for (var s = this.fin + 1; s <= 3; s++) if (REVEAL[s - 1] <= n) return REVEAL[s - 1];
    return 0;
  };
  G.placeShown = function (place) { return this.fin >= 4 || REVEAL.indexOf(place) < this.fin; };

  // Ranking: score high first; tie -> less total answer time on correct answers; tie -> joined earlier.
  G.ranking = function () {
    var ps = this.players;
    return Object.keys(ps).sort(function (a, b) {
      var x = ps[a], y = ps[b];
      return (y.score - x.score) || (x.totalMs - y.totalMs) || (x.joinAt - y.joinAt) || (a < b ? -1 : 1);
    });
  };
  G.rerank = function () { var r = this.ranking(); for (var i = 0; i < r.length; i++) this.players[r[i]].rank = i + 1; };

  // Shared message every phone gets. Small on purpose: no per-player data.
  G.publicState = function () {
    var q = this.q();
    var s = { v: 2, seq: this.seq, ph: this.phase, demo: this.demo ? 1 : 0, dd: this.demoDone ? 1 : 0, set: this.setKey, title: this.set.title, n: this.n(), qi: this.qi, qid: this.qid, sec: this.set.seconds || 20, np: this.count() };
    if (q && this.phase !== "lobby") { s.q = q.t; s.o = q.o; s.dbl = !!q.dbl; if (q.img) s.img = q.img; if (q.k) s.k = q.k; if (q.fo) s.fo = q.fo; if (this.demo && q.tip) s.tip = q.tip; }
    if (q && (this.phase === "reveal" || this.phase === "board" || this.phase === "final")) { s.a = q.a; s.ref = q.ref || ""; if (q.x) s.x = q.x; s.cnt = this.counts; }
    var self = this;
    if (this.phase === "board") {
      s.top = this.ranking().slice(0, 5).map(function (id) { return [self.players[id].name, self.players[id].score]; });
    }
    if (this.phase === "final") { // only places already announced, so phones can't spoil the reveal
      s.fs = this.fin;
      s.top = this.ranking().slice(0, 3).map(function (id, i) { return self.placeShown(i + 1) ? [self.players[id].name, self.players[id].score] : null; });
    }
    return s;
  };
  // Key that changes only when phones need a new shared message (not on every answer).
  G.publicKey = function () { return [this.phase, this.qid, this.setKey, this.demo, this.demoDone, this.count(), this.fin].join("|"); };

  // One player's own info: name, score, rank, answered this question, last result.
  G.personal = function (id) {
    var p = this.players[id];
    if (!p) return null;
    return { v: 2, n: p.name, sc: p.score, rk: p.rank, aq: p.ansQ, rq: this.phase === "question" ? "" : this.qid, ok: p.lastOk, pts: p.lastPts };
  };

  // Play again with the same people.
  G.restart = function () {
    this.timer.clear(this._t);
    this.phase = "lobby"; this.demo = false; this.demoDone = false; this.qi = -1; this.qid = ""; this.boardShown = false; this.fin = 0;
    this.resetScores();
    this.changed("all");
  };

  G.save = function () {
    return { setKey: this.setKey, phase: this.phase, demo: this.demo, demoDone: this.demoDone, qi: this.qi, qid: this.qid, qStart: this.qStart, counts: this.counts, players: this.players, boardShown: this.boardShown, fin: this.fin, seq: this.seq };
  };
  G.load = function (d) {
    var self = this;
    ["phase", "demo", "demoDone", "qi", "qid", "qStart", "counts", "players", "boardShown", "fin", "seq"].forEach(function (k) { if (d[k] !== undefined) self[k] = d[k]; });
    if (this.phase === "question") this.reveal(); // resumed mid-question: show the answer
  };

  root.TriviaGame = Game;
  if (typeof module !== "undefined") module.exports = Game;
})(typeof self !== "undefined" ? self : this);
