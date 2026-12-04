/* Demo-only API shim. If the page is served by the sandbox Node server, /api/* is real
   (leads shared across devices). On static hosting (GitHub Pages) there is no server, so
   this answers the same /api/* calls from this browser's localStorage instead.
   Either way: nothing is emailed, texted or sent to any third party. */
(function () {
  "use strict";
  var KEY = "pc-sandbox-leads-v1";
  var realFetch = window.fetch ? window.fetch.bind(window) : null;
  var mem = [];
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return mem; } }
  function save(a) { mem = a; try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} }
  function clip(v, n) { return String(v == null ? "" : v).slice(0, n); }
  function rid() { return Math.random().toString(16).slice(2, 10); }
  function res(code, obj) { return new Response(JSON.stringify(obj), { status: code, headers: { "content-type": "application/json" } }); }

  var mode = null; // "server" | "local"
  var probe = realFetch ? realFetch("api/leads?count=1", { cache: "no-store" })
    .then(function (r) { return r.ok && /json/.test(r.headers.get("content-type") || "") ? "server" : "local"; })
    .catch(function () { return "local"; }) : Promise.resolve("local");
  probe.then(function (m) { mode = m; document.documentElement.setAttribute("data-demo-store", m); });

  function local(path, init) {
    var method = ((init && init.method) || "GET").toUpperCase();
    var body = {}; try { body = JSON.parse((init && init.body) || "{}"); } catch (e) {}
    var leads = load();
    if (/api\/leads/.test(path)) {
      if (method === "GET") return res(200, /count=/.test(path) ? { count: leads.length } : { leads: leads });
      if (method === "DELETE") { save([]); return res(200, { ok: true }); }
      if (method === "POST") {
        if (!clip(body.name, 80) || !clip(body.phone, 40)) return res(400, { error: "name and phone needed" });
        var l = { id: rid(), at: new Date().toISOString(), name: clip(body.name, 80), phone: clip(body.phone, 40), interest: clip(body.interest, 200), topics: clip(body.topics, 300), source: clip(body.source || "AI helper chat", 60), transcript: clip(body.transcript, 3000) };
        leads.unshift(l); save(leads.slice(0, 300)); return res(200, { ok: true, lead: l });
      }
    }
    if (/api\/quote-demo/.test(path) && method === "POST") {
      if (body.website) return res(200, { ok: true, ref: "DEMO-0000" });
      var q = { id: rid(), at: new Date().toISOString(), name: clip(body.name, 80), phone: clip(body.phone || body.email, 120), interest: clip(body.service, 200), topics: clip(Array.isArray(body.goals) ? body.goals.join(", ") : "", 300), details: clip((body.property || "") + " " + (body.details || ""), 600), source: "Quote form (demo)", transcript: "" };
      leads.unshift(q); save(leads.slice(0, 300)); return res(200, { ok: true, ref: "DEMO-" + q.id.slice(0, 4).toUpperCase() });
    }
    return res(404, { error: "not found" });
  }

  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : (input && input.url) || "";
    if (!/(^|\/)api\/(leads|quote-demo)/.test(url)) return realFetch.apply(window, arguments);
    var args = arguments;
    return probe.then(function (m) { return m === "server" ? realFetch.apply(window, args) : local(url, init); });
  };
})();
