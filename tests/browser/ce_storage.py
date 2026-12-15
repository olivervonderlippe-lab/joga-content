# Speicherarchitektur S1 im Browser (TEST, lokaler KI-Ersatz, keine bezahlten Aufrufe):
# Umstellung mit Vorab-Sicherung und Verifikation, Übersicht aus dem Index, Laden bei Bedarf, Zwei-Schritt-Speichern mit Statusanzeige,
# Verbindungsabbruch + Neuladen (IndexedDB), verlorene Antwort, Sperre (423), Konflikt zwischen zwei Tabs, unterbrochene Wiederherstellung,
# Backup v2, Wiederherstellung, Rückweg, vollständiger Export.
import asyncio, json, hashlib
from playwright.async_api import async_playwright
from pwsync import wait_status
B='http://localhost:8770'; R=[]
def ok(n,c,x=''): R.append(bool(c)); print(('OK  ' if c else 'FEHLER ')+n+(' · '+str(x) if x else ''))
H={'x-joga-pin':'4711','x-test-ip':'10.7.0.9'}; ADM={**H,'x-joga-admin':'adm-geheim'}
sha=lambda s: hashlib.sha256(s.encode('utf-8')).hexdigest()
async def j(pg, path): return json.loads(await (await pg.request.get(B+path, headers=H)).text())
async def srvdoc(pg): return await j(pg,'/api/data')
async def objs(pg, raw=False): return await j(pg,'/__ceobj'+('?raw=1' if raw else ''))
async def tolab(pg):
    await pg.locator('[data-nav="heute"]').click(); await pg.wait_for_timeout(300)
    await pg.locator('[data-lab-entry] button', has_text='Gezielt generieren').click(); await pg.wait_for_selector('[data-lab]')
    await pg.locator('.lab-nav button', has_text='CONTENT').click(); await pg.wait_for_selector('[data-ce]')
async def wait_done(pg, sec=25):
    for _ in range(sec*4):
        t=await pg.locator('[data-ce-concept]').first.inner_text() if await pg.locator('[data-ce-concept]').count() else ''
        if await pg.locator('[data-ce-title]').count() and 'Läuft' not in t[:10]: return True
        await pg.wait_for_timeout(250)
    return False
async def until(pg, f, sec=20):
    for _ in range(sec*4):
        r=f()
        if asyncio.iscoroutine(r): r=await r
        if r: return True
        await pg.wait_for_timeout(250)
    return False
async def synctext(pg): return await pg.locator('[data-sync]').inner_text()
async def txt(pg, sel): return await pg.locator(sel).first.inner_text() if await pg.locator(sel).count() else ''
def contains(pg, sel, *subs):
    async def f(): t=await txt(pg, sel); return any(x in t for x in subs)
    return f
def saved(pg):
    async def f(): t=await synctext(pg); return t.startswith('gespeichert') and 'Konzepte' not in t
    return f
def count_is(pg, sel, n=None):
    async def f(): k=await pg.locator(sel).count(); return k==n if n is not None else k>0
    return f
def nolock(pg):
    async def f(): return 'lock.json' not in await objs(pg)
    return f
async def panel(pg):
    if not await pg.locator('[data-store-panel]').count(): await pg.locator('[data-sync]').click()
    await pg.wait_for_selector('[data-ce-storage-panel]')
async def idbcount(pg, env='test'):
    return await pg.evaluate("""(env) => new Promise(res => { const r = indexedDB.open('joga-ce-pending-' + env, 1); r.onupgradeneeded = () => r.result.createObjectStore('pending', { keyPath: 'key' });
      r.onsuccess = () => { const t = r.result.transaction('pending', 'readonly').objectStore('pending').count(); t.onsuccess = () => { res(t.result); r.result.close(); }; }; r.onerror = () => res(-1); })""", env)
async def admin(pg, pin='adm-geheim'):
    await pg.wait_for_selector('[data-admin-dialog] input'); await pg.locator('[data-admin-dialog] input').fill(pin); await pg.locator('[data-admin-dialog] button[type=submit]').click()
async def openfirst(pg):
    await tolab(pg)
    if not await pg.locator('[data-ce-list][open]').count(): await pg.locator('[data-ce-list] summary').click()
    await pg.locator('[data-ce-item]').first.click(); return await until(pg, count_is(pg,'[data-ce-title]'))

