# Spruch des Tages: eigenes Foto vom Gerät, nur im Arbeitsspeicher; Renderer im neuen Design ohne Fehler
import asyncio, base64, io
from playwright.async_api import async_playwright
from pwsync import wait_status, PIN_INIT, B
R=[]
def ok(n,c,x=''): R.append(bool(c)); print(('OK  ' if c else 'FEHLER ')+n+(' · '+str(x) if x else ''))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); errs=[]
        c=await b.new_context(viewport={'width':400,'height':1300}); await c.add_init_script(PIN_INIT); await c.set_extra_http_headers({'x-test-ip':'10.7.0.22'})
        pg=await c.new_page(); pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto(B); await pg.wait_for_timeout(2500); await wait_status(pg,'gespeichert')
        # Testspruch in den Server-Stand legen, dann neu laden
        body=await pg.evaluate("()=>{const s=JSON.parse(localStorage.getItem('joga_state_v2')).state;s.content=(s.content||[]).filter(c=>c.format!=='Spruch');s.content.push({id:'t-spruch-1',world:'JOGA',format:'Spruch',title:'Im Joga machste die Taube. Völlig egal.',status:'Idee',tile:{topf:'A'},platforms:[],updated:'2026-12-29'});return JSON.stringify(s)}")
        await pg.request.post(B+'/__seed', data=body); await pg.evaluate("()=>{localStorage.clear()}")
        await pg.reload(); await pg.wait_for_timeout(2500)
        if not await pg.locator('[data-spruch-card]').count():
            await pg.get_by_role('button', name='Heute', exact=True).first.click(); await pg.wait_for_timeout(800)
        card=pg.locator('[data-spruch-card]').first
        ok('Spruch-Karte vorhanden', await card.count()==1)
        ok('Feld „Eigenes Foto vom Gerät“ vorhanden', await card.locator('[data-own-photo-input]').count()==1)
        ok('Hinweis: nicht gespeichert', 'nicht gespeichert' in await card.locator('[data-own-photo]').inner_text())
        ok('Renderer im neuen Design geladen', await pg.evaluate("typeof JogaTile==='object' && JogaTile.render.length===7"))
        before=await pg.evaluate("document.querySelector('[data-spruch-card] canvas').toDataURL().length")
        # Testbild: einfarbiges JPEG im Browser erzeugen
        data=await pg.evaluate("(()=>{const c=document.createElement('canvas');c.width=600;c.height=900;const x=c.getContext('2d');x.fillStyle='#3a6ea5';x.fillRect(0,0,600,900);x.fillStyle='#fff';x.fillRect(200,300,200,300);return c.toDataURL('image/jpeg',0.9).split(',')[1]})()")
        await card.locator('[data-own-photo-input]').set_input_files({'name':'test.jpg','mimeType':'image/jpeg','buffer':base64.b64decode(data)})
        await pg.wait_for_timeout(1500)
        after=await pg.evaluate("document.querySelector('[data-spruch-card] canvas').toDataURL().length")
        ok('Bild ändert sich mit dem eigenen Foto', after!=before, f'{before} → {after}')
        ok('Button „Eigenes Foto entfernen“ erscheint', await card.get_by_text('Eigenes Foto entfernen').count()==1)
        px=await pg.evaluate("(()=>{const c=document.querySelector('[data-spruch-card] canvas');const d=c.getContext('2d').getImageData(c.width/2,40,1,1).data;return [d[0],d[1],d[2]]})()")
        ok('Foto sitzt im Bild (blauer Pixel oben)', px[2]>px[0]+40, px)
        st=await pg.evaluate("JSON.stringify(window.localStorage).length")
        ok('Foto steht nicht im App-Zustand', not await pg.evaluate("JSON.stringify(Object.assign({},localStorage)).includes('/9j/')"))
        ok('Regler „Textgröße in den Kästen“ vorhanden', await card.locator('[data-tscale]').count()==1)
        d1=await pg.evaluate("document.querySelector('[data-spruch-card] canvas').toDataURL().length")
        await card.locator('[data-tscale]').evaluate("e=>{const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;set.call(e,'0.5');e.dispatchEvent(new Event('input',{bubbles:true}))}"); await pg.wait_for_timeout(1000)
        d2=await pg.evaluate("document.querySelector('[data-spruch-card] canvas').toDataURL().length")
        ok('Regler verändert das Bild', d1!=d2, f'{d1} → {d2}')
        async def sig():
            return await pg.evaluate("document.querySelector('[data-spruch-card] canvas').toDataURL().length")
        async def setr(sel,v):
            await card.locator(sel).evaluate("(e,v)=>{const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;set.call(e,v);e.dispatchEvent(new Event('input',{bubbles:true}))}",v); await pg.wait_for_timeout(900)
        s0=await sig(); await setr('[data-vpos]','0.5'); s1=await sig(); ok('Regler vertikale Position verändert das Bild', s0!=s1)
        await card.get_by_role('button',name='Rechts',exact=True).click(); await pg.wait_for_timeout(900); s2=await sig(); ok('Seite Rechts verändert das Bild', s1!=s2)
        await card.get_by_role('button',name='Offwhite / Anthrazit',exact=True).click(); await pg.wait_for_timeout(900); s3=await sig(); ok('Farbreihenfolge verändert das Bild', s2!=s3)
        await card.get_by_role('button',name='Schwarz-Weiß',exact=True).click(); await pg.wait_for_timeout(900); s4=await sig(); ok('Schwarz-Weiß verändert das Bild', s3!=s4)
        gray=await pg.evaluate("(()=>{const c=document.querySelector('[data-spruch-card] canvas');const d=c.getContext('2d').getImageData(c.width/2,40,1,1).data;return Math.abs(d[0]-d[2])<3})()")
        ok('Foto ist wirklich Graustufen', gray)
        await card.get_by_role('button',name='Original',exact=True).click(); await pg.wait_for_timeout(900)
        chk=await pg.evaluate("[JogaTile.check({hook:'[HIER FEHLT]'},{}).block.length, JogaTile.check({facts:['a']},{einordnung:'x',quelle:'Studie'}).warn.length]")
        ok('Platzhalter blockiert, Quelle ohne Jahr gemeldet', chk[0]==1 and chk[1]==1, chk)
        c2=await pg.evaluate("[JogaTile.check({hook:'Und dann...',kern:'Wirklich??',facts:['x']},{einordnung:'e',quelle:'PURE-Studie, Lancet 2017'}), JogaTile.check({hook:'a',facts:['x']},{einordnung:'e',quelle:'Beispielstudie 2024'}), JogaTile.check({hook:'a',facts:['x']},{})].map(r=>r.block.length)")
        ok('Auslassungspunkte und ?? erlaubt, Platzhalter-Quelle und fehlende Quelle gesperrt', c2==[0,1,1], c2)
        px=await pg.evaluate("""async()=>{await JogaTile.ready(CAROUSEL_ASSETS.wordmark);const c=document.createElement('canvas');const im=document.createElement('canvas');im.width=100;im.height=200;const x=im.getContext('2d');x.fillStyle='#d33';x.fillRect(0,0,100,200);const i=new Image();i.src=im.toDataURL();await new Promise(r=>i.onload=r);
          JogaTile.render(c,'spruch',{text:'Test.'},i,0.5,null,'story');const g=c.getContext('2d');const a=g.getImageData(540,1700,1,1).data;const bar=g.getImageData(540,1500,1,1).data;return [c.height,[a[0],a[1],a[2]],[bar[0],bar[1],bar[2]]]}""")
        ok('Story: 1920 hoch, Foto läuft unter der Leiste weiter', px[0]==1920 and px[1][0]>150 and px[2][0]<60, px)
        await card.get_by_text('Eigenes Foto entfernen').click(); await pg.wait_for_timeout(1000)
        ok('Entfernen stellt das Standardfoto wieder her', await card.get_by_text('Eigenes Foto entfernen').count()==0)
        ok('keine JS-Fehler', not errs, errs)
        await b.close()
    print(f'{sum(R)} von {len(R)} bestanden'); raise SystemExit(0 if all(R) else 1)
asyncio.run(main())
