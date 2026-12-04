import sys, asyncio
from playwright.async_api import async_playwright
url = sys.argv[1]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width":390,"height":844}, device_scale_factor=3, is_mobile=True, has_touch=True,
            user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")
        pg = await ctx.new_page(); errs=[]
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(url, wait_until="networkidle")
        await pg.tap(".pc-chip >> text=How much to tint my car?"); await pg.wait_for_timeout(700)
        await pg.fill("#pc-input", "2022 Tesla Model Y"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(800)
        await pg.screenshot(path="/workspace/performcore-sandbox/screenshots-keep/iphone-chat-car-price.png")
        await pg.tap(".pc-chip >> text=Front doors"); await pg.wait_for_timeout(600)
        await pg.tap(".pc-chip >> text=Yes, get my quote"); await pg.wait_for_timeout(600)
        await pg.fill("#pc-input", "Mike"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(600)
        await pg.fill("#pc-input", "239-555-0123"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(900)
        await pg.screenshot(path="/workspace/performcore-sandbox/screenshots-keep/iphone-lead-captured.png")
        await pg.goto(url.rstrip("/") + "/leads.html", wait_until="networkidle"); await pg.wait_for_timeout(500)
        await pg.screenshot(path="/workspace/performcore-sandbox/screenshots-keep/iphone-leads-view.png")
        print("errors", errs)
        await b.close()
asyncio.run(main())
