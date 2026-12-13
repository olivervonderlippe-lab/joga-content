# Content Engine PR 2 (Creative Development) im Browser mit lokalem KI-Ersatz: Ausarbeiten, Varianten, acht Bereiche, Review,
# manuelle Bearbeitung, Regenerierung, Empfehlungen, Versionen, Status, Wiederaufnahme, Serverbestätigung, Doppelstart, Profil, Kosten.
import asyncio, json
from playwright.async_api import async_playwright
from pwsync import wait_status, open_detail, edit
B='http://localhost:8770'; R=[]
def ok(n,c,x=''): R.append(bool(c)); print(('OK  ' if c else 'FEHLER ')+n+(' · '+str(x) if x else ''))
H={'x-joga-pin':'4711','x-test-ip':'10.7.0.9'}
RUNS=json.load(open(__file__.rsplit('/',2)[0]+'/fixtures/pipeline_runs_2026-12-06.json'))['runs']
async def srvdoc(pg):
    await pg.wait_for_timeout(300); await wait_status(pg,'gespeichert')
    return json.loads(await (await pg.request.get(B+'/api/data', headers=H)).text())
async def cnt(pg): return json.loads(await (await pg.request.get(B+'/__cestub/count')).text())
async def tolab(pg):
    await pg.locator('[data-nav="heute"]').click(); await pg.wait_for_timeout(300)
    await pg.locator('[data-lab-entry] button', has_text='Gezielt generieren').click(); await pg.wait_for_selector('[data-lab]')
    await pg.locator('.lab-nav button', has_text='CONTENT').click(); await pg.wait_for_selector('[data-ce]')
async def until(pg, fn, sec=20):
    for _ in range(sec*4):
        if await fn(): return True
        await pg.wait_for_timeout(250)
    return False
