# PerformCore website

Production candidate for [performcoregroup.com](https://performcoregroup.com/) (Naples, FL; Collier and Lee counties). Sean signs off before this replaces the live site. Do not run `tools/publish_pages.sh`, do not push `gh-pages`, and do not change DNS from this repo. Mail DNS records (MX, SPF, DKIM, DMARC) stay as they are.

Page order: sticky tap-to-call + phone at top, guarantee hero, "Need a quick answer?" chat, video, problem > agitate > action copy, real-work gallery, the Key West Express ferry clip, services, how a job runs, free-quote form, sticky call/quote bar on phones. The only two actions anywhere are **call** or **get a free quote**. The Marine quote button pre-selects Marine.

The home-job photo stays off the page until Sean adds it at `PC_PHOTOS.home`. Real Google reviews go in `PC_CONTENT.reviews`; an empty list draws no review section. The workmanship guarantee fine print is on the page under the green band and in the footer.

## Leads

The quote form and the chat both post to `POST /api/quote`. The Node server forwards that to the same Supabase edge function the current live form uses (`submit-quote` on project `jovhhdluaxydulcxrtqs`), which writes the `quote_requests` table the sales bot reads. On static hosting at performcoregroup.com there is no Node server, so the browser calls that function directly. The function's browser allowlist is `https://performcoregroup.com`.

The function accepts service values Automotive, Residential, Commercial, and Not sure, plus one goal. Marine and "Not sure / a mix" are stored as **Not sure**, with the real choice written into the property and details (`Service selected: Marine.`). Goals default to "Not sure yet" because this short form does not ask.

A hidden website field is a honeypot. If it is filled, the lead is dropped and the page still says thank you.

Optional email to hello@performcoregroup.com runs only on the Node server, and only when SMTP is configured. See `.env.example`. Nothing in the repo is a secret.

```
LEAD_SINK=live          # production. file = local JSON only, no Supabase, no email
SUBMIT_QUOTE_URL        # default is the live submit-quote function
SMTP_HOST SMTP_PORT SMTP_USER SMTP_PASS
LEAD_NOTIFY_TO          # default hello@performcoregroup.com
LEAD_NOTIFY_FROM        # default PerformCore <hello@performcoregroup.com>
```

### Test a lead without emailing a customer

1. Local only, no Supabase: `LEAD_SINK=file node server/server.js`, submit the form, read `data/leads.json`.
2. One live check, only after Sean says so. `POST /api/quote` with `LEAD_SINK=live` (the default). Use email `hello@performcoregroup.com`, leave phone empty, and put `TEST` in the name, property, and details. Do not use any other address. Then delete that row from `quote_requests`.
3. If hello@ does not get mail, the edge function is not notifying. Set the SMTP variables on the Node host, or add the same notification inside `submit-quote` (the project already has SMTP for `send-invoice`). Static GitHub Pages cannot send mail by itself.

## Domain switch (after sign-off)

The live site is GitHub Pages for `srod24/performcore-site`, with `CNAME` `performcoregroup.com`. Point Pages at this production build only after Sean approves the page. Do not change MX, SPF, DKIM, or DMARC. Do not edit DNS for the website until that sign-off, and do not use `tools/publish_pages.sh` (that script updates the sandbox `gh-pages` branch, not the real domain).

## What Sean still adds

- Three real Google reviews in `window.PC_CONTENT.reviews` (`name`, `place`, `stars`, `text`). An empty list shows no review section.
- The workmanship guarantee fine print is already on the page. Do not replace it with a shorter version.
- A home-job photo: put the file in `public/photos/` and set `PC_PHOTOS.home` to its path. Blank hides the gallery tile and the Home row keeps its number.

## Helper
The chat (`public/bot.js`) is intent matching over a knowledge base. It is not a live model. It remembers whether you asked about a car, home, business, or boat, then walks name and phone into a real lead. The chat opens from a "Need a quick answer?" button. The name is `window.PC_CHAT.name` in `public/index.html` (Sean), shown as "Sean from PerformCore" with his photo (`photos/sean-avatar-96.webp` and `photos/sean-avatar-256.webp`). Replies stay short. If someone asks whether they are talking to a real person, the chat says it is PerformCore's virtual assistant and points them to the quote form so Sean can follow up. It does not claim to be human. Full windshield tint is the only price it quotes: $150 for cars, SUVs, and small or midsize trucks; $175 to $200 for a full-size truck; $200 for heavy-duty trucks (F-250, 2500 and bigger). The final number is confirmed on the quote form. Windshield answers do not mention Florida tint rules. Every other price is "the team will send a quote," with a link to the form. Florida tint rules still answer questions about other windows. Facts come from the live site (checked 2026-12-03, saved in `source/`) and Florida Statutes 316.2952-316.2955. It does not invent brands, hours, timing, or payment terms. Asked about the guarantee, it says the film meets a 95% contamination-free standard, small specks within that are normal, and a free redo within 30 days for bubbles, peeling, lifting, or contamination beyond that, once the job is paid in full.

Suggested questions: how much to tint a car, what tint is legal in Florida, will film cool a house, office or storefront, and Cape Coral / how a job works.

## Layout
```
public/            the site: index.html, bot.js, lead.js, concierge.js/css, robots.txt, sitemap.xml, photos/, media/
server/            Node server: forwards /api/quote, optional SMTP notify
.env.example       environment variables for the Node host. No secrets.
source/            saved copy of the earlier live page
tools/publish_pages.sh  sandbox gh-pages only. Do not use for the real domain.
test/              node test/bot.test.js && node test/lead.test.js && node test/server-lead.test.js && node test/notify.test.js
```

## Run locally
```
LEAD_SINK=file node server/server.js     # http://localhost:8080, leads stay in data/leads.json
node test/bot.test.js
```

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
