/* Game engine: runs on the host screen only. Pure logic, also runs in Node for tests. */
(function (root) {
  function Game(opts) {
    this.set = opts.set;               // {title, seconds, questions}
    this.setKey = opts.setKey;
    this.now = opts.now || function () { return Date.now(); };
    this.onChange = opts.onChange || function () {};
    this.timer = opts.timer || { set: function (f, ms) { return setTimeout(f, ms); }, clear: function (h) { clearTimeout(h); } };
    this.phase = "lobby";
    this.qi = -1;
    this.qid = "";
    this.qStart = 0;
    this.counts = [0, 0, 0, 0];
    this.players = {};
    this.boardShown = false;
    this.seq = 0;
    this._t = null;
  }
  var G = Game.prototype;

  G.n = function () { return this.set.questions.length; };
  G.half = function () { return Math.ceil(this.n() / 2) - 1; };
  G.limitMs = function () { return (this.set.seconds || 20) * 1000; };
  G.changed = function () { this.seq++; this.onChange(this); };

  G.join = function (id, name) {
    if (!id || typeof id !== "string" || id.length > 40) return;
    name = String(name || "").replace(/\s+/g, " ").trim().slice(0, 20) || "খেলোয়াড়";
    var p = this.players[id];
    if (p) { if (p.name !== name && !this.nameTaken(name, id)) { p.name = name; this.changed(); } return; }
    if (Object.keys(this.players).length >= 200) return;
    var base = name, k = 2;
    while (this.nameTaken(name, id)) name = base + " " + k++;
    this.players[id] = { name: name, score: 0, totalMs: 0, joinAt: this.now(), ansQ: "", choice: -1, ms: 0, lastPts: 0, lastOk: -1 };
    this.changed();
  };
  G.nameTaken = function (name, exceptId) {
    for (var id in this.players) if (id !== exceptId && this.players[id].name === name) return true;
    return false;
  };
  G.kick = function (id) { if (this.players[id]) { delete this.players[id]; this.changed(); } };

  G.start = function () { if (this.phase === "lobby") this.question(0); };

  G.question = function (i) {
    var self = this;
    this.phase = "question";
    this.qi = i;
    this.qStart = this.now();
    this.qid = i + "-" + this.qStart.toString(36);
    this.counts = [0, 0, 0, 0];
    for (var id in this.players) { var p = this.players[id]; p.choice = -1; p.ms = 0; p.lastPts = 0; p.lastOk = -1; }
    this.timer.clear(this._t);
    this._t = this.timer.set(function () { self.reveal(); }, this.limitMs() + 1200);
    this.changed();
  };

  G.answer = function (id, qid, choice, ms) {
    var p = this.players[id];
    if (!p || this.phase !== "question" || qid !== this.qid || p.ansQ === this.qid) return false;
    choice = choice | 0;
    if (choice < 0 || choice > 3) return false;
    var lim = this.limitMs();
    var hostMs = this.now() - this.qStart;
    ms = Number(ms);
    if (!(ms >= 0)) ms = hostMs;
    ms = Math.min(ms, hostMs, lim);           // a phone can't claim to be slower-than-host-clock cheating, cap at limit
    if (hostMs > lim + 1500) return false;    // too late
    p.ansQ = this.qid; p.choice = choice; p.ms = ms;
    this.counts[choice]++;
    this.changed();
    if (this.answeredCount() >= Object.keys(this.players).length) {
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
    var q = this.set.questions[this.qi], lim = this.limitMs();
    for (var id in this.players) {
      var p = this.players[id];
      if (p.ansQ !== this.qid) { p.lastOk = -1; p.lastPts = 0; continue; }
      if (p.choice === q.a) {
        var pts = Math.round(1000 * (1 - (p.ms / lim) / 2)) * (q.dbl ? 2 : 1);
        p.lastOk = 1; p.lastPts = pts; p.score += pts; p.totalMs += p.ms;
      } else { p.lastOk = 0; p.lastPts = 0; }
    }
    this.phase = "reveal";
    this.changed();
  };

  G.next = function () {
    if (this.phase === "question") return this.reveal();
    if (this.phase === "reveal") {
      if (this.qi >= this.n() - 1) { this.phase = "final"; return this.changed(); }
      if (this.qi === this.half() && !this.boardShown) { this.boardShown = true; this.phase = "board"; return this.changed(); }
      return this.question(this.qi + 1);
    }
    if (this.phase === "board") return this.question(this.qi + 1);
  };

  // Ranking: score high first; tie -> less total answer time on correct answers; tie -> joined earlier.
  G.ranking = function () {
    var ps = this.players;
    return Object.keys(ps).sort(function (a, b) {
      var x = ps[a], y = ps[b];
      return (y.score - x.score) || (x.totalMs - y.totalMs) || (x.joinAt - y.joinAt) || (a < b ? -1 : 1);
    });
  };

  // What phones receive. No correct answer until reveal.
  G.publicState = function () {
    var q = this.qi >= 0 ? this.set.questions[this.qi] : null;
    var rank = this.ranking(), players = {};
    for (var i = 0; i < rank.length; i++) {
      var p = this.players[rank[i]];
      // [name, score, rank, answeredThisQ, lastOk, lastPts]
      players[rank[i]] = [p.name, p.score, i + 1, p.ansQ === this.qid ? 1 : 0, p.lastOk, p.lastPts];
    }
    var s = { v: 1, seq: this.seq, ph: this.phase, set: this.setKey, title: this.set.title, n: this.n(), qi: this.qi, qid: this.qid, sec: this.set.seconds || 20, pl: players };
    if (q && this.phase !== "lobby") { s.q = q.t; s.o = q.o; s.dbl = !!q.dbl; }
    if (this.phase === "reveal" || this.phase === "board" || this.phase === "final") { s.a = q ? q.a : -1; s.ref = q ? q.ref || "" : ""; s.cnt = this.counts; }
    if (this.phase === "board" || this.phase === "final") s.top = rank.slice(0, this.phase === "final" ? 10 : 5);
    return s;
  };

  G.save = function () {
    return { setKey: this.setKey, phase: this.phase, qi: this.qi, qid: this.qid, qStart: this.qStart, counts: this.counts, players: this.players, boardShown: this.boardShown, seq: this.seq };
  };
  G.load = function (d) {
    var self = this;
    ["phase", "qi", "qid", "qStart", "counts", "players", "boardShown", "seq"].forEach(function (k) { if (d[k] !== undefined) self[k] = d[k]; });
    if (this.phase === "question") { // resumed mid-question: show the answer
      this.reveal();
    }
  };

  root.TriviaGame = Game;
  if (typeof module !== "undefined") module.exports = Game;
})(typeof self !== "undefined" ? self : this);
