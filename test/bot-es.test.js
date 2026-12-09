// Spanish helper checks. Run: node test/bot-es.test.js
const B = require("../public/bot-es.js");
function run(msgs) { const b = B.create(); return msgs.map(m => { const r = b.handle(m); return { m, t: r.text, quick: r.quick, lead: r.lead, intake: r.intake }; }); }
let fails = 0;
function expect(name, msgs, checks) {
  const o = run(msgs), last = o[o.length - 1], all = o.map(x => x.t).join("\n");
  for (const [desc, ok] of checks(last, o, all)) if (!ok) { fails++; console.log("FAIL", name, "-", desc, "\n  ->", last.t.slice(0, 300)); }
}
const noLaw = (t) => !/\b(florida|legal|ilegal|estatuto|multa|infraccion|infracción|limite|límite|vlt)\b/i.test(t);

expect("greeting", [], () => [["hola", /^¡Hola! Soy Sean\./.test(B.create().greeting().messages[0])], ["pregunta", /polarizar/.test(B.create().greeting().messages[1])]]);
expect("ws carro", ["¿Cuánto cuesta el parabrisas de mi sedán?"], l => [["150", /\$150\b/.test(l.t)], ["sin 175", !/\$175/.test(l.t)], ["sin 200", !/\$200/.test(l.t)], ["confirma", /precio final se confirma/.test(l.t)], ["sin ley", noLaw(l.t)]]);
expect("ws f150", ["parabrisas para mi F-150"], l => [["rango", /\$175 a \$200/.test(l.t)], ["sin 150", !/\$150/.test(l.t)], ["sin ley", noLaw(l.t)]]);
expect("ws f250", ["¿Pueden polarizar el parabrisas de una F-250?"], l => [["200", /\$200\b/.test(l.t)], ["sin 150", !/\$150/.test(l.t)], ["sin 175", !/\$175/.test(l.t)]]);
expect("ws general", ["quiero polarizar todo el parabrisas"], l => [["150", /\$150/.test(l.t)], ["rango", /\$175 a \$200/.test(l.t)], ["200", /\$200/.test(l.t)]]);
expect("ws ley", ["¿Es legal polarizar todo el parabrisas en Florida?"], l => [["precio", /\$150/.test(l.t)], ["sin ley", noLaw(l.t)]]);
expect("ws 20%", ["¿Es legal el 20% en el parabrisas?"], l => [["precio", /\$150/.test(l.t)], ["sin ley", noLaw(l.t)]]);
expect("intake", ["precio del parabrisas", "Toyota Tundra 2022", "no", "prefiero ver los tonos cuando llegue"], (l, o) => [
  ["pide año/marca/modelo", /año, la marca y el modelo/.test(o[0].t)],
  ["pregunta polarizado", /polarizado/.test(o[1].t)],
  ["pregunta tono", /oscuro/.test(o[2].t) && /tonos/.test(o[2].t)],
  ["cierra", /formulario de cotización/.test(l.t)],
  ["intake en inglés", /Vehicle: Toyota Tundra 2022/.test(l.intake.details) && /Existing tint: no/.test(l.intake.details) && /look at shades in person/.test(l.intake.details)]]);
expect("polarizado viejo", ["parabrisas", "2019 Honda Civic", "sí, ya tiene polarizado"], l => [["quitar primero", /quitar el polarizado viejo/.test(l.t)], ["intake", l.intake.existingTint === "yes"]]);
expect("lead", ["Quiero mi cotización exacta", "Me llamo María López", "2395550123"], l => [["lead", l.lead && l.lead.name === "María López" && l.lead.phone === "(239) 555-0123"], ["interest en inglés", /quote request$/.test(l.lead.interest)]]);
expect("telefono malo", ["llámame", "Ana", "123"], l => [["pide 10 dígitos", /10 dígitos/.test(l.t)]]);
expect("area", ["¿Atienden Cape Coral y cómo funciona?"], l => [["lee", /condado de Lee/.test(l.t)], ["pasos", /visita y medición/.test(l.t)]]);
expect("miami", ["¿Llegan a Miami?"], l => [["fuera", /fuera de esa zona/.test(l.t)]]);
expect("garantia", ["¿tienen garantía?"], l => [["95", /95%/.test(l.t)], ["30 dias", /30 días/.test(l.t)], ["pagado", /pagado en su totalidad/.test(l.t)]]);
expect("ley 20", ["¿es legal el 20% en las ventanas delanteras?"], l => [["mas oscuro", /más oscuro de lo que permite Florida/.test(l.t)]]);
expect("multa", ["¿me pueden poner una multa?"], l => [["multa", /infracción/.test(l.t)]]);
expect("bot", ["¿eres un robot?"], l => [["honesto", /asistente virtual/.test(l.t)]]);
expect("casa precio", ["¿cuánto cuesta para mi casa?"], l => [["pie cuadrado", /pie cuadrado/.test(l.t)], ["sin $", !/\$\s?\d/.test(l.t)]]);
expect("tarda", ["¿cuánto tardan?"], l => [["no promete fecha", /No puedo prometer una fecha|no tengo/i.test(l.t)]]);
expect("sin marcas", ["¿qué marca de película usan?"], l => [["sin marca inventada", !/\b(xpel|llumar|3m)\b/i.test(l.t)], ["teléfono", /296-9853/.test(l.t)]]);
expect("fallback", ["blablabla zzz"], l => [["teléfono", /296-9853/.test(l.t)], ["formulario", /formulario de cotización/.test(l.t)]]);
if (fails) { console.log(fails + " failed"); process.exit(1); }
console.log("bot-es: all passed");
