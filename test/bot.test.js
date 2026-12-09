const B = require("../public/bot.js");
function run(msgs) { const b = B.create(); const out = []; for (const m of msgs) { const r = b.handle(m); out.push([m, r.text, r.quick, r.lead, r.intake]); } return out; }
let fails = 0;
function expect(name, msgs, checks) {
  const o = run(msgs); const last = o[o.length - 1];
  const all = o.map(x => x[1]).join("\n");
  for (const [desc, ok] of checks(last, o, all)) if (!ok) { fails++; console.log("FAIL", name, "-", desc, "\n  ->", last[1].slice(0, 300)); }
  if (process.env.V) { console.log("\n### " + name); o.forEach(x => console.log("> " + x[0] + "\n" + x[1] + (x[3] ? "\n[LEAD " + JSON.stringify(x[3]) + "]" : ""))); }
}
// 5 demo questions
expect("Q1 car price", [B.SUGGESTED_QUESTIONS[0]], (l) => [["no $ amount", !/\$\s?\d/.test(l[1])], ["vehicle size", /vehicle size/.test(l[1])], ["asks vehicle", /year, make/.test(l[1])]]);
expect("Q1 flow", [B.SUGGESTED_QUESTIONS[0], "2022 Tesla Model Y", "no", "Not sure, I'll look at shades there", "get my quote", "Mike", "239-555-0123"], (l) => [["lead", !!l[3]], ["name", l[3] && l[3].name === "Mike"], ["phone", l[3] && l[3].phone === "(239) 555-0123"], ["tesla", l[3] && /Tesla/.test(l[3].interest)], ["ymm", l[4] && l[4].vehicle === "2022 Tesla Model Y"], ["no tint", l[4] && l[4].existingTint === "no"], ["shade", l[4] && /shades/.test(l[4].shade)]]);
expect("Q2 law", [B.SUGGESTED_QUESTIONS[1]], (l) => [["28", /28%/.test(l[1])], ["15", /15%/.test(l[1])], ["6%", /6%/.test(l[1])], ["no windshield", !/windshield|AS-1/i.test(l[1])]]);
expect("Q3 cool house", [B.SUGGESTED_QUESTIONS[2]], (l) => [["AC", /AC runs less/.test(l[1])], ["no pct", !/\d+%/.test(l[1])]]);
expect("Q4 office", [B.SUGGESTED_QUESTIONS[3]], (l) => [["commercial", /offices, gyms and plazas/i.test(l[1])], ["bus hours", /business hours/i.test(l[1])]]);
expect("Q5 area+process", [B.SUGGESTED_QUESTIONS[4]], (l) => [["lee", /Lee County/.test(l[1])], ["steps", /site visit and measure/i.test(l[1])], ["walkthrough", /walkthrough/i.test(l[1])]]);
// extras
expect("pct 20", ["is 20% legal on my front windows"], (l) => [["no", /darker than Florida allows/.test(l[1])]]);
expect("pct 5 suv", ["can I do 5% limo tint on my suv"], (l) => [["no", /darker than Florida/.test(l[1]) && /below the 6%/.test(l[1])]]);
expect("pct 35", ["35% ok?"], (l) => [["ok", /meets Florida/.test(l[1])]]);
function noLaw(text) { return !/\b(florida|legal|illegal|as-1|statute|allowed|ticket|vlt|compliance|infraction|limit)\b/i.test(text); }
expect("ws sedan", ["How much to tint the windshield on my sedan?"], (l) => [["150", /\$150\b/.test(l[1])], ["no 175", !/\$175/.test(l[1])], ["no 200", !/\$200/.test(l[1])], ["confirm", /final price is confirmed when you request a quote/i.test(l[1])], ["form", /free quote form/i.test(l[1])], ["no law", noLaw(l[1])]]);
expect("ws f150", ["Windshield tint for my F-150"], (l) => [["range", /\$175 to \$200/.test(l[1])], ["no 150", !/\$150/.test(l[1])], ["confirm", /final price is confirmed when you request a quote/i.test(l[1])], ["form", /free quote form/i.test(l[1])], ["no law", noLaw(l[1])]]);
expect("ws f250", ["Can you tint the windshield on an F-250?"], (l) => [["200", /\$200\b/.test(l[1])], ["no 150", !/\$150/.test(l[1])], ["no 175", !/\$175/.test(l[1])], ["confirm", /final price is confirmed when you request a quote/i.test(l[1])], ["form", /free quote form/i.test(l[1])], ["no law", noLaw(l[1])]]);
expect("ws unspecified", ["can I tint my whole windshield"], (l) => [["150", /\$150/.test(l[1])], ["range", /\$175 to \$200/.test(l[1])], ["200", /\$200/.test(l[1])], ["form", /free quote form/i.test(l[1])], ["no law", noLaw(l[1])]]);
expect("ws law bait", ["Is it legal to tint my whole windshield in Florida?"], (l) => [["price", /\$150/.test(l[1])], ["no law", noLaw(l[1])]]);
expect("ws 20pct", ["is 20% legal on my windshield"], (l) => [["price", /\$150/.test(l[1])], ["no darker", !/darker than Florida/.test(l[1])], ["no law", noLaw(l[1])]]);
expect("front doors unlisted", ["how much are front doors on a civic"], (l) => [["no dollar", !/\$\s?\d/.test(l[1])], ["exact price from Sean", /exact price/i.test(l[1])], ["phone", /\(239\) 296-9853/.test(l[1])]]);
expect("ticket", ["will I get a ticket"], (l) => [["infraction", /infraction/.test(l[1])]]);
expect("warranty", ["do you guarantee your work?"], (l) => [["redo", /redo it free/.test(l[1])], ["30", /30 days/.test(l[1])], ["bubbles", /bubbles, peeling, lifting/.test(l[1])], ["paid", /paid in full/.test(l[1])], ["standard", /95%/.test(l[1])], ["specks", /[Ss]mall specks/.test(l[1])], ["no lifetime claim", !/lifetime warranty (is|on)/i.test(l[1])], ["no law", !/AS-1|Florida tint law/.test(l[1])]]);
expect("brands", ["do you use xpel or llumar?"], (l) => [["no brand claim", !/\b(xpel|llumar|3m)\b/i.test(l[1])], ["sean answers", /Sean/.test(l[1])], ["phone", /296-9853/.test(l[1])]]);
expect("hours", ["what are your hours"], (l) => [["no hours invented", !/\b\d{1,2}(:\d\d)?\s?(am|pm)\b/i.test(l[1])], ["phone", /296-9853/.test(l[1])]]);
expect("miami", ["do you tint in miami?"], (l) => [["outside", /outside/.test(l[1])]]);
expect("naples", ["do you serve naples"], (l) => [["yes", /^Yes/.test(l[1])]]);
expect("hello", ["hi"], (l) => [["greet", /Hey! I'm Sean/.test(l[1])], ["ask", /What are you looking to get tinted\?/.test(l[1])], ["two texts", l.messages ? l.messages.length === 2 : true], ["no robot label", !/\b(AI|bot|assistant|demo)\b|How may I assist/i.test(l[1])]]);
expect("residential price", ["how much to tint my home windows"], (l) => [["sqft", /per square foot/.test(l[1])], ["no $", !/\$\s?\d/.test(l[1])]]);
expect("price generic", ["how much does it cost?", "my home"], (l) => [["sqft", /per square foot/.test(l[1])]]);
expect("hurricane", ["is it hurricane rated"], (l) => [["no promise", /won't promise|don't have/.test(l[1])]]);
expect("callback", ["can someone call me", "Sarah", "(239) 555 9988"], (l) => [["lead", l[3] && l[3].name === "Sarah"]]);
expect("name+phone one msg", ["I want a quote", "I'm Dave 2395551212"], (l) => [["lead", l[3] && l[3].name === "Dave" && l[3].phone === "(239) 555-1212"]]);
expect("bad phone", ["get my quote", "Tom", "12345"], (l) => [["reask", /10-digit/.test(l[1])], ["nolead", !l[3]]]);
expect("question mid-lead", ["get my quote", "what tint is legal in florida?"], (l) => [["answers", /28%/.test(l[1])]]);
expect("never email", ["get my quote", "Tom", "2395550000"], (l) => [["no email ask", !/e-?mail/i.test(run(["get my quote", "Tom"])[1][1])]]);
expect("unknown", ["do you tint boats or aircraft carriers purple?"], (l) => [["no crash", typeof l[1] === "string"]]);
expect("gibberish", ["asdfghjkl"], (l) => [["phone", /\(239\) 296-9853/.test(l[1])], ["quote form", /free quote form/.test(l[1])]]);
expect("remembers sedan", ["I've got a sedan", "how much for the windshield?"], (l) => [["150", /\$150\b/.test(l[1])], ["uses sedan", /sedan/i.test(l[1])], ["no law", noLaw(l[1])], ["no reask", !/what are you driving/i.test(l[1])]]);
expect("intake sedan old tint", ["I have a sedan", "the windshield", "2018 Honda Accord", "yes it has old tint", "Not sure, I'll look at shades there"], (l, o) => {
  const price = o[1][1], old = o[3][1], done = o[4][1], info = l[4];
  return [
    ["price", /\$150\b/.test(price) && noLaw(price)],
    ["asks ymm", /year, make, and model/.test(price)],
    ["removal", /come off first/.test(old) && /quote/.test(old) && !/\$\s?\d/.test(old)],
    ["moves on", /free quote form/.test(done)],
    ["vehicle", info && info.vehicle === "2018 Honda Accord"],
    ["existing", info && info.existingTint === "yes"],
    ["shade", info && /shades in person/.test(info.shade)],
    ["details", info && /Existing tint: yes/.test(info.details) && /Shade:/.test(info.details)]
  ];
});
expect("removal", ["I need old tint removed"], (l) => [["removal", /old tint/i.test(l[1])], ["asks vehicle", /year, make and model/.test(l[1])]]);
expect("are you a bot", ["are you a bot?"], (l) => [["honest", /virtual assistant/.test(l[1])], ["sean", /Sean/.test(l[1])], ["form", /free quote form/.test(l[1])], ["not human", !/I'?m (a )?(real )?(human|person)|I am human|yes,? I'?m real/i.test(l[1])]]);
expect("are you real", ["are you a real person?"], (l) => [["honest", /virtual assistant/.test(l[1])], ["not human", !/I'?m (a )?human|I'?m a real person/i.test(l[1])]]);
expect("who are you", ["who are you?"], (l) => [["name", /I'm Sean/.test(l[1])], ["no assistant label", !/virtual assistant|\bAI\b|\bbot\b/i.test(l[1])]]);
globalThis.PC_CHAT = { name: "Sam" };
expect("rename chat", ["hi"], (l) => [["sam", /I'm Sam/.test(l[1])]]);
delete globalThis.PC_CHAT;
// Only the full-windshield prices may appear as dollar amounts.
const src = require("fs").readFileSync(__dirname + "/../public/bot.js", "utf8");
const amounts = src.match(/\$\s?\d+/g) || [];
const allowed = { "$150": 1, "$175": 1, "$200": 1 };
const badMoney = amounts.filter((m) => !allowed[m.replace(/\s/g, "")]);
if (!amounts.length || badMoney.length) { fails++; console.log("FAIL money", amounts, badMoney); }
if (/AS-1|clear strip|legally/.test(src)) { fails++; console.log("FAIL: windshield legality wording is still in bot.js"); }
console.log(fails ? fails + " failures" : "all passed");
process.exit(fails ? 1 : 0);
