# Content Engine PR 1 im Browser mit lokalem KI-Ersatz: Einstiege, Ergebnis, Qualitätsstatus, Redaktion, Speicher, Wiederaufnahme, Surprise Me
import asyncio, json
from playwright.async_api import async_playwright
from pwsync import wait_status, open_detail, edit
B='http://localhost:8770'; R=[]
def ok(n,c,x=''): R.append(bool(c)); print(('OK  ' if c else 'FEHLER ')+n+(' · '+str(x) if x else ''))
H={'x-joga-pin':'4711','x-test-ip':'10.7.0.8'}
RUNS=json.load(open(__file__.rsplit('/',2)[0]+'/fixtures/pipeline_runs_2026-12-06.json'))['runs']
async def srvdoc(pg):
    await pg.wait_for_timeout(300); await wait_status(pg,'gespeichert')
    return json.loads(await (await pg.request.get(B+'/api/data', headers=H)).text())
async def count(pg): return json.loads(await (await pg.request.get(B+'/__cestub/count')).text())['started']
async def tolab(pg, sub='content'):
    await pg.locator('[data-nav="heute"]').click(); await pg.wait_for_timeout(300)
    await pg.locator('[data-lab-entry] button', has_text='Gezielt generieren').click(); await pg.wait_for_selector('[data-lab]')
    if sub: await pg.locator('.lab-nav button', has_text='CONTENT').click(); await pg.wait_for_selector('[data-ce]')
