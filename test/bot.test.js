const B = require("../public/bot.js");
function run(msgs) { const b = B.create(); const out = []; for (const m of msgs) { const r = b.handle(m); out.push([m, r.text, r.quick, r.lead]); } return out; }
let fails = 0;
function expect(name, msgs, checks) {
  const o = run(msgs); const last = o[o.length - 1];
  const all = o.map(x => x[1]).join("\n");
  for (const [desc, ok] of checks(last, o, all)) if (!ok) { fails++; console.log("FAIL", name, "-", desc, "\n  ->", last[1].slice(0, 300)); }
  if (process.env.V) { console.log("\n### " + name); o.forEach(x => console.log("> " + x[0] + "\n" + x[1] + (x[3] ? "\n[LEAD " + JSON.stringify(x[3]) + "]" : ""))); }
}
// 5 demo questions
expect("Q1 car price", [B.SUGGESTED_QUESTIONS[0]], (l) => [["no $ amount", !/\$\s?\d/.test(l[1])], ["vehicle size", /vehicle size/.test(l[1])], ["asks vehicle", /year, make, model/.test(l[1])]]);
expect("Q1 flow", [B.SUGGESTED_QUESTIONS[0], "2022 Tesla Model Y", "Front doors", "Yes, get my quote", "Mike", "239-555-0123"], (l) => [["lead", !!l[3]], ["name", l[3] && l[3].name === "Mike"], ["phone", l[3] && l[3].phone === "(239) 555-0123"], ["interest", l[3] && /Tesla/.test(l[3].interest) && /front doors/.test(l[3].interest)]]);
expect("Q2 law", [B.SUGGESTED_QUESTIONS[1]], (l) => [["28", /28%/.test(l[1])], ["15", /15%/.test(l[1])], ["6%", /6%/.test(l[1])], ["AS-1", /AS-1/.test(l[1])]]);
expect("Q3 cool house", [B.SUGGESTED_QUESTIONS[2]], (l) => [["AC", /AC runs less/.test(l[1])], ["no pct", !/\d+%/.test(l[1])]]);
expect("Q4 office", [B.SUGGESTED_QUESTIONS[3]], (l) => [["commercial", /offices, gyms and plazas/.test(l[1])], ["bus hours", /business hours/.test(l[1])]]);
expect("Q5 area+process", [B.SUGGESTED_QUESTIONS[4]], (l) => [["lee", /Lee County/.test(l[1])], ["steps", /Site visit and measure/.test(l[1])], ["walkthrough", /Walkthrough/.test(l[1])]]);
// extras
expect("pct 20", ["is 20% legal on my front windows"], (l) => [["no", /darker than Florida allows/.test(l[1])]]);
expect("pct 5 suv", ["can I do 5% limo tint on my suv"], (l) => [["no", /darker than Florida/.test(l[1]) && /below the 6%/.test(l[1])]]);
expect("pct 35", ["35% ok?"], (l) => [["ok", /meets Florida/.test(l[1])]]);
expect("windshield", ["can I tint my whole windshield"], (l) => [["strip", /clear strip/.test(l[1])]]);
expect("ticket", ["will I get a ticket"], (l) => [["infraction", /infraction/.test(l[1])]]);
expect("warranty", ["do you offer a lifetime warranty?"], (l) => [["defer", /rather not guess|don't have/.test(l[1])], ["promise", /redo it free/.test(l[1])], ["no invented", !/lifetime warranty (is|on)/i.test(l[1])]]);
globalThis.PC_CONTENT = { guaranteeFinePrint: "Redo covers dust and bubbles for 30 days. Film maker warranty is separate." };
expect("warranty fine print", ["do you offer a lifetime warranty?"], (l) => [["uses print", /30 days/.test(l[1])], ["no defer", !/don't have the fine print/.test(l[1])]]);
delete globalThis.PC_CONTENT;
expect("brands", ["do you use xpel or llumar?"], (l) => [["defer", /don't have/.test(l[1])]]);
expect("hours", ["what are your hours"], (l) => [["defer", /don't have our hours/.test(l[1])]]);
expect("miami", ["do you tint in miami?"], (l) => [["outside", /outside/.test(l[1])]]);
expect("naples", ["do you serve naples"], (l) => [["yes", /^Yes/.test(l[1])]]);
expect("hello", ["hi"], (l) => [["greet", /AI helper/.test(l[1])]]);
expect("residential price", ["how much to tint my home windows"], (l) => [["sqft", /per square foot/.test(l[1])], ["no $", !/\$\s?\d/.test(l[1])]]);
expect("price generic", ["how much does it cost?", "my home"], (l) => [["sqft", /per square foot/.test(l[1])]]);
expect("hurricane", ["is it hurricane rated"], (l) => [["no promise", /won't promise|don't have/.test(l[1])]]);
expect("callback", ["can someone call me", "Sarah", "(239) 555 9988"], (l) => [["lead", l[3] && l[3].name === "Sarah"]]);
expect("name+phone one msg", ["I want a quote", "I'm Dave 2395551212"], (l) => [["lead", l[3] && l[3].name === "Dave" && l[3].phone === "(239) 555-1212"]]);
expect("bad phone", ["get my quote", "Tom", "12345"], (l) => [["reask", /10-digit/.test(l[1])], ["nolead", !l[3]]]);
expect("question mid-lead", ["get my quote", "what tint is legal in florida?"], (l) => [["answers", /28%/.test(l[1])]]);
expect("never email", ["get my quote", "Tom", "2395550000"], (l) => [["no email ask", !/e-?mail/i.test(run(["get my quote", "Tom"])[1][1])]]);
expect("unknown", ["do you tint boats or aircraft carriers purple?"], (l) => [["no crash", typeof l[1] === "string"]]);
expect("gibberish", ["asdfghjkl"], (l) => [["fallback", /rather not guess/.test(l[1])]]);
expect("removal", ["I need old tint removed"], (l) => [["removal", /old-tint removal/.test(l[1])]]);
expect("are you a bot", ["are you a bot?"], (l) => [["ai", /AI helper/.test(l[1])]]);
// KB prices audit: no dollar amounts anywhere
const src = require("fs").readFileSync(__dirname + "/../public/bot.js", "utf8");
if (/\$\s?\d/.test(src.replace(/\\\$/g, ""))) { fails++; console.log("FAIL: a dollar amount appears in bot.js"); }
console.log(fails ? fails + " failures" : "all passed");
process.exit(fails ? 1 : 0);
