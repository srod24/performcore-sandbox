// Tests for the shared chat brain (chat-brain.js + chat-kb.js) in front of both engines.
const fs = require("fs");
const mem = {};
globalThis.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
const EN = require("../public/bot.js"), ES = require("../public/bot-es.js"), Brain = require("../public/chat-brain.js"), KB = require("../public/chat-kb.js");
let fails = 0;
function ok(name, cond, info) { if (!cond) { fails++; console.log("FAIL", name, info ? "\n  -> " + String(info).slice(0, 300) : ""); } }
function chat(E, msgs) { const b = E.create(); const g = b.greeting(); const rs = msgs.map(m => b.handle(m)); return { b, g, rs, last: rs[rs.length - 1] }; }
const OPEN_EN = /What are you looking to get tinted\?/, OPEN_ES = /¿Qué te gustaría polarizar\?/;
const MONEY = /\$\s?\d/;

// Greeting tap options
const ge = EN.create().greeting(), gs = ES.create().greeting();
ok("greeting chips EN", JSON.stringify(ge.quick) === JSON.stringify(["Car, truck or SUV", "Windshield only", "Home", "Business", "Boat", "Remove old tint"]), ge.quick);
ok("greeting chips ES", gs.quick.length === 6, gs.quick);
ok("greeting text unchanged", /Hey! I'm Sean/.test(ge.text) && OPEN_EN.test(ge.text));

// Every chip moves forward: no loop, no fallback, asks something
for (const [E, chips, OPEN] of [[EN, ge.quick, OPEN_EN], [ES, gs.quick, OPEN_ES]]) for (const c of chips) {
  const r = chat(E, [c]).last;
  ok("chip " + c + " no loop", !OPEN.test(r.text), r.text);
  ok("chip " + c + " no fallback", !/296-9853, or use the free quote form|o usa el formulario de cotización gratis y él/.test(r.text), r.text);
  ok("chip " + c + " asks next", /\?/.test(r.text), r.text);
}

// Name and number after two answers
for (const flow of [["Car, truck or SUV", "Whole car"], ["full tint on my SUV", "2020 Tahoe"], ["Home", "Heat"], ["Business", "Glare"], ["Boat", "24 ft center console, the windshield"], ["my car", "just the front two"]]) {
  const { b, last } = chat(EN, flow);
  ok("lead offered after two answers: " + flow.join(" / "), /What's your name\?/.test(last.text) && b.state.lead && b.state.lead.step === "name", last.text);
}
const sp = chat(ES, ["Carro, troca o SUV", "Todo el carro"]);
ok("ES lead offered after two answers", /¿Cómo te llamas\?/.test(sp.last.text) && sp.b.state.lead, sp.last.text);
// The lead itself carries what we learned
const full = chat(EN, ["full tint on my SUV", "2020 Tahoe", "Mike", "239-555-0123"]);
ok("lead carries vehicle and job", full.last.lead && /Tahoe/.test(full.last.lead.interest) && /full vehicle/.test(full.last.lead.interest), JSON.stringify(full.last.lead));
// Vehicle given while we're asking for the name is kept, and the name is asked again
const late = chat(EN, ["Car, truck or SUV", "Whole car", "2019 Honda Accord"]);
ok("vehicle at name step absorbed", /Accord/.test(late.last.text) && /What's your name\?/.test(late.last.text), late.last.text);

// First answers never loop or fall back
const firsts = ["full tint on my SUV", "just the windshield", "my house windows", "my car", "a truck", "tint", "windows", "front windows only", "all the windows on my Tahoe", "my 2021 F-150", "Honda Accord", "I have a Tesla Model 3", "my office", "my boat", "the sliding glass doors in my living room", "not sure, what do you recommend?", "I want it dark", "two cars", "everything", "the back window", "my RV", "tnt for my cr-v", "I need help"];
for (const f of firsts) {
  const r = chat(EN, [f]).last;
  ok("first answer no loop: " + f, !OPEN_EN.test(r.text), r.text);
  ok("first answer no fallback: " + f, !/Sean will cover it/.test(r.text), r.text);
  ok("first answer has next step: " + f, /\?/.test(r.text) || /quote form/.test(r.text), r.text);
}
ok("sliding doors is a home answer", /square foot/.test(chat(EN, ["the sliding glass doors in my living room"]).last.text));
for (const f of ["tinte completo para mi SUV", "mi carro", "una troca", "solo las ventanas de enfrente", "mi lancha", "no sé, ¿qué me recomiendas?", "todos los vidrios de mi Tahoe", "la sala de mi casa"]) {
  const r = chat(ES, [f]).last;
  ok("ES first answer no loop: " + f, !OPEN_ES.test(r.text) && !/te la da\./.test(r.text) && /\?/.test(r.text), r.text);
}

// Typos
ok("typo windshield price", /\$150/.test(chat(EN, ["hw mch for windsheild on my tahoe"]).last.text));
ok("typo guarantee", /30 days/.test(chat(EN, ["do u gaurantee ur work"]).last.text));
ok("typo vehicle", /CR-V/.test(chat(EN, ["tnt for my cr-v"]).last.text));

// Boats never get the car price table; heat is not price
for (const q of ["how much to tint my boat windshield", "center console windshield price", "windshield on my yacht", "parabrisas de mi lancha"]) {
  const r = chat(/parabrisas/.test(q) ? ES : EN, [q]).last;
  ok("boat windshield no car price: " + q, !MONEY.test(r.text) && /boat|bote/i.test(r.text), r.text);
}
for (const q of ["how much heat does ceramic tint block", "how much cooler will my car be"]) {
  const r = chat(EN, [q]).last;
  ok("heat not price: " + q, !MONEY.test(r.text) && /cooler/.test(r.text) && !/vehicle size/.test(r.text), r.text);
}

// Complaints: sorry, phone, offer Sean's call. No arguing or promises.
for (const [E, q] of [[EN, "the tint you guys put on my car is bubbling"], [EN, "I'm not happy with the job, I want a refund"], [EN, "my last tint bubbled, who do I talk to"], [ES, "no estoy contento con el trabajo que me hicieron"]]) {
  const c = chat(E, [q]);
  ok("complaint sorry+phone: " + q, /sorry|siento/i.test(c.last.text) && /296-9853/.test(c.last.text) && c.b.state.lead, c.last.text);
  ok("complaint no promise: " + q, !/refund it|redo it free|we'll fix|guarantee|free|gratis|garantía|reembols/i.test(c.last.text), c.last.text);
}
const cl = chat(EN, ["the tint you guys put on my car is peeling", "Dana", "2395551234"]);
ok("complaint lead flagged", cl.last.lead && /^COMPLAINT/.test(cl.last.lead.interest), JSON.stringify(cl.last.lead));
ok("old tint bubbling is removal, not complaint", /old tint/i.test(chat(EN, ["my old tint is bubbling"]).last.text));
ok("office glare is not a complaint", !/sorry/i.test(chat(EN, ["my office has terrible glare on the computer screens"]).last.text));

// Fallback always offers the call or the quote form, and logs locally
Brain.clearUnanswered();
const fb = chat(EN, ["will tint hurt my phone signal? call me at 239-555-7777"]).last;
const fb2 = chat(EN, ["asdfghjkl"]).last;
ok("fallback phone + form", /\(239\) 296-9853/.test(fb2.text) && /free quote form/.test(fb2.text), fb2.text);
const log = Brain.unanswered();
ok("unanswered logged locally", log.length >= 1 && log.some(x => x.q === "asdfghjkl"), JSON.stringify(log));
ok("log redacts numbers", !JSON.stringify(log).includes("555-7777"), JSON.stringify(log));
const saved = globalThis.localStorage; globalThis.localStorage = undefined;
let threw = false; try { chat(EN, ["zzzz qqqq"]); } catch (e) { threw = true; }
ok("no storage: no crash", !threw); globalThis.localStorage = saved;

// Questions in the middle of the intake are answered, then the intake question comes back
const mid = chat(EN, ["how much to tint my car", "2019 Toyota Camry", "wait, how long does it take?"]);
ok("interrupt answered", /depends on the vehicle/.test(mid.last.text) && /any tint on it already\?/i.test(mid.last.text), mid.last.text);
ok("interrupt did not fill intake", mid.b.state.existingTint == null);
const mid2 = chat(EN, ["windshield for my 2020 tacoma", "do you take cards?"]);
ok("payment interrupt keeps intake", /deposit may be required/.test(mid2.last.text) && /any tint on it already\?/i.test(mid2.last.text) && mid2.b.state.existingTint == null, mid2.last.text);
const mides = chat(ES, ["precio del parabrisas", "2022 Toyota Tundra", "¿y cuánto tarda?"]);
ok("ES interrupt", /Depende del vehículo/.test(mides.last.text) && /polarizado\?/.test(mides.last.text), mides.last.text);

// Only sourced facts: no invented prices, hours, brands or warranties
const needsSean = ["how much for full tint on a sedan", "what are your hours", "do you use xpel?", "how much is the deposit", "do you take zelle", "how long is the cure time", "do you offer a 2 year warranty?", "is it a lifetime warranty", "are you insured", "can you come to my house today", "how much to remove old tint", "price per square foot for my house", "do you do ppf", "can I get a discount", "how long does a full tint take", "do you come to me or do I drop it off"];
for (const q of needsSean) {
  const r = chat(EN, [q]).last;
  ok("no invented $: " + q, !MONEY.test(r.text), r.text);
  ok("no 2-year/lifetime claim: " + q, !/\b(2|two)[- ]year|lifetime (warranty|guarantee) (is|on|covers)|we are insured|we're insured|\b\d{1,2}(:\d\d)? ?(am|pm)\b|xpel film|llumar film/i.test(r.text), r.text);
  ok("steers to Sean/quote/call: " + q, /Sean|quote|296-9853|bring it back/.test(r.text), r.text);
}
const war = chat(EN, ["do you guarantee your work?"]).last.text;
ok("guarantee text unchanged", war === KB.en.guarantee.join("\n\n"), war);

// Shared knowledge file: both engines read it, and the brain/kb hold no dollar amounts
ok("EN uses shared KB", require("../public/bot.js").create().handle("do you guarantee your work?").text.indexOf(KB.en.guarantee[0]) === 0);
ok("ES uses shared KB", ES.create().handle("¿Tienen garantía?").text.indexOf(KB.es.guarantee[0]) === 0);
for (const f of ["chat-kb.js", "chat-brain.js"]) ok("no $ amounts in " + f, !/\$\s?\d{2,}/.test(fs.readFileSync(__dirname + "/../public/" + f, "utf8")));
ok("brain makes no network calls", !/fetch\(|XMLHttpRequest|sendBeacon|WebSocket/.test(fs.readFileSync(__dirname + "/../public/chat-brain.js", "utf8")));

// Reflective film for homes: mentioned on home answers, points to the photos, no % or price
for (const [E, msgs] of [[EN, ["my house windows"]], [EN, ["Home"]], [EN, ["what do you charge per square foot for my house windows"]], [EN, ["do you have reflective film for my house?"]], [ES, ["las ventanas de mi casa"]]]) {
  const all = chat(E, msgs).rs.map(r => r.text).join("\n");
  ok("reflective mentioned: " + msgs[0], /reflective film|película reflectiva/i.test(all) && /Reflective film, Naples-area home|Película reflectiva, casa en el área de Naples/.test(all), all);
  ok("reflective no % or $: " + msgs[0], !/\d+ ?%/.test(all) && !MONEY.test(all), all);
}
ok("mirror tint on a car stays a law answer", /reflectivity/.test(chat(EN, ["is mirror tint legal on my car"]).last.text));
console.log(fails ? fails + " failures" : "brain: all passed");
process.exit(fails ? 1 : 0);
