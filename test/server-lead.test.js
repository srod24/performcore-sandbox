const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");
const assert = require("assert");

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pc-leads-"));
const port = 18080 + Math.floor(Math.random() * 1000);
const child = spawn(process.execPath, ["server/server.js"], {
  cwd: path.join(__dirname, ".."),
  env: Object.assign({}, process.env, { PORT: String(port), LEAD_SINK: "file", DATA_DIR: dir, SMTP_HOST: "", SMTP_USER: "", SMTP_PASS: "" }),
  stdio: ["ignore", "pipe", "pipe"]
});
let stderr = "";
child.stderr.on("data", (d) => { stderr += d; });

function req(method, p, body) {
  return new Promise((resolve, reject) => {
    const r = http.request({ host: "127.0.0.1", port: port, path: p, method: method, headers: body ? { "content-type": "application/json" } : {} }, (res) => {
      let b = "";
      res.on("data", (c) => { b += c; });
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body: b }));
    });
    r.on("error", reject);
    if (body) r.write(JSON.stringify(body));
    r.end();
  });
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

(async () => {
  let up = false;
  for (let i = 0; i < 40; i++) {
    try { const h = await req("GET", "/healthz"); if (h.status === 200) { up = true; break; } } catch (e) {}
    await sleep(50);
  }
  if (!up) throw new Error("server did not start " + stderr);
  const page = await req("GET", "/");
  assert.strictEqual(page.status, 200);
  assert.ok(!page.headers["x-robots-tag"], "html must be indexable");
  assert.ok(page.body.includes('rel="canonical" href="https://performcoregroup.com/"'));
  assert.ok(!/noindex/i.test(page.body));
  assert.ok(!/SANDBOX/i.test(page.body));
  assert.ok(!/Sample review/i.test(page.body));
  const robots = await req("GET", "/robots.txt");
  assert.ok(/Allow: \//.test(robots.body));
  assert.ok(!/Disallow: \//.test(robots.body));
  const honey = await req("POST", "/api/quote", { website: "http://spam.test", name: "Ada", phone: "2395550100", service: "Marine" });
  assert.strictEqual(honey.status, 200);
  assert.deepStrictEqual(JSON.parse(honey.body), { ok: true });
  const bad = await req("POST", "/api/quote", { name: "Ada", phone: "12", service: "Marine" });
  assert.strictEqual(bad.status, 400);
  const ok = await req("POST", "/api/quote", { name: "Ada Boat", phone: "(239) 555-0199", service: "Marine", property: "cabin cruiser", source: "Website quote form", page: "http://127.0.0.1/" });
  const saved = JSON.parse(ok.body);
  assert.strictEqual(ok.status, 200);
  assert.strictEqual(saved.ok, true);
  assert.ok(/^LOCAL-/.test(saved.ref));
  const rows = JSON.parse(fs.readFileSync(path.join(dir, "leads.json"), "utf8"));
  assert.strictEqual(rows.length, 1);
  assert.strictEqual(rows[0].payload.service, "Not sure");
  assert.ok(/Marine/.test(rows[0].payload.property));
  assert.ok(/Service selected: Marine/.test(rows[0].payload.details));
  const missing = await req("GET", "/leads.html");
  assert.strictEqual(missing.status, 404);
  console.log("server lead tests passed");
})().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => { child.kill(); });
