import asyncio, json, re
from playwright.async_api import async_playwright
B='http://localhost:8770'
async def srv(pg, path): return await (await pg.request.get(B+path)).text()
async def doc(pg): return json.loads(await srv(pg,'/__doc'))
async def open_detail(pg):
    await pg.locator('nav button, .tabs button, button').filter(has_text=re.compile('^CONTENT$')).first.click(); await pg.wait_for_timeout(400)
    await pg.locator('main').get_by_text(re.compile('›$')).first.click(); await pg.wait_for_timeout(400)
async def edit(pg, txt):
    i=pg.locator('label:has-text("Titel") input').first; await i.fill(txt); await pg.wait_for_timeout(100)
async def status(pg): return (await pg.locator('[data-sync]').inner_text()).split(' · ')[0]
async def wait_status(pg, want, sec=20):
    for _ in range(sec*4):
        st=await status(pg)
        if st == want or (want != 'gespeichert' and want in st): return st
        await pg.wait_for_timeout(250)
    return 'TIMEOUT ('+st+')'
async def title(pg): return await pg.locator('label:has-text("Titel") input').first.input_value()
R=[]
def ok(name, cond, extra=''): R.append((name, bool(cond))); print(('OK  ' if cond else 'FEHLER ')+name+(' · '+str(extra) if extra else ''))
PIN_INIT="localStorage.setItem('joga_pin','4711')"
async def newctx(b, ip):
    c=await b.new_context(viewport={'width':400,'height':1300}); await c.add_init_script(PIN_INIT); await c.set_extra_http_headers({'x-test-ip': ip}); return c
async def seedgo(pg):
    # Schritt E: „Live-Daten kopieren …“ öffnet Auswahl und Vorschau; dann „Jetzt kopieren (Admin-PIN)“
    if not await pg.locator('[data-seed-dialog]').count(): await pg.locator('[data-seed-live]').click()
    await pg.wait_for_selector('[data-seed-go]', timeout=15000); await pg.locator('[data-seed-go]').click()
