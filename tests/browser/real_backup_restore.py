# Echtes Live-Backup (Pfad über JOGA_LIVE_BACKUP) in der App im Teststand wiederherstellen: Prüfung, Übernahme (Migration), Vorschau, Ergebnis
import asyncio, json, os, hashlib
from playwright.async_api import async_playwright
from pwsync import open_detail, edit, status, wait_status
B='http://localhost:8770'; F=os.environ['JOGA_LIVE_BACKUP']; R=[]
def ok(n,c,x=''): R.append(bool(c)); print(('OK  ' if c else 'FEHLER ')+n+(' · '+str(x) if x else ''))
async def main():
    f=json.load(open(F)); orig=json.loads(f['data'])
    async with async_playwright() as p:
        b=await p.chromium.launch(); c=await b.new_context(viewport={'width':400,'height':1300}); await c.add_init_script("localStorage.setItem('joga_pin','4711')"); await c.set_extra_http_headers({'x-test-ip':'10.8.0.1'})
        A=await c.new_page(); errs=[]; A.on('pageerror',lambda e: errs.append(str(e))); A.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await A.goto(B); await A.wait_for_timeout(2500); await open_detail(A); await edit(A,'Teststand vorher'); await wait_status(A,'gespeichert')
        await A.locator('[data-sync]').click(); await A.wait_for_selector('[data-bk-list]'); await A.wait_for_timeout(600)
        await A.locator('[data-bk-upload]').set_input_files(F); await A.wait_for_selector('[data-rs-diff]', timeout=30000)
        d=await A.locator('[data-restore-dialog]').inner_text()
        ok('Prüfung in Ordnung, Übernahme (Migration) möglich, Vorschau erstellt', 'in Ordnung' in d and 'Kompatibilität' not in d and 'Live-Backup vom' in d and '326 Pieces' in d, d[:300].replace('\n',' | '))
        await A.locator('[data-restore-dialog] input[type=checkbox]').check(); await A.locator('[data-rs-word]').fill('WIEDERHERSTELLEN'); await A.locator('[data-rs-go]').click()
        await A.wait_for_selector('[data-admin-dialog] input'); await A.locator('[data-admin-dialog] input').fill('adm-geheim'); await A.locator('[data-admin-dialog] button[type=submit]').click()
        await A.wait_for_selector('[data-rs-done]', timeout=30000)
        raw=await (await A.request.get(B+'/api/data', headers={'x-joga-pin':'4711','x-test-ip':'10.8.0.2'})).text()
        ok('Teststand = ursprünglicher Payload (byte-genau, SHA-256)', hashlib.sha256(raw.encode()).hexdigest()==f['checksum'] and len(raw.encode())==f['bytes'])
        await A.locator('[data-restore-dialog] button',has_text='schließen').click(); await A.wait_for_timeout(2500)
        ok('App danach gespeichert, ohne erneutes Speichern', await status(A)=='gespeichert')
        L=json.loads(await (await A.request.get(B+'/__ldoc')).text())
        ok('Live-Speicher nicht berührt', L['meta'] is None and L['backups']==[])
        print('Seitenfehler:', errs); print(sum(R),'von',len(R),'bestanden'); await b.close()
asyncio.run(main())
