# D2: Live-Wiederherstellung im Browser (Live-Simulation über die Hauptadresse mit Production-Kontext)
import asyncio, json, re, sys
from playwright.async_api import async_playwright
from pwsync import open_detail, edit, status, wait_status, title
B='http://localhost:8770'; R=[]
def ok(n,c,x=''): R.append(bool(c)); print(('OK  ' if c else 'FEHLER ')+n+(' · '+str(x) if x else ''))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        async def ctx(ip):
            c=await b.new_context(viewport={'width':400,'height':1300}, accept_downloads=True); await c.add_init_script("localStorage.setItem('joga_pin','4711')"); await c.set_extra_http_headers({'x-test-ip':ip}); return c
        # App-Dokument im Teststand erzeugen und als Live-Stand übernehmen
        c0=await ctx('10.7.0.9'); g=await c0.new_page(); await g.goto(B); await g.wait_for_timeout(2500); await open_detail(g); await edit(g,'Basis'); await wait_status(g,'gespeichert')
        raw=await (await g.request.get(B+'/api/data', headers={'x-joga-pin':'4711','x-test-ip':'10.7.0.8'})).text(); await c0.close()
        cA=await ctx('10.7.0.1'); A=await cA.new_page(); errs=[]
        await A.request.get(B+'/__mode?live=1'); await A.request.post(B+'/__live', data=raw); await A.request.get(B+'/__liveflag')
        A.on('pageerror',lambda e: errs.append(str(e))); A.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        async def admin(pg, pin='adm-geheim'):
            await pg.wait_for_selector('[data-admin-dialog] input'); await pg.locator('[data-admin-dialog] input').fill(pin); await pg.locator('[data-admin-dialog] button[type=submit]').click()
        async def panel(pg):
            if not await pg.locator('[data-store-panel]').count(): await pg.locator('[data-sync]').click()
            await pg.wait_for_selector('[data-bk-list]'); await pg.wait_for_timeout(700)
        async def ldoc(): return json.loads(await (await A.request.get(B+'/__ldoc')).text())
        await A.goto(B); await A.wait_for_timeout(2500); await open_detail(A)
        await edit(A,'Live A'); await wait_status(A,'gespeichert')
        await panel(A); await A.locator('[data-bk-create]').click(); await A.wait_for_timeout(1200)
        await edit(A,'Live B'); await wait_status(A,'gespeichert')
        await A.locator('button',has_text='Liste neu laden').first.click(); await A.wait_for_timeout(700)
        st=await A.locator('[data-bk-live-state]').inner_text()
        ok('Schalter aus (Standard): Live-Wiederherstellung „aus“, keine Wiederherstellen-Knöpfe, kein Datei-Upload', st=='aus' and await A.locator('[data-bk-restore]').count()==0 and await A.locator('[data-bk-upload]').count()==0, st)
        # Schalter an (Netlify-Umgebungsvariable)
        await A.request.get(B+'/__liveflag?v=true'); await A.locator('button',has_text='Liste neu laden').first.click(); await A.wait_for_timeout(700)
        st=await A.locator('[data-bk-live-state]').inner_text()
        ok('Schalter an: „freigeschaltet“, Wiederherstellen aus Server-Backups, weiterhin kein Datei-Upload', st=='freigeschaltet' and await A.locator('[data-bk-restore]').count()>0 and await A.locator('[data-bk-upload]').count()==0, st)
        # Zweiter Browser mit dem Stand vor der Wiederherstellung
        cM=await ctx('10.7.0.2'); M=await cM.new_page(); M.on('pageerror',lambda e: errs.append(str(e))); M.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await M.goto(B); await M.wait_for_timeout(2500); await open_detail(M)
        before=(await ldoc())['meta']
        await A.locator('[data-bk-list] > div').filter(has_text='Manuell').first.locator('[data-bk-restore]').click(); await A.wait_for_selector('[data-rs-diff]', timeout=15000)
        d=await A.locator('[data-restore-dialog]').inner_text()
        ok('Vorschau: Prüfung in Ordnung, Auswirkungen auf den Live-Stand, Hinweis auf andere Browser', 'in Ordnung' in d and 'Live-Stand' in d and 'Live-Backup' in d and await A.locator('[data-rs-live-note]').count()==1, d[:240].replace('\n',' | '))
        await A.locator('[data-restore-dialog] input[type=checkbox]').check(); await A.locator('[data-rs-word]').fill('WIEDERHERSTELLEN')
        ok('Bestätigung: Testwort reicht auf Live nicht', await A.locator('[data-rs-go]').is_disabled())
        await A.locator('[data-rs-word]').fill('LIVE WIEDERHERSTELLEN'); ok('   LIVE WIEDERHERSTELLEN aktiviert den Knopf', await A.locator('[data-rs-go]').is_enabled())
        await A.locator('[data-rs-go]').click(); await admin(A, 'falsch'); await A.wait_for_timeout(1200)
        ok('Falsche Admin-PIN: nichts wiederhergestellt', 'Nicht wiederhergestellt' in await A.locator('[data-restore-dialog]').inner_text() and (await ldoc())['meta']['etag']==before['etag'])
        await A.locator('[data-rs-go]').click(); await admin(A); await A.wait_for_selector('[data-rs-done]', timeout=15000)
        L=await ldoc(); pre=[k for k in L['backups'] if k.startswith('backups/pre-restore/')]
        ok('Wiederhergestellt: Live-Stand = Backup (Live A), neue Revision, geprüfte Vorab-Sicherung', 'Live A' in L['titles'] and 'Live B' not in L['titles'] and L['meta']['metadata']['rev']==before['metadata']['rev']+1 and len(pre)==1, (L['meta']['metadata'], pre))
        ok('   Teststand unberührt', L['test']>0)
        await A.locator('[data-restore-dialog] button',has_text='schließen').click(); await A.wait_for_timeout(500); await open_detail(A)
        ok('   App zeigt den wiederhergestellten Stand, Status gespeichert', await title(A)=='Live A' and await status(A)=='gespeichert', (await title(A), await status(A)))
        # Anderer Browser speichert mit altem Stand
        await edit(M,'M nach Restore'); st_m=await wait_status(M,'Konflikt')
        ok('Anderer Browser: Speichern wird als Konflikt abgelehnt, mit Hinweis auf die Wiederherstellung, Eingabe bleibt', 'Konflikt' in st_m and await M.locator('[data-sync-restored]').count()==1 and await title(M)=='M nach Restore', st_m)
        ok('   Live-Stand bleibt wiederhergestellt', 'Live A' in (await ldoc())['titles'])
        await M.locator('[data-sync-conflict] button',has_text='Serverstand laden').click(); await M.wait_for_timeout(2500); await open_detail(M)
        ok('   Nach „Serverstand laden“ arbeitet der andere Browser auf dem wiederhergestellten Stand', await title(M)=='Live A' and await status(M)=='gespeichert')
        # Rückgängig über die Vorab-Sicherung, gleiche Bedingungen
        await panel(A); await A.locator('[data-bk-list] > div').filter(has_text='Vor Wiederherstellung').first.locator('[data-bk-restore]').click(); await A.wait_for_selector('[data-rs-diff]', timeout=15000)
        await A.locator('[data-restore-dialog] input[type=checkbox]').check(); await A.locator('[data-rs-word]').fill('LIVE WIEDERHERSTELLEN'); await A.locator('[data-rs-go]').click(); await admin(A); await A.wait_for_selector('[data-rs-done]', timeout=15000)
        ok('Rückkehr über „Vor Wiederherstellung“: wieder Live B, mit eigener Vorab-Sicherung', 'Live B' in (await ldoc())['titles'] and len([k for k in (await ldoc())['backups'] if 'pre-restore' in k])==2 and await A.locator('[data-rs-undo]').count()==1)
        await A.locator('[data-restore-dialog] button',has_text='schließen').click(); await A.wait_for_timeout(500)
        # Ungespeicherte Änderungen blockieren die Live-Wiederherstellung
        await A.request.get(B+'/__fail?m=500'); await open_detail(A); await edit(A,'ungespeichert'); await wait_status(A,'Speicherfehler')
        await panel(A); await A.locator('[data-bk-list] > div').filter(has_text='Manuell').first.locator('[data-bk-restore]').click(); await A.wait_for_selector('[data-rs-diff]', timeout=15000)
        await A.locator('[data-restore-dialog] input[type=checkbox]').check(); await A.locator('[data-rs-word]').fill('LIVE WIEDERHERSTELLEN')
        ok('Ungespeicherte Änderungen: Live-Wiederherstellung gesperrt, bis gespeichert ist', await A.locator('[data-rs-go]').is_disabled())
        await A.locator('[data-restore-dialog] button',has_text='schließen').click(); await A.request.get(B+'/__fail?m='); await A.locator('[data-sync-error] button',has_text='Jetzt erneut versuchen').click(); await wait_status(A,'gespeichert',30)
        # Sofortige Sperre
        await panel(A); await A.locator('[data-bk-lock]').click(); await admin(A); await A.wait_for_timeout(1000)
        st=await A.locator('[data-bk-live-state]').inner_text()
        r=await A.request.post(B+'/api/backup?action=restore&key='+[k for k in (await ldoc())['backups'] if '/manual/' in k][0], headers={'x-joga-pin':'4711','x-joga-admin':'adm-geheim','x-joga-confirm':'LIVE WIEDERHERSTELLEN','x-joga-base-etag':(await ldoc())['meta']['etag'],'x-test-ip':'10.7.0.5'})
        ok('Sofort sperren: Status „gesperrt“, keine Knöpfe, Server lehnt ab (auch direkt mit Admin-PIN)', st=='gesperrt' and await A.locator('[data-bk-restore]').count()==0 and r.status==403 and 'ungespeichert' in (await ldoc())['titles'], (st, r.status))
        await A.locator('[data-bk-log]').click(); await A.wait_for_timeout(700); lg=await A.locator('[data-bk-logview]').inner_text()
        ok('Protokoll zeigt Wiederherstellungen, Ablehnungen und Sperre', lg.count('wiederherstellen · ok')==2 and 'gesperrt · ok' in lg and 'abgelehnt' in lg, lg[:300].replace('\n',' | '))
        ok('Admin-PIN nirgends im Browser gespeichert', 'adm-geheim' not in await A.evaluate("()=>JSON.stringify(localStorage)+JSON.stringify(sessionStorage)+location.href"))
        await A.request.get(B+'/__mode?live=0'); await A.request.get(B+'/__liveflag')
        print('Seitenfehler:', errs); print(sum(R),'von',len(R),'bestanden'); await b.close()
asyncio.run(main())
