const lead = require("../public/lead.js");
const assert = require("assert");

function up(input) { return lead.buildUpstream(input); }

const marine = up({ name: "Ada", phone: "(239) 555-0100", service: "Marine", property: "28 ft boat", source: "Website quote form" });
assert.strictEqual(marine.service, "Not sure");
assert.ok(marine.property.startsWith("Marine"));
assert.ok(/28 ft boat/.test(marine.property));
assert.ok(/Service selected: Marine/.test(marine.details));
assert.deepStrictEqual(marine.goals, ["Not sure yet"]);
assert.strictEqual(marine.website, "");

const mix = up({ name: "Ada", phone: "2395550100", service: "Not sure / a mix" });
assert.strictEqual(mix.service, "Not sure");
assert.ok(/Not sure \/ a mix/.test(mix.property));

const chat = up({ name: "Mike", phone: "(239) 555-0123", service: "Automotive (2022 Tesla Model Y, Front doors) quote request", topics: "price", source: "AI helper chat" });
assert.strictEqual(chat.service, "Automotive");
assert.ok(/Tesla Model Y/.test(chat.property));
assert.ok(!/Service selected/.test(chat.details));
assert.ok(/Source: AI helper chat/.test(chat.details));

const res = up({ name: "Sam", email: "sam@example.com", service: "Residential" });
assert.strictEqual(res.service, "Residential");
assert.strictEqual(res.email, "sam@example.com");

assert.strictEqual(lead.validateLead({ name: "", phone: "2395550100" }).ok, false);
assert.strictEqual(lead.validateLead({ name: "Ada", phone: "123" }).ok, false);
assert.strictEqual(lead.validateLead({ name: "Ada", phone: "(239) 555-0100" }).ok, true);
assert.strictEqual(lead.validateLead({ name: "Ada", email: "hello@performcoregroup.com" }).ok, true);
assert.strictEqual(lead.isHoneypot({ website: "http://spam.test", name: "Ada" }), true);
assert.strictEqual(lead.isHoneypot({ website: "  ", name: "Ada" }), false);

const longProp = up({ name: "Ada", phone: "2395550100", service: "Automotive", property: "P".repeat(500) });
assert.ok(longProp.property.length <= 300);

console.log("lead tests passed");
