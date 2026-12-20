#!/usr/bin/env node
/* Church Wi-Fi mode: run this on the laptop (needs Node.js, nothing to install).
     node server.js            (port 8080)
     node server.js 3000       (another port)
   Phones on the same Wi-Fi open the address it prints. No internet needed. */
const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");

const PORT = parseInt(process.argv[2] || process.env.PORT || "8080", 10);
const ROOT = __dirname;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon" };

const retained = new Map();   // topic -> message
const subs = new Set();       // {res, prefix}

function lanIps() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) for (const a of list || []) if (a.family === "IPv4" && !a.internal) out.push(a.address);
  return out;
}

function send(res, code, body, type) {
  res.writeHead(code, { "Content-Type": type || "text/plain; charset=utf-8", "Cache-Control": "no-store" });
  res.end(body);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/relay/info") return send(res, 200, JSON.stringify({ relay: true, ips: lanIps(), port: PORT }), TYPES[".json"]);

  if (url.pathname === "/relay/sub") {
    const prefixes = url.searchParams.getAll("p").filter(Boolean);
    if (!prefixes.length) return send(res, 400, "p required");
    const match = (t) => prefixes.some((p) => p.endsWith("/") ? t.startsWith(p) : t === p);
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", Connection: "keep-alive", "X-Accel-Buffering": "no" });
    res.write("retry: 1500\n\n");
    for (const [t, m] of retained) if (match(t)) res.write("data: " + JSON.stringify({ t, m }) + "\n\n");
    const s = { res, match };
    subs.add(s);
    const ping = setInterval(() => res.write(": ping\n\n"), 15000);
    req.on("close", () => { clearInterval(ping); subs.delete(s); });
    return;
  }

  if (url.pathname === "/relay/pub" && req.method === "POST") {
    let body = "";
    req.on("data", (c) => { body += c; if (body.length > 200000) req.destroy(); });
    req.on("end", () => {
      let d;
      try { d = JSON.parse(body); } catch (e) { return send(res, 400, "bad json"); }
      if (typeof d.t !== "string") return send(res, 400, "bad topic");
      if (d.r) { if (d.m === null) retained.delete(d.t); else retained.set(d.t, d.m); }
      if (d.m !== null) {
        const line = "data: " + JSON.stringify({ t: d.t, m: d.m }) + "\n\n";
        for (const s of subs) if (s.match(d.t)) s.res.write(line);
      }
      send(res, 204, "");
    });
    return;
  }

  let p = decodeURIComponent(url.pathname);
  if (p === "/") p = "/index.html";
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT + path.sep) || path.basename(file) === "server.js") return send(res, 404, "not found");
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, "not found");
    send(res, 200, data, TYPES[path.extname(file)] || "application/octet-stream");
  });
});

server.listen(PORT, "0.0.0.0", () => {
  const ips = lanIps();
  console.log("\nবাইবেল কুইজ চালু হয়েছে (Bible quiz is running)\n");
  console.log("প্রজেক্টরে খুলুন / Open on the projector:  http://localhost:" + PORT + "/host.html");
  for (const ip of ips) console.log("ফোনে খেলার ঠিকানা / Phones join at:        http://" + ip + ":" + PORT);
  console.log("\nবন্ধ করতে Ctrl+C চাপুন (Ctrl+C to stop)\n");
});
