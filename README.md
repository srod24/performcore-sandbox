# PerformCore sandbox demo: "Need a quick answer?" AI helper

A **demo-only** one-page copy of https://performcoregroup.com with an instant-answer helper at the top of the page,
modeled on the "AI concierge" play from the Kerner Office video (Bob). It answers customer questions from a small
PerformCore knowledge base and captures a name + phone number as a lead. No GoHighLevel anywhere.

**Live demo:** https://srod24.github.io/performcore-sandbox/  (leads view: `leads.html`)

## What it is and isn't
- **Rule-based, not a live AI model.** No LLM key was available on the box. The bot (`public/bot.js`) is intent matching over
  a knowledge base, with a simple conversation memory (it remembers whether you asked about a car, home or business,
  and walks name -> phone for a lead). It runs entirely in the browser. No data leaves the page.
- **No prices.** performcoregroup.com has no dollar amounts anywhere, so the bot quotes none. For price questions it
  explains how PerformCore prices (cars: up front by vehicle size; homes/buildings: per square foot by film type)
  and offers to take a name and phone for an exact quote.
- **Facts come only from the site** (live page checked 2026-12-03, saved in `source/`) plus Florida tint law
  (Florida Statutes 316.2952-316.2955: front sides 28% min, back/rear 15% cars / 6% SUV-truck-van, windshield strip above
  the AS-1 line, reflectivity 25%/35%, +/-3% tolerance, compliance label on the door jamb).
- Never asks for email. Never invents warranties, brands, hours, timing or payment terms: it says it doesn't have that
  and offers a quote callback instead.
- **Leads are demo only.** They are saved in this browser (GitHub Pages mode) or in a JSON file on the server
  (Node mode). Nothing is sent to the real quote form, Supabase, hello@ email, Life HQ, or by email/SMS to anyone.
  The page's own quote form is re-pointed at the demo store (the real Supabase URL is removed).

## The 5 demo questions (tap-to-ask chips)
1. How much to tint my car?
2. What tint is legal in Florida?
3. Will film really cool my house?
4. Can you do my office or storefront?
5. Do you come to Cape Coral, and how does it work?

Also handled: other Florida legal questions (e.g. "is 20% legal?"), windshield, tickets, privacy, UV, glare, security film,
old-tint removal, builders/HOAs, service area (Collier/Lee towns), process, contact, and "are you a bot?".
Voice: a mic button (speech to text) and a speaker toggle (reads answers aloud) appear when the browser supports the
Web Speech API (iPhone Safari does).

## Layout
```
public/            the site (static): index.html, bot.js, concierge.js/css, demo-api.js, leads.html, images/
server/server.js   optional zero-dependency Node server (shared leads across devices), used by the Fly option
source/            saved copy of the live performcoregroup.com page the demo is built from
tools/build_page.py  rebuilds public/index.html from source/ (re-run if you change the injection)
tools/publish_pages.sh  publishes public/ to the gh-pages branch (GitHub Pages)
test/bot.test.js   knowledge/behaviour tests: node test/bot.test.js
screenshots-keep/  iPhone-size screenshots
Dockerfile, fly.toml   ready for a scale-to-zero Fly app named performcore-sandbox
```

## Run locally
```
node server/server.js          # http://localhost:8080
node test/bot.test.js
```

## Hosting options
- **GitHub Pages (current):** static, free. `tools/publish_pages.sh`. Leads live in the visitor's browser (localStorage),
  so open `leads.html` on the same phone/browser you tested with.
- **Fly.io (ready, not deployed):** `fly launch --no-deploy --copy-config` then `fly volumes create sandboxdata --size 1 --region iad`
  and `fly deploy`. shared-cpu-1x 256MB, auto-stop to zero, 1GB volume for leads: roughly $0.15 to $0.50/month.
  Needs a working FLY_API_TOKEN (none was available in the box environment when this was built).

## Upgrading to a real AI model later
Replace `bot.handle()` with a call to an LLM using the knowledge base in `bot.js` (`KB`, the law rules) as the system
prompt, keeping the rule "never quote a price that is not on the site; offer a quote callback instead".
