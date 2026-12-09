# Schritt E: Neubefüllung der Testumgebung aus Live im Browser – Auswahl, Vorschau, Ergebnis, Herkunft, Rückkehr
import asyncio, json
from playwright.async_api import async_playwright
from pwsync import status, wait_status, open_detail, edit
B='http://localhost:8770'; R=[]
def ok(n,c,x=''): R.append(bool(c)); print(('OK  ' if c else 'FEHLER ')+n+(' · '+str(x) if x else ''))
H={'x-joga-pin':'4711','x-test-ip':'10.6.0.8'}
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); c=await b.new_context(viewport={'width':420,'height':1300}); await c.add_init_script("localStorage.setItem('joga_pin','4711')"); await c.set_extra_http_headers({'x-test-ip':'10.6.0.1'})
        A=await c.new_page(); errs=[]; A.on('pageerror',lambda e: errs.append(str(e))); A.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await A.goto(B); await A.wait_for_timeout(2500); await open_detail(A); await edit(A,'Startstand'); await wait_status(A,'gespeichert')
        g=await A.request.get(B+'/api/data', headers=H); base=json.loads(await g.text()); etag=g.headers['x-joga-etag']
        live=json.loads(json.dumps(base)); live['content']=live['content'][:3]; live['labRunIndex']=[{'id':'r1','created':'2026-12-01','format':'S'}]; live['labEngineRuns']=[]; live['labFeedback']={'r1':[{'id':'f1','at':'2026-12-01T10:00:00Z','level':'creative','value':'gut'}]}; live['labIdeas']=[]
        test=json.loads(json.dumps(live)); test['content']=test['content']+[{'id':'pTest','title':'Test-Piece aus der Preview','status':'Idee'}]
        test['labRunIndex']=test['labRunIndex']+[{'id':'rT','created':'2026-12-05','format':'F'}]; test['labFeedback']['r1'].append({'id':'fT','at':'2026-12-06T10:00:00Z','level':'practical','value':'sehr_gut'}); test['labFeedback']['rT']=[{'id':'fT2','at':'2026-12-05T10:00:00Z','level':'creative','value':'ueberzeugend'}]
        test['labIdeas']=[{'id':'iT','runId':'rT'}]
        await A.request.post(B+'/__live', data=json.dumps(live))
        r=await A.request.put(B+'/api/data', data=json.dumps(test), headers={**H,'x-joga-base-etag':etag,'x-joga-rev':'1'}); assert r.status==200, r.status
        await A.reload(); await A.wait_for_timeout(2500)
        await A.locator('[data-seed-live]').click(); await A.wait_for_selector('[data-seed-preview]', timeout=15000)
        opts={k: await A.locator('[data-seed-opt="%s"]'%k).is_checked() for k in ['review','runs','feedback','engineRuns','ideas','pieces']}
        ok('Auswahl: Standard wie vereinbart (Freigaben, Läufe, Bewertungen, Details an; Ideen, Pieces aus)', opts=={'review':True,'runs':True,'feedback':True,'engineRuns':True,'ideas':False,'pieces':False}, opts)
        pv=await A.locator('[data-seed-preview]').inner_text()
        rowt=lambda k: A.locator('[data-seed-row="%s"]'%k).inner_text()
        ok('Vorschau je Bereich: Läufe 1 behalten, Bewertungen 2 behalten, Test-Pieces 1 entfällt', '\t1' in (await rowt('runs')) and (await rowt('feedback')).split('\t')[2].startswith('2') and (await rowt('pieces')).split('\t')[3]=='1', pv[:300].replace('\n',' | '))
        await A.locator('[data-seed-opt="pieces"]').check(); await A.wait_for_timeout(1200)
        ok('Test-Pieces ausdrücklich gewählt: Vorschau zeigt 1 behalten, 0 entfällt', (await rowt('pieces')).split('\t')[2].startswith('1') and (await rowt('pieces')).split('\t')[3]=='0', await rowt('pieces'))
        await A.locator('[data-seed-opt="pieces"]').uncheck(); await A.wait_for_timeout(1200)
        await A.locator('[data-seed-go]').click(); await A.wait_for_selector('[data-admin-dialog] input'); await A.locator('[data-admin-dialog] input').fill('adm-geheim'); await A.locator('[data-admin-dialog] button[type=submit]').click()
        await A.wait_for_selector('[data-seed-done]', timeout=20000)
        d=json.loads(await (await A.request.get(B+'/api/data', headers=H)).text())
        ok('Ergebnis: Testläufe und Testbewertungen erhalten und als Test markiert, ohne Duplikate', [x['id']+':'+x.get('env','live') for x in d['labRunIndex']]==['rT:test','r1:live'] and [e['id']+':'+e.get('env','live') for e in d['labFeedback']['r1']]==['f1:live','fT:test'])
        ok('   Test-Pieces und Testideen nicht übernommen, Live-Content unverändert', not any(x['id']=='pTest' for x in d['content']) and d['labIdeas']==[] and d['content']==live['content'])
        ok('   Herkunft vermerkt (Zeitpunkt, Live-Stand, Auswahl, Sicherung)', d['labSeed'][0]['options']['pieces'] is False and d['labSeed'][0]['preSeed'].startswith('backups/pre-seed/'))
        ok('   Status gespeichert, Live unverändert', await status(A)=='gespeichert' and json.loads(await (await A.request.get(B+'/__ldoc')).text())['titles']==[x['title'] for x in live['content']])
        # Rückkehr über die Sicherung „Vor Live-Kopie“
        await A.locator('[data-seed-undo]').click(); await A.wait_for_selector('[data-rs-diff]', timeout=15000)
        await A.locator('[data-restore-dialog] input[type=checkbox]').check(); await A.locator('[data-rs-word]').fill('WIEDERHERSTELLEN'); await A.locator('[data-rs-go]').click()
        await A.wait_for_selector('[data-admin-dialog] input'); await A.locator('[data-admin-dialog] input').fill('adm-geheim'); await A.locator('[data-admin-dialog] button[type=submit]').click()
        await A.wait_for_selector('[data-rs-done]', timeout=20000)
        d2=json.loads(await (await A.request.get(B+'/api/data', headers=H)).text())
        ok('Rückgängig: exakt der Teststand vor der Neubefüllung (Test-Piece wieder da, keine Herkunftsmarkierung)', d2==test, [k for k in set(d2)|set(test) if d2.get(k)!=test.get(k)])
        ok('Admin-PIN nirgends gespeichert', 'adm-geheim' not in await A.evaluate("()=>JSON.stringify(localStorage)+JSON.stringify(sessionStorage)+location.href"))
        print('Seitenfehler:', errs); print(sum(R),'von',len(R),'bestanden'); await b.close()
asyncio.run(main())
