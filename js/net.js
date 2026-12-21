/* Network layer. Two ways to connect, same messages:
   1) Online: free public MQTT brokers over secure WebSocket (no account needed).
      The first digit of the game code says which broker (1, 2 or 3).
   2) Church Wi-Fi: when the page is served by server.js on the laptop, phones talk
      to the laptop directly (code starts with 9). No internet needed. */
(function (root) {
  var BROKERS = [
    "wss://broker.emqx.io:8084/mqtt",
    "wss://broker.hivemq.com:8884/mqtt",
    "wss://test.mosquitto.org:8081/mqtt"
  ];
  var NS = "bt-bn-c7/";
  var localInfo; // undefined = not checked, null = no relay

  function rnd(n) { var s = ""; for (var i = 0; i < n; i++) s += Math.floor(Math.random() * 10); return s; }
  function uid() { var s = ""; while (s.length < 10) s += Math.random().toString(36).slice(2); return s.slice(0, 10); }

  function checkLocal() {
    if (localInfo !== undefined) return Promise.resolve(localInfo);
    if (location.protocol === "file:") { localInfo = null; return Promise.resolve(null); }
    return fetch("/relay/info", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { localInfo = j && j.relay ? j : null; return localInfo; })
      .catch(function () { localInfo = null; return null; });
  }

  // ---- Local relay (server.js) ----
  function openLocal(code, onStatus, subs) {
    var prefix = NS + code + "/", handlers = [], es;
    function start() {
      es = new EventSource("/relay/sub?" + (subs || ["#"]).map(function (t) { return "p=" + encodeURIComponent(prefix + (t === "#" ? "" : t)); }).join("&"));
      es.onopen = function () { onStatus && onStatus("online"); };
      es.onerror = function () { onStatus && onStatus("reconnecting"); };
      es.onmessage = function (e) {
        try { var d = JSON.parse(e.data); var sub = d.t.slice(prefix.length); handlers.forEach(function (h) { h(sub, d.m); }); } catch (x) {}
      };
    }
    start();
    return Promise.resolve({
      mode: "local",
      on: function (h) { handlers.push(h); },
      pub: function (sub, obj, retain) {
        return fetch("/relay/pub", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ t: prefix + sub, m: obj, r: !!retain }) }).catch(function () {});
      },
      close: function () { es && es.close(); }
    });
  }

  // ---- MQTT ----
  function openMqtt(code, onStatus, timeoutMs, subs) {
    var idx = parseInt(code.charAt(0), 10) - 1;
    var url = BROKERS[idx] || BROKERS[0];
    var prefix = NS + code + "/", handlers = [];
    return new Promise(function (resolve, reject) {
      var done = false;
      var opts = { clientId: "bt_" + uid(), clean: true, keepalive: 30, reconnectPeriod: 2000, connectTimeout: timeoutMs || 8000 };
      if (root.NET_MQTT_OPTS) for (var k in root.NET_MQTT_OPTS) opts[k] = root.NET_MQTT_OPTS[k];
      var c = root.mqtt.connect(url, opts);
      var t = setTimeout(function () { if (!done) { done = true; c.end(true); reject(new Error("timeout")); } }, (timeoutMs || 8000) + 500);
      c.on("connect", function () {
        onStatus && onStatus("online");
        c.subscribe((subs || ["#"]).map(function (t) { return prefix + t; }), { qos: 0 });
        if (!done) {
          done = true; clearTimeout(t);
          resolve({
            mode: "mqtt",
            on: function (h) { handlers.push(h); },
            pub: function (sub, obj, retain) { c.publish(prefix + sub, obj === null ? "" : JSON.stringify(obj), { qos: 0, retain: !!retain }); },
            close: function () { c.end(true); }
          });
        }
      });
      c.on("reconnect", function () { onStatus && onStatus("reconnecting"); });
      c.on("offline", function () { onStatus && onStatus("reconnecting"); });
      c.on("message", function (topic, payload) {
        if (!payload || !payload.length) return;
        try { var m = JSON.parse(payload.toString()); var sub = topic.slice(prefix.length); handlers.forEach(function (h) { h(sub, m); }); } catch (x) {}
      });
    });
  }

  // ---- Solo test (test.html): everything inside one browser, no internet ----
  var SOLO = /[?&]solo=1/.test(location.search);
  function openSolo(code, onStatus, subs) {
    var prefix = NS + code + "/", handlers = [], mine = {};
    var bc = new BroadcastChannel("bt-solo-" + code);
    var want = function (t) { return (subs || ["#"]).some(function (s) { return s === "#" ? t.indexOf(prefix) === 0 : t === prefix + s; }); };
    var deliver = function (t, m) { if (want(t)) handlers.forEach(function (h) { h(t.slice(prefix.length), m); }); };
    bc.onmessage = function (e) {
      var d = e.data || {};
      if (d.hello) { for (var t in mine) bc.postMessage({ t: t, m: mine[t] }); return; } // a newcomer: re-send what we keep
      if (d.t && d.m !== null) deliver(d.t, d.m);
    };
    setTimeout(function () { bc.postMessage({ hello: 1 }); onStatus && onStatus("online"); }, 0);
    return Promise.resolve({
      mode: "solo",
      on: function (h) { handlers.push(h); },
      pub: function (sub, obj, retain) { var t = prefix + sub; if (retain) { if (obj === null) delete mine[t]; else mine[t] = obj; } if (obj !== null) bc.postMessage({ t: t, m: obj }); },
      close: function () { bc.close(); }
    });
  }

  // subs: topics to listen to, relative to the game, e.g. ["s", "m/abc123"]. Host listens to ["j", "a"].
  function open(code, onStatus, subs) {
    if (code.charAt(0) === "8") return openSolo(code, onStatus, subs);
    if (code.charAt(0) === "9") return openLocal(code, onStatus, subs);
    return openMqtt(code, onStatus, 8000, subs);
  }

  // Host: find a way to connect and make a code for it.
  function hostOpen(onStatus, subs) {
    if (SOLO) { var sc = "8" + rnd(5); return openSolo(sc, onStatus, subs).then(function (c) { c.code = sc; return c; }); }
    return checkLocal().then(function (li) {
      if (li) { var code = "9" + rnd(5); return openLocal(code, onStatus, subs).then(function (c) { c.code = code; c.info = li; return c; }); }
      var i = 0;
      function attempt() {
        if (i >= BROKERS.length) return Promise.reject(new Error("no broker"));
        var code = String(i + 1) + rnd(5); i++;
        return openMqtt(code, onStatus, 7000, subs).then(function (c) { c.code = code; return c; }, attempt);
      }
      return attempt();
    });
  }

  root.Net = { SOLO: SOLO, open: open, hostOpen: hostOpen, checkLocal: checkLocal, uid: uid, BROKERS: BROKERS, NS: NS };
})(typeof self !== "undefined" ? self : this);
