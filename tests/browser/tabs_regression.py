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
        # Tab 2 wird wieder aktiv (Fokus, Sichtbarkeit, Netz wieder da), ohne Eingabe
        await T2.bring_to_front(); await T2.evaluate("()=>{window.dispatchEvent(new Event('online'));window.dispatchEvent(new Event('focus'));document.dispatchEvent(new Event('visibilitychange'))}"); await T2.wait_for_timeout(1500)
        ok('Alter Tab wird wieder aktiv (Fokus/online): schreibt weder lokal noch auf den Server', await env(T2)==e1 and json.loads(await (await T1.request.get(B+'/__doc')).text())['meta']['etag']==puts0['etag'], await env(T2))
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
        ok('   B behält seine Eingabe im Tab', await title(TB)=='B offline')
        async with TB.expect_download() as dl: await TB.locator('[data-sync-stale] button',has_text='Arbeitsstand dieses Tabs herunterladen').click()
        f=json.load(open(await (await dl.value).path())); ok('   Download aus B enthält dessen ungespeicherte Änderung', any(c.get('title')=='B offline' for c in f['state']['content']))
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
        await c2.close()
        async def ctx(ip):
            c=await b.new_context(viewport={'width':400,'height':1300}); await c.add_init_script("localStorage.setItem('joga_pin','4711')"); await c.set_extra_http_headers({'x-test-ip':ip}); return c
        async def srvtitles(): return {c.get('title') for c in json.loads(await (await T1.request.get(B+'/api/data', headers={'x-joga-pin':'4711','x-test-ip':'10.5.0.8'})).text())['content']}
        async def srvtitle(*cands):
            t=await srvtitles(); h=[c for c in cands if c in t]; return h[0] if len(h)==1 else ('beide' if h else 'keiner')
        async def localinfo(pg): return await pg.evaluate("()=>{const e=JSON.parse(localStorage.getItem('joga_state_v2')||'null'); return e&&{base:e.base,pending:e.pending,writer:e.writer||null,stamp:!!e.stamp}}")
        async def dl_has(pg, sel, txt):
            async with pg.expect_download() as d: await pg.locator(sel).click()
            return any(c.get('title')==txt for c in json.load(open(await (await d.value).path()))['state']['content'])
        # Fall 2a: zwei Tabs im selben Browser speichern nahezu gleichzeitig (Server langsam)
        c5=await ctx('10.5.0.5'); SA=await c5.new_page(); SB=await c5.new_page()
        for t in (SA,SB): t.on('pageerror', lambda e: errs.append(str(e))); t.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await SA.goto(B); await SA.wait_for_timeout(2000); await SB.goto(B); await SB.wait_for_timeout(2000); await open_detail(SA); await open_detail(SB)
        e0=json.loads(await (await T1.request.get(B+'/__doc')).text())['meta']['etag']
        await T1.request.get(B+'/__delay?ms=1500'); await asyncio.gather(edit(SA,'Gleichzeitig A'), edit(SB,'Gleichzeitig B')); await SA.wait_for_timeout(7000); await T1.request.get(B+'/__delay?ms=0')
        sa,sb,st=await status(SA),await status(SB),await srvtitle('Gleichzeitig A','Gleichzeitig B')
        win,lose,lt=(SA,SB,'Gleichzeitig B') if st=='Gleichzeitig A' else (SB,SA,'Gleichzeitig A')
        ls=await status(lose)
        ok('Gleichzeitig im selben Browser: genau ein Stand auf dem Server, der andere Tab ist veraltet oder im Konflikt', st in ('Gleichzeitig A','Gleichzeitig B') and await status(win)=='gespeichert' and ls in ('Tab veraltet','Konflikt'), (sa,sb,st))
        sel='[data-sync-stale] button:has-text("Arbeitsstand dieses Tabs herunterladen")' if ls=='Tab veraltet' else '[data-sync-conflict] button:has-text("Arbeitsstand herunterladen")'
        ok('   Eingabe des anderen Tabs bleibt erhalten und ist herunterladbar', await title(lose)==lt and await dl_has(lose, sel, lt))
        await c5.close()
        # Fall 2b: zwei Browser/Geräte speichern gleichzeitig (beide Anfragen gleichzeitig unterwegs)
        cx=await ctx('10.5.0.6'); cy=await ctx('10.5.0.7'); X=await cx.new_page(); Y=await cy.new_page()
        for t in (X,Y): t.on('pageerror', lambda e: errs.append(str(e)))
        await X.goto(B); await Y.goto(B); await X.wait_for_timeout(2500); await open_detail(X); await open_detail(Y)
        await T1.request.get(B+'/__delay?ms=1500'); await asyncio.gather(edit(X,'Gerät X'), edit(Y,'Gerät Y')); await X.wait_for_timeout(8000); await T1.request.get(B+'/__delay?ms=0')
        sx,sy,st=await status(X),await status(Y),await srvtitle('Gerät X','Gerät Y')
        ok('Gleichzeitig auf zwei Geräten: einer gewinnt, der andere bekommt den Konflikt, nichts wird still überschrieben', sorted([sx,sy])==['Konflikt','gespeichert'] and st==('Gerät X' if sx=='gespeichert' else 'Gerät Y'), (sx,sy,st))
        await cx.close(); await cy.close()
        # Fall 4: Tab mit altem JavaScript (vor dem Deploy geöffnet) neben einem Tab mit neuem Code
        import os
        if os.environ.get('ALT_HTML'):
            c6=await ctx('10.5.0.10'); O=await c6.new_page(); O.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
            await O.goto(B+'/?alt=1'); await O.wait_for_timeout(2500)
            ok('Alter Code läuft (lokale Kopie ohne Tab-Kennung)', 'writer' not in json.loads(await O.evaluate("()=>localStorage.getItem('joga_state_v2')")), )
            N=await c6.new_page(); N.on('pageerror', lambda e: errs.append(str(e))); N.on('dialog', lambda d: asyncio.ensure_future(d.accept())); await N.goto(B); await N.wait_for_timeout(2500)
            ok('   Neuer Tab neben altem Tab startet ohne Konflikt', await status(N)=='gespeichert', await status(N))
            await open_detail(O); await open_detail(N); await edit(O,'Alter Code speichert'); await O.wait_for_timeout(4000)
            e_o=json.loads(await (await T1.request.get(B+'/__doc')).text())['meta']['etag']
            await edit(N,'Neuer Code danach'); await N.wait_for_timeout(3000)
            st=await srvtitle('Alter Code speichert','Neuer Code danach'); sn=await status(N)
            ok('   Neuer Tab überschreibt den Stand des alten Tabs nicht still', st=='Alter Code speichert' and sn in ('Tab veraltet','Konflikt') and json.loads(await (await T1.request.get(B+'/__doc')).text())['meta']['etag']==e_o, (st, sn))
            ok('   Eingabe im neuen Tab bleibt erhalten und ist herunterladbar', await title(N)=='Neuer Code danach' and await dl_has(N, '[data-sync-stale] button:has-text("Arbeitsstand dieses Tabs herunterladen")' if sn=='Tab veraltet' else '[data-sync-conflict] button:has-text("Arbeitsstand herunterladen")', 'Neuer Code danach'))
            N2=await c6.new_page(); await N2.goto(B); await N2.wait_for_timeout(2500); await open_detail(N2)
            s2=await status(N2); t2=await title(N2)
            ok('   Neu geöffneter Tab: zeigt den Serverstand oder den Konflikt mit der Eingabe des neuen Tabs, nichts geht verloren', (s2=='gespeichert' and t2=='Alter Code speichert') or (s2=='Konflikt' and t2=='Neuer Code danach'), (t2, s2))
            await c6.close()
            # Übergang mit dem ursprünglichen Fehler: alter Tab im Konflikt, neuer Tab löst auf, alter Tab schreibt danach
            stale2=json.loads(await (await T1.request.get(B+'/api/data', headers={'x-joga-pin':'4711','x-test-ip':'10.5.0.8'})).text()); stale2['content'][0]['title']='Alt-Konflikt'
            c7=await ctx('10.5.0.11'); z=await c7.new_page(); await z.goto(B+'/__doc'); await z.evaluate("(v)=>localStorage.setItem('joga_state', v)", json.dumps(stale2)); await z.close()
            O=await c7.new_page(); O.on('dialog', lambda d: asyncio.ensure_future(d.accept())); await O.goto(B+'/?alt=1'); await O.wait_for_timeout(2500)
            N=await c7.new_page(); N.on('dialog', lambda d: asyncio.ensure_future(d.accept())); N.on('pageerror', lambda e: errs.append(str(e))); await N.goto(B); await N.wait_for_timeout(2500)
            e_before=json.loads(await (await T1.request.get(B+'/__doc')).text())['meta']['etag']
            await N.locator('[data-sync-conflict] button',has_text='Serverstand laden').click(); await N.wait_for_timeout(2500)
            await open_detail(O); await edit(O,'Alt-Konflikt + Tipp'); await O.wait_for_timeout(2000)
            li=await O.evaluate("()=>{const e=JSON.parse(localStorage.getItem('joga_state_v2')||'null'); return e&&{base:e.base,pending:e.pending,writer:e.writer||null}}"); print('   lokale Kopie nach Schreiben des alten Tabs:', li)
            N3=await c7.new_page(); N3.on('dialog', lambda d: asyncio.ensure_future(d.accept())); await N3.goto(B)
            await N3.wait_for_timeout(2500)
            s3=await status(N3); srv_same=json.loads(await (await T1.request.get(B+'/__doc')).text())['meta']['etag']==e_before
            ok('Übergang: alter Tab im Konflikt kann die lokale Kopie noch zurückschreiben (alter Code, nicht behebbar); neuer Code zeigt dann den Konfliktdialog statt still zu überschreiben, Server unverändert', s3=='Konflikt' and srv_same, (s3, srv_same))
            await c7.close()
        else: print('HINWEIS Fall 4 übersprungen: ALT_HTML nicht gesetzt')
        print('Seitenfehler:', errs); print(sum(R),'von',len(R),'bestanden')
        await b.close()
asyncio.run(main())
