const tls = require("tls");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const assert = require("assert");
const notify = require("../server/notify.js");

const mail = notify.leadMail({ name: "TEST Ada", phone: "", email: "hello@performcoregroup.com", service: "Not sure", property: "TEST", goals: ["Not sure yet"], page: "https://performcoregroup.com/", details: "TEST not a customer" }, "ABC");
assert.strictEqual(mail.subject, "TEST — PerformCore website quote");
assert.ok(/quote_requests/.test(mail.text));
assert.ok(/hello@performcoregroup.com/.test(mail.text));
const customer = notify.leadMail({ name: "Ada", service: "Automotive", goals: [], details: "boat" }, "");
assert.ok(customer.subject.startsWith("New PerformCore website quote"));

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pc-smtp-"));
const key = path.join(dir, "key.pem");
const cert = path.join(dir, "cert.pem");
const gen = spawnSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-keyout", key, "-out", cert, "-days", "1", "-nodes", "-subj", "/CN=localhost"], { stdio: "ignore" });
assert.strictEqual(gen.status, 0, "openssl cert");

const received = [];
const server = tls.createServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert) }, (sock) => {
  let buf = "";
  let mode = "cmd";
  let authStep = 0;
  sock.write("220 localhost ESMTP\r\n");
  sock.on("data", (chunk) => {
    buf += chunk.toString("utf8");
    if (mode === "data") {
      if (buf.includes("\r\n.\r\n")) {
        received.push(buf);
        buf = "";
        mode = "cmd";
        sock.write("250 queued\r\n");
      }
      return;
    }
    let idx;
    while ((idx = buf.indexOf("\r\n")) >= 0) {
      const line = buf.slice(0, idx);
      buf = buf.slice(idx + 2);
      const upper = line.toUpperCase();
      if (upper.startsWith("EHLO")) sock.write("250-localhost\r\n250 AUTH LOGIN\r\n");
      else if (upper.startsWith("AUTH")) { authStep = 1; sock.write("334 VXNlcm5hbWU6\r\n"); }
      else if (authStep === 1) { authStep = 2; sock.write("334 UGFzc3dvcmQ6\r\n"); }
      else if (authStep === 2) { authStep = 0; sock.write("235 ok\r\n"); }
      else if (upper.startsWith("MAIL")) sock.write("250 ok\r\n");
      else if (upper.startsWith("RCPT")) sock.write("250 ok\r\n");
      else if (upper === "DATA") { mode = "data"; sock.write("354 go\r\n"); }
      else if (upper === "QUIT") sock.write("221 bye\r\n");
      else sock.write("500 no\r\n");
    }
  });
});

server.listen(0, "127.0.0.1", async () => {
  const port = server.address().port;
  try {
    await notify.sendMail({
      host: "127.0.0.1",
      port: port,
      servername: "localhost",
      rejectUnauthorized: false,
      user: "hello@performcoregroup.com",
      pass: "secret-not-real",
      from: "PerformCore <hello@performcoregroup.com>",
      to: "hello@performcoregroup.com",
      subject: mail.subject,
      text: mail.text
    });
    assert.strictEqual(received.length, 1);
    assert.ok(received[0].includes("Subject: TEST — PerformCore website quote"));
    assert.ok(received[0].includes("To: hello@performcoregroup.com"));
    assert.ok(!/secret-not-real/.test(received[0]));
    console.log("notify tests passed");
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    server.close();
  }
});
