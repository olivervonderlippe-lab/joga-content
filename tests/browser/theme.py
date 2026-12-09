# Corporate Design: Dark/Light Mode, Schalter, Speicherung, Wortmarke, Schrift, Kontraste, mobile Navigation
import asyncio, json
from playwright.async_api import async_playwright
from pwsync import open_detail, edit, status, wait_status
B='http://localhost:8770'; R=[]
def ok(n,c,x=''): R.append(bool(c)); print(('OK  ' if c else 'FEHLER ')+n+(' · '+str(x) if x else ''))
def lum(h):
    h=h.strip().lower()
    if len(h)==4: h='#'+''.join(ch*2 for ch in h[1:])
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]; c=[x/12.92 if x<=0.03928 else ((x+0.055)/1.055)**2.4 for x in c]; return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]
def cr(a,b): a,b=lum(a),lum(b); return (max(a,b)+0.05)/(min(a,b)+0.05)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); errs=[]
        for scheme in ['dark','light']:
            c=await b.new_context(color_scheme=scheme, viewport={'width':390,'height':844}); await c.add_init_script("localStorage.setItem('joga_pin','4711')"); await c.set_extra_http_headers({'x-test-ip':'10.11.0.%d'%(1 if scheme=='dark' else 2)})
            pg=await c.new_page(); pg.on('pageerror',lambda e: errs.append(str(e))); await pg.goto(B); await pg.wait_for_timeout(2000)
            t=await pg.evaluate("document.documentElement.dataset.theme")
            ok('Erstes Öffnen übernimmt die Systemeinstellung (%s)'%scheme, t==scheme and await pg.evaluate("localStorage.getItem('joga_theme')") is None, t)
            await c.close()
        c=await b.new_context(color_scheme='dark', viewport={'width':390,'height':844}); await c.add_init_script("localStorage.setItem('joga_pin','4711')"); await c.set_extra_http_headers({'x-test-ip':'10.11.0.3'})
        pg=await c.new_page(); pg.on('pageerror',lambda e: errs.append(str(e))); await pg.goto(B); await pg.wait_for_timeout(2000)
        await open_detail(pg); await edit(pg,'Darstellung A'); await wait_status(pg,'gespeichert')
        etag=json.loads(await (await pg.request.get(B+'/__doc')).text())['meta']['etag']
        await pg.evaluate("window.__marker=1"); i=pg.locator('label:has-text("Titel") input').first; await i.fill('Eingabe ungespeichert XY')
        vis=lambda: pg.evaluate("[...document.querySelectorAll('.topbar .wm > span')].map(s=>getComputedStyle(s).display)")
        v0=await vis()
        await pg.locator('[data-theme-toggle]').click(); await pg.wait_for_timeout(300)
        ok('Schalter wechselt sofort zu Light, ohne Neuladen, Eingabe bleibt', await pg.evaluate("document.documentElement.dataset.theme")=='light' and await pg.evaluate("window.__marker")==1 and await i.input_value()=='Eingabe ungespeichert XY')
        v1=await vis(); ok('   passende Original-Wortmarke je Modus (Dark: helle Schrift, Light: Anthrazit)', v0==['block','none'] and v1==['none','block'], (v0,v1))
        ok('   Einstellung lokal unter eigenem Schlüssel, nicht in den Content-Daten', await pg.evaluate("localStorage.getItem('joga_theme')")=='light' and 'joga_theme' not in (await pg.evaluate("localStorage.getItem('joga_state_v2')") or '') )
        await wait_status(pg,'gespeichert'); await pg.locator('[data-theme-toggle]').click(); await pg.locator('[data-theme-toggle]').click(); await pg.wait_for_timeout(1500)
        d=json.loads(await (await pg.request.get(B+'/__doc')).text())
        ok('   Wechsel löst keinen eigenen Speichervorgang aus (nur die Eingabe selbst wird gespeichert)', d['meta']['etag']!=etag and await status(pg)=='gespeichert')
        etag2=d['meta']['etag']; await pg.locator('[data-theme-toggle]').click(); await pg.wait_for_timeout(1500)
        ok('   reiner Moduswechsel ändert den Serverstand nicht', json.loads(await (await pg.request.get(B+'/__doc')).text())['meta']['etag']==etag2)
        await pg.reload(); await pg.wait_for_timeout(2000)
        ok('Zuletzt gewählte Darstellung bleibt nach Neuladen (auch gegen die Systemeinstellung)', await pg.evaluate("document.documentElement.dataset.theme")==await pg.evaluate("localStorage.getItem('joga_theme')"))
        # Schrift und Ziffern
        f=await pg.evaluate("(async()=>{await document.fonts.ready; return {ok:document.fonts.check('800 20px Archivo') && document.fonts.check('400 15px Archivo'), h1:getComputedStyle(document.querySelector('h1')||document.body).fontFamily}})()")
        ok('Archivo geladen (400 und 800) und in Überschriften aktiv; kein Melvinsone mehr', f['ok'] and f['h1'].startswith('Archivo') and 'Melvinsone' not in await pg.content(), f)
        w=await pg.evaluate("(()=>{const s=document.createElement('span');s.style.cssText='font:800 40px Archivo;position:absolute;visibility:hidden';document.body.appendChild(s);const r={};for(const d of '0123456789'){s.textContent=d;r[d]=s.getBoundingClientRect().width}s.remove();return r})()")
        ok('Ziffern einheitlich dargestellt, auch die 6', min(w.values())>15 and abs(w['6']-w['9'])<4, {k:round(v,1) for k,v in w.items()})
        # Kontraste je Modus
        for th in ['dark','light']:
            await pg.evaluate("t=>document.documentElement.setAttribute('data-theme',t)", th)
            v=await pg.evaluate("(()=>{const s=getComputedStyle(document.documentElement);const g=k=>s.getPropertyValue(k).trim();return Object.fromEntries(['--bg','--panel','--panel2','--text','--muted','--ok','--warn','--bad','--conflict','--info','--border','--test-bg','--test-fg','--primary','--on-primary','--bad-bg','--warn-bg','--info-bg'].map(k=>[k,g(k)]))})()")
            low=[(fg,bg,round(cr(v[fg],v[bg]),2)) for fg in ['--text','--muted','--ok','--warn','--bad','--conflict','--info'] for bg in ['--bg','--panel','--panel2'] if cr(v[fg],v[bg])<4.5]
            low+=[(fg,bg,round(cr(v[fg],v[bg]),2)) for fg,bg in [('--test-fg','--test-bg'),('--on-primary','--primary'),('--text','--bad-bg'),('--text','--warn-bg'),('--text','--info-bg'),('--bad','--bad-bg')] if cr(v[fg],v[bg])<4.5]
            low+=[('--border',bg,round(cr(v['--border'],v[bg]),2)) for bg in ['--bg','--panel'] if cr(v['--border'],v[bg])<3]
            ok('WCAG AA im %s Mode: Texte ≥ 4,5:1, Rahmen von Bedienelementen ≥ 3:1'%('Dark' if th=='dark' else 'Light'), not low, low)
        # Mobile Navigation: alle Bereiche vollständig sichtbar
        for wd in [320,360,390]:
            await pg.set_viewport_size({'width':wd,'height':700}); await pg.wait_for_timeout(200)
            cut=await pg.evaluate("[...document.querySelectorAll('[data-main-nav] button')].filter(b=>b.scrollWidth>b.clientWidth+1||b.getBoundingClientRect().right>innerWidth).map(b=>b.textContent)")
            n=await pg.locator('[data-main-nav] button').count()
            ok('Hauptnavigation bei %d px: alle %d Bereiche vollständig sichtbar'%(wd,n), not cut and n==5, cut)
        # Sicherheitskritische Aktion unterscheidbar
        cls=await pg.evaluate("(()=>{const a=document.createElement('button');a.className='btn btn-sm danger';const b=document.createElement('button');b.className='btn btn-sm primary';document.body.append(a,b);const s=x=>{const c=getComputedStyle(x);return [c.borderTopColor,c.backgroundColor,c.color,c.borderTopWidth].join('|')};const r=[s(a),s(b)];a.remove();b.remove();return r})()")
        ok('Gefährliche Aktionen (Live-Wiederherstellung, Überschreiben) sehen anders aus als Primäraktionen', cls[0]!=cls[1], cls)
        print('Seitenfehler:', errs); print(sum(R),'von',len(R),'bestanden'); await b.close()
asyncio.run(main())
