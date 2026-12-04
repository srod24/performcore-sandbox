// Tiny dependency-free server for the PerformCore sandbox demo.
// Serves ./public and keeps demo leads in a JSON file. It never sends email/SMS
// and never talks to any other service.
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = process.env.PORT || 8080;
const PUBLIC = path.join(__dirname, "..", "public");
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "..", "data");
const FILE = path.join(DATA_DIR, "leads.json");
const MAX_LEADS = 300;
fs.mkdirSync(DATA_DIR, { recursive: true });

let leads = [];
try { leads = JSON.parse(fs.readFileSync(FILE, "utf8")); } catch (e) { leads = []; }
function persist() { try { fs.writeFileSync(FILE + ".tmp", JSON.stringify(leads)); fs.renameSync(FILE + ".tmp", FILE); } catch (e) { console.error("persist failed", e.message); } }

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".webp": "image/webp", ".png": "image/png", ".txt": "text/plain; charset=utf-8" };
const hits = new Map();
function limited(ip) {
  const now = Date.now(); const a = (hits.get(ip) || []).filter(t => now - t < 60000); a.push(now); hits.set(ip, a);
  if (hits.size > 5000) hits.clear();
  return a.length > 30;
}
function clip(v, n) { return String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").slice(0, n); }
function json(res, code, obj) { res.writeHead(code, { "content-type": "application/json", "cache-control": "no-store", "x-robots-tag": "noindex" }); res.end(JSON.stringify(obj)); }
function body(req) {
  return new Promise((resolve, reject) => {
    let b = ""; req.on("data", c => { b += c; if (b.length > 20000) { reject(new Error("too big")); req.destroy(); } });
    req.on("end", () => { try { resolve(JSON.parse(b || "{}")); } catch (e) { reject(e); } });
  });
}
function addLead(o, source) {
  const lead = {
    id: crypto.randomBytes(4).toString("hex"),
    at: new Date().toISOString(),
    name: clip(o.name, 80), phone: clip(o.phone, 40), email: clip(o.email, 120),
    interest: clip(o.interest || o.service, 200), topics: clip(o.topics || (Array.isArray(o.goals) ? o.goals.join(", ") : ""), 300),
    details: clip(o.details || o.property || "", 600),
    source: clip(o.source || source, 60), transcript: clip(o.transcript, 3000)
  };
  leads.unshift(lead); if (leads.length > MAX_LEADS) leads.length = MAX_LEADS; persist();
  return lead;
}

const server = http.createServer(async (req, res) => {
  const ip = (req.headers["fly-client-ip"] || req.socket.remoteAddress || "").toString();
  const url = new URL(req.url, "http://x");
  const p = decodeURIComponent(url.pathname);
  try {
    if (p === "/healthz") return json(res, 200, { ok: true });
    if (p === "/api/leads") {
      if (req.method === "GET") {
        if (url.searchParams.get("count")) return json(res, 200, { count: leads.length });
        return json(res, 200, { leads });
      }
      if (limited(ip)) return json(res, 429, { error: "slow down" });
      if (req.method === "POST") {
        const o = await body(req);
        if (!clip(o.name, 80) || !clip(o.phone, 40)) return json(res, 400, { error: "name and phone needed" });
        return json(res, 200, { ok: true, lead: addLead(o, "AI helper chat") });
      }
      if (req.method === "DELETE") { leads = []; persist(); return json(res, 200, { ok: true }); }
      return json(res, 405, { error: "method" });
    }
    if (p === "/api/quote-demo" && req.method === "POST") {
      if (limited(ip)) return json(res, 429, { error: "slow down" });
      const o = await body(req);
      if (o.website) return json(res, 200, { ok: true, ref: "DEMO-0000" });
      const l = addLead(o, "Quote form (demo)");
      return json(res, 200, { ok: true, ref: "DEMO-" + l.id.slice(0, 4).toUpperCase() });
    }
    if (req.method !== "GET" && req.method !== "HEAD") return json(res, 405, { error: "method" });
    let rel = p === "/" ? "/index.html" : p === "/leads" ? "/leads.html" : p === "/robots.txt" ? "/robots.txt" : p;
    const file = path.normalize(path.join(PUBLIC, rel));
    if (!file.startsWith(PUBLIC + path.sep)) { res.writeHead(403); return res.end("no"); }
    fs.readFile(file, (err, buf) => {
      if (err) { res.writeHead(404, { "content-type": "text/plain" }); return res.end("Not found"); }
      const ext = path.extname(file);
      const h = { "content-type": TYPES[ext] || "application/octet-stream", "x-robots-tag": "noindex, nofollow", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" };
      h["cache-control"] = /\.(jpg|webp|svg)$/.test(ext) ? "public, max-age=86400" : "no-cache";
      res.writeHead(200, h); res.end(req.method === "HEAD" ? undefined : buf);
    });
  } catch (e) { json(res, 400, { error: "bad request" }); }
});
server.listen(PORT, "0.0.0.0", () => console.log("sandbox on " + PORT + ", leads file " + FILE));
