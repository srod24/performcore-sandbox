import sys, asyncio
from playwright.async_api import async_playwright
base = sys.argv[1]; out = sys.argv[2]
async def main():
    async with async_playwright() as p:
        try:
            b = await p.webkit.launch(); eng = "webkit"
        except Exception as e:
            b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"]); eng = "chrome"
        print("engine", eng)
        dev = p.devices.get("iPhone 14") or {}
        ctx = await b.new_context(**dev) if eng == "webkit" else await b.new_context(viewport={"width":390,"height":844}, device_scale_factor=3, is_mobile=True, has_touch=True, user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")
        pg = await ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        await pg.goto(base, wait_until="networkidle")
        await pg.screenshot(path=out.replace(".png","-start.png"))
        await pg.tap(".pc-chip >> text=How much to tint my car?")
        await pg.wait_for_timeout(700)
        await pg.fill("#pc-input", "2022 Tesla Model Y")
        await pg.keyboard.press("Enter"); await pg.wait_for_timeout(700)
        await pg.tap(".pc-chip >> text=Front doors"); await pg.wait_for_timeout(700)
        await pg.tap(".pc-chip >> text=Yes, get my quote"); await pg.wait_for_timeout(700)
        await pg.fill("#pc-input", "Mike"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(700)
        await pg.fill("#pc-input", "239-555-0123"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(1200)
        await pg.screenshot(path=out.replace(".png","-lead.png"))
        # ask legal question for the hero screenshot
        await pg.tap(".pc-chip >> text=What tint is legal in Florida?") if await pg.locator(".pc-chip >> text=What tint is legal in Florida?").count() else None
        await pg.wait_for_timeout(800)
        await pg.screenshot(path=out)
        print("overflow-x:", await pg.evaluate("document.documentElement.scrollWidth - window.innerWidth"))
        print("errors:", errs)
        await b.close()
asyncio.run(main())