async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); c=await b.new_context(viewport={'width':420,'height':1500}, accept_downloads=True)
        await c.add_init_script("localStorage.setItem('joga_pin','4711')"); await c.set_extra_http_headers({'x-test-ip':'10.7.0.9'})
        A=await c.new_page(); errs=[]; A.on('pageerror',lambda e: errs.append(str(e))); A.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await A.request.get(B+'/__cestub?mode=ok&delay=200'); await A.request.get(B+'/__cefail')
        await A.goto(B); await A.wait_for_timeout(2500); await tolab(A)
        for txt in ['Mein Körper ist ein alter Klappstuhl', 'Der Kaffee läuft durch, ich bewege mich']:
            await A.locator('[data-ce-starts] button', has_text='EIGENE IDEE').click(); await A.locator('[data-ce-text]').fill(txt); await A.locator('[data-ce-go] button').click(); await wait_done(A)
        await wait_status(A,'gespeichert'); d0=await srvdoc(A); cs0={x['id']: x for x in d0['labConcepts']}
        ok('Ausgangslage eingebettet: 2 Konzeptläufe im Dokument', len(cs0)==2 and not d0.get('ceStore'))
        # ---------- Umstellung ----------
        await panel(A); ok('Speicheranzeige: eingebettet, Umstellen nur TEST angeboten', 'eingebettet' in await A.locator('[data-ce-storage-panel]').inner_text() and await A.locator('[data-ce-migrate]').count()==1)
        await A.locator('[data-ce-migrate]').click(); await until(A, count_is(A,'[data-ce-msg]'))
        await until(A, contains(A,'[data-ce-msg]','Umgestellt','Nicht'), 30)
        msg=await A.locator('[data-ce-msg]').inner_text(); ok('Umstellung abgeschlossen und gemeldet', 'Umgestellt: 2 Konzepte' in msg, msg)
        bks=json.loads(await (await A.request.get(B+'/__bk')).text()); ok('Vorab-Sicherung „Vor Speicherumstellung“ erstellt', any(k.startswith('backups/pre-migration/') for k in bks))
        await wait_status(A,'gespeichert'); d1=await srvdoc(A); o=await objs(A, True)
        ok('Dokument ohne volle Läufe, Objektmodus, Verweise mit Prüfsumme', 'labConcepts' not in d1 and d1['ceStore']['mode']=='objects' and set(d1['labConceptRefs'])==set(cs0))
        same=all(json.loads(o['ce/'+i+'.json']['raw'])==cs0[i] and sha(o['ce/'+i+'.json']['raw'])==d1['labConceptRefs'][i]['sha'] for i in cs0)
        ok('Objekte inhaltlich identisch (gleiche IDs), Prüfsummen passen', same)
        ok('Dokument kleiner', len(json.dumps(d1)) < len(json.dumps(d0)), (len(json.dumps(d0)), len(json.dumps(d1))))
        ok('Speicheranzeige: gemessen/geschätzt getrennt', 'gemessen' in await A.locator('[data-ce-objsize]').inner_text() and 'geschätzt' in await A.locator('[data-ce-jobsize]').inner_text())
        ok('Lokale Kopie (localStorage) ohne volle Läufe', 'labConcepts' not in await A.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('joga_state')).map(k=>localStorage.getItem(k)).join('')"))
        await A.locator('[data-store-panel] button',has_text='schließen').first.click()
        # ---------- Neuladen: Übersicht aus dem Index, Laden bei Bedarf ----------
        await A.reload(); await A.wait_for_timeout(2500); await tolab(A)
        ok('Übersicht aus dem Index (ohne geladene Läufe)', await A.locator('[data-ce-objmode]').count()==1 and await A.locator('[data-ce-item]').count()==2)
        ok('Konzept wird beim Öffnen geladen und angezeigt', await openfirst(A))
        cid=await A.locator('[data-ce-objmode] [data-ce-item]').first.get_attribute('data-ce-item')
        # ---------- Zwei-Schritt-Speichern ----------
        rev0=(await objs(A))['ce/'+cid+'.json']['meta']['metadata']['rev']
        await A.locator('[data-ce-save] button').click()
        ok('Speichern: Objekt + Verweis, Status am Ende „gespeichert“', await until(A, saved(A)))
        o=await objs(A, True); d=await srvdoc(A); m=o['ce/'+cid+'.json']['meta']['metadata']
        ok('   genau eine neue Revision, Verweis passt', m['rev']==rev0+1 and d['labConceptRefs'][cid]['sha']==sha(o['ce/'+cid+'.json']['raw']) and d['labConceptRefs'][cid]['kept'], (rev0, m['rev']))
        ok('   Zwischenablage leer nach Bestätigung', await idbcount(A)==0)
        # ---------- Verbindungsabbruch + Neuladen ----------
        await A.request.get(B+'/__cefail?m=down'); await A.locator('[data-ce-saved] button').click()
        ok('Offline: „lokal gesichert“ sichtbar, nicht „gespeichert“', await until(A, contains(A,'[data-sync]','Konzepte: lokal gesichert')), await synctext(A))
        ok('   Zwischenablage (IndexedDB) hält die Änderung', await idbcount(A)==1)
        await A.reload(); await A.wait_for_timeout(2500)
        ok('Nach Neuladen weiter lokal gesichert und gemeldet', 'lokal gesichert' in await synctext(A) or await A.locator('[data-ce-lokal]').count()>0, await synctext(A))
        await A.request.get(B+'/__cefail');
        ok('Verbindung zurück: automatisch vollständig gespeichert', await until(A, saved(A), 90), await synctext(A))
        o=await objs(A, True); ok('   Inhalt angekommen (Speichern aufgehoben), eine weitere Revision, Zwischenablage leer', json.loads(o['ce/'+cid+'.json']['raw'])['quality']['editorial']['status']=='ausgewählt' and o['ce/'+cid+'.json']['meta']['metadata']['rev']==rev0+2 and await idbcount(A)==0)
        # ---------- Verlorene Antwort ----------
        await openfirst(A); await A.request.get(B+'/__cefail?m=lose'); await A.locator('[data-ce-save] button').click()
        await until(A, saved(A), 60)
        o=await objs(A); ok('Verlorene Antwort: nicht doppelt geschrieben (genau +1 Revision)', o['ce/'+cid+'.json']['meta']['metadata']['rev']==rev0+3, o['ce/'+cid+'.json']['meta']['metadata']['rev'])
        # ---------- Sperre ----------
        await A.request.get(B+'/__cefail?m=423'); await A.locator('[data-ce-saved] button').click()
        ok('Sperre (423): Speichern pausiert, sichtbar, nichts verloren', await until(A, contains(A,'[data-ce-sync-notice]','Wiederherstellung')))
        await A.request.get(B+'/__cefail'); ok('   danach gespeichert', await until(A, saved(A), 90))
        # ---------- Zweiter Tab: neuerer Stand wird übernommen und nachgeladen ----------
        Bp=await c.new_page(); Bp.on('pageerror',lambda e: errs.append(str(e))); Bp.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await Bp.goto(B); await Bp.wait_for_timeout(2500); await openfirst(Bp)
        await Bp.locator('[data-ce-save] button, [data-ce-saved] button').first.click(); ok('Zweiter Tab speichert dasselbe Konzept', await until(Bp, saved(Bp), 30))
        rb=(await objs(Bp))['ce/'+cid+'.json']['meta']['metadata']['rev']
        ok('Erster Tab übernimmt den neueren Stand und lädt das Konzept nach (kein Konflikt, nichts überschrieben)', await until(A, count_is(A,'[data-ce-title]'), 30) and (await objs(A))['ce/'+cid+'.json']['meta']['metadata']['rev']==rb)
        await Bp.close()
        # ---------- Konflikt: anderes Gerät ändert dasselbe Konzept, ohne dass dieser Tab es erfährt ----------
        await wait_status(A,'gespeichert'); o=await objs(A, True); cur=json.loads(o['ce/'+cid+'.json']['raw']); cur['fremdesGeraet']=1
        r=await A.request.put(B+'/api/ce?id='+cid, data=json.dumps(cur), headers={**H,'x-joga-base-etag':o['ce/'+cid+'.json']['meta']['etag'],'x-joga-wid':'geraet-b-001'}); ok('   (anderes Gerät speichert)', r.status==200)
        rf=(await objs(A))['ce/'+cid+'.json']['meta']['metadata']['rev']
        await A.locator('[data-ce-save] button, [data-ce-saved] button').first.click()
        ok('Konflikt sichtbar, nichts überschrieben', await until(A, count_is(A,'[data-ce-konflikt]')) and (await objs(A))['ce/'+cid+'.json']['meta']['metadata']['rev']==rf, await synctext(A))
        ok('   Kopfzeile nicht „gespeichert“', not (await synctext(A)).startswith('gespeichert'), await synctext(A))
        await A.locator('[data-ce-konflikt] button', has_text='Serverfassung laden').click()
        ok('   ausdrücklich gelöst (Serverfassung), danach gespeichert', await until(A, count_is(A,'[data-ce-konflikt]',0), 20) and await until(A, saved(A), 30))
        ok('   Serverfassung im Tab', json.loads((await objs(A, True))['ce/'+cid+'.json']['raw']).get('fremdesGeraet')==1)
        # ---------- Backup v2 + Wiederherstellung (Server, über die App-API) ----------
        await wait_status(A,'gespeichert'); r=await A.request.post(B+'/api/backup?action=create', headers=H); bk=json.loads(await r.text())
        ok('Manuelles Backup im Objektmodus = v2, vollständig', bk.get('formatVersion')==2 and bk.get('complete') is True and bk.get('objects')==2, bk)
        # ---------- Unterbrochene Wiederherstellung ----------
        await A.request.get(B+'/__celock?pre='+bk['key']); await A.reload(); await A.wait_for_timeout(2500)
        if not await A.locator('[data-ce-restore-notice]').count(): await A.locator('[data-sync]').click()
        ok('Unterbrochene Wiederherstellung: Hinweis, Speichern gesperrt', await until(A, count_is(A,'[data-ce-restore-notice]')) and 'unterbrochen' in await A.locator('[data-ce-restore-notice]').inner_text())
        await A.locator('[data-ce-restore-notice] button', has_text='zurücksetzen').click(); await admin(A)
        ok('   zurückgesetzt mit Admin-PIN, Sperre aufgehoben', await until(A, nolock(A), 20))
        # ---------- Älterer Deploy schreibt (ohne S1): erkannt, Lauf übernommen, nichts verloren ----------
        await wait_status(A,'gespeichert'); await A.request.get(B+'/__olddeploy'); await A.reload(); await A.wait_for_timeout(2500)
        if not await A.locator('[data-sync-banner], .syncbar').count(): await A.locator('[data-sync]').click()
        ok('Älterer Deploy: Warnung beim Laden', 'älterer Deploy' in await A.locator('body').inner_text())
        async def adopted():
            d=await srvdoc(A); return 'ce-altdeploy1' in d.get('labConceptRefs',{}) and 'labConcepts' not in d
        ok('   eingebetteter Lauf als Objekt übernommen und verwiesen, Dokument wieder ohne eingebettete Läufe', await until(A, adopted, 30))
        ok('   Schreiberkennung wieder S1', (await A.request.get(B+'/api/data', headers=H)).headers.get('x-joga-writer')=='s1')
        # ---------- Laufender Lauf im Objektmodus: Schließen, Fortsetzen ohne neuen KI-Auftrag ----------
        await A.request.get(B+'/__cestub?mode=ok&delay=4000'); await tolab(A)
        await A.locator('[data-ce-starts] button', has_text='EIGENE IDEE').click(); await A.locator('[data-ce-text]').fill('Fortsetzungsprobe Objektmodus'); await A.locator('[data-ce-go] button').click()
        n0=json.loads(await (await A.request.get(B+'/__cestub/count')).text())['started']
        async def runsaved():
            d=await srvdoc(A); o=await objs(A, True)
            return any(json.loads(v['raw']).get('status')=='läuft' for k,v in o.items() if k.startswith('ce/')) and any(r.get('status')=='läuft' for r in d.get('labConceptRefs',{}).values())
        ok('Laufender Lauf mit Auftrag als Objekt + Verweis gespeichert', await until(A, runsaved, 20))
        await A.close(); A=await c.new_page(); A.on('pageerror',lambda e: errs.append(str(e))); A.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await A.goto(B); await A.wait_for_timeout(2500); await tolab(A)
        ok('Nach erneutem Öffnen: unterbrochener Lauf sichtbar (aus dem Verweis geladen)', await until(A, count_is(A,'[data-ce-stuck]'), 20))
        await A.locator('[data-ce-resume] button').first.click(); ok('   fortgesetzt und fertig', await wait_done(A, 30))
        n1=json.loads(await (await A.request.get(B+'/__cestub/count')).text())['started']; ok('   kein neuer KI-Auftrag', n1==n0, (n0, n1))
        ok('   danach vollständig gespeichert', await until(A, saved(A), 30))
        await A.request.get(B+'/__cestub?mode=ok&delay=200')
        # ---------- Rückweg und Export ----------
        await A.reload(); await A.wait_for_timeout(2500); await panel(A)
        async with A.expect_download() as dl: await A.locator('[data-ce-export]').click()
        ex=json.loads(open(await (await dl.value).path()).read()); ok('Vollständiger Export: Dokument + alle Objekte', ex['mode']=='objects' and len(ex['objects'])==4 and 'labConcepts' not in ex['doc'])
        cur=await objs(A, True)
        await A.locator('[data-ce-unmigrate]').click(); await until(A, contains(A,'[data-ce-msg]','Zurückgestellt','Nicht'), 30)
        await wait_status(A,'gespeichert'); d=await srvdoc(A)
        ok('Rückweg: wieder eingebettet, Inhalte identisch mit den Objekten, Objekte bleiben', d['ceStore']['mode']=='embedded' and {x['id']: x for x in d['labConcepts']}=={k[3:-5]: json.loads(v['raw']) for k,v in cur.items() if k.startswith('ce/')} and len([k for k in await objs(A) if k.startswith('ce/')])==4)
        ok('Keine Seitenfehler', not errs, errs[:3])
        await b.close()
    print('ERGEBNIS', sum(R), '/', len(R))
asyncio.run(main())
