/* Optional plain-text notification to hello@performcoregroup.com.
   Uses Node's built-in TLS (SMTPS, port 465). No dependency, no secrets in code.
   Skipped entirely unless SMTP_HOST, SMTP_USER and SMTP_PASS are set. */
const tls = require("tls");

function bare(addr) {
  const m = String(addr || "").match(/<([^>]+)>/);
  return (m ? m[1] : String(addr || "")).trim();
}

function buildRfc822({ from, to, subject, text }) {
  const sub = String(subject || "").replace(/[\r\n]+/g, " ").slice(0, 200);
  const body = String(text || "").split(/\r?\n/).map((line) => (line.startsWith(".") ? "." + line : line)).join("\r\n");
  return [
    "From: " + from,
    "To: " + to,
    "Subject: " + sub,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: 8bit",
    "",
    body
  ].join("\r\n");
}

function leadMail(lead, ref) {
  const name = String(lead.name || "").replace(/[\r\n]+/g, " ").trim();
  const test = /\bTEST\b/i.test(name) || /\bTEST\b/i.test(lead.details || "") || /\bTEST\b/i.test(lead.property || "");
  const subject = test ? "TEST — PerformCore website quote" : "New PerformCore website quote: " + name.slice(0, 80);
  const lines = [
    test ? "This message is a TEST. It is not a customer." : "New quote request from the PerformCore website.",
    "",
    "Stored in quote_requests" + (ref ? " (reference " + ref + ")." : "."),
    "Name: " + (lead.name || ""),
    "Phone: " + (lead.phone || ""),
    "Email: " + (lead.email || ""),
    "Service: " + (lead.service || ""),
    "Property: " + (lead.property || ""),
    "Goals: " + (Array.isArray(lead.goals) ? lead.goals.join(", ") : ""),
    "Page: " + (lead.page || ""),
    "",
    lead.details || ""
  ];
  return { subject, text: lines.join("\n") };
}

function sendMail(opts) {
  const host = opts.host;
  const port = Number(opts.port || 465);
  const fromHeader = opts.from;
  const toHeader = opts.to;
  const from = bare(fromHeader);
  const to = bare(toHeader);
  if (!host || !opts.user || !opts.pass || !from || !to) return Promise.reject(new Error("smtp is not configured"));
  return new Promise((resolve, reject) => {
    let buf = "";
    let stage = "greeting";
    let settled = false;
    const sock = tls.connect({
      host: host,
      port: port,
      servername: opts.servername || host,
      rejectUnauthorized: opts.rejectUnauthorized !== false,
      timeout: 20000
    });
    function finish(err, info) {
      if (settled) return;
      settled = true;
      try { sock.end(); } catch (e) {}
      if (err) reject(err); else resolve(info || { ok: true });
    }
    function send(line) { sock.write(line + "\r\n"); }
    function onReply(code) {
      if (stage === "greeting") {
        if (code !== 220) return finish(new Error("smtp greeting " + code));
        stage = "ehlo"; return send("EHLO performcoregroup.com");
      }
      if (stage === "ehlo") {
        if (code !== 250) return finish(new Error("smtp ehlo " + code));
        stage = "auth"; return send("AUTH LOGIN");
      }
      if (stage === "auth") {
        if (code !== 334) return finish(new Error("smtp auth " + code));
        stage = "user"; return send(Buffer.from(String(opts.user), "utf8").toString("base64"));
      }
      if (stage === "user") {
        if (code !== 334) return finish(new Error("smtp user " + code));
        stage = "pass"; return send(Buffer.from(String(opts.pass), "utf8").toString("base64"));
      }
      if (stage === "pass") {
        if (code !== 235) return finish(new Error("smtp login failed"));
        stage = "mail"; return send("MAIL FROM:<" + from + ">");
      }
      if (stage === "mail") {
        if (code !== 250) return finish(new Error("smtp mail from " + code));
        stage = "rcpt"; return send("RCPT TO:<" + to + ">");
      }
      if (stage === "rcpt") {
        if (code !== 250 && code !== 251) return finish(new Error("smtp rcpt " + code));
        stage = "data"; return send("DATA");
      }
      if (stage === "data") {
        if (code !== 354) return finish(new Error("smtp data " + code));
        stage = "body";
        sock.write(buildRfc822({ from: fromHeader, to: toHeader, subject: opts.subject, text: opts.text }) + "\r\n.\r\n");
        return;
      }
      if (stage === "body") {
        if (code !== 250) return finish(new Error("smtp body " + code));
        stage = "quit"; return send("QUIT");
      }
      if (stage === "quit") return finish(null, { ok: true, code: code });
    }
    sock.on("secureConnect", () => {});
    sock.on("data", (chunk) => {
      buf += chunk.toString("utf8");
      let idx;
      while ((idx = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, idx).replace(/\r$/, "");
        buf = buf.slice(idx + 1);
        if (!/^\d{3}[ -]/.test(line)) continue;
        if (line[3] === "-") continue;
        onReply(Number(line.slice(0, 3)));
      }
    });
    sock.on("error", (e) => finish(e));
    sock.on("timeout", () => finish(new Error("smtp timeout")));
  });
}

module.exports = { bare, buildRfc822, leadMail, sendMail };
