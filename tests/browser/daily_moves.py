# DAILY MOVES (Content → Formate): Bedienung, dauerhafter Produktionsstatus über die bestehende Speicherung, zweites Gerät, Hooks/Moves unverändert
import asyncio, json
from playwright.async_api import async_playwright
from pwsync import doc, status, wait_status, PIN_INIT, B
R=[]
def ok(n,c,x=''): R.append(bool(c)); print(('OK  ' if c else 'FEHLER ')+n+(' · '+str(x) if x else ''))
async def ctx(b, ip, scheme='light', w=400, h=1300):
    c=await b.new_context(viewport={'width':w,'height':h}, color_scheme=scheme); await c.add_init_script(PIN_INIT); await c.set_extra_http_headers({'x-test-ip': ip}); return c
async def to_daily(pg):
    import re
    await pg.locator('nav button, .tabs button, button').filter(has_text=re.compile('^CONTENT$')).first.click(); await pg.wait_for_timeout(300)
    await pg.get_by_role('button', name='Formate', exact=True).click(); await pg.wait_for_timeout(300)
    if not await pg.locator('[data-daily]').count(): await pg.locator('[data-format-daily-toggle]').click(); await pg.wait_for_timeout(300)
async def setstat(pg, rid, s):
    card=pg.locator(f'[data-daily-routine={rid}]')
    if not await card.locator('[data-daily-setstatus]').count(): await card.locator('.dm-top').click()
    await card.locator('[data-daily-setstatus]').get_by_text(s, exact=True).click(); await pg.wait_for_timeout(200)
async def server_dm(pg):
    d=json.loads(await (await pg.request.get(B+'/api/data', headers={'x-joga-pin':'4711','x-test-ip':'10.7.0.9'})).text()); return d.get('dailyMoves')
