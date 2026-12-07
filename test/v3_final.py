import asyncio
from playwright.async_api import async_playwright
URL="https://srod24.github.io/performcore-sandbox/"
D="/workspace/performcore-sandbox/screenshots-keep/"
async def m():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--autoplay-policy=no-user-gesture-required"])
        ctx=await b.new_context(viewport={"width":390,"height":844},device_scale_factor=3,is_mobile=True,has_touch=True,
          user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")
        pg=await ctx.new_page(); errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e)))
        await pg.goto(URL,wait_until="networkidle")
        await pg.wait_for_timeout(800)
        await pg.screenshot(path=D+"PC-V3-iphone-hero.png")
        y=await pg.evaluate("document.querySelector('#video').getBoundingClientRect().top+scrollY")
        await pg.evaluate(f"window.scrollTo(0,{y-90})"); await pg.wait_for_timeout(3000)
        await pg.screenshot(path=D+"PC-V3-iphone-scrolled-watch-the-work.png")
        print("errors",errs,"overflow",await pg.evaluate("document.documentElement.scrollWidth-innerWidth"))
        await b.close()
asyncio.run(m())
