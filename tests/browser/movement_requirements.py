# PR 1b im Browser mit lokalem KI-Ersatz: Einschränkungen eingeben, Trainingsprofil, Lauf, Anzeige, Persistenz, Surprise Me, Vorabprüfung
import asyncio, json
from playwright.async_api import async_playwright
from pwsync import wait_status, open_detail, edit
B='http://localhost:8770'; R=[]
def ok(n,c,x=''): R.append(bool(c)); print(('OK  ' if c else 'FEHLER ')+n+(' · '+str(x) if x else ''))
H={'x-joga-pin':'4711','x-test-ip':'10.7.0.8'}
async def srvdoc(pg):
    await pg.wait_for_timeout(300); await wait_status(pg,'gespeichert')
    return json.loads(await (await pg.request.get(B+'/api/data', headers=H)).text())
async def stub(pg): return json.loads(await (await pg.request.get(B+'/__labstub/last')).text())
async def tolab(pg):
    await pg.locator('[data-nav="heute"]').click(); await pg.wait_for_timeout(300)
    await pg.locator('[data-lab-entry] button', has_text='Gezielt generieren').click(); await pg.wait_for_selector('[data-lp]')
async def wait_run(pg, sec=40):
    for _ in range(sec*4):
        if await pg.locator('[data-lp-status]').count():
            t=await pg.locator('[data-lp-status]').first.inner_text()
            if 'läuft' not in t: return t
        await pg.wait_for_timeout(250)
    return 'TIMEOUT'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); c=await b.new_context(viewport={'width':420,'height':1600}); await c.add_init_script("localStorage.setItem('joga_pin','4711')"); await c.set_extra_http_headers({'x-test-ip':'10.7.0.1'})
        A=await c.new_page(); errs=[]; A.on('pageerror',lambda e: errs.append(str(e))); A.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await A.goto(B); await A.wait_for_timeout(2500); await open_detail(A); await edit(A,'Startstand'); await wait_status(A,'gespeichert')
        # alle Bewegungen und Kombinationen freigeben, damit der Katalog wie im Betrieb gefüllt ist
        ids=await A.evaluate("LAB.MOVES.map(m=>[m.id,m.v||1])"); combos=await A.evaluate("LAB.COMBOS.map(c=>[c.id,c.v||1])")
        g=await A.request.get(B+'/api/data', headers=H); doc=json.loads(await g.text()); etag=g.headers.get('x-joga-etag')
        doc['labReview']={i:{'status':'frei','v':v} for i,v in ids}; doc['labLibReview']={'combo:'+i:{'status':'frei','v':v} for i,v in combos}
        r=await A.request.put(B+'/api/data', data=json.dumps(doc), headers={**H,'x-joga-base-etag':etag or '','x-joga-rev':'1'}); ok('Testdaten: Bibliothek freigegeben', r.status==200, r.status)
        await A.reload(); await A.wait_for_timeout(2500); await tolab(A)
        ok('Bereich Bewegungseinschränkungen vorhanden und standardmäßig eingeklappt', await A.locator('[data-lp-req]').count()==1 and not await A.locator('[data-lp-req]').evaluate('e=>e.open'))
        ok('Ohne Einschränkung: Hinweis „Generierung wie bisher“', 'wie bisher' in await A.locator('[data-lp-req-summary]').text_content() and await A.locator('[data-lp-req-active]').count()==0)
        await A.locator('[data-lp-req] > summary').click()
        ok('Sechs Ausschlüsse einzeln wählbar, drei Platzzustände', await A.locator('[data-lp-req-excl] .tag').count()==6 and await A.locator('[data-lp-req-space] .tag').count()==3)
        ok('Trainingsprofil startet leer', 'Trainingsprofil leer' in await A.locator('[data-lp-req-equip]').inner_text())
        await A.locator('[data-lp-training] > summary').click(); await A.locator('[data-lp-training] .tag', has_text='Wand').first.click(); await A.wait_for_timeout(200)
        d=await srvdoc(A); ok('Trainingsprofil gespeichert (labSettings.training)', d.get('labSettings',{}).get('training',{}).get('equip')==['Wand'], d.get('labSettings',{}).get('training'))
        ok('Profil-Gerät ist für den Lauf auswählbar, aber nicht automatisch aktiv', await A.locator('[data-lp-req-equip] .tag', has_text='Wand').count()==1 and 'wie bisher' in await A.locator('[data-lp-req-summary]').inner_text())
        # Mini Flow ohne Handstütz und Knie, nur Matte, Wand erlaubt
        await A.locator('[data-lp-req-excl] .tag', has_text='ohne Handstütz').click(); await A.locator('[data-lp-req-excl] .tag', has_text='ohne kniende Position').click()
        await A.locator('[data-lp-req-equip] .tag', has_text='Wand').click(); await A.locator('[data-lp-req-space] .tag', has_text='Mattenfläche').click()
        summ=await A.locator('[data-lp-req-summary]').inner_text()
        ok('Zusammenfassung der aktiven Einschränkungen', 'Handstütz' in summ and 'kniende Position' in summ and 'Wand' in summ and 'Mattenfläche' in summ, summ)
        ok('„Es gilt“ nennt die Einschränkungen', await A.locator('[data-lp-req-active]').count()==1)
        await A.locator('[data-lp] .btn, [data-lp] button', has_text='Generieren').first.click()
        st=await wait_run(A); ok('Lauf mit Einschränkungen abgeschlossen', st!='TIMEOUT', st)
        s=await stub(A); lt=s['last'].get('labLeitidee',{}); ch=s['last'].get('labChoreo',{})
        ok('Einschränkungen in den Prompts von Leitidee und Sequenz', 'Handstütz' in (lt.get('restrictions') or '') and 'Handstütz' in (ch.get('restrictions') or ''), lt.get('restrictions'))
        bad=set(await A.evaluate("LAB.MOVES.filter(m=>LAB.excluded(m,{excl:['hand','knie']}).some(w=>/Handstütz|kniende/.test(w))).map(m=>m.name)"))
        names=set(x.split(' | ')[1].strip() for x in (lt.get('catalog') or '').split('\n') if x.count(' | ')>=2)
        ok('Katalog der Leitidee enthält keine Bewegung mit Handstütz oder Kniestand', names and not (names & bad), sorted(names & bad)[:5])
        res=await A.locator('[data-lp-reqres]').inner_text() if await A.locator('[data-lp-reqres]').count() else ''
        ok('Ergebnis zeigt Anforderungen mit Status je Einschränkung', 'Anforderungen' in res and ('technisch bestätigt' in res or 'fachliche Bestätigung' in res or 'nicht erfüllt' in res), res.replace('\n',' | ')[:300])
        d=await srvdoc(A); run=d['labEngineRuns'][0]
        ok('Anforderungen und Herkunft im Lauf gespeichert', run['params'].get('req')=={'excl':['hand','knie'],'equip':['Wand'],'space':'matte'} and run['params'].get('reqSource',{}).get('kind')=='manuell', run['params'].get('req'))
        ok('Vorabprüfung im Lauf vermerkt', run.get('reqCheck',{}).get('moves',0)>0, run.get('reqCheck'))
        ok('Status je Anforderung im Ergebnis gespeichert', len((run.get('result') or {}).get('requirements',[]))>=3, [x['key']+':'+x['status'] for x in (run.get('result') or {}).get('requirements',[])])
        idx=[x for x in d.get('labRunIndex',[]) if x['id']==run['id']]
        ok('Laufindex unterscheidet eingeschränkte Läufe', idx and idx[0].get('req',{}).get('excl')==['hand','knie'], idx[:1])
        ok('Neue Movement-Version am Lauf', run.get('engineVersion','').startswith('P1-d+') and run['engineVersion']!='P1-d+876be5ec', run.get('engineVersion'))
        # Persistenz nach Neuladen
        rid=run['id']; await A.reload(); await A.wait_for_timeout(2500); await tolab(A)
        await A.locator('[data-lp-runs] > summary').click(); await A.locator('[data-lp-runs] div', has_text='Stub-Leitidee').first.click(); await A.wait_for_timeout(300)
        ok('Nach Neuladen: Anforderungen des Laufs sichtbar', await A.locator('[data-lp-reqres]').count()==1)
        # Zurücksetzen
        await A.locator('[data-lp-req] > summary').click(); await A.locator('[data-lp-req-excl] .tag', has_text='ohne Sprünge').click()
        ok('Neue Auswahl aktiv', 'Sprünge' in await A.locator('[data-lp-req-summary]').inner_text())
        await A.locator('[data-lp-req-reset] button').click(); ok('Zurücksetzen entfernt alle Einschränkungen', 'wie bisher' in await A.locator('[data-lp-req-summary]').inner_text())
        # Vollständig überraschen übernimmt keine Einschränkungen
        await A.locator('[data-lp-req-excl] .tag', has_text='ohne Sprünge').click()
        n0=(await stub(A))['started']; await A.locator('[data-lp] button', has_text='Vollständig überraschen').click(); await wait_run(A)
        d=await srvdoc(A); run2=d['labEngineRuns'][0]; s=await stub(A)
        ok('Vollständig überraschen: keine Einschränkungen im Lauf und im Prompt', 'req' not in run2['params'] and not s['last']['labLeitidee'].get('restrictions'), run2['params'].get('req'))
        await A.locator('[data-lp] button', has_text='Überraschen – Vorgaben bleiben').click(); await wait_run(A)
        d=await srvdoc(A); run3=d['labEngineRuns'][0]
        ok('Überraschen mit Vorgaben: Einschränkungen bleiben verbindlich', run3['params'].get('req',{}).get('excl')==['spruenge'], run3['params'].get('req'))
        rr=A.locator('[data-lp-run="'+run3['id']+'"] [data-lp-reqres]')
        txt=await rr.inner_text() if await rr.count() else ''
        ok('Ohne Geräteauswahl: keine Statuszeile „Geräte: keine“, stattdessen Hinweis', 'Geräte: keine:' not in txt and await rr.locator('[data-lp-req-equipdefault]').count()==1, txt.replace('\n',' | ')[:300])
        ok('Gerätezeile bleibt im Laufprotokoll nachvollziehbar', any(x['key']=='equip' for x in (run3.get('result') or {}).get('requirements',[])), [x['key'] for x in (run3.get('result') or {}).get('requirements',[])])
        # Vorabprüfung blockiert ohne KI-Auftrag, wenn keine zulässige Bewegung bleibt
        g=await A.request.get(B+'/api/data', headers=H); doc=json.loads(await g.text()); etag=g.headers.get('x-joga-etag')
        doc['labReview']={i:{'status':'abgelehnt','v':v} for i,v in ids}; doc['labLibReview']={}
        r=await A.request.put(B+'/api/data', data=json.dumps(doc), headers={**H,'x-joga-base-etag':etag or '','x-joga-rev':str((doc.get('__rev') or 0)+1)})
        await A.reload(); await A.wait_for_timeout(2500); await tolab(A)
        await A.locator('[data-lp-req] > summary').click(); await A.locator('[data-lp-req-excl] .tag', has_text='ohne Handstütz').click()
        n0=(await stub(A))['started']; await A.locator('[data-lp] button', has_text='Generieren').first.click(); st=await wait_run(A)
        ok('Nicht erfüllbar: Abbruch mit Begründung, kein KI-Auftrag', 'nicht erfüllbar' in st and (await stub(A))['started']==n0, st[:160])
        ok('Keine Seitenfehler', not errs, errs[:3])
        print('ERGEBNIS', sum(R), '/', len(R)); await b.close()
asyncio.run(main())
