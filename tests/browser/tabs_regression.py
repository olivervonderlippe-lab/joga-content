import asyncio, json, re, sys
from playwright.async_api import async_playwright
from pwsync import open_detail, edit, status, wait_status, title
B='http://localhost:8770'
R=[]
def ok(n,c,x=''): R.append(c); print(('OK  ' if c else 'FEHLER ')+n+(' · '+str(x) if x else ''))
async def env(pg): return await pg.evaluate("()=>{const e=JSON.parse(localStorage.getItem('joga_state_v2')||'null'); return e&&{base:e.base,pending:e.pending,rev:e.rev,title:(e.state.content||[])[0]&&e.state.content[0].title}}")
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        # Serverstand wie Live: Dokument ohne Revision (rev 0)
        c0=await b.new_context(); await c0.add_init_script("localStorage.setItem('joga_pin','4711')"); await c0.set_extra_http_headers({'x-test-ip':'10.5.0.9'})
        g=await c0.new_page(); await g.goto(B); await g.wait_for_timeout(2500); await open_detail(g); await edit(g,'Serverstand'); await wait_status(g,'gespeichert')
        srv=await (await g.request.get(B+'/api/data', headers={'x-joga-pin':'4711','x-test-ip':'10.5.0.8'})).text()
        await g.request.post(B+'/__seed', data=srv)   # Altdokument ohne Revision, wie Live
        srvraw=await (await g.request.get(B+'/api/data', headers={'x-joga-pin':'4711','x-test-ip':'10.5.0.8'})).text()
        stale=json.loads(srvraw); stale['content'][0]['title']='Veralteter Stand'; stale['content'][0]['status']='Gedreht'
        # Regulärer Browser: alte lokale Kopie der bisherigen App-Version, zwei Tabs offen
        c=await b.new_context(viewport={'width':400,'height':1300}); await c.add_init_script("localStorage.setItem('joga_pin','4711')"); await c.set_extra_http_headers({'x-test-ip':'10.5.0.1'})
        t0=await c.new_page(); await t0.goto(B+'/__doc'); await t0.evaluate("(v)=>localStorage.setItem('joga_state', v)", json.dumps(stale)); await t0.close()
        T1=await c.new_page(); T2=await c.new_page(); errs=[]
        for t in (T1,T2): t.on('dialog', lambda d: asyncio.ensure_future(d.accept())); t.on('pageerror', lambda e: errs.append(str(e)))
        await T1.goto(B); await T1.wait_for_timeout(2000); await T2.goto(B); await T2.wait_for_timeout(2000)
        ok('Beide Tabs zeigen den Konflikt', await status(T1)=='Konflikt' and await status(T2)=='Konflikt', (await status(T1), await status(T2)))
        puts0=json.loads(await (await T1.request.get(B+'/__doc')).text())['meta']
        # Tab 1: Serverstand laden
        await T1.locator('[data-sync-conflict] button',has_text='Serverstand laden').click(); await T1.wait_for_timeout(2500)
        e1=await env(T1); ok('Nach „Serverstand laden“: pending false, Basis = Server-ETag, Revision 0', e1['pending'] is False and e1['base']==puts0['etag'] and e1['rev']==0, e1)
        # Tab 2 (noch im Konflikt, veralteter Stand im Arbeitsspeicher): eine Änderung
        await open_detail(T2); await edit(T2, 'Veralteter Stand + Tipp'); await T2.wait_for_timeout(1500)
        e2=await env(T2)
        ok('Veralteter Tab überschreibt die aufgelöste lokale Kopie nicht', e2['pending'] is False and e2['base']==puts0['etag'], e2)
        ok('   und zeigt „Tab veraltet“ mit Download seiner Änderungen', await status(T2)=='Tab veraltet' and await T2.locator('[data-sync-stale]').count()==1)
        async with T2.expect_download() as dl: await T2.locator('[data-sync-stale] button',has_text='Arbeitsstand dieses Tabs herunterladen').click()
        f=json.load(open(await (await dl.value).path())); ok('   Download enthält die Eingabe aus Tab 2', any(c.get('title')=='Veralteter Stand + Tipp' for c in f['state']['content']))
        # Neuer Tab im selben Browser
        T3=await c.new_page(); T3.on('pageerror', lambda e: errs.append(str(e))); await T3.goto(B); await T3.wait_for_timeout(2500)
        st3=await status(T3)
        ok('Neuer Tab nach Auflösung: kein erneuter Konflikt', st3=='gespeichert', (st3, await env(T3)))
        after=json.loads(await (await T1.request.get(B+'/__doc')).text())['meta']
        ok('Serverstand unverändert (kein Überschreiben)', after['etag']==puts0['etag'])
        # Normaler Fall: zwei aktuelle Tabs. Tab A speichert; Tab B ohne eigene Änderungen übernimmt den Stand und speichert danach ohne Konflikt
        c3=await b.new_context(viewport={'width':400,'height':1300}); await c3.add_init_script("localStorage.setItem('joga_pin','4711')"); await c3.set_extra_http_headers({'x-test-ip':'10.5.0.3'})
        TA=await c3.new_page(); TB=await c3.new_page()
        for t in (TA,TB): t.on('pageerror', lambda e: errs.append(str(e)))
        await TA.goto(B); await TA.wait_for_timeout(2000); await TB.goto(B); await TB.wait_for_timeout(2000)
        await open_detail(TA); await open_detail(TB); await edit(TA,'Aus Tab A'); await wait_status(TA,'gespeichert'); await TB.wait_for_timeout(800)
        await TB.locator('button').filter(has_text=re.compile('^CONTENT$')).first.click(); await TB.wait_for_timeout(300); await open_detail(TB)
        ok('Zwei aktuelle Tabs: B übernimmt den gespeicherten Stand aus A ohne Neuladen', await title(TB)=='Aus Tab A' and await status(TB)=='gespeichert', (await title(TB), await status(TB)))
        await edit(TB,'Aus Tab B'); ok('   B speichert danach ohne Konflikt', 'gespeichert'==await wait_status(TB,'gespeichert'))
        # Beide mit ungespeicherten Änderungen (Server gestört): keiner überschreibt die Änderungen des anderen still
        await TA.request.get(B+'/__fail?m=500'); await edit(TA,'A offline'); await wait_status(TA,'Speicherfehler'); await TB.wait_for_timeout(500)
        await edit(TB,'B offline'); await TB.wait_for_timeout(800)
        e=await env(TA); ok('Beide Tabs mit ungespeicherten Änderungen: lokale Kopie behält A, B wird als veraltet markiert', e['title'] is not None and await status(TB)=='Tab veraltet' and json.loads(await TA.evaluate("()=>localStorage.getItem('joga_state_v2')"))['writer'] is not None, (await status(TA), await status(TB)))
        await TA.request.get(B+'/__fail?m=')
        await TA.locator('[data-sync-error] button',has_text='Jetzt erneut versuchen').click(); await wait_status(TA,'gespeichert',30); await c3.close()
        # Laden ohne Änderung: kein Speichervorgang
        c2=await b.new_context(); await c2.add_init_script("localStorage.setItem('joga_pin','4711')"); await c2.set_extra_http_headers({'x-test-ip':'10.5.0.2'})
        after=json.loads(await (await T1.request.get(B+'/__doc')).text())['meta']
        T4=await c2.new_page(); await T4.goto(B); await T4.wait_for_timeout(2500); await T4.reload(); await T4.wait_for_timeout(2500)
        for v in ['CONTENT','HEUTE']:
            try: await T4.locator('button').filter(has_text=re.compile('^'+v+'$')).first.click(); await T4.wait_for_timeout(500)
            except Exception: pass
        m=json.loads(await (await T4.request.get(B+'/__doc')).text())['meta']
        ok('Laden, Neuladen und Navigation lösen keinen Speichervorgang aus', m['etag']==after['etag'], m)
        print('Seitenfehler:', errs); print(sum(R),'von',len(R),'bestanden')
        await b.close()
asyncio.run(main())
