/* UI for the "Need a quick answer?" helper. Needs bot.js first. Demo only. */
(function () {
  "use strict";
  var log = document.getElementById("pc-log");
  var chipsEl = document.getElementById("pc-chips");
  var form = document.getElementById("pc-form");
  var input = document.getElementById("pc-input");
  var micBtn = document.getElementById("pc-mic");
  var spkBtn = document.getElementById("pc-spk");
  var card = document.getElementById("pc-card");
  var pill = document.getElementById("pc-pill");
  if (!log || !window.PCBot) return;

  var bot = PCBot.create();
  var asked = {};
  var transcript = [];
  var speakOn = false;
  var busy = false;

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function render(s) {
    return esc(s)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\(239\) 296-9853/g, '<a href="tel:+12392969853">(239) 296-9853</a>')
      .replace(/\n/g, "<br>");
  }
  function plain(s) { return String(s).replace(/\*\*/g, "").replace(/•/g, "").replace(/\n+/g, ". ").replace(/\s+/g, " ").replace(/\bVLT\b/g, "V L T").replace(/AS-1/g, "A S 1"); }
  function scrollLog() { log.scrollTop = log.scrollHeight; }

  function addMsg(who, text) {
    var d = document.createElement("div");
    d.className = "pc-msg " + (who === "user" ? "pc-user" : "pc-bot");
    if (who === "user") d.textContent = text; else d.innerHTML = render(text);
    log.appendChild(d);
    if (who !== "user" && d.offsetHeight > log.clientHeight - 24) {
      log.scrollTop += d.getBoundingClientRect().top - log.getBoundingClientRect().top - 8; // long answer: show its start
    } else scrollLog();
    transcript.push((who === "user" ? "Customer: " : "Helper: ") + text.replace(/\*\*/g, ""));
    return d;
  }
  function addNote(html) {
    var d = document.createElement("div"); d.className = "pc-note"; d.innerHTML = html; log.appendChild(d); scrollLog();
  }
  function setChips(list, label) {
    chipsEl.innerHTML = "";
    if (!list || !list.length) return;
    if (label) { var l = document.createElement("div"); l.className = "pc-chips-label"; l.textContent = label; chipsEl.appendChild(l); }
    list.forEach(function (q) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "pc-chip" + (/quote/i.test(q) ? " pc-primary" : ""); b.textContent = q;
      b.addEventListener("click", function () { send(q); });
      chipsEl.appendChild(b);
    });
  }
  function demoChipsLeft() { return PCBot.DEMO_QUESTIONS.filter(function (q) { return !asked[q]; }); }

  function speak(text) {
    if (!speakOn || !("speechSynthesis" in window)) return;
    try { window.speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(plain(text)); u.lang = "en-US"; u.rate = 1.02; window.speechSynthesis.speak(u); } catch (e) {}
  }

  function saveLead(lead) {
    var body = { name: lead.name, phone: lead.phone, interest: lead.interest, topics: lead.topics, source: "AI helper chat", transcript: transcript.slice(-14).join("\n") };
    return fetch("api/leads", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); })
      .then(function () { addNote('Demo only: lead saved to the demo list. Nothing was sent to anyone. <a href="leads.html" target="_blank" rel="noopener">View captured leads</a>'); refreshCount(); })
      .catch(function () { addNote("Demo note: couldn't reach the demo leads list just now."); });
  }

  function send(text) {
    text = String(text || "").trim();
    if (!text || busy) return;
    busy = true;
    asked[text] = true;
    addMsg("user", text);
    input.value = "";
    var typing = document.createElement("div"); typing.className = "pc-msg pc-bot"; typing.innerHTML = '<span class="pc-typing"><b></b><b></b><b></b></span>';
    log.appendChild(typing); scrollLog();
    setChips([]);
    setTimeout(function () {
      var r = bot.handle(text);
      typing.remove();
      addMsg("bot", r.text);
      speak(r.text);
      var q = (r.quick && r.quick.length) ? r.quick : (bot.state.lead || bot.state.awaiting ? [] : demoChipsLeft());
      setChips(q, (r.quick && r.quick.length) ? "" : (q.length ? "Try asking" : ""));
      if (r.lead) saveLead(r.lead);
      busy = false;
    }, 280);
  }

  form.addEventListener("submit", function (e) { e.preventDefault(); send(input.value); });

  // Voice (optional, Web Speech API)
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var rec = null;
  if (SR && micBtn) {
    micBtn.hidden = false;
    micBtn.addEventListener("click", function () {
      if (rec) { try { rec.stop(); } catch (e) {} return; }
      try {
        rec = new SR(); rec.lang = "en-US"; rec.interimResults = false; rec.maxAlternatives = 1;
        rec.onresult = function (ev) { var t = ev.results[0][0].transcript; send(t); };
        rec.onend = function () { rec = null; micBtn.classList.remove("pc-listening"); micBtn.setAttribute("aria-label", "Ask by voice"); };
        rec.onerror = function () { rec = null; micBtn.classList.remove("pc-listening"); };
        micBtn.classList.add("pc-listening"); micBtn.setAttribute("aria-label", "Listening, tap to stop");
        rec.start();
      } catch (e) { rec = null; micBtn.classList.remove("pc-listening"); }
    });
  }
  if ("speechSynthesis" in window && spkBtn) {
    spkBtn.hidden = false;
    spkBtn.addEventListener("click", function () {
      speakOn = !speakOn;
      spkBtn.classList.toggle("pc-on", speakOn);
      spkBtn.setAttribute("aria-pressed", speakOn ? "true" : "false");
      if (speakOn) { try { var u = new SpeechSynthesisUtterance("Voice replies on."); u.lang = "en-US"; window.speechSynthesis.speak(u); } catch (e) {} }
      else { try { window.speechSynthesis.cancel(); } catch (e) {} }
    });
  }

  // Greeting
  var g = bot.greeting();
  addMsg("bot", g.text);
  setChips(g.quick, "Tap a question");
  transcript.length = 0;

  // Leads counter in the ribbon
  var countEl = document.getElementById("pc-lead-count");
  function refreshCount() {
    fetch("api/leads?count=1").then(function (r) { return r.json(); }).then(function (j) { if (countEl) countEl.textContent = j.count; }).catch(function () {});
  }
  refreshCount();

  // Floating pill when the helper scrolls out of view
  if (pill && "IntersectionObserver" in window) {
    new IntersectionObserver(function (en) { pill.classList.toggle("pc-show", !en[0].isIntersecting); }, { threshold: 0.05 }).observe(card);
    pill.addEventListener("click", function () { card.scrollIntoView({ behavior: "smooth", block: "start" }); setTimeout(function () { input.focus({ preventScroll: true }); }, 450); });
  }
})();