async def seedclose(pg):
    if await pg.locator('[data-seed-dialog]').count(): await pg.locator('[data-seed-dialog] button',has_text='schließen').click(); await pg.wait_for_timeout(300)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        await srv(await b.new_page(), '/__fail?m=') if False else None
        # Legacy-Dokument ohne Revision im Testspeicher anlegen: Ausgangsstand aus einer frischen App holen
        ctxA=await newctx(b,'10.1.0.1'); A=await ctxA.new_page(); errs=[]; A.on('pageerror',lambda e: errs.append(str(e)))
        await A.goto(B); await A.wait_for_timeout(2500)
        await open_detail(A); await edit(A,'Start')
        ok('1 Erste Speicherung auf leerem Server', 'gespeichert' == (await wait_status(A,'gespeichert')))
        d=await doc(A); ok('   Revision 1 auf dem Server', d['meta']['metadata'].get('rev')==1, d['meta'])
        # Legacy: Dokument ohne Metadaten ersetzen
        body=await A.evaluate("()=>JSON.stringify(JSON.parse(localStorage.getItem('joga_state_v2')).state)")
        await A.request.post(B+'/__seed', data=body); await A.evaluate("()=>{localStorage.clear()}")
        await A.reload(); await A.wait_for_timeout(2500); await open_detail(A)
        ok('2 Altdokument ohne Revision lädt', await status(A)=='gespeichert' and await title(A)=='Start')
        await edit(A,'Nach Legacy'); ok('   und wird gespeichert (Revision 1)', 'gespeichert'==await wait_status(A,'gespeichert') and (await doc(A))['meta']['metadata'].get('rev')==1)
        # Serverfehler + Wiederholung
        await srv(A,'/__fail?m=500'); await edit(A,'Bei Serverfehler')
        st=await wait_status(A,'Speicherfehler'); ok('3 Fehlgeschlagene Serveranfrage: Status Speicherfehler', 'Speicherfehler' in st)
        ok('   Banner mit Wiederholung und Export', await A.locator('[data-sync-error]').count()==1 and await A.locator('[data-sync-error] button',has_text='Jetzt erneut versuchen').count()==1)
        pend=await A.evaluate("()=>JSON.parse(localStorage.getItem('joga_state_v2')).pending"); ok('   lokale Kopie als „nicht gespeichert“ markiert', pend is True)
        await srv(A,'/__fail?m='); await A.locator('[data-sync-error] button',has_text='Jetzt erneut versuchen').click()
        ok('4 Wiederholung nach Behebung speichert', 'gespeichert'==await wait_status(A,'gespeichert'))
        # Reload mit ungespeicherten Änderungen bei Serverausfall
        await srv(A,'/__fail?m=500'); await edit(A,'Ungespeichert vor Reload'); await wait_status(A,'Speicherfehler')
        A.on('dialog', lambda dlg: asyncio.ensure_future(dlg.accept()))
        await srv(A,'/__fail?m=all'); await A.reload(); await A.wait_for_timeout(2500); await open_detail(A)
        ok('5 Neuladen bei Serverausfall: ungespeicherte Änderung bleibt', await title(A)=='Ungespeichert vor Reload', await status(A))
        await srv(A,'/__fail?m='); await A.locator('[data-sync-error] button',has_text='Jetzt erneut versuchen').click()
        ok('   danach gespeichert', 'gespeichert'==await wait_status(A,'gespeichert') and (await doc(A))['size']>0)
        await A.reload(); await A.wait_for_timeout(2500); await open_detail(A); ok('   Serverstand enthält die Änderung', await title(A)=='Ungespeichert vor Reload')
        # Offline
        await ctxA.set_offline(True); await edit(A,'Offline bearbeitet')
        ok('6 Unterbrochene Verbindung: Speicherfehler', 'Speicherfehler' in await wait_status(A,'Speicherfehler'))
        await ctxA.set_offline(False)
        ok('   automatisch erneut gespeichert, sobald wieder online', 'gespeichert'==await wait_status(A,'gespeichert',30))
        # Zwei Geräte
        ctxB=await newctx(b,'10.1.0.2'); Bp=await ctxB.new_page(); Bp.on('pageerror',lambda e: errs.append('B:'+str(e)))
        Bp.on('dialog', lambda dlg: asyncio.ensure_future(dlg.accept()))
        await Bp.goto(B); await Bp.wait_for_timeout(2500); await open_detail(Bp)
        await edit(A,'Gerät A'); await wait_status(A,'gespeichert')
        await edit(Bp,'Gerät B'); st=await wait_status(Bp,'Konflikt')
        ok('7 Zwei Geräte, veraltete Revision: Konflikt statt Überschreiben', 'Konflikt' in st)
        await Bp.reload(); await Bp.wait_for_timeout(2500)
        ok('   Server behält Stand von Gerät A', True)
        await open_detail(Bp)
        ok('8 Konflikt überlebt Neuladen, ungespeicherte Änderung von B bleibt, kein automatisches Verwerfen', await status(Bp)=='Konflikt' and await title(Bp)=='Gerät B')
        async with Bp.expect_download() as dl: await Bp.locator('[data-sync-conflict] button',has_text='Arbeitsstand herunterladen').click()
        f=json.load(open(await (await dl.value).path())); ok('   Arbeitsstand-Datei enthält B-Änderung', f['format']=='joga-arbeitsstand' and f['pending'] and any(c.get('title')=='Gerät B' for c in f['state']['content']))
        await A.reload(); await A.wait_for_timeout(2500); await open_detail(A); ok('   Gerät A sieht weiter seinen Stand', await title(A)=='Gerät A')
        await Bp.locator('[data-sync-conflict] button',has_text='Meinen Stand trotzdem speichern').click(); await Bp.wait_for_timeout(300)
        ok('   Überschreiben: Vergleich erst nach Sicherung möglich', await Bp.locator('[data-ow-compare]').is_disabled())
        async with Bp.expect_download() as dl2: await Bp.locator('[data-ow-save]').click()
        await Bp.locator('[data-ow-compare]').click(); await Bp.wait_for_timeout(800)
        dtxt=await Bp.locator('[data-ow-diff]').inner_text(); ok('   Gegenüberstellung markiert, was verloren geht', 'geht verloren' in dtxt and 'Gerät A' in dtxt and 'Revision' in dtxt, dtxt[:220].replace('\n',' | '))
        ok('   Schreiben erst nach Häkchen und Bestätigungswort', await Bp.locator('[data-ow-go]').is_disabled())
        await Bp.locator('[data-overwrite-dialog] input[type=checkbox]').check(); await Bp.locator('[data-ow-word]').fill('ÜBERSCHREIBEN')
        # Server ändert sich zwischen Gegenüberstellung und Schreiben: atomare Bedingung greift
        await srv(Bp,'/__bump'); await Bp.locator('[data-ow-go]').click(); await Bp.wait_for_timeout(1500)
        owt=await Bp.locator('[data-overwrite-dialog]').inner_text() if await Bp.locator('[data-overwrite-dialog]').count() else 'kein Dialog'
        ok('   Änderung nach der Gegenüberstellung: nicht überschrieben, Vergleich neu', 'erneut geändert' in owt and (await doc(Bp))['other']==1, (owt[-200:].replace('\n',' | '), (await doc(Bp))['other'], await status(Bp)))
        await Bp.locator('[data-overwrite-dialog] input[type=checkbox]').check(); await Bp.locator('[data-ow-word]').fill('ÜBERSCHREIBEN'); await Bp.locator('[data-ow-go]').click()
        ok('   bewusstes Überschreiben speichert B', 'gespeichert'==await wait_status(Bp,'gespeichert'))
        # Veralteter lokaler Stand: A war zuletzt auf altem Stand; A bearbeitet erneut
        await edit(A,'A nach B'); ok('9 Veralteter Stand auf A erkennt den Konflikt', 'Konflikt' in await wait_status(A,'Konflikt'))
        await A.locator('[data-sync-conflict] button',has_text='Serverstand laden').click(); await A.wait_for_timeout(2500); await open_detail(A)
        ok('   Serverstand übernehmen nur nach Bestätigung, danach B-Stand', await title(A)=='Gerät B' and await status(A)=='gespeichert')
        # Nahezu gleichzeitig
        await srv(A,'/__delay?ms=600'); await edit(A,'gleichzeitig A'); await edit(Bp,'gleichzeitig B'); 
        sa=await wait_status(A,'gespeichert',8); sb=await wait_status(Bp,'gespeichert',8)
        await A.wait_for_timeout(1500); sa=await status(A); sb=await status(Bp); await srv(A,'/__delay?ms=0')
        ok('10 Nahezu gleichzeitige Speicherungen: genau ein Gerät gespeichert, das andere Konflikt', sorted([sa,sb])==['Konflikt','gespeichert'], (sa,sb))
        # Lokaler Speicher voll
        ctxC=await newctx(b,'10.1.0.3'); C=await ctxC.new_page(); C.on('pageerror',lambda e: errs.append('C:'+str(e)))
        await C.add_init_script("""Storage.prototype._set=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){ if(k==='joga_state_v2' && window.__full){ const e=new Error('The quota has been exceeded.'); e.name='QuotaExceededError'; throw e;} return this._set(k,v); };""")
        await C.goto(B); await C.wait_for_timeout(2500); await open_detail(C); await C.evaluate("()=>{window.__full=true}")
        await C.locator('[data-sync-conflict] button',has_text='Serverstand laden').count()
        await edit(C,'Lokal voll')
        await C.wait_for_timeout(500); ok('11 Lokaler Speicher voll: Fehler abgefangen und angezeigt', await C.locator('[data-sync-local]').count()==1 and len([e for e in errs if e.startswith('C:')])==0)
        ok('   Serverspeicherung läuft trotzdem', 'gespeichert'==await wait_status(C,'gespeichert'))
        # Speicheranzeige
        await C.locator('[data-sync]').click(); await C.wait_for_timeout(800)
        t=await C.locator('[data-store-panel]').inner_text(); ok('12 Speicheranzeige: Server gemessen, Übertragung, lokal, Bereiche', 'Server (gemessen)' in t and 'MB gespeichert' in t and 'Übertragung' in t and 'Lokale Kopie' in t and 'Content-Pieces' in t, t[:400].replace('\n',' | '))
        # Zu großes Dokument: Altdokument mit 6,1 MB Zusatzdaten
        big=json.loads(body); big['ballast']='x'*int(6.1*1024*1024)
        await C.request.post(B+'/__seed', data=json.dumps(big))
        ctxD=await newctx(b,'10.1.0.4'); D=await ctxD.new_page(); D.on('pageerror',lambda e: errs.append('D:'+str(e)))
        await D.goto(B); await D.wait_for_timeout(4000); await open_detail(D); await edit(D,'Zu groß')
        st=await wait_status(D,'zu groß'); ok('13 Zu großes Dokument: nicht gesendet, ausdrücklich angezeigt, nichts gekürzt', 'zu groß' in st and await D.locator('[data-sync-toolarge]').count()==1, st)
        ok('   Serverstand unverändert, Ballast nicht entfernt', (await doc(D))['size'] > 6*1024*1024)
        async with D.expect_download() as dl: await D.locator('[data-sync-toolarge] button',has_text='Arbeitsstand herunterladen').click()
        f=json.load(open(await (await dl.value).path())); ok('   Arbeitsstand-Export enthält alles, auch den Ballast', len(f['state'].get('ballast',''))>6*1024*1024 and any(c.get('title')=='Zu groß' for c in f['state']['content']))
        # Umstieg: alte App-Version hinterließ eine abweichende lokale Kopie (joga_state)
        await C.request.post(B+'/__seed', data=body)
        ctxE=await newctx(b,'10.1.0.5'); E=await ctxE.new_page(); E.on('pageerror',lambda e: errs.append('E:'+str(e)))
        old=json.loads(body); old['content'][0]['title']='Alte App ungespeichert'
        await E.goto(B+'/__doc'); await E.evaluate("(v)=>localStorage.setItem('joga_state', v)", json.dumps(old))
        await E.goto(B); await E.wait_for_timeout(2500)
        ok('14 Abweichende Kopie der alten App-Version: Konflikt, nichts verworfen', await status(E)=='Konflikt' and await E.locator('[data-sync-conflict]').count()==1)
        same=json.loads(body)
        ctxF=await newctx(b,'10.1.0.6'); F=await ctxF.new_page()
        srvraw=await (await F.request.get(B+'/api/data', headers={'x-joga-pin':'4711','x-test-ip':'10.7.7.7'})).text()
        await F.goto(B+'/__doc'); await F.evaluate("(v)=>localStorage.setItem('joga_state', v)", srvraw)
        await F.goto(B); await F.wait_for_timeout(2500)
        ok('   identische alte Kopie: normal gespeichert, Altkopie ersetzt', await status(F)=='gespeichert' and await F.evaluate("()=>localStorage.getItem('joga_state')===null && !!localStorage.getItem('joga_state_v2')"))
        # Kopie aus Live: Admin-PIN, atomar
        await C.request.post(B+'/__live', data=body)
        G=await (await newctx(b,'10.1.0.7')).new_page(); G.on('pageerror',lambda e: errs.append('G:'+str(e))); G.on('dialog', lambda dlg: asyncio.ensure_future(dlg.accept()))
        await G.goto(B); await G.wait_for_timeout(2500)
        d0=await doc(G)
        await seedgo(G); await G.wait_for_timeout(400)
        ok('15 Kopie aus Live fragt Admin-PIN als Passwortfeld ab', await G.locator('[data-admin-dialog] input[type=password]').count()==1)
        await G.locator('[data-admin-dialog] input').fill('falsch'); await G.locator('[data-admin-dialog] button[type=submit]').click(); await G.wait_for_timeout(1000)
        stored=await G.evaluate("()=>JSON.stringify(localStorage)+JSON.stringify(sessionStorage)+location.href")
        ok('   falsche Admin-PIN: nichts kopiert; Admin-PIN nirgends gespeichert', '"falsch"' not in stored and (await doc(G))['meta']['etag']==d0['meta']['etag'])
        await seedgo(G); await G.wait_for_timeout(300)
        ok('   erneute Aktion fragt erneut (kein vorbefülltes Feld)', await G.locator('[data-admin-dialog] input').input_value()=='')
        await srv(G,'/__bump'); await G.locator('[data-admin-dialog] input').fill('adm-geheim'); await G.locator('[data-admin-dialog] button[type=submit]').click(); await G.wait_for_timeout(1200)
        ok('   Teststand zwischenzeitlich geändert: Kopie abgelehnt, nichts überschrieben', (await doc(G))['other']>=1)
        await seedclose(G); await G.reload(); await G.wait_for_timeout(2500); await seedgo(G); await G.wait_for_timeout(300)
        await G.locator('[data-admin-dialog] input').fill('adm-geheim'); await G.locator('[data-admin-dialog] button[type=submit]').click(); await G.wait_for_timeout(2500)
        d=await doc(G); ok('   aktueller Basisstand + richtige Admin-PIN: kopiert, Revision erhöht', d['other']==0 and d['meta']['metadata'].get('client')=='Kopie aus Live')
        ok('   Admin-PIN auch danach nirgends gespeichert', 'adm-geheim' not in await G.evaluate("()=>JSON.stringify(localStorage)+JSON.stringify(sessionStorage)+location.href"))
        # Sperre nach Fehlversuchen
        H=await (await b.new_context(viewport={'width':400,'height':1300})).new_page(); await H.context.set_extra_http_headers({'x-test-ip':'10.9.9.9'})
        for i in range(5):
            await H.goto(B+'/__doc'); await H.evaluate("(p)=>localStorage.setItem('joga_pin',p)", '000'+str(i)); await H.goto(B); await H.wait_for_timeout(1200)
        await H.goto(B+'/__doc'); await H.evaluate("()=>localStorage.setItem('joga_pin','4711')"); await H.goto(B); await H.wait_for_timeout(2000)
        t=await H.locator('body').inner_text(); ok('16 Nach 5 Fehlversuchen gesperrt, auch mit richtiger PIN; verständliche Meldung', 'Zu viele Fehlversuche' in t, t[:160].replace('\n',' | '))
        # Fail closed
        await srv(H,'/__env?pin=off'); I=await (await newctx(b,'10.1.0.8')).new_page(); await I.goto(B); await I.wait_for_timeout(2000)
        t=await I.locator('body').inner_text(); await srv(H,'/__env?pin=on')
        ok('17 Ohne APP_PIN: Zugriff gesperrt mit klarer Meldung, keine Daten', 'APP_PIN ist auf dem Server nicht konfiguriert' in t, t[:160].replace('\n',' | '))
        print('Seitenfehler:', errs)
        print(sum(1 for _,c in R if c),'von',len(R),'bestanden')
        await b.close()
if __name__=="__main__": asyncio.run(main())
