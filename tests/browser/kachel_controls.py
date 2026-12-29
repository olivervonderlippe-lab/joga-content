# Kachel: getrennte Positionierung und Größen für Hook und Kernsatz, Exportprüfung; Spruch-Story ohne dunklen Block
import asyncio
from playwright.async_api import async_playwright
from pwsync import wait_status, PIN_INIT, B, open_detail
R=[]
def ok(n,c,x=''): R.append(bool(c)); print(('OK  ' if c else 'FEHLER ')+n+(' · '+str(x) if x else ''))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); errs=[]
        c=await b.new_context(viewport={'width':430,'height':1400}); await c.add_init_script(PIN_INIT); await c.set_extra_http_headers({'x-test-ip':'10.7.0.41'})
        pg=await c.new_page(); pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto(B); await pg.wait_for_timeout(2500); await wait_status(pg,'gespeichert')
        body=await pg.evaluate("""()=>{const s=JSON.parse(localStorage.getItem('joga_state_v2')).state;
          s.content=[{id:'t-kachel-1',world:'JOGA',format:'Kachel',title:'10 Sekunden. Ein Bein. Schaffst du das?',status:'Idee',platforms:[],moveIds:[],updated:'2026-12-29',evidence:'Einordnung: Beobachtungsdaten.\\nQuelle: PURE-Studie, Lancet 2017'}];return JSON.stringify(s)}""")
        await pg.request.post(B+'/__seed', data=body); await pg.evaluate("()=>{localStorage.clear()}")
        await pg.reload(); await pg.wait_for_timeout(2500)
        import re
        await pg.locator('nav button, .tabs button, button').filter(has_text=re.compile('^PRODUKTION$')).first.click(); await pg.wait_for_timeout(600)
        await pg.screenshot(path='/tmp/ktest/kc1.png')
        await pg.get_by_text(re.compile('Schaffst du das')).first.click(); await pg.wait_for_timeout(1200)
        st=pg.locator('[data-tile-studio]').first
        ok('Kachel-Studio sichtbar', await st.count()==1)
        for a in ['data-hscale','data-kscale','data-hvpos','data-kvpos']: ok('Regler '+a, await st.locator('['+a+']').count()==1)
        ok('Getrennt ist Standard (kein gemeinsamer Regler)', await st.locator('[data-vpos]').count()==0)
        async def setr(a,v):
            await st.locator('['+a+']').evaluate("(e,v)=>{const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;set.call(e,v);e.dispatchEvent(new Event('input',{bubbles:true}))}",v); await pg.wait_for_timeout(900)
        async def sig(): return await pg.evaluate("document.querySelector('[data-tile-studio] canvas').toDataURL().length")
        s0=await sig(); await setr('[data-hvpos]' if False else 'data-hvpos','0.4'); s1=await sig(); ok('Hook-Position wirkt', s0!=s1)
        await setr('data-kscale','0.5'); s2=await sig(); ok('Kernsatz-Größe wirkt', s1!=s2)
        await setr('data-hscale','0.6'); s3=await sig(); ok('Hook-Größe wirkt', s2!=s3)
        await st.get_by_role('button',name='Gemeinsam',exact=True).click(); await pg.wait_for_timeout(900)
        ok('Gemeinsam zeigt einen Regler', await st.locator('[data-vpos]').count()==1 and await st.locator('[data-hvpos]').count()==0)
        ok('Export nicht gesperrt bei sauberer Quelle', await st.locator('[data-tile-block]').count()==0)
        ok('keine JS-Fehler', not errs, errs)
        await b.close()
    print(f'{sum(R)} von {len(R)} bestanden'); raise SystemExit(0 if all(R) else 1)
asyncio.run(main())