def dev0(d, i=0): return d['labConcepts'][0]['devs'][i]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); c=await b.new_context(viewport={'width':420,'height':1600}); await c.add_init_script("localStorage.setItem('joga_pin','4711')"); await c.set_extra_http_headers({'x-test-ip':'10.7.0.2'})
        A=await c.new_page(); errs=[]; A.on('pageerror',lambda e: errs.append(str(e))); A.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await A.request.get(B+'/__cestub?mode=ok&delay=200')
        await A.goto(B); await A.wait_for_timeout(2500); await open_detail(A); await edit(A,'Startstand'); await wait_status(A,'gespeichert')
        g=await A.request.get(B+'/api/data', headers=H); doc=json.loads(await g.text()); etag=g.headers.get('x-joga-etag')
        doc['labEngineRuns']=RUNS; doc['labRunIndex']=[]
        await A.request.put(B+'/api/data', data=json.dumps(doc), headers={**H,'x-joga-base-etag':etag or '','x-joga-rev':'1'})
        await A.reload(); await A.wait_for_timeout(2500); await tolab(A)
        # Creative-Core-Lauf mit einer Daily-Moves-Sequenz
        mrun=[r for r in RUNS if r['params']['format']=='M' and r.get('result',{}).get('valid')][0]['id']
        await A.locator('[data-ce-run="'+mrun+'"]').click(); await A.locator('[data-ce-go] button').click()
        ok('Creative-Core-Lauf fertig', await until(A, lambda: A.locator('[data-cd-panel]').count()))
        n0=await cnt(A)
        ok('Ausarbeiten: QUICK vorgewählt, automatische Revision aus', 'on' in (await A.locator('[data-cd-effort] button', has_text='QUICK').get_attribute('class') or '') and not await A.locator('[data-cd-auto] input').is_checked())
        ok('Bestehende Aktionen der Idee unverändert, Platzhalter „Konzept weiterentwickeln (PR 2)“ entfernt', await A.locator('[data-ce-save]').count()==1 and await A.locator('button', has_text='Konzept weiterentwickeln (PR 2)').count()==0)
        await A.locator('[data-cd-go] button').click()
        ok('Ausarbeitung und Review fertig', await until(A, lambda: A.locator('[data-cd-st="creative"]', has_text='Verbesserungsbedarf').count()))
        n1=await cnt(A); by=n1['byType']
        ok('Genau zwei KI-Aufrufe: ceDevelop und ceReview (keine extra Aufrufe für ENHANCED)', by.get('ceDevelop')==1 and by.get('ceReview')==1 and n1['started']-n0['started']==2, by)
        head=await A.locator('[data-cd-head]').inner_text()
        ok('Kopf: Titel, Leitidee, Ziel, Videodauer, Routine, Stufe, Aufwand, Version, Status, nächste Aktion', all(x in head for x in ['Der stille Test','Leitidee','WATCH','Video 30 Sek.','Routine','Stufe QUICK','Aufwand','Version 1 von 1','Technisch','Kreativ','Redaktionell','Nächste Aktion']), head.replace('\n',' | ')[:300])
        ok('MINIMAL ausgewählt und technisch bereit; ENHANCED mit offenen Voraussetzungen blockiert MINIMAL nicht', 'MINIMAL: technisch bereit' in head and 'on' in (await A.locator('[data-cd-variant="MINIMAL"] button').get_attribute('class') or ''))
        cmp=await A.locator('[data-cd-compare]').inner_text()
        ok('Kompakte Gegenüberstellung: Equipment, Aufwand, Mehrwert, Voraussetzungen, Status', all(x in cmp for x in ['Equipment','Aufwand','Kreativer Mehrwert','Offene Voraussetzungen','Voraussetzungen offen','Pico Pro']), cmp.replace('\n',' | ')[:300])
        ok('Acht Konzeptbereiche aufklappbar', await A.locator('[data-cd-area]').count()==8)
        await A.locator('[data-cd-area="direction"] > summary').click(); await A.locator('[data-cd-area="plan"] > summary').click()
        dr=await A.locator('[data-cd-area="direction"]').inner_text(); pl=await A.locator('[data-cd-area="plan"]').inner_text()
        ok('Regie/Kamera und Produktionsplan der Variante werden angezeigt (Abnahme-Befund T1)', 'Inszenierung' in dr and 'Equipment' in pl and 'Anweisung' in pl, (dr+' | '+pl).replace('\n',' ')[:160])
        rv=await A.locator('[data-cd-review]').inner_text()
        ok('Review sichtbar: Substanz, Handwerk, Empfehlung, Vorschläge, Variantenbewertung', all(x in rv for x in ['Kreative Substanz','Handwerk','Empfehlung','Verbesserungsvorschläge'])  and await A.locator('[data-cd-varreview]').count()==1)
        d=await srvdoc(A); dv=dev0(d)
        ok('Server: Ausarbeitung im Konzeptsatz, Version 1, Review an Version gebunden, Entwurf, Aufträge mit ID und Kosten', len(d['labConcepts'][0]['devs'])==1 and dv['selected']==1 and dv['versions'][0]['review']['verdict']=='Verbesserungsbedarf' and dv['editorial']['status']=='entwurf' and all(o['jobId'] and o['cost']>0 for o in dv['ops']), [o['kind']+':'+o['status'] for o in dv['ops']])
        ok('Index mit kompakter Zusammenfassung, Konzept Test-markiert', d['labConceptIndex'][0]['dev']['n']==1 and d['labConcepts'][0].get('env')=='test')
        # Manuelle Bearbeitung ohne KI
        await A.locator('[data-cd-area="caption"] > summary').click(); await A.locator('[data-cd-edit="caption"] button').click()
        await A.locator('[data-cd-editor] textarea[data-cd-field="text"]').fill('Von Oliver selbst formuliert.'); await A.locator('[data-cd-save] button').click()
        ok('Manuelle Bearbeitung: neue Version 2, kein KI-Aufruf, Review veraltet', await until(A, lambda: A.locator('[data-cd-head]', has_text='Version 2 von 2').count()) and (await cnt(A))['started']==n1['started'] and await A.locator('[data-cd-st="creative"]', has_text='Review ausstehend für V2').count()>0)
        # Gezielte Regenerierung mit Abhängigkeiten
        await A.locator('[data-cd-regen] > summary').click(); await A.locator('[data-cd-regen-area="language"] input').check()
        deps=await A.locator('[data-cd-deps]').inner_text(); ok('Abhängigkeiten werden angezeigt (Sprache → Ton, Varianten)', 'Sound und Musik' in deps and 'MINIMAL' in deps, deps.replace('\n',' | ')[:200])
        await A.locator('[data-cd-regen-area="language"] input').uncheck(); await A.locator('[data-cd-regen-area="sound"] input').check(); await A.locator('[data-cd-regen-go] button').click()
        ok('Regenerierung: Version 3', await until(A, lambda: A.locator('[data-cd-head]', has_text='Version 3 von 3').count()))
        d=await srvdoc(A); v3=dev0(d)['versions'][-1]
        ok('   nur der gewählte Bereich geändert, eigenmächtiger Titel ignoriert, ein KI-Aufruf', v3['changed']==['sound'] and v3['meta']['ignored']==['concept'] and (await cnt(A))['byType']['ceDevelop']==2 and 'Der stille Test' in await A.locator('[data-cd-title]').inner_text(), [v3['changed'], v3['meta'].get('ignored'), (await cnt(A))['byType'], await A.locator('[data-cd-title]').inner_text()])
        # Erneut prüfen und Empfehlung umsetzen
        await A.locator('[data-cd-rereview] button').click()
        ok('Unabhängig prüfen: Review an Version 3', await until(A, lambda: A.locator('[data-cd-sugg="s1"]').count()))
        await A.locator('[data-cd-sugg="s1"] input').check(); await A.locator('[data-cd-apply] button').click()
        ok('Empfehlung umgesetzt: Version 4, nur Caption', await until(A, lambda: A.locator('[data-cd-head]', has_text='Version 4 von 4').count()))
        d=await srvdoc(A); dv=dev0(d)
        ok('   Version 4 aus Review-Umsetzung, Review 3 bleibt Version 3 zugeordnet', dv['versions'][-1]['by']=='review-umsetzung' and dv['versions'][-1]['changed']==['caption'] and dv['versions'][2].get('review') and not dv['versions'][3].get('review'))
        # Korrekturrunde 8: Status nach Revision eindeutig; Review der Vorgängerversion erscheint nicht als Review der aktuellen Version
        rs=await A.locator('[data-cd-revstatus]').inner_text() if await A.locator('[data-cd-revstatus]').count() else ''
        ok('Nach Revision: neue Version, Nachprüfung, behoben/offen, Review ausstehend', 'Neue Version vorhanden: V4' in rs and 'Technische Nachprüfung: durchgeführt' in rs and 'Behoben:' in rs and 'Weiterhin offen:' in rs and 'noch ausstehend' in rs and 'V3' in rs, rs.replace('\n',' | ')[:300])
        await A.locator('[data-cd-review] > summary').click(); await A.wait_for_timeout(200)
        ok('   Review-Bereich: ausstehend für V4, Review zu V3 nur als Vorgängerreview (zugeklappt)', await A.locator('[data-cd-reviewpending]', has_text='gehört zu V3').count()==1 and not await A.locator('[data-cd-reviewbody]').evaluate('e=>e.open') and await A.locator('[data-cd-varreview]').count()==0)
        await A.locator('[data-cd-versions] > summary').click(); await A.wait_for_timeout(150)
        ok('   Versionsnotiz als redaktionell gekennzeichnet, Freitext ausdrücklich ungeprüft', await A.locator('[data-cd-ver="4"] [data-cd-notecheck]', has_text='nicht zuverlässig prüfbar').count()==1)
        await A.locator('[data-cd-versions] > summary').click(); await A.locator('[data-cd-review] > summary').click(); await A.wait_for_timeout(150)
        # Versionen vergleichen und wählen
        await A.locator('[data-cd-versions] > summary').click(); await A.locator('[data-cd-ver="1"] [data-cd-cmp] button').click()
        cv=await A.locator('[data-cd-cmpview]').inner_text(); ok('Vergleich: geändert, beibehalten, Prüfungen', 'Geändert' in cv and 'Beibehalten' in cv and 'Kreativ' in cv, cv.replace('\n',' | ')[:200])
        # Variante und Freigabe
        await A.locator('[data-cd-variant="ENHANCED"] button').click(); await A.wait_for_timeout(200)
        await A.locator('[data-cd-ed="freigegeben"] button').click(); await A.wait_for_timeout(300)
        ap=await A.locator('[data-cd-approved]').inner_text(); ok('Freigabe eindeutig: Version und Variante; offene Voraussetzungen bleiben sichtbar', 'Version 4, Variante ENHANCED' in ap and 'bestätigt keine offenen Voraussetzungen' in ap, ap)
        d=await srvdoc(A); dv=dev0(d); ok('   Server: Freigabe V4 ENHANCED, Variante gespeichert', dv['editorial']['status']=='freigegeben' and dv['editorial']['version']==4 and dv['editorial']['variant']=='ENHANCED' and dv['variant']=='ENHANCED')
        # Bestätigen einer Voraussetzung
        await A.locator('[data-cd-check] > summary').click(); nb=await A.locator('[data-cd-pre="offen"]').count(); await A.locator('[data-cd-pre="offen"] [data-cd-confirm] button').first.click(); await A.wait_for_timeout(300)
        ok('Voraussetzung nur durch Oliver bestätigt', await A.locator('[data-cd-pre="offen"]').count()==nb-1 and await A.locator('[data-cd-pre="bestätigt"]').count()>=1)
        await A.reload(); await A.wait_for_timeout(2500); await tolab(A); await A.locator('[data-ce-list] > summary').click(); await A.locator('[data-ce-item]').first.click(); await A.wait_for_timeout(500)
        ok('Nach Neuladen: Variante ENHANCED, Version 4, Freigabe erhalten', 'ENHANCED' in await A.locator('[data-cd-head]').inner_text() and 'Version 4 von 4' in await A.locator('[data-cd-head]').inner_text() and await A.locator('[data-cd-approved]').count()==1)
        # Serverbestätigung fehlt: kein Auftrag
        await A.request.get(B+'/__fail?m=500'); s0=(await cnt(A))['started']
        await A.locator('[data-cd-regen] > summary').click(); await A.locator('[data-cd-regen-area="caption"] input').check(); await A.locator('[data-cd-regen-go] button').click(); await A.wait_for_timeout(2500)
        ok('Ohne Serverbestätigung: kein KI-Auftrag, sichtbar „nicht gestartet“, keine Kosten', (await cnt(A))['started']==s0 and await A.locator('[data-cd-failed]', has_text='nicht gestartet').count()==1)
        await A.request.get(B+'/__fail'); await wait_status(A,'gespeichert')
        # Wiederaufnahme: Alternative mit hängendem Auftrag, Neuladen, Fortsetzen ohne neuen Auftrag
        await A.request.get(B+'/__cestub?mode=hold'); s1=await cnt(A)
        await A.locator('[data-cd-alt] button').click()
        for _ in range(40):
            if (await cnt(A))['started']==s1['started']+1: break
            await A.wait_for_timeout(250)
        ok('Alternative gestartet (Auftrag hängt)', (await cnt(A))['started']==s1['started']+1)
        d=json.loads(await (await A.request.get(B+'/api/data', headers=H)).text()); alt=[x for x in d['labConcepts'][0]['devs'] if x['kind']=='alternative']
        ok('Auftragsreferenz vor dem Start serverseitig gespeichert', len(alt)==1 and alt[0]['ops'][0]['status']=='läuft' and alt[0]['ops'][0]['jobId'], alt[0]['ops'] if alt else None)
        await A.reload(); await A.wait_for_timeout(2500); await tolab(A); await A.locator('[data-ce-list] > summary').click(); await A.locator('[data-ce-item]').first.click(); await A.wait_for_timeout(400)
        await A.locator('[data-cd-devitem="'+alt[0]['id']+'"]').click(); await A.wait_for_timeout(300)
        ok('Nach Neuladen: unterbrochener Auftrag sichtbar mit „Fortsetzen“', await A.locator('[data-cd-stuck] [data-cd-resume]').count()==1)
        await A.request.get(B+'/__cestub?mode=ok&delay=200'); await A.locator('[data-cd-resume] button').click()
        ok('Fortsetzen: Ergebnis abgeholt, dann Review', await until(A, lambda: A.locator('[data-cd-title]', has_text='Alternative').count() and A.locator('[data-cd-st="creative"]', has_text='Verbesserungsbedarf').count()))
        s2=await cnt(A); ok('   kein zweiter Ausarbeitungsauftrag, nur das Review neu', s2['byType']['ceDevelop']==s1['byType']['ceDevelop']+1 and s2['byType']['ceReview']==s1['byType']['ceReview']+1, s2['byType'])
        # Doppelstart derselben Auftrags-ID direkt an die Hintergrundfunktion
        dup0=(await cnt(A))['dup']; body={'jobId':'cd-doppelt-1','type':'ceReview','params':{}}
        await asyncio.gather(A.request.post(B+'/.netlify/functions/lab-background', data=json.dumps(body), headers=H), A.request.post(B+'/.netlify/functions/lab-background', data=json.dumps(body), headers=H))
        x=await cnt(A); ok('Serverseitig: dieselbe Auftrags-ID läuft nur einmal', x['dup']==dup0+1 and x['byType']['ceReview']==s2['byType']['ceReview']+1, x)
        # Content-Familie
        await A.locator('[data-cd-devitem]').first.click(); await A.wait_for_timeout(200); await A.locator('[data-cd-famtxt]').fill('erklärend'); await A.locator('[data-cd-fam] button').click()
        ok('Content-Familie: eigenes Konzept mit gemeinsamem Filmmaterial', await until(A, lambda: A.locator('[data-cd-shared]').count()))
        d=await srvdoc(A); ds=d['labConcepts'][0]['devs']; fam=[x for x in ds if x['kind']=='familie']
        ok('   eigene Version und Status, gleiche Familie wie die Ausgangsausarbeitung, Original unverändert', len(fam)==1 and fam[0]['family']==ds[0]['family'] and fam[0]['editorial']['status']=='entwurf' and ds[0]['selected']==4)
        # Produktionsprofil
        await A.locator('[data-cd-profile] > summary').click(); pt=' '.join(await A.locator('[data-cd-profile] input').evaluate_all('l => l.map(x => x.value)'))
        ok('Profil: neue Ausstattung, keine falschen Geräte', all(x in pt for x in ['Insta360 Luna Pro','DJI Neo 2','iFootage Pico Pro']) and 'Pocket' not in pt and 'iPhone Duo' not in pt)
        blk=A.locator('[data-cd-pfitem="Yogablöcke (frühere Angabe)"]'); await blk.locator('button', has_text='vorhanden').click(); await A.locator('[data-cd-pfsave] button').click()
        d=await srvdoc(A); y=[x for x in d.get('labProfile',{}).get('items',[]) if x['name'].startswith('Yogablöcke')]
        ok('Profil bearbeitet und gespeichert (getrennt vom Trainingsprofil)', d['labProfile']['v']==2 and y and y[0]['status']=='vorhanden' and 'training' not in json.dumps(d['labProfile']))
        # Korrekturauftrag: Plan der Review-Umsetzung vor dem Aufruf, kostenfreie erneute Prüfung, Rohantwort ohne KI, ausgeblendete Fehlschläge
        famid=fam[0]['id']; await A.locator('[data-cd-devitem="'+famid+'"]').click(); await A.wait_for_timeout(300)
        if await A.locator('[data-cd-review]').evaluate('e => !e.open'): await A.locator('[data-cd-review] > summary').click()
        s3=(await cnt(A))['started']; await A.locator('[data-cd-sugg] input').first.check(); await A.wait_for_timeout(200)
        pl=await A.locator('[data-cd-applyplan]').inner_text(); ok('Review-Umsetzung: Umfang vor dem kostenpflichtigen Aufruf sichtbar', 'Umfang vor dem Aufruf' in pl and (await cnt(A))['started']==s3, pl.replace('\n',' | ')[:200])
        await A.locator('[data-cd-sugg] input').first.uncheck()
        if await A.locator('[data-cd-check]').evaluate('e => !e.open'): await A.locator('[data-cd-check] > summary').click()
        await A.locator('[data-cd-recheck] button').click(); await A.wait_for_timeout(400)
        eng=await A.locator('[data-cd-techengine]').inner_text(); d=await srvdoc(A); fd=[x for x in d['labConcepts'][0]['devs'] if x['id']==famid][0]
        ok('Ohne KI erneut prüfen: aktueller Prüferstand mit Datum, kein KI-Auftrag, Version unverändert', 'CE2-a+' in eng and fd.get('recheckEngine','').startswith('CE2-a+') and fd['versions'][0]['tech']['engine']==fd['recheckEngine'] and (await cnt(A))['started']==s3 and len(fd['versions'])==1, eng[:120])
        # Rohantwort: Ausarbeitung scheitert am Schema, die vollständige Rohantwort wird ohne KI verarbeitet
        await A.request.get(B+'/__cestub?mode=schema&delay=200'); s4=await cnt(A); await A.locator('[data-cd-alt] button').click()
        ok('Schemafehler sichtbar mit Abbruchgrund und kostenfreier Neuverarbeitung', await until(A, lambda: A.locator('[data-cd-failed] [data-cd-reprocess]').count()) and 'Abbruchgrund' in await A.locator('[data-cd-failed]').inner_text())
        s5=await cnt(A); await A.locator('[data-cd-reprocess] button').click()
        ok('Neuverarbeitung: Version entsteht ohne neuen KI-Auftrag, Review startet nicht automatisch', await until(A, lambda: A.locator('[data-cd-head]').count()) and (await cnt(A))['started']==s5['started'] and s5['byType'].get('ceDevelop',0)==s4['byType'].get('ceDevelop',0)+1, [s4['byType'], s5['byType'], (await cnt(A))['byType']])
        d=await srvdoc(A); al=[x for x in d['labConcepts'][0]['devs'] if x['kind']=='alternative'][-1]
        ok('   Kosten einmal gebucht, Diagnose erhalten, Kette beendet ohne Review', al['ops'][0]['status']=='fertig' and al['ops'][0]['failed'][0]['error']['stage']=='schema' and al['ops'][0]['failed'][0].get('recovered') and al['chain']['done'] and not [o for o in al['ops'] if o['kind']=='review'], al['ops'])
        # Fehlgeschlagene Ausarbeitung ohne Ergebnis: ausblendbar, Daten bleiben
        await A.request.get(B+'/__cestub?mode=error&type=ceDevelop&delay=200'); n0=await A.locator('[data-cd-devitem]').count(); await A.locator('[data-cd-alt] button').click()
        await until(A, lambda: A.locator('[data-cd-failed]').count()); await A.request.get(B+'/__cestub?mode=ok&delay=200')
        await A.locator('[data-cd-devitem]').first.click(); await A.wait_for_timeout(300)
        ok('Fehlgeschlagene leere Ausarbeitung aus der Übersicht ausgeblendet, Umschalter zeigt sie', await A.locator('[data-cd-devitem]').count()==n0 and await A.locator('[data-cd-showfailed]').count()==1)
        await A.locator('[data-cd-showfailed] input').check(); await A.wait_for_timeout(200)
        d=await srvdoc(A); ok('   eingeblendet; Historie, Kosten und Diagnose im Datenbestand erhalten', await A.locator('[data-cd-devitem]').count()==n0+1 and any(x['kind']=='alternative' and not x['versions'] and x['ops'] and x['ops'][0]['status']=='Fehler' for x in d['labConcepts'][0]['devs']))
        await A.locator('[data-cd-showfailed] input').uncheck()
        # Speicher, Kosten, Theme
        stt=await A.locator('[data-ce-storage]').inner_text(); ok('Speicheranzeige nennt Ausarbeitungen und Versionen', 'Ausarbeitungen mit' in stt, stt[:200])
        await A.locator('.lab-nav button', has_text='KOSTEN').click(); await A.wait_for_timeout(300)
        ok('KOSTEN: Content Engine mit Ausarbeitungen', 'Ausarbeitungen' in await A.locator('[data-lab-cecost]').inner_text())
        await A.locator('.lab-nav button', has_text='CONTENT').click(); await A.wait_for_timeout(300)
        for mode in ['hell','dunkel']:
            await A.locator('[data-theme-toggle]').click(); await A.wait_for_timeout(200)
            if not await A.locator('[data-ce-list]').evaluate('e => e.open'): await A.locator('[data-ce-list] > summary').click()
            await A.locator('[data-ce-item]').first.click(); await A.wait_for_timeout(300)
            ok('Darstellung im Modus '+mode+' ohne Fehler', await A.locator('[data-cd-panel]').count()==1 and not errs)
        ok('Keine Seitenfehler', not errs, errs[:3])
        await b.close()
    print('ERGEBNIS', sum(R), '/', len(R))
asyncio.run(main())