async def badge(pg, rid): return (await pg.locator(f'[data-daily-routine={rid}] [data-daily-badge]').inner_text()).strip()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); errs=[]
        A=await (await ctx(b,'10.7.0.1')).new_page(); A.on('pageerror',lambda e: errs.append(str(e)))
        await A.goto(B); await A.wait_for_timeout(2500)
        await wait_status(A,'gespeichert')
        import re
        await A.locator('nav button, .tabs button, button').filter(has_text=re.compile('^CONTENT$')).first.click(); await A.wait_for_timeout(300)
        await A.get_by_role('button', name='Formate', exact=True).click(); await A.wait_for_timeout(300)
        ok('Formate: DAILY MOVES steht als Eintrag vor den bestehenden Formaten', await A.locator('[data-format-daily]').count()==1 and await A.locator('[data-daily]').count()==0)
        ok('Formate: bestehende Formate unverändert (Oli geht, Statement, Unterwegs)', all([await A.get_by_text(t, exact=True).count()>=1 for t in ['Oli geht','Statement','Unterwegs']]))
        await to_daily(A)
        ok('50 Routinen in der Liste', await A.locator('[data-daily-routine]').count()==50)
        ok('Zähler: alle offen', 'Offen 50 · Gedreht 0 · Veröffentlicht 0' in await A.locator('[data-daily-counts]').inner_text())
        ok('Kopfzeile ist ein Button mit aria-expanded', await A.locator('[data-daily-routine=dm007] button.dm-top[aria-expanded="false"]').count()==1)
        await A.locator('[data-daily-routine=dm007] .dm-top').click()
        ok('Aufklappen: 5 Bewegungen, Drehskript und Sicherheitshinweis sichtbar', await A.locator('[data-daily-routine=dm007] ol.dm-steps li').count()==5 and await A.locator('[data-daily-routine=dm007] ul.dm-steps li').count()==7 and 'DAILY MOVES 007' in await A.locator('[data-daily-routine=dm007]').inner_text() and 'Drehskript' in await A.locator('[data-daily-routine=dm007]').inner_text() and 'Schwindel' in await A.locator('[data-daily-routine=dm007]').inner_text())
        await A.locator('[data-daily-routine=dm007] .dm-top').click()
        # Filter: Gruppe, Suche
        await A.locator('[data-daily-groups]').get_by_text('Am Boden').click(); ok('Filter „Am Boden“: 10 Routinen', await A.locator('[data-daily-routine]').count()==10)
        await A.locator('[data-daily-groups]').get_by_text('Alle', exact=True).click()
        await A.locator('input.search').fill('Brustkorb'); ok('Suche nach Name', await A.locator('[data-daily-routine]').count()>=1)
        await A.locator('input.search').fill('')
        # Status setzen und dauerhaft speichern
        await setstat(A,'dm007','Gedreht'); await setstat(A,'dm012','Veröffentlicht')
        ok('Badges zeigen den Status', await badge(A,'dm007')=='Gedreht' and await badge(A,'dm012')=='Veröffentlicht')
        ok('Speicherung läuft über die bestehende Datenhaltung (Status „gespeichert“)', await wait_status(A,'gespeichert')=='gespeichert')
        dm=await server_dm(A)
        ok('Server-Dokument enthält dailyMoves.status', dm and dm['status'].get('dm007',{}).get('s')=='Gedreht' and dm['status'].get('dm012',{}).get('s')=='Veröffentlicht', dm and dm.get('status'))
        ok('Offen wird nicht gespeichert', dm and 'dm001' not in dm['status'])
        # Reload und zweites Gerät
        await A.reload(); await A.wait_for_timeout(2500); await to_daily(A)
        ok('Nach Neuladen bleibt der Status', await badge(A,'dm007')=='Gedreht' and await badge(A,'dm012')=='Veröffentlicht')
        Bp=await (await ctx(b,'10.7.0.2','dark',390,844)).new_page(); Bp.on('pageerror',lambda e: errs.append(str(e)))
        await Bp.goto(B); await Bp.wait_for_timeout(2500); await to_daily(Bp)
        ok('Zweites Gerät (Smartphone, Dark) sieht denselben Status', await badge(Bp,'dm007')=='Gedreht' and await badge(Bp,'dm012')=='Veröffentlicht')
        ok('Zähler auf dem zweiten Gerät', 'Offen 48 · Gedreht 1 · Veröffentlicht 1' in await Bp.locator('[data-daily-counts]').inner_text())
        ov=await Bp.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth'); ok('Smartphone: kein horizontales Überlaufen', ov<=0, ov)
        await Bp.locator('[data-daily-status]').get_by_text('Gedreht', exact=True).click(); ok('Statusfilter „Gedreht“', await Bp.locator('[data-daily-routine]').count()==1)
        # Zurück auf Offen
        await Bp.locator('[data-daily-status]').get_by_text('Alle Status').click()
        await setstat(Bp,'dm007','Offen'); await wait_status(Bp,'gespeichert')
        dm=await server_dm(A); ok('Zurück auf Offen entfernt den Eintrag', dm and 'dm007' not in dm['status'] and 'dm012' in dm['status'])
        # Hooks und Moves unverändert
        await Bp.locator('[data-lib-btn]').click(); await Bp.wait_for_timeout(300)
        ok('Bibliothek hat keinen DAILY-MOVES-Punkt mehr', await Bp.locator('[data-lib-nav]').get_by_text('DAILY MOVES').count()==0)
        await Bp.locator('[data-lib-nav]').get_by_text('Moves', exact=True).click(); await Bp.wait_for_timeout(200)
        ok('Moves-Bibliothek unverändert (Suche und Liste)', await Bp.locator('input.search').count()==1 and await Bp.locator('ul.list li.card').count()>=40)
        await Bp.locator('[data-lib-nav]').get_by_text('Hooks', exact=True).click(); await Bp.wait_for_timeout(200)
        ok('Hooks-Bibliothek öffnet', await Bp.locator('[data-lib-nav]').count()==1)
        ok('keine JS-Fehler', not errs, errs)
        await b.close()
    print(f'{sum(R)} von {len(R)} bestanden'); raise SystemExit(0 if all(R) else 1)
if __name__=='__main__': asyncio.run(main())
