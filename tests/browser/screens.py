# Abnahme-Screenshots der tatsächlichen App: Ansichten × Dark/Light × Desktop/Smartphone.
# Daten: Live-Stand (JOGA_LIVE_BACKUP) plus LAB-Läufe aus der Test-Fixture, nur im lokalen Teststand.
# Aufruf: python3 screens.py <ausgabeordner> [alt]   (alt = App-Version aus ALT_HTML, z. B. „vorher“)
import asyncio, json, os, sys
from playwright.async_api import async_playwright
B='http://localhost:8770'; OUT=sys.argv[1]; ALT=len(sys.argv)>2 and sys.argv[2]=='alt'
os.makedirs(OUT, exist_ok=True)
VIEWS=['heute','content','produktion','analyse','lab-generator','generierungsergebnis','bewegungsbibliothek','insights','speicher-backups']
async def main():
    f=json.load(open(os.environ['JOGA_LIVE_BACKUP'])); doc=json.loads(f['data'])
    runs=json.load(open(os.path.join(os.path.dirname(__file__),'..','fixtures','pipeline_runs_2026-12-06.json')))['runs']
    doc['labEngineRuns']=runs
    async with async_playwright() as p:
        b=await p.chromium.launch(); errs=[]
        r=await (await b.new_context()).request.post(B+'/__seed', data=json.dumps(doc))
        themes=['alt'] if ALT else ['dark','light']
        for th in themes:
            for vp,(w,h,sc) in {'desktop':(1280,860,1),'smartphone':(390,844,2)}.items():
                c=await b.new_context(viewport={'width':w,'height':h}, device_scale_factor=sc)
                await c.add_init_script("localStorage.setItem('joga_pin','4711');"+("" if ALT else "localStorage.setItem('joga_theme','%s');"%th))
                await c.set_extra_http_headers({'x-test-ip':'10.9.1.%d'%(1 if vp=='desktop' else 2)})
                pg=await c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: asyncio.ensure_future(d.dismiss()))
                url=B+('/?alt=1' if ALT else '/')
                async def home():
                    await pg.goto(url); await pg.wait_for_timeout(2200)
                async def shot(name):
                    await pg.wait_for_timeout(500); await pg.screenshot(path=os.path.join(OUT,'%s_%s_%s.png'%(name,th,vp)))
                async def nav(k): await pg.locator('[data-nav=%s]'%k).click(); await pg.wait_for_timeout(500)
                await home(); await shot('heute')
                await nav('content'); await shot('content')
                await nav('produktion'); await shot('produktion')
                await nav('analyse'); await shot('analyse')
                await nav('heute'); await pg.locator('button',has_text='Gezielt generieren').first.click(); await pg.wait_for_timeout(1200); await shot('lab-generator')
                if not await pg.locator('[data-lp-run]').count():
                    d=pg.locator('[data-lp-runs]')
                    if await d.count():
                        if not await d.get_attribute('open'): await d.locator('summary').click()
                        await d.locator('div[style*="cursor: pointer"]').first.click(); await pg.wait_for_timeout(800)
                run=pg.locator('[data-lp-run]').first
                if await run.count(): await run.scroll_into_view_if_needed(); await pg.evaluate("()=>window.scrollBy(0,-70)")
                await shot('generierungsergebnis')
                await pg.locator('[data-lab] .tag',has_text='INSIGHTS').click(); await pg.wait_for_timeout(800); await shot('insights')
                await home(); await pg.locator('[data-lib-btn]').click(); await pg.wait_for_timeout(500)
                mv=pg.locator('main .tag, main button').filter(has_text='MOVES').first
                if await mv.count(): await mv.click(); await pg.wait_for_timeout(500)
                await shot('bewegungsbibliothek')
                await home(); await pg.locator('[data-sync]').click(); await pg.wait_for_selector('[data-bk-list]'); await pg.wait_for_timeout(800)
                await pg.locator('[data-backups]').scroll_into_view_if_needed(); await pg.evaluate("()=>window.scrollBy(0,-220)"); await shot('speicher-backups')
                await c.close()
        print('Seitenfehler:', errs); await b.close()
asyncio.run(main())
