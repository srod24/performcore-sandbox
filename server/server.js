// PerformCore site server. Serves ./public and forwards quote leads to the
// live submit-quote function (quote_requests). Optional SMTP notification.
// Secrets come from the environment only. See .env.example.
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const lead = require("../public/lead.js");
const notify = require("./notify.js");

const PORT = process.env.PORT || 8080;
const PUBLIC = path.join(__dirname, "..", "public");
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "..", "data");
const FILE = path.join(DATA_DIR, "leads.json");

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".png": "image/png",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".ico": "image/x-icon"
};

const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const a = (hits.get(ip) || []).filter((t) => now - t < 60000);
  a.push(now);
  hits.set(ip, a);
  if (hits.size > 5000) hits.clear();
  return a.length > 30;
}
function json(res, code, obj) {
  res.writeHead(code, { "content-type": "application/json", "cache-control": "no-store", "x-robots-tag": "noindex" });
  res.end(JSON.stringify(obj));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let b = "";
    req.on("data", (c) => {
      b += c;
      if (b.length > 20000) { reject(new Error("too big")); req.destroy(); }
    });
    req.on("end", () => {
      try { resolve(b ? JSON.parse(b) : {}); } catch (e) { reject(e); }
    });
  });
}

function rememberLocal(payload, ref) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  let rows = [];
  try { rows = JSON.parse(fs.readFileSync(FILE, "utf8")); } catch (e) { rows = []; }
  rows.unshift({ ref: ref, at: new Date().toISOString(), payload: payload });
  if (rows.length > 300) rows.length = 300;
  fs.writeFileSync(FILE + ".tmp", JSON.stringify(rows));
  fs.renameSync(FILE + ".tmp", FILE);
}

async function deliver(input) {
  if (lead.isHoneypot(input)) return { status: 200, body: { ok: true } };
  const v = lead.validateLead(input);
  if (!v.ok) return { status: 400, body: { ok: false, error: v.error } };
  const payload = lead.buildUpstream(input);
  const sink = process.env.LEAD_SINK || "live";
  if (sink === "file") {
    const ref = "LOCAL-" + crypto.randomBytes(2).toString("hex").toUpperCase();
    rememberLocal(payload, ref);
    return { status: 200, body: { ok: true, ref: ref } };
  }
  const url = process.env.SUBMIT_QUOTE_URL || lead.DEFAULT_ENDPOINT;
  let upstream;
  try {
    upstream = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://performcoregroup.com" },
      body: JSON.stringify(payload)
    });
  } catch (e) {
    console.error("quote forward failed", e.message);
    return { status: 502, body: { ok: false, error: "We couldn't send your request right now." } };
  }
  let body = {};
  try { body = await upstream.json(); } catch (e) { body = {}; }
  if (!upstream.ok || !body.ok) {
    const msg = (body && body.error) ? String(body.error).slice(0, 300) : "We couldn't send your request right now.";
    return { status: upstream.status >= 400 && upstream.status < 500 ? 400 : 502, body: { ok: false, error: msg } };
  }
  const ref = body.ref ? String(body.ref) : "";
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    const mail = notify.leadMail(payload, ref);
    const to = process.env.LEAD_NOTIFY_TO || "hello@performcoregroup.com";
    const from = process.env.LEAD_NOTIFY_FROM || "PerformCore <hello@performcoregroup.com>";
    try {
      await notify.sendMail({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT || 465,
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
        from: from,
        to: to,
        subject: mail.subject,
        text: mail.text
      });
      console.log("quote stored", JSON.stringify({ ref: ref || null, notified: true }));
    } catch (e) {
      console.error("quote stored, notify failed", JSON.stringify({ ref: ref || null, message: String(e.message || e).slice(0, 200) }));
    }
  } else {
    console.log("quote stored", JSON.stringify({ ref: ref || null, notified: false }));
  }
  return { status: 200, body: { ok: true, ref: ref } };
}

const server = http.createServer(async (req, res) => {
  const ip = (req.headers["fly-client-ip"] || req.socket.remoteAddress || "").toString();
  const url = new URL(req.url, "http://x");
  let p;
  try { p = decodeURIComponent(url.pathname); } catch (e) { return json(res, 400, { error: "bad request" }); }
  try {
    if (p === "/healthz") return json(res, 200, { ok: true });
    if (p === "/api/quote") {
      if (req.method !== "POST") return json(res, 405, { error: "method" });
      if (limited(ip)) return json(res, 429, { error: "slow down" });
      const o = await readBody(req);
      const out = await deliver(o);
      return json(res, out.status, out.body);
    }
    if (req.method !== "GET" && req.method !== "HEAD") return json(res, 405, { error: "method" });
    const rel = p === "/" ? "/index.html" : p;
    const file = path.normalize(path.join(PUBLIC, rel));
    if (!file.startsWith(PUBLIC + path.sep) && file !== PUBLIC) { res.writeHead(403); return res.end("no"); }
    fs.readFile(file, (err, buf) => {
      if (err) { res.writeHead(404, { "content-type": "text/plain", "x-robots-tag": "noindex" }); return res.end("Not found"); }
      const ext = path.extname(file);
      const h = {
        "content-type": TYPES[ext] || "application/octet-stream",
        "x-content-type-options": "nosniff",
        "referrer-policy": "strict-origin-when-cross-origin"
      };
      h["cache-control"] = /\.(jpg|jpeg|webp|png|svg|mp4|webm)$/.test(ext) ? "public, max-age=86400" : "no-cache";
      res.writeHead(200, h);
      res.end(req.method === "HEAD" ? undefined : buf);
    });
  } catch (e) {
    json(res, 400, { error: "bad request" });
  }
});

if (require.main === module) {
  server.listen(PORT, "0.0.0.0", () => console.log("performcore on " + PORT));
}

module.exports = { server, deliver };
