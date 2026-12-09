/* PerformCore helper: rule-based retrieval bot over a small knowledge base.
   Every fact below comes from performcoregroup.com (live site, checked 2026-12-03)
   or from Florida Statutes 316.2952-316.2955 (window tint law).
   NO prices exist on the site, so the bot never quotes one.
   Works in the browser and in Node (for tests). No network calls. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PCBot = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var PHONE = "(239) 296-9853";
  var EMAIL = "hello@performcoregroup.com";

  // ---------- Knowledge base (facts only) ----------
  var KB = {
    greet:
      "Hi! I'm PerformCore's AI helper. Ask me anything about window tint and film: price, Florida law, how a job works. No sign-up needed.",
    about:
      "PerformCore installs window film on **homes, commercial buildings and vehicles** in Naples and across **Collier and Lee counties**.\nFilm helps with heat, glare, UV fading and privacy, and you don't have to replace a single window.",
    auto:
      "Yes, cars, trucks and SUVs are one of our three divisions. We do precision-cut film that blocks UV, cuts glare and keeps your interior cooler, with a clean, factory-sharp look.\nJobs we do: **full vehicle, front doors, windshield strips and old-tint removal**, priced up front by vehicle size.",
    res:
      "Yes, residential is one of our three divisions: homes and new construction, for homeowners, builders and HOAs.\nWe measure on site and price **per square foot by the film you pick**. You can even mix films room by room if it makes sense.",
    com:
      "Yes, commercial is one of our three divisions: **offices, gyms and plazas**, and storefront glass too. We cut heat and glare for tenants and staff, and we schedule around your business hours.\nYou get a written quote, priced per square foot by film type, with every window and film listed before we start. For street-facing glass and storefronts we also have daytime privacy films.",
    mar:
      "Yes, we do marine too: **boat windshields and cabin glass**. We'll give you a free exact written quote for your boat.",
    builder:
      "We work with general contractors, builders, property managers and HOAs in Collier and Lee counties. Film goes in on your schedule, priced by square foot, with **one point of contact for the whole job**.",
    heat:
      "Yes, that's the big reason people do it. Rooms that face the afternoon sun stay cooler, and the AC runs less. It also cuts glare (so you can see screens and TVs at 4 p.m.) and slows UV fading of floors, furniture and art, all without replacing a single window.\nI won't promise an exact savings number, because it depends on your glass, the film and the sun exposure. We measure on site and put every film and square foot on a written quote.",
    heat_auto:
      "Yes. Our automotive film blocks UV, cuts glare and keeps your interior cooler, which matters a lot in the Florida sun.",
    glare:
      "Film cuts glare, so screens and TVs are easy to see even at 4 p.m. when the sun hits the glass. In a car it takes the squint out of driving.",
    uv:
      "Film blocks UV, so floors, furniture and art hold their color longer. That's one of the four main reasons people tint: heat, glare, UV fading and privacy.",
    privacy:
      "We have **daytime privacy films** for street-facing glass and storefronts. I'd rather not over-promise on night-time privacy here; tell us what you want to hide and we'll pick the right film on the quote.",
    security:
      "Security and shatter protection is something you can ask us about; it's one of the options on our quote form. I don't have film specs or ratings in front of me, so I won't promise specifics. The team can go over what's possible for your glass.",
    process:
      "Here's how a job runs:\n**1. Site visit and measure.** We look at the glass, the sun exposure and what's bothering you.\n**2. Written quote.** Priced per square foot by film type, mixing films room by room if it makes sense.\n**3. Clean install.** Glass prepped, film applied, edges trimmed, floors protected.\n**4. Walkthrough.** We check every pane with you and go over cure time and care.\nNo guessing on price: you see every window, film and square foot before we start.",
    guarantee:
      "Our promise: the most thorough window tint in Naples, guaranteed, or we redo it free.",
    areaYes:
      "We serve **Collier and Lee counties**, and we're based in Naples, FL.",
    contact:
      "Call **" + PHONE + "** or email " + EMAIL + ". Or give me your name and number here and the team will reach out.",
    removal:
      "Yes, old-tint removal is one of the jobs we do on vehicles. Bubbling, peeling or purple film can come off and be replaced. Tell us the vehicle and we'll quote it.",
    freeQuote:
      "Quotes are free. Tell us about the glass (home, building or vehicle) and we reply with next steps and a time to measure."
  };

  // Things the site does NOT say. We never guess.
  var DEFER = {
    warranty: "warranty",
    brands: "which film brands and types we use",
    hours: "our hours",
    payment: "payment and deposits",
    timing: "exact scheduling and how long your job will take",
    pricing_detail: "an exact price"
  };

  // ---------- Helpers ----------
  function norm(s) {
    return " " + String(s || "").toLowerCase().replace(/[\u2019']/g, "'").replace(/[^a-z0-9%$'\/.\- ]+/g, " ").replace(/\s+/g, " ").trim() + " ";
  }
  function has(t, re) { return re.test(t); }

  var SVC = {
    auto: /\b(car|cars|truck|trucks|suv|suvs|vehicle|vehicles|sedan|coupe|van|minivan|jeep|tesla|windshield|front doors?|doors|auto|automotive|toyota|ford|chevy|honda|bmw|mercedes|audi|lexus|dodge|ram|f-?150|mustang|corvette|camaro|rv|motorcycle|driving|drive|dashboard)\b/,
    res: /\b(home|homes|house|houses|residential|condo|condos|apartment|villa|lanai|patio|sliding|bedroom|living room|kitchen|my windows|hoa|new construction|pool|garage door)\b/,
    mar: /\b(boat|boats|marine|yacht|yachts|vessel|pontoon|cabin cruiser)\b/,
    com: /\b(office|offices|commercial|storefront|store|shop|restaurant|gym|plaza|tenant|tenants|retail|business|building|salon|clinic|warehouse|property manager)\b/
  };
  function svcOf(t) {
    var hit = [];
    ["mar", "auto", "res", "com"].forEach(function (k) { if (SVC[k].test(t)) hit.push(k); });
    return hit.length === 1 ? hit[0] : (hit[0] || null);
  }

  var LEE = ["cape coral", "fort myers", "ft myers", "ft. myers", "bonita springs", "bonita", "estero", "sanibel", "captiva", "lehigh acres", "lehigh", "san carlos park", "fort myers beach", "pine island", "north fort myers", "matlacha", "lee county"];
  var COLLIER = ["naples", "marco island", "marco", "golden gate", "immokalee", "ave maria", "everglades city", "isles of capri", "vineyards", "pelican bay", "collier county", "collier", "port royal", "olde naples", "north naples", "east naples", "orangetree", "orange tree"];
  var OUTSIDE = ["miami", "tampa", "orlando", "sarasota", "charlotte county", "port charlotte", "punta gorda", "fort lauderdale", "ft lauderdale", "west palm", "palm beach", "jacksonville", "key west", "keys", "broward", "dade", "hendry", "labelle", "clewiston", "venice", "st pete", "st. pete", "atlanta", "georgia", "texas", "new york"];

  function findPlace(t) {
    function f(list) { for (var i = 0; i < list.length; i++) { if (t.indexOf(" " + list[i] + " ") >= 0 || t.indexOf(" " + list[i] + "?") >= 0) return list[i]; } return null; }
    var p;
    if ((p = f(OUTSIDE))) return { kind: "out", name: p };
    if ((p = f(LEE))) return { kind: "lee", name: p };
    if ((p = f(COLLIER))) return { kind: "collier", name: p };
    return null;
  }
  function cap(s) { return s.replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); }).replace(/\bFt\b\.?/, "Fort"); }

  function areaAnswer(t) {
    var p = findPlace(t);
    if (p && p.kind === "lee") return "Yes! " + cap(p.name) + (p.name === "lee county" ? "" : " is in Lee County") + ", and we serve **Collier and Lee counties** from our base in Naples.";
    if (p && p.kind === "collier") return "Yes! " + cap(p.name) + (p.name === "collier county" ? "" : " is in Collier County") + ", and we serve **Collier and Lee counties** from our base in Naples.";
    if (p && p.kind === "out") return "We cover **Collier and Lee counties** (Naples, Fort Myers, Cape Coral and around). " + cap(p.name) + " sounds outside that, so I can't promise it. Call " + PHONE + " and ask the team, they can confirm.";
    return "We serve **Collier and Lee counties**, based in Naples, FL. Tell me your town and I'll tell you if we cover it.";
  }

  // Florida tint law (FS 316.2952-2955). General info only.
  var LAW_BASE =
    "Here are Florida's basics (VLT = how much light gets through, so a bigger number is lighter):\n" +
    "• **Front side windows:** at least **28%** VLT, on any vehicle\n" +
    "• **Back side windows and rear glass:** at least **15%** on cars; at least **6%** on SUVs, trucks and vans\n" +
    "• **Windshield:** only a clear strip across the top, above the AS-1 line\n" +
    "• **Reflectivity:** front sides 25% max, back 35% max\n" +
    "• Readings have a **±3%** tolerance, and installers must put a compliance label on the driver's door jamb.\n" +
    "This is general info, not legal advice. Tell us your vehicle and the look you want, and we can go over shades that fit.";

  function lawAnswer(t, raw) {
    var nums = [];
    var m, re = /(\d{1,2})\s*(%|percent|pct)/g;
    while ((m = re.exec(t))) nums.push(parseInt(m[1], 10));
    if (!nums.length) { var m2 = t.match(/\b(5|8|10|15|20|25|28|30|35|40|50|70)\b(?!\d)/); if (m2 && /(tint|shade|dark|legal|limo|film|%)/.test(t)) nums.push(parseInt(m2[1], 10)); }
    if (/windshield|visor|sun strip|top of the windshield|eyebrow/.test(t) && !nums.length)
      return "Florida allows tint on the windshield only as a **clear strip across the top**, above the AS-1 line (the little mark near the top corner of the glass). Anything lower, in the driver's forward view, isn't allowed. We do windshield strips, so you can get that cool-down legally. This is general info, not legal advice.";
    if (/(ticket|pulled over|police|cop|fine|inspection|sticker|label|certif)/.test(t) && !nums.length)
      return "In Florida, tint that's too dark is a **non-moving traffic infraction** (a ticket). Installers have to put a **compliance label** on the driver's door jamb naming the film and the installer. Readings have a ±3% tolerance. This is general info, not legal advice.\n\nSend us your vehicle and the look you want, and we can go over shades that fit.";
    if (/(reflect|mirror|chrome|metal)/.test(t) && !nums.length)
      return "Florida caps reflectivity at **25% on front side windows** and **35% on back side and rear windows**. So very mirror-looking film is out. This is general info, not legal advice.";
    if (/(medical|exempt)/.test(t))
      return "Florida does have a medical exemption process for darker tint, run through the state, not by installers. Ask the team about it and we'll point you the right way. Otherwise the limits are 28% front sides, 15% (cars) or 6% (SUVs/trucks/vans) behind the driver. General info, not legal advice.";
    if (nums.length) {
      var n = nums[0];
      var lines = [];
      var rear = /(truck|suv|van|pickup|minivan|jeep|crossover|tahoe|suburban|explorer|f-?150|highlander)/.test(t) ? "suv" : (/(sedan|coupe|car|tesla|accord|camry|civic|mustang|corvette|camaro)/.test(t) ? "car" : null);
      if (n >= 28) lines.push("**" + n + "%** meets Florida's minimums on every window of any vehicle (front sides need at least 28%).");
      else {
        lines.push("**" + n + "%** is darker than Florida allows for **front side windows** (minimum 28%, with a ±3% tolerance).");
        if (rear === "suv") lines.push(n >= 6 ? "On an **SUV, truck or van**, " + n + "% is OK on the back sides and rear glass (minimum 6%)." : "It's also below the 6% minimum for the back of an SUV, truck or van.");
        else if (rear === "car") lines.push(n >= 15 ? "On a **car**, " + n + "% is OK on the back sides and rear glass (minimum 15%)." : "On a car it's also below the 15% minimum for back sides and rear glass.");
        else lines.push("Behind the driver, the minimum is **15% on cars** and **6% on SUVs, trucks and vans**, so " + n + "% " + (n >= 15 ? "works on the back of any vehicle." : n >= 6 ? "works on the back of an SUV, truck or van, but not a car." : "is too dark even for the back."));
      }
      lines.push("General info, not legal advice. Tell us your vehicle and we'll go over shades that fit.");
      return lines.join("\n");
    }
    return LAW_BASE;
  }

  // ---------- Intent scoring ----------
  var INTENTS = [
    { id: "greet", w: [[/^ (hi|hello|hey|yo|hiya|howdy|good (morning|afternoon|evening)|sup) ?(there|pc|performcore)? $/, 6]] },
    { id: "thanks", w: [[/\b(thanks|thank you|thx|appreciate|awesome|perfect|great|cool)\b/, 3]] },
    { id: "bye", w: [[/\b(bye|goodbye|see ya|later|that's all|that is all|no more)\b/, 4]] },
    { id: "whoareyou", w: [[/\b(are you|r u) (a |an )?(bot|ai|robot|real|human|person|chatgpt|machine)\b/, 6], [/\bwho (are|r) you\b|\bwhat are you\b|\byour name\b/, 5], [/\bwho am i (talking|speaking|chatting)\b/, 6]] },
    { id: "callback", w: [[/\b(call me|call me back|text me|have someone call|someone call|reach out to me|get back to me|contact me|schedule|book|appointment|set up|set me up|sign me up|come out|send someone|come by|come look|come measure|estimate at|free estimate|i want to (get|book|schedule|do|tint)|i'?d like to (get|book|schedule|tint)|let'?s do it|get started)\b/, 4]] },
    { id: "contact", w: [[/\b(phone number|your number|email address|your email|contact (info|information|you)|how (do|can) i (reach|contact|call)|where are you located|your address|street address|shop address|walk in|walk-in|stop by|drop by|showroom)\b/, 5]] },
    { id: "price", w: [[/\b(how much|price|prices|pricing|cost|costs|costing|quote|estimate|rates?|charge|cheap|cheaper|affordable|expensive|budget|per square foot|per sq|sq ?ft|ballpark|starting at|starting from|\$)\b|\$/, 5], [/\bwhat('s| is| are) (the )?(price|cost|rate)/, 3]] },
    { id: "law", w: [[/\b(legal|illegal|law|laws|ticket|tickets|vlt|limo|pulled over|police|cop|cops|inspection|compliance|allowed|florida|florida's|fl law|state law|regulation|how dark|darkest|too dark|medical exemption|exemption|reflective|mirror|%|percent)\b|%/, 5], [/\b(what|which) (tint|shade|percent|percentage)\b/, 3], [/\bwindshield\b/, 2]] },
    { id: "heat", w: [[/\b(cool|cooler|cooling|heat|hot|ac|a\/c|air condition\w*|energy|electric|electric bill|utility|sun|sunny|warm|temperature|baking|sweat\w*|infrared|ir rejection)\b/, 4], [/\b(really|actually) (work|help|cool|make a difference)\b|\bworth it\b|\bdoes it work\b|\bdoes (window )?(film|tint) (work|help)\b/, 3]] },
    { id: "glare", w: [[/\b(glare|squint\w*|reflection|tv|screen|screens|bright|blinding)\b/, 5]] },
    { id: "uv", w: [[/\b(uv|fade|fading|faded|sun damage|furniture|floors?|flooring|art|artwork|rug|rugs|skin|cancer|bleach\w*)\b/, 5]] },
    { id: "privacy", w: [[/\b(privacy|private|see in|see into|look in|looking in|nosy|neighbors?|peek\w*|frosted|one way|one-way|see through)\b/, 5]] },
    { id: "security", w: [[/\b(security|shatter|shatterproof|break in|break-in|burglar\w*|hurricane|impact|safety film|storm|smash|bullet|crime|intruder|glass break\w*)\b/, 5]] },
    { id: "removal", w: [[/\b(remove|removal|removing|take off|strip off|peel\w*|bubbl\w*|old tint|purple|replace (my )?tint|redo|re-?tint)\b/, 5]] },
    { id: "process", w: [[/\b(how does (it|this|a job|the process) work|how do you|what('s| is) the process|process|steps|what happens|walk me through|how it works|install(ed|ation|ing)?|walkthrough|site visit|measure|measuring|cure|curing|care|clean(ing)?|how does it work|how do jobs? work|what to expect)\b/, 4]] },
    { id: "timing", w: [[/\b(how long|how fast|how soon|when can|availability|available|turnaround|same day|same-day|today|tomorrow|this week|next week|asap|rush|take all day|wait time|lead time|time frame|timeframe|come out)\b/, 4]] },
    { id: "area", w: [[/\b(area|areas|serve|serving|service area|do you (come|go|travel|work|cover|service|tint)|come to|travel to|mobile|located|location|county|counties|collier|lee|nearby|near me|cape coral|fort myers|ft\.? myers|bonita|naples|marco|estero|sanibel|lehigh|immokalee|miami|tampa|orlando|sarasota)\b/, 4]] },
    { id: "warranty", w: [[/\b(warranty|warranties|guarantee|guaranteed|lifetime|covered|coverage)\b/, 6]] },
    { id: "brands", w: [[/\b(brand|brands|xpel|llumar|3m|suntek|ceramic|carbon|film type|types of film|which film|what film|kind of film|quality|nano|hybrid|dyed|metallized|spectral|madico|huper|vlt options|shades? (do|are)|what shades)\b/, 5]] },
    { id: "hours", w: [[/\b(hours|open|opens|closed|close|weekend|weekends|sunday|saturday|monday|friday|business hours|what time)\b/, 4]] },
    { id: "payment", w: [[/\b(pay|payment|payments|deposit|financing|finance|cash|credit card|zelle|venmo|insurance|check|invoice)\b/, 5]] },
    { id: "builder", w: [[/\b(builder|builders|contractor|contractors|developer|developers|new construction|property manager|property managers|hoa|hoas|spec it|gc|general contractor|multi-?family|community)\b/, 5]] },
    { id: "services", w: [[/\b(what do you (do|offer|sell|install)|services|what services|what can you|tell me about|what is performcore|who is performcore|about (you|performcore)|what kind|what types? of)\b/, 4]] },
    { id: "yes", w: [[/^ (yes|yeah|yep|yup|sure|ok|okay|please|sounds good|do it|go ahead|absolutely|definitely|y|yes please|let's do it|lets do it) ?(please|thanks|thank you)? $/, 6]] },
    { id: "no", w: [[/^ (no|nope|nah|no thanks|not now|not yet|maybe later|skip|cancel|never mind|nevermind|stop) ?(thanks|thank you)? $/, 6]] }
  ];

  function scores(t) {
    var out = [];
    INTENTS.forEach(function (it) {
      var s = 0;
      it.w.forEach(function (p) { if (p[0].test(t)) s += p[1]; });
      if (s > 0) out.push({ id: it.id, s: s });
    });
    out.sort(function (a, b) { return b.s - a.s; });
    return out;
  }

  function extractPhone(raw) {
    var digits = String(raw || "").replace(/\D/g, "");
    if (digits.length === 11 && digits[0] === "1") digits = digits.slice(1);
    if (digits.length !== 10) return null;
    return "(" + digits.slice(0, 3) + ") " + digits.slice(3, 6) + "-" + digits.slice(6);
  }
  function extractName(raw) {
    var s = String(raw || "").replace(/[\d()+\-.]{7,}/g, " ").replace(/\s+/g, " ").trim();
    s = s.replace(/^(hi|hello|hey)[, ]+/i, "").replace(/^(my name is|my name's|name is|name's|i am|i'm|im|it's|its|this is|call me|you can call me|the name is)\s+/i, "");
    s = s.replace(/[,.!?]+$/g, "").replace(/\b(and|my (number|phone) is|phone|number)\b.*$/i, "").trim();
    if (!s || s.length > 40 || /\?/.test(s)) return null;
    var words = s.split(" ");
    if (words.length > 4) return null;
    if (!/^[A-Za-z][A-Za-z.'\- ]*$/.test(s)) return null;
    return s.replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); });
  }

  function guaranteeFinePrint() {
    var g = typeof globalThis !== "undefined" ? globalThis : (typeof window !== "undefined" ? window : {});
    var t = g.PC_CONTENT && g.PC_CONTENT.guaranteeFinePrint;
    return t && String(t).trim() ? String(t).trim() : "";
  }

  // ---------- The bot ----------
  function create() {
    var ctx = {
      svc: null, awaiting: null, topics: [], vehicle: null, job: null,
      lead: null, // {step:'name'|'phone', name, phone}
      offered: false, leadsSaved: 0
    };

    function interest() {
      var base = ctx.svc === "auto" ? "Automotive" : ctx.svc === "res" ? "Residential" : ctx.svc === "com" ? "Commercial" : ctx.svc === "mar" ? "Marine" : "General";
      var extra = [];
      if (ctx.vehicle) extra.push(ctx.vehicle);
      if (ctx.job) extra.push(ctx.job);
      return base + (extra.length ? " (" + extra.join(", ") + ")" : "") + " quote request";
    }
    function topicNote() { return ctx.topics.slice(-6).join(", "); }
    function touch(topic) { if (ctx.topics.indexOf(topic) < 0) ctx.topics.push(topic); }

    function quickAfter(extra) {
      return extra || ["Get my exact quote"];
    }

    function startLead(prefix) {
      ctx.lead = { step: "name" };
      ctx.awaiting = null;
      ctx.offered = false;
      return { text: (prefix ? prefix + "\n\n" : "") + "Happy to. What's your name?", quick: [] };
    }

    function offerLead(text, quick) {
      ctx.offered = true;
      return { text: text + "\n\nWant me to take your name and phone number so the team can give you an exact quote?", quick: quick || ["Yes, get my quote"] };
    }

    function defer(topicLabel) {
      return offerLead("I don't have " + topicLabel + " in front of me, and I'd rather not guess. The team can tell you exactly, and your written quote covers the details.", ["Yes, get my quote"]);
    }

    function leadResult(lead) {
      return {
        text: "Thanks, " + lead.name + "! I've saved your request. The team will reach you at **" + lead.phone + "** with an exact quote and a time to measure.\nIn the meantime, anything else I can answer?",
        quick: ["What tint is legal in Florida?", "How does a job work?"],
        lead: { name: lead.name, phone: lead.phone, interest: interest(), topics: topicNote() }
      };
    }

    function core(raw) {
      var t = norm(raw);
      var text = String(raw || "").trim();
      if (!text) return { text: "Type a question, or tap one of the suggestions below.", quick: [] };

      // Update context from this message
      var s = svcOf(t);
      if (s) ctx.svc = s;

      // ----- Lead flow in progress -----
      if (ctx.lead) {
        var ph = extractPhone(text);
        var sc0 = scores(t);
        var top0 = sc0[0];
        if (top0 && top0.id === "no") { ctx.lead = null; return { text: "No problem, no pressure. Ask me anything else, or call " + PHONE + " whenever you're ready.", quick: [] }; }
        if (ctx.lead.step === "name") {
          if (ph) { ctx.lead.phone = ph; }
          var nm = extractName(text);
          var looksQuestion = /\?/.test(text) || /^(how|what|do|does|can|could|is|are|will|why|when|where|which)\b/i.test(text);
          if (nm && !looksQuestion) {
            ctx.lead.name = nm;
            if (ctx.lead.phone) { var L = ctx.lead; ctx.lead = null; ctx.leadsSaved++; return leadResult(L); }
            ctx.lead.step = "phone";
            return { text: "Nice to meet you, " + ctx.lead.name + ". What's the best phone number to reach you?", quick: [] };
          }
          if (!looksQuestion) return { text: "Sorry, I didn't catch a name. What should we call you?", quick: [] };
          // fallthrough: answer the question below, then re-prompt
        } else if (ctx.lead.step === "phone") {
          if (ph) { ctx.lead.phone = ph; var L2 = ctx.lead; ctx.lead = null; ctx.leadsSaved++; return leadResult(L2); }
          if (!/\?/.test(text) && !(top0 && top0.s >= 4)) return { text: "I need a 10-digit phone number so the team can reach you, like (239) 555-0123. What's the best number?", quick: [] };
        }
      }

      var sc = scores(t);
      var top = sc[0];
      var res = null;

      // Awaiting vehicle details (auto price flow)
      if (ctx.awaiting === "vehicle" && !(top && top.s >= 5 && top.id !== "auto")) {
        var vm = text.match(/\b(19|20)\d{2}\b.*|\b(tesla|toyota|honda|ford|chevy|chevrolet|bmw|mercedes|audi|lexus|jeep|dodge|ram|nissan|hyundai|kia|subaru|mazda|volkswagen|vw|gmc|cadillac|acura|infiniti|volvo|porsche|land rover|range rover|rivian|lucid)\b.*/i);
        if (vm || (text.split(" ").length <= 6 && !/\?/.test(text) && !(top && top.s >= 4))) {
          ctx.vehicle = text.replace(/[.!]+$/, "").slice(0, 60);
          ctx.awaiting = "job";
          touch("vehicle: " + ctx.vehicle);
          return { text: "Got it, " + ctx.vehicle + ". Which job are you thinking about?\n• Full vehicle\n• Front doors\n• Windshield strip\n• Old-tint removal\nNot sure is fine too.", quick: ["Full vehicle", "Front doors", "Windshield strip", "Remove old tint", "Not sure yet"] };
        }
        ctx.awaiting = null;
      }
      if (ctx.awaiting === "job" && /\b(full|all (the )?windows|everything|whole|front|doors?|windshield|strip|remov\w+|old tint|not sure|unsure|don'?t know|help me|recommend)\b/.test(t) && !(top && top.s >= 6 && top.id !== "removal")) {
        var job = /full|all|everything|whole/.test(t) ? "full vehicle" : /front|door/.test(t) ? "front doors" : /windshield|strip/.test(t) ? "windshield strip" : /remov|old tint/.test(t) ? "old-tint removal" : "not sure yet";
        ctx.job = job; ctx.awaiting = null; touch("job: " + job);
        var pre = job === "not sure yet" ? "No problem, the team will help you pick." : "Good choice: **" + job + "**.";
        return offerLead(pre + " We price automotive jobs up front by vehicle size, and I don't want to guess a number. The exact quote is free.", ["Yes, get my quote"]);
      }

      // Short yes/no handling
      if (top && top.id === "yes" && (ctx.offered || ctx.awaiting)) {
        if (ctx.offered) return startLead();
      }
      if (top && top.id === "no" && ctx.offered) { ctx.offered = false; return { text: "No problem. Ask me anything else about tint and film, or call " + PHONE + " anytime.", quick: [] }; }
      if (top && top.id === "yes" && !ctx.offered) return { text: "Sure! What would you like to know? You can tap a question below.", quick: SUGGESTED_QUESTIONS.slice(0, 3) };
      if (top && top.id === "no") return { text: "No problem. Ask me anything else about tint and film, or call " + PHONE + " anytime.", quick: [] };

      // Explicit quote/callback words, also "get my quote" chips
      if (/\b(get my (exact )?quote|yes,? get my quote|get a quote|exact quote|free quote)\b/.test(t) || (top && top.id === "callback" && top.s >= 4 && !(top.id === "price"))) {
        // user wants a quote/callback/appointment
        var want = /\b(book|schedule|appointment|come out|come by|send someone|measure)\b/.test(t) ? "Great, let's get you on the list. The team replies with next steps and a time to measure." : "";
        if (ctx.svc === "auto" && !ctx.vehicle) { ctx.awaiting = "vehicle"; return { text: (want ? want + "\n\n" : "") + "What are you driving (year, make, model)? Then I'll grab your name and number.", quick: [] }; }
        return startLead(want);
      }

      // Combined: area + process/timing
      var ids = sc.filter(function (x) { return x.s >= 3; }).map(function (x) { return x.id; });
      var primary = top ? top.id : null;
      var combo = null;
      if (ids.indexOf("area") >= 0 && (ids.indexOf("process") >= 0 || ids.indexOf("timing") >= 0) && !/\b(price|cost|how much)\b/.test(t)) combo = "area+process";
      if (ids.indexOf("area") >= 0 && /\bhow (does|do) (it|this|a job|you|things?)\b.*\bwork\b|\bhow it works\b|\bwhat to expect\b|\bhow does (the )?(process|job)\b/.test(t)) combo = "area+process";

      if (combo === "area+process") {
        touch("area"); touch("process");
        return offerLead(areaAnswer(t) + "\n\n" + KB.process + "\n\nThe fastest first step is a quote request: we reply with next steps and a time to measure.", ["Yes, get my quote"]);
      }

      // Single intent
      switch (primary) {
        case "greet": return { text: KB.greet, quick: SUGGESTED_QUESTIONS.slice(0, 3) };
        case "thanks": return { text: "You're welcome! Anything else I can answer?", quick: [] };
        case "bye": return { text: "Thanks for stopping by! Call " + PHONE + " anytime, or leave your name and number and the team will reach out.", quick: ["Get my exact quote"] };
        case "whoareyou": return { text: "I'm PerformCore's AI helper. I answer from PerformCore's website info and Florida's tint rules, and I'll connect you with the team for anything I can't answer exactly, like firm prices.", quick: [] };
        case "contact": touch("contact"); return offerLead(KB.contact.replace(" Or give me your name and number here and the team will reach out.", ""), ["Yes, get my quote"]);
        case "services": touch("services"); return { text: KB.about + "\n\nThree divisions: **Residential** (homes and new construction), **Commercial** (offices, gyms, plazas) and **Automotive** (cars, trucks and SUVs).", quick: ["How much to tint my car?", "Can you do my office or storefront?"] };
        case "price": return priceAnswer();
        case "law": touch("florida law"); ctx.svc = ctx.svc || "auto"; res = lawAnswer(t, text); return { text: res, quick: ["Get my exact quote"] };
        case "heat":
          touch("heat");
          if (ctx.svc === "auto" && SVC.auto.test(t) && !SVC.res.test(t)) return offerLead(KB.heat_auto + "\n\nJobs we do: full vehicle, front doors, windshield strips and old-tint removal.", ["Yes, get my quote"]);
          return offerLead(KB.heat, ["Yes, get my quote"]);
        case "glare": touch("glare"); return offerLead(KB.glare, ["Yes, get my quote"]);
        case "uv": touch("uv"); return offerLead(KB.uv, ["Yes, get my quote"]);
        case "privacy": touch("privacy"); return offerLead(KB.privacy, ["Yes, get my quote"]);
        case "security": touch("security film"); return offerLead(KB.security, ["Yes, get my quote"]);
        case "removal": touch("tint removal"); ctx.svc = "auto"; ctx.job = "old-tint removal"; ctx.awaiting = "vehicle"; return { text: KB.removal + "\n\nWhat are you driving (year, make, model)?", quick: [] };
        case "process": touch("process"); return offerLead(KB.process, ["Yes, get my quote"]);
        case "timing":
          touch("timing");
          if (/\b(how long|take all day|time frame|timeframe|turnaround|same day|same-day)\b/.test(t)) return offerLead("I don't have job-length times on hand, since it depends on the vehicle or how many windows. We measure first, then the quote and schedule are set. At the walkthrough we go over cure time and care.", ["Yes, get my quote"]);
          return offerLead("The first step is a quote request: we reply with next steps and a time to measure. I can't promise a date from here, but the team will set one with you.", ["Yes, get my quote"]);
        case "area": touch("area"); return offerLead(areaAnswer(t), ["Yes, get my quote"]);
        case "warranty":
          touch("guarantee question");
          var fp = guaranteeFinePrint();
          if (fp) return offerLead("Our promise is simple: **the most thorough window tint in Naples, guaranteed, or we redo it free.**\n" + fp, ["Yes, get my quote"]);
          return offerLead("Our promise is simple: **the most thorough window tint in Naples, guaranteed, or we redo it free.**\nI don't have the fine print in front of me (film maker warranty, what's covered, for how long), so I won't guess. The team will walk you through it with your free quote.", ["Yes, get my quote"]);
        case "brands": touch("film brands question"); return defer("our film brand and type list");
        case "hours": touch("hours question"); return offerLead("I don't have our hours on hand. Call " + PHONE + " or leave your number and the team will get back to you.", ["Yes, get my quote"]);
        case "payment": touch("payment question"); return defer("payment and deposit details");
        case "builder": touch("builders"); return offerLead(KB.builder, ["Yes, get my quote"]);
        case "callback": return startLead();
      }

      // Service-only mentions
      if (s === "auto" || (ctx.svc === "auto" && SVC.auto.test(t))) { touch("automotive"); return offerLead(KB.auto, ["How much to tint my car?", "What tint is legal in Florida?"].slice(0, 1).concat(["Yes, get my quote"])); }
      if (s === "res") { touch("residential"); return offerLead(KB.res, ["Will film really cool my house?", "Yes, get my quote"]); }
      if (s === "com") { touch("commercial"); return offerLead(KB.com, ["Yes, get my quote"]); }
      if (s === "mar") { touch("marine"); return offerLead(KB.mar, ["Yes, get my quote"]); }

      // Bare phone number outside a flow: treat as callback request
      if (extractPhone(text)) {
        var nm2 = extractName(text);
        if (nm2) { ctx.leadsSaved++; return leadResult({ name: nm2, phone: extractPhone(text) }); }
        ctx.lead = { step: "name", phone: extractPhone(text) };
        return { text: "Got your number. What's your name?", quick: [] };
      }

      // Fallback
      touch("other question");
      return offerLead("Good question. I don't have that in front of me, and I'd rather not guess. The team can answer it exactly.", ["Yes, get my quote"]);
    }

    function priceAnswer() {
      touch("pricing");
      if (ctx.svc === "auto") {
        ctx.awaiting = "vehicle";
        return { text: "For cars, trucks and SUVs we **price up front by vehicle size**, so the number depends on what you drive and what you want done: full vehicle, front doors, a windshield strip, or old-tint removal.\nI won't throw out a made-up number. The exact quote is free. What are you driving (year, make, model)?", quick: [] };
      }
      if (ctx.svc === "res") {
        return offerLead("For homes and new construction, film is **priced per square foot by the film you pick**, after we measure on site. You see every window, film and square foot on a written quote before we start.\nI can't give a per-foot number without knowing the glass and film.", ["Yes, get my quote"]);
      }
      if (ctx.svc === "com") {
        return offerLead("For buildings, you get a **written quote priced per square foot by film type**, with every window, film and square foot listed before we start.\nI can't give a number without knowing the glass and film.", ["Yes, get my quote"]);
      }
      if (ctx.svc === "mar") { touch("marine"); return offerLead(KB.mar, ["Yes, get my quote"]); }
      ctx.awaiting = "svcpick";
      return { text: "Happy to help. Pricing depends on the job: cars and trucks are priced up front by vehicle size, and homes and buildings are priced per square foot by film type. I don't want to guess a number, and quotes are free.\nWhat's it for?", quick: ["My car or truck", "My home", "My business"] };
    }

    function handle(raw) {
      var t = norm(raw);
      if (ctx.awaiting === "svcpick") {
        var s = svcOf(t) || (/\bmy car or truck\b/.test(t) ? "auto" : /\bmy home\b/.test(t) ? "res" : /\bmy business\b/.test(t) ? "com" : null);
        if (s) { ctx.svc = s; ctx.awaiting = null; return priceAnswer(); }
        ctx.awaiting = null;
      }
      return core(raw);
    }

    return {
      handle: function (x) { return handle(x); },
      greeting: function () { return { text: KB.greet, quick: SUGGESTED_QUESTIONS.slice() }; },
      state: ctx
    };
  }

  var SUGGESTED_QUESTIONS = [
    "How much to tint my car?",
    "What tint is legal in Florida?",
    "Will film really cool my house?",
    "Can you do my office or storefront?",
    "Do you come to Cape Coral, and how does it work?"
  ];

  return { create: create, SUGGESTED_QUESTIONS: SUGGESTED_QUESTIONS, PHONE: PHONE, EMAIL: EMAIL, _norm: norm, _extractPhone: extractPhone, _extractName: extractName };
});
