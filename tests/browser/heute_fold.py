# Heute: „Heute produzieren“ und „Offen / gefährdet“ sind ausklappbar (standardmäßig eingeklappt), übrige Bereiche unverändert
import asyncio
from playwright.async_api import async_playwright
from pwsync import wait_status, PIN_INIT, B
R=[]
def ok(n,c,x=''): R.append(bool(c)); print(('OK  ' if c else 'FEHLER ')+n+(' · '+str(x) if x else ''))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); errs=[]
        c=await b.new_context(viewport={'width':400,'height':1300}); await c.add_init_script(PIN_INIT); await c.set_extra_http_headers({'x-test-ip':'10.7.0.21'})
        pg=await c.new_page(); pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto(B); await pg.wait_for_timeout(2500); await wait_status(pg,'gespeichert')
        if not await pg.locator('[data-heute="B"]').count():
            await pg.get_by_role('button', name='Heute', exact=True).first.click(); await pg.wait_for_timeout(400)
        for k,t in (('B','Heute produzieren'),('C','Offen / gefährdet')):
            btn=pg.locator(f'[data-heute="{k}"] button[data-fold="{k}"]')
            ok(f'{t}: Kopfzeile ist ein Button', await btn.count()==1)
            ok(f'{t}: standardmäßig eingeklappt', await btn.get_attribute('aria-expanded')=='false' and await pg.locator(f'[data-heute="{k}"] .hint, [data-heute="{k}"] [data-empty], [data-heute="{k}"] [data-card], [data-heute="{k}"] [data-risk]').count()==0)
            ok(f'{t}: Zusammenfassung sichtbar', len((await btn.inner_text()).strip())>len(t)+3, (await btn.inner_text()).replace('\n',' '))
            await btn.click(); await pg.wait_for_timeout(200)
            ok(f'{t}: klappt auf', await btn.get_attribute('aria-expanded')=='true' and await pg.locator(f'[data-heute="{k}"] .hint').count()==1)
            await btn.click(); await pg.wait_for_timeout(200)
            ok(f'{t}: klappt wieder zu', await btn.get_attribute('aria-expanded')=='false')
        ok('übrige Bereiche bleiben offen (Heute posten, Danach)', await pg.locator('[data-heute="A"] h2').count()==1 and await pg.locator('[data-heute="D"] .hint').count()==1)
        ok('keine JS-Fehler', not errs, errs)
        await b.close()
    print(f'{sum(R)} von {len(R)} bestanden'); raise SystemExit(0 if all(R) else 1)
asyncio.run(main())
