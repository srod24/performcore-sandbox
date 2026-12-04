#!/usr/bin/env python3
"""Builds public/index.html from a saved copy of the live performcoregroup.com page.
Run:  python3 tools/build_page.py
What changes vs the live page (nothing else is touched):
  - noindex, no canonical/OG/JSON-LD (it's a sandbox, not the real site)
  - demo ribbon on top, the "Need a quick answer?" helper at the top of <main>
  - the quote form posts to this sandbox's own /api/quote-demo (NOT the real Supabase function)
  - floating "Need a quick answer?" button, demo footer link
"""
import re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
src = (root / "source" / "live-performcoregroup-2026-12-03.html").read_text()

# 1. head: no SEO tags for the sandbox
src = re.sub(r'\s*<link rel="canonical"[^>]*>', '', src)
src = re.sub(r'\s*<meta property="og:[^>]*>', '', src)
src = re.sub(r'\s*<meta name="twitter:[^>]*>', '', src)
src = re.sub(r'\s*<script type="application/ld\+json".*?</script>', '', src, flags=re.S)
src = re.sub(r'<title>.*?</title>', '<title>PerformCore | Sandbox demo: AI helper</title>', src)
src = re.sub(r'<meta name="description"[^>]*>', '<meta name="robots" content="noindex,nofollow">', src)
src = src.replace('</head>', '  <link rel="stylesheet" href="concierge.css">\n  <script src="demo-api.js"></script>\n</head>')

# 2. the real quote form must NOT reach the real back end
real = re.search(r'var ENDPOINT = "[^"]+";', src).group(0)
src = src.replace(real, 'var ENDPOINT = "api/quote-demo";')
assert 'supabase' not in src, "real endpoint still present"

# 3. ribbon + helper
ribbon = '''<div class="pc-ribbon">SANDBOX DEMO: a copy of performcoregroup.com with an AI helper. Nothing here is sent to anyone. <a href="leads.html">Demo leads (<span id="pc-lead-count">0</span>)</a></div>
'''
helper = '''  <section class="pc-helper" id="pc-helper" aria-labelledby="pc-title">
    <div class="pc-card" id="pc-card">
      <span class="pc-badge"><i></i>PerformCore AI helper</span>
      <h2 class="pc-title" id="pc-title">Need a quick answer?</h2>
      <p class="pc-sub">Ask about price, Florida tint law, or how a job works. Instant answers, no email needed.</p>
      <div class="pc-log" id="pc-log" role="log" aria-live="polite" aria-label="Chat with the PerformCore helper"></div>
      <div class="pc-chips" id="pc-chips"></div>
      <form class="pc-form" id="pc-form" autocomplete="off">
        <button type="button" class="pc-iconbtn" id="pc-mic" hidden aria-label="Ask by voice"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>
        <input class="pc-input" id="pc-input" type="text" enterkeyhint="send" autocomplete="off" autocorrect="on" autocapitalize="sentences" maxlength="300" placeholder="Ask anything…" aria-label="Your question">
        <button type="button" class="pc-iconbtn" id="pc-spk" hidden aria-label="Read answers out loud" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg></button>
        <button type="submit" class="pc-iconbtn pc-send" aria-label="Send"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
      </form>
      <div class="pc-foot"><span>Demo: answers come from PerformCore's site info and Florida's tint rules.</span><a href="leads.html">Leads captured (demo)</a></div>
    </div>
  </section>
'''
src = src.replace('<a class="skip-link" href="#main">Skip to content</a>', ribbon + '<a class="skip-link" href="#main">Skip to content</a>')
src = src.replace('<main id="main" tabindex="-1">\n', '<main id="main" tabindex="-1">\n' + helper, 1)
assert 'id="pc-card"' in src

# 4. quote form note + footer + scripts
src = src.replace('<form class="quote-form" id="quote-form" novalidate>',
  '<p class="pc-demo-note">Sandbox: this form only saves to the demo leads list. Nothing is emailed or sent.</p>\n    <form class="quote-form" id="quote-form" novalidate>')
src = src.replace('</body>', '<button type="button" class="pc-pill" id="pc-pill">Need a quick answer?</button>\n<script src="bot.js"></script>\n<script src="concierge.js"></script>\n</body>')
(root / "public" / "index.html").write_text(src)
print("built public/index.html", len(src), "bytes")