async def wait_done(pg, sec=20):
    for _ in range(sec*4):
        t=await pg.locator('[data-ce-concept]').first.inner_text() if await pg.locator('[data-ce-concept]').count() else ''
        if await pg.locator('[data-ce-title]').count() and 'Läuft' not in t[:10]: return True
        await pg.wait_for_timeout(250)
    return False
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); c=await b.new_context(viewport={'width':420,'height':1400}); await c.add_init_script("localStorage.setItem('joga_pin','4711')"); await c.set_extra_http_headers({'x-test-ip':'10.7.0.1'})
        A=await c.new_page(); errs=[]; A.on('pageerror',lambda e: errs.append(str(e))); A.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await A.request.get(B+'/__cestub?mode=ok&delay=300')
        await A.goto(B); await A.wait_for_timeout(2500); await open_detail(A); await edit(A,'Startstand'); await wait_status(A,'gespeichert')
        g=await A.request.get(B+'/api/data', headers=H); doc=json.loads(await g.text()); etag=g.headers.get('x-joga-etag')
        doc['labEngineRuns']=RUNS; doc['labRunIndex']=[]
        r=await A.request.put(B+'/api/data', data=json.dumps(doc), headers={**H,'x-joga-base-etag':etag or '','x-joga-rev':'1'}); ok('Testdaten mit gültigen Movement-Läufen', r.status==200, r.status)
        await A.reload(); await A.wait_for_timeout(2500)
        ok('HEUTE: zusätzlicher Einstieg CONTENT SURPRISE ME, bestehende Einstiege unverändert', await A.locator('[data-lab-entry] button', has_text='CONTENT SURPRISE ME').count()==1 and await A.locator('[data-lab-entry] button', has_text='Gezielt generieren').count()==1)
        await tolab(A)
        ok('LAB-Reiter CONTENT neben den bestehenden Reitern', [x.strip() for x in await A.locator('.lab-nav button').all_inner_texts()][:2]==['GENERIEREN','CONTENT'])
        ok('Vier Starts: Bewegung, eigene Idee, visuelle Aufgabe (+ Surprise Me)', await A.locator('[data-ce-starts] button').count()==4 and await A.locator('[data-ce-surprise]').count()==1)
        nruns=await A.locator('[data-ce-run]').count(); ok('Gültige Sequenzen zur Auswahl', nruns>=5, nruns)
        await A.locator('[data-ce-go] button').click(); await A.wait_for_timeout(300)
        ok('Ohne gewählte Sequenz: klare Meldung, kein KI-Auftrag', 'equenz wählen' in await A.locator('[data-ce-err]').inner_text() and await count(A)==0)
        first=A.locator('[data-ce-run]').first; rid=await first.get_attribute('data-ce-run'); await first.click()
        # verbindliche Vorgabe setzen und in Präferenz umschalten
        await A.locator('[data-ce-options] summary').click(); await A.locator('[data-ce-pref="tone"] button', has_text='Ruhig').click()
        ok('Option gesetzt ist zuerst verbindlich, antippen macht sie zur Präferenz', 'verbindlich' in await A.locator('[data-ce-pref="tone"]').inner_text())
        await A.locator('[data-ce-pref="tone"] span', has_text='verbindlich').click(); ok('   jetzt Präferenz', 'Präferenz' in await A.locator('[data-ce-pref="tone"]').inner_text())
        await A.locator('[data-ce-go] button').click()
        ok('Lauf Weg A fertig', await wait_done(A))
        ok('   genau ein KI-Auftrag', await count(A)==1, await count(A))
        ok('Ergebnis: Titel, Zusammenfassung mit Video- und Trainingsdauer, Grundidee', 'Training' in await A.locator('[data-ce-summary]').inner_text() and await A.locator('[data-ce-idea]').first.count()==1)
        q=await A.locator('[data-ce-quality]').inner_text()
        ok('Drei getrennte Qualitätsebenen: technisch, kreativ (nicht unabhängig), redaktionell', 'Technische Gültigkeit' in q and 'nicht unabhängig' in q and 'Redaktionelle Auswahl: offen' in q, q.replace('\n',' | ')[:200])
        ok('Sechs vertiefende Bereiche', await A.locator('[data-ce-concept] > [data-ce-idea] [data-ce-sec]').count()==6)
        await A.locator('[data-ce-sec="bewegung"] summary').first.click()
        ok('Bewegungsbereich zeigt die unveränderte Sequenz aus dem Snapshot', await A.locator('[data-ce-concept] > [data-ce-idea] [data-ce-snap]').count()==1 and 'unverändert' in await A.locator('[data-ce-concept] > [data-ce-idea] [data-ce-snap]').inner_text())
        await A.locator('[data-ce-alts] > summary').click()
        ok('Drei alternative Grundideen aufklappbar, je mit eigenem technischen Status', await A.locator('[data-ce-alt]').count()==3)
        d=await srvdoc(A)
        ok('Server: Konzept, Index und ein Snapshot gespeichert, als Test markiert', len(d.get('labConcepts',[]))==1 and len(d.get('labConceptIndex',[]))==1 and len(d.get('labMoveSnaps',{}))==1 and d['labConcepts'][0].get('env')=='test' and d['labConceptIndex'][0].get('env')=='test')
        cpt=d['labConcepts'][0]
        ok('   Versionen beider Engines und Größe erfasst', cpt['versions']['ce'].startswith('CE2-a+') and cpt['versions']['movement']==await A.evaluate('LABI.ENGINE_VERSION') and cpt['versions']['ce']==await A.evaluate('CE.VERSION') and cpt['bytes']>2000, cpt['versions'])
        ok('   Präferenz bleibt Präferenz (keine Prüfregel)', cpt['params']['soft']==[['Tonalität','Ruhig']] and cpt['params']['hard']==[['Format', {'F':'Mini Flow','M':'Daily Moves','S':'Daily Stretch'}[cpt['params']['format']]]])
        # Redaktion
        await A.locator('[data-ce-pick="C"] button').click(); await A.wait_for_timeout(400)
        ok('Alternative wählen: Idee C angezeigt, Redaktion „ausgewählt“, KI-Begründung unverändert', 'Idee C von dir gewählt' in await A.locator('[data-ce-q-editorial]').inner_text())
        await A.locator('[data-ce-save] button').click(); await A.wait_for_timeout(400)
        d=await srvdoc(A); ok('Speichern: Index zeigt gespeichert und Idee C', d['labConceptIndex'][0]['editorial']=='gespeichert' and d['labConceptIndex'][0]['pick']=='C')
        # Neue Interpretation derselben Bewegung: Gedächtnis kennt die erste
        await A.locator('[data-ce-again] button').click(); ok('Neue Interpretation derselben Bewegung', await wait_done(A) and await count(A)==2)
        d=await srvdoc(A); last=sorted(d['labConcepts'],key=lambda x:x['created'])[-1]
        ok('   Kontext: 1 frühere Interpretation derselben Sequenz (4 Ideen), weiterhin ein Snapshot', last['context']['sameSeq']==4 and len(d['labMoveSnaps'])==1, last['context'])
        # Weg B: visuelle Aufgabe → Bewegungsanforderung mit Statusklassen
        await A.locator('[data-ce-starts] button', has_text='VISUELLE AUFGABE').click(); await A.locator('[data-ce-text]').fill('Eine Sequenz mit einem vollen Wasserglas in beiden Händen')
        await A.locator('[data-ce-go] button').click(); ok('Weg B (Ideenebene) fertig', await wait_done(A))
        await A.locator('[data-ce-concept] > [data-ce-idea] [data-ce-sec="bewegung"] summary').click()
        reqs=await A.locator('[data-ce-concept] > [data-ce-idea] [data-ce-req]').evaluate_all('l=>l.map(x=>x.dataset.ceReq)')
        ok('   Harte Anforderungen: Ausschluss offen (technisch prüfbar), Requisite „fachliche Bestätigung erforderlich“', reqs==['offen','fachliche Bestätigung erforderlich'], reqs)
        await A.locator('[data-ce-starts] button', has_text='FREI').click(); await A.locator('[data-ce-go] button').click()
        ok('Ausgangspunkt FREI gezielt: Lauf ohne Text möglich', await wait_done(A) and 'Freier Ausgangsgedanke' in await A.locator('[data-ce-summary]').inner_text())
        await A.locator('[data-ce-concept] > [data-ce-idea] [data-ce-sec="text"] summary').click()
        ok('Tragende Texte werden angezeigt', 'Tragende Texte' in await A.locator('[data-ce-concept] > [data-ce-idea] [data-ce-keytexts]').inner_text())
        ok('Vergleichende Beurteilung der KI sichtbar (als Vorauswahl gekennzeichnet)', await A.locator('[data-ce-concept] [data-ce-comparison]').count()==1 and 'keine endgültige' in await A.locator('[data-ce-concept] [data-ce-comparison] summary').inner_text())
        ok('Angabe Mitmach-Anleitung sichtbar', await A.locator('[data-ce-concept] > [data-ce-idea] [data-ce-doinstr]').count()==1)
        # Wiederaufnahme: Auftrag läuft, App wird geschlossen, beim nächsten Öffnen nur abfragen
        await A.request.get(B+'/__cestub?mode=hold'); n0=await count(A)
        await A.locator('[data-ce-starts] button', has_text='EIGENE IDEE').click(); await A.locator('[data-ce-text]').fill('Mein Körper ist ein alter Klappstuhl')
        await A.locator('[data-ce-go] button').click(); await A.wait_for_timeout(1500)
        d=await srvdoc(A); run=[x for x in d['labConcepts'] if x['status']=='läuft']
        ok('Laufender Lauf mit Auftrags-ID gespeichert, bevor das Ergebnis da ist', len(run)==1 and run[0]['stages'][1].get('jobId','').startswith('ce-'))
        await A.close(); A=await c.new_page(); A.on('pageerror',lambda e: errs.append(str(e)))
        await A.goto(B); await A.wait_for_timeout(2500); await A.request.get(B+'/__cestub?mode=ok'); await tolab(A)
        ok('Nach erneutem Öffnen: unterbrochener Lauf sichtbar mit „Fortsetzen“', await A.locator('[data-ce-stuck]').count()==1 and 'Fortsetzen' in await A.locator('[data-ce-stuck]').inner_text())
        await A.locator('[data-ce-resume] button').click(); ok('   fortgesetzt und fertig', await wait_done(A))
        ok('   kein neuer KI-Auftrag', await count(A)==n0+1, (n0, await count(A)))
        d=await srvdoc(A); ok('   ein Konzept, ein Indexeintrag, Fortsetzung vermerkt, keine doppelten Kosten', len([x for x in d['labConceptIndex'] if 'Klappstuhl' in json.dumps(x) or x['start']=='idee'])==1 and any(x.get('resumed')==1 for x in d['labConcepts']) and all(len(x['stages'][1].get('usage',[]))<=1 for x in d['labConcepts']))
        # Fehler: keine falsche Erfolgsmeldung, Erneut versuchen nennt die Kosten
        await A.request.get(B+'/__cestub?mode=error'); await A.locator('[data-ce-starts] button', has_text='EIGENE IDEE').click(); await A.locator('[data-ce-text]').fill('Fehlerprobe'); await A.locator('[data-ce-go] button').click(); await A.wait_for_timeout(3500)
        ok('Fehlerfall: „Abgebrochen“, kein Ergebnis, Erneut versuchen mit Kostenhinweis', await A.locator('[data-ce-error]').count()==1 and 'neue Kosten' in await A.locator('[data-ce-retry]').inner_text() and await A.locator('[data-ce-concept] [data-ce-title]').count()==0)
        await A.request.get(B+'/__cestub?mode=ok')
        # Einstieg aus einem Movement-Ergebnis
        await A.locator('.lab-nav button', has_text='GENERIEREN').click(); await A.wait_for_selector('[data-lp-runs]')
        await A.locator('[data-lp-runs] summary').click(); await A.locator('[data-lp-runs] div[style*="cursor"]').first.click(); await A.wait_for_selector('[data-lp-content]')
        await A.locator('[data-lp-content] button').click(); await A.wait_for_selector('[data-ce]')
        ok('Aktion „Content-Konzept entwickeln“ öffnet CONTENT mit dieser Sequenz', await A.locator('[data-ce-run] >> text=●').count()==1)
        # Surprise Me von HEUTE: genau ein Lauf
        n1=await count(A); await A.locator('[data-nav="heute"]').click(); await A.wait_for_timeout(300)
        await A.locator('[data-lab-entry] button', has_text='CONTENT SURPRISE ME').click(); await A.wait_for_selector('[data-ce]')
        ok('CONTENT SURPRISE ME startet genau einen Lauf', await wait_done(A) and await count(A)==n1+1, (n1, await count(A)))
        st=await A.locator('[data-ce-storage]').inner_text(); ok('Speicheranzeige der Content Engine', 'Konzeptläufe' in st and 'Snapshots' in st, st[:160])
        await A.screenshot(path='/tmp/ce_dark.png', full_page=True)
        ok('Keine Seitenfehler', not errs, errs[:3])
        await b.close()
    print('ERGEBNIS', sum(R), '/', len(R))
    raise SystemExit(0 if all(R) else 1)
asyncio.run(main())
