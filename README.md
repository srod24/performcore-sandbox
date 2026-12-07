# PerformCore sandbox: one-page landing page + "Need a quick answer?" AI helper

**Live (sandbox draft, same URL as before):** https://srod24.github.io/performcore-sandbox/  (leads view: `leads.html`)

A demo-only, high-converting ONE-PAGE landing page for PerformCore (Naples, FL; Collier and Lee counties). Not the real
performcoregroup.com. Page order: sticky tap-to-call + phone at top, guarantee hero, "Need a quick answer?" chat,
45-second video slot, problem > agitate > action copy with the guarantee, real-work photo strip, services, how a job runs,
sample reviews, free-quote form, sticky call/quote bar on phones. The only two actions anywhere are **call** or **get a free quote**.

## Swapping in Sean's real photos and video (one line each)
All photo/video boxes are labeled placeholders. At the top of `public/index.html` there is a block:
```js
window.PC_PHOTOS = {
  hero:        "",   // squeegee/Lambo hero        e.g. "photos/hero-lambo-squeegee.jpg"
  video:       "",   // the 45-second .mp4         e.g. "photos/watch-45s.mp4"
  videoPoster: "",   // video cover image (optional)
  street1:     "",   // blue Lambo driving, shot 1
  street2:     "",   // blue Lambo driving, shot 2
  work1:       "",   // heat gun close-up
  work2:       ""    // finished Lambo in the bay
};
```
1. Put the file in `public/photos/`.
2. Put its path between the quotes (e.g. `hero: "photos/hero-lambo-squeegee.jpg"`).
3. Run `tools/publish_pages.sh` (or ask Sage to do it). The placeholder disappears and the photo fills the same slot.
Recommended sizes are printed on each placeholder (hero 1600 px+ wide, work photos 4:3 at 1200 px+, street shots 16:10, video 16:9 mp4 under 50 MB).

## Reviews
The three review cards are **SAMPLE placeholders** (flagged on the card, under the cards, and in an HTML comment). Replace with real Google
reviews before showing the page publicly.

## Open items (need Sean)
- Guarantee fine print (what "redo it free" covers, how long, film-maker warranty). The page says "Ask us for the details with your free quote";
  the chat says it doesn't have the fine print and offers a callback.
- Real photos and the 45-second video; real Google reviews.
- Optional: a prices policy. No prices are on the site, so none are shown; the page and chat always offer a free exact quote.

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
- **Leads are demo only.** (The landing page quote form and the chat both save here.) They are saved in this browser (GitHub Pages mode) or in a JSON file on the server
  (Node mode). Nothing is sent to the real quote form, Supabase, hello@ email, Life HQ, or by email/SMS to anyone.
  The landing page has no connection to the real Supabase quote function.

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
public/            the site (static): index.html, bot.js, concierge.js/css, demo-api.js, leads.html, photos/ (drop real photos here)
server/server.js   optional zero-dependency Node server (shared leads across devices), used by the Fly option
source/            saved copy of the live performcoregroup.com page (the earlier version of this demo was built from it)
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

## V2 restyle (2026-12-07)
Dark premium / exotic-car look built from PerformCore's real brand (performcoregroup.com): charcoal #1E1E1E, graphite, mist, green #4CAF50,
Montserrat headings + Manrope body, and the square logo mark with the green bar. Cut-corner ("angled") buttons, cards and chat panel.
New structure: full-bleed hero photo slot behind the copy, chat docked right under the hero, proof strip (the site's film-sq-ft counter),
2x2 benefit grid (heat, glare, UV, privacy) each ending in a free-quote link, video, numbered problem > agitate > next-step rail,
real-work gallery, service rows, steps, sample reviews, short quote form. Every section ends in the same call + free-quote strip.
Mobile first screen: guarantee headline, one-line proof, big call button, free-quote button, and the "Need a quick answer?" chat.
Previous version kept at source/landing-v1-before-restyle.html.

## V3 real media (2026-12-07)
Frames pulled with ffmpeg from Sean's DJI clips (720p) in /workspace/performcore-media/PerformCore-Lambo-export/.
- Hero: Sean working on the blue Lamborghini, clip 0061 at 0.75s -> photos/hero-lambo-squeegee.jpg (1600x900, 192 KB)
- Street 1: clip 0122 -> photos/street-1.jpg; Street 2: clip 0116 -> photos/street-2.jpg (800x500)
- Work 1: heat gun, clip 0065 -> photos/work-heatgun.jpg; Work 2: car in the shop bay, clip 0059 -> photos/work-finished-lambo.jpg (800x600)
- Video: 32.5 s muted loop montage (0059 shop, 0061 Sean at work, 0065 heat gun, 0115 + 0122 street) -> media/watch-work.mp4 (2.9 MB) + media/watch-work.webm (2.6 MB),
  poster photos/watch-work-poster.jpg. Lazy-loaded: nothing downloads until the clip is near the screen; muted autoplay, loops, pauses when scrolled away.
- ScreenRecording clip: skipped. It is a phone screen recording of the DJI camera app (app controls, settings and timeline on screen), low resolution, not clean footage.
The video-slot heading now reads "Watch the work: 32 seconds on the blue Lamborghini" (it was "45 seconds", but the footage only supports 32 s).
Mobile hero changed to a visible photo band on top with the copy below it (before, the photo sat behind a dark overlay).

## V4 real still photos: commercial + marine (2026-12-07)
Sources: /workspace/performcore-media/PerformCore-web/ (66 photos) and /workspace/performcore-media/PerformCore-new/ (7 commercial/marine photos).
New web files (all 800x600, EXIF stripped):
- photos/work-auto-wagoneer.jpg (IMG_3509, black Jeep Grand Wagoneer): gallery tile "Auto" + Auto service-row thumbnail
- photos/work-commercial-office.jpg (photo-1048, two-story office building with dark window bands): gallery tile "Commercial" + Commercial row thumbnail
- photos/work-marine-boat.jpg (IMG_4591, black boat with windshield at a dock): gallery tile "Marine" + Marine row thumbnail
New Marine service row (wording: "Boat windshields and cabin glass. Free exact written quote.") and a Marine option in the quote form.
The chat bot now recognizes boat/marine questions and answers with the same wording, no price.
Hero unchanged: the blue Lambo with Sean (none of the 73 stills shows Sean working or the blue Lambo).
To swap any of these: change the one line for that slot in the PC_PHOTOS block at the top of public/index.html.
Previous version kept at source/landing-v3-before-v4.html.
