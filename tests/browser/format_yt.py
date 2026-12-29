# Format-Schalter 9:16 für YouTube: Kachel (Folie 1 und 2) und Spruch des Tages, Dateinamen, Feed bleibt unverändert
import asyncio, re
from playwright.async_api import async_playwright
from pwsync import wait_status, PIN_INIT, B
R=[]
def ok(n,c,x=''): R.append(bool(c)); print(('OK  ' if c else 'FEHLER ')+n+(' · '+str(x) if x else ''))
DIM="(sel)=>[...document.querySelectorAll(sel)].map(c=>[c.width,c.height])"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); errs=[]
        c=await b.new_context(viewport={'width':430,'height':1400}, accept_downloads=True); await c.add_init_script(PIN_INIT); await c.set_extra_http_headers({'x-test-ip':'10.7.0.42'})
        pg=await c.new_page(); pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto(B); await pg.wait_for_timeout(2500); await wait_status(pg,'gespeichert')
        body=await pg.evaluate("""()=>{const s=JSON.parse(localStorage.getItem('joga_state_v2')).state;
          s.content=[{id:'t-kachel-1',world:'JOGA',format:'Kachel',title:'10 Sekunden. Ein Bein. Schaffst du das?',status:'Idee',platforms:[],moveIds:[],updated:'2026-12-29',evidence:'Einordnung: Beobachtungsdaten.\\nQuelle: PURE-Studie, Lancet 2017'},
          {id:'t-spruch-1',world:'JOGA',format:'Spruch',title:'Im Joga machste die Taube. Völlig egal.',status:'Idee',tile:{topf:'A'},platforms:[],updated:'2026-12-29'}];return JSON.stringify(s)}""")
        await pg.request.post(B+'/__seed', data=body); await pg.evaluate("()=>{localStorage.clear()}")
        await pg.reload(); await pg.wait_for_timeout(2500)
        await pg.locator('nav button, .tabs button, button').filter(has_text=re.compile('^PRODUKTION$')).first.click(); await pg.wait_for_timeout(600)
        await pg.get_by_text(re.compile('Schaffst du das')).first.click(); await pg.wait_for_timeout(1200)
        st=pg.locator('[data-tile-studio]').first
        ok('Kachel-Studio sichtbar', await st.count()==1)
        ok('Format-Schalter vorhanden', await st.locator('[data-tile-format]').count()==1)
        d=await pg.evaluate(DIM,'[data-tile-studio] canvas')
        ok('Standard ist Feed 1080 x 1350 (beide Folien)', d==[[1080,1350],[1080,1350]], d)
        ok('kein YouTube-Hinweis im Feed', await st.locator('[data-tile-yt-hint]').count()==0)
        await st.get_by_role('button',name='YouTube 9:16',exact=True).click(); await pg.wait_for_timeout(1200)
        d=await pg.evaluate(DIM,'[data-tile-studio] canvas')
        ok('YouTube: beide Folien 1080 x 1920', d==[[1080,1920],[1080,1920]], d)
        ok('YouTube-Hinweis sichtbar', await st.locator('[data-tile-yt-hint]').count()==1)
        # Safe Zone mit einfarbigem Testfoto: in den gesperrten Rändern darf nichts außer dem Foto liegen (die Markenleiste darf als Fläche bis zum Rand laufen, ihr Inhalt bleibt innen)
        zone=await pg.evaluate("""async()=>{await tileReady();
          const f=document.createElement('canvas');f.width=1080;f.height=1920;const fg=f.getContext('2d');fg.fillStyle='rgb(200,50,150)';fg.fillRect(0,0,1080,1920);
          const img=await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=f.toDataURL()});
          const t={hook:'10 Sekunden. Ein Bein. Schaffst du das?',kern:'Wer es nicht schafft, hat ein fast doppelt so hohes Sterberisiko.'};
          const out={};
          function fremd(c,x,y,w,h){const a=c.getContext('2d').getImageData(x,y,w,h).data;let n=0;for(let i=0;i<a.length;i+=4){if(Math.abs(a[i]-200)>3||Math.abs(a[i+1]-50)>3||Math.abs(a[i+2]-150)>3)n++}return n}
          [['k1',1,t],['k1r',1,{...t,side:'rechts'}],['sp','spruch',{text:'Im Joga machste die Taube oder den sterbenden Schwan. Völlig egal.'}],['spr','spruch',{text:'Kein Joga ist auch keine Lösung. Is klar!',side:'rechts'}]].forEach(([k,sl,tt])=>{
            const c=document.createElement('canvas');const o=JogaTile.render(c,sl,tt,img,0.3,null,'yt');
            out[k]={over:o.overflow,top:fremd(c,0,0,1080,287),right:fremd(c,889,0,191,1128),left:fremd(c,0,0,47,1128),bottom:fremd(c,0,1250,1080,670)}});
          return out}""")
        for k,v in zone.items(): ok('Zone frei bei '+k+' (oben, rechts, links, unten) ohne Überlauf', v['top']==0 and v['right']==0 and v['left']==0 and v['bottom']==0 and not v['over'], v)
        async def save(name):
            async with pg.expect_download() as dl: await st.get_by_role('button',name=name).click()
            return (await dl.value).suggested_filename
        f1=await save('Folie 1 (PNG)'); ok('Dateiname Folie 1 mit -yt', re.search(r'-yt-1\.png$',f1) is not None, f1)
        f2=await save('Folie 2 (PNG)'); ok('Dateiname Folie 2 mit -yt', re.search(r'-yt-2\.png$',f2) is not None, f2)
        await st.get_by_role('button',name='Feed 4:5',exact=True).click(); await pg.wait_for_timeout(1000)
        d=await pg.evaluate(DIM,'[data-tile-studio] canvas')
        ok('Zurück auf Feed: 1080 x 1350', d==[[1080,1350],[1080,1350]], d)
        f1=await save('Folie 1 (PNG)'); ok('Feed-Dateiname ohne -yt', '-yt' not in f1 and f1.endswith('-1.png'), f1)
        # Spruch
        await pg.goto(B); await pg.wait_for_timeout(2000)
        if not await pg.locator('[data-spruch-card]').count():
            await pg.get_by_role('button', name='Heute', exact=True).first.click(); await pg.wait_for_timeout(800)
        card=pg.locator('[data-spruch-card]').first
        ok('Spruch-Karte vorhanden', await card.count()==1)
        tags=await card.locator('.tag, button').all_inner_texts()
        ok('Spruch hat Feed, Story und YouTube', all(any(t.strip()==x for t in tags) for x in ['Feed 4:5','Story 9:16','YouTube 9:16']), tags[:30])
        await card.get_by_role('button',name='YouTube 9:16',exact=True).click(); await pg.wait_for_timeout(1000)
        d=await pg.evaluate(DIM,'[data-spruch-card] canvas')
        ok('Spruch YouTube: 1080 x 1920', d==[[1080,1920]], d)
        ok('Spruch: Button heißt YouTube teilen', await card.get_by_role('button',name='YouTube teilen / speichern').count()==1)
        await card.get_by_role('button',name='Story 9:16',exact=True).click(); await pg.wait_for_timeout(800)
        d=await pg.evaluate(DIM,'[data-spruch-card] canvas'); ok('Spruch Story weiter 1080 x 1920', d==[[1080,1920]], d)
        await card.get_by_role('button',name='Feed 4:5',exact=True).click(); await pg.wait_for_timeout(800)
        d=await pg.evaluate(DIM,'[data-spruch-card] canvas'); ok('Spruch Feed weiter 1080 x 1350', d==[[1080,1350]], d)
        # Renderer direkt: Feed-Ausgabe der Kachel unverändert in der Größe, Spruch yt mit Safe Zone
        r=await pg.evaluate("""async()=>{await tileReady();const img=await loadStill(5);const c=document.createElement('canvas');
          const o=JogaTile.render(c,'spruch',{text:'Test. Kurz.'},img,0.3,null,'yt');const g=c.getContext('2d');
          const bar=g.getImageData(540,1140,1,1).data, low=g.getImageData(300,1500,1,1).data;
          return [c.width,c.height,o.overflow,[bar[0],bar[1],bar[2]],low[0]+low[1]+low[2]>0]}""")
        ok('Renderer yt: Markenleiste endet über der unteren Sperrzone (y 1140 Anthrazit)', r[3]==[36,36,36] and r[0]==1080 and r[1]==1920, r)
        ok('keine JS-Fehler', not errs, errs)
        await b.close()
    print(f'{sum(R)} von {len(R)} bestanden'); raise SystemExit(0 if all(R) else 1)
asyncio.run(main())
