import asyncio, json, re, hashlib
from playwright.async_api import async_playwright
from pwsync import open_detail, edit, status, wait_status, title, ok, R
B='http://localhost:8770'
async def seedgo(pg):
    # Schritt E: „Live-Daten kopieren …“ öffnet Auswahl und Vorschau; dann „Jetzt kopieren (Admin-PIN)“
    if not await pg.locator('[data-seed-dialog]').count(): await pg.locator('[data-seed-live]').click()
    await pg.wait_for_selector('[data-seed-go]', timeout=15000); await pg.locator('[data-seed-go]').click()
async def seedclose(pg):
    if await pg.locator('[data-seed-dialog]').count(): await pg.locator('[data-seed-dialog] button',has_text='schließen').click(); await pg.wait_for_timeout(300)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); c=await b.new_context(viewport={'width':400,'height':1300}, accept_downloads=True)
        await c.add_init_script("localStorage.setItem('joga_pin','4711')"); await c.set_extra_http_headers({'x-test-ip':'10.3.0.1'})
        A=await c.new_page(); errs=[]; A.on('pageerror',lambda e: errs.append(str(e))); A.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        async def admin(pin='adm-geheim'):
            await A.wait_for_selector('[data-admin-dialog] input'); await A.locator('[data-admin-dialog] input').fill(pin); await A.locator('[data-admin-dialog] button[type=submit]').click()
        async def panel():
            if not await A.locator('[data-store-panel]').count(): await A.locator('[data-sync]').click()
            await A.wait_for_selector('[data-bk-list]'); await A.wait_for_timeout(600)
        await A.goto(B); await A.wait_for_timeout(2500); await open_detail(A)
        await edit(A,'Stand 1'); await wait_status(A,'gespeichert')
        await edit(A,'Stand 2'); await wait_status(A,'gespeichert')
        keys=json.loads(await (await A.request.get(B+'/__bk')).text())
        ok('1 Erstes Speichern des Tages legt Tages- und Monatssicherung an', any(k.startswith('backups/daily/') for k in keys) and any(k.startswith('backups/monthly/') for k in keys), keys)
        await panel(); ok('   Liste zeigt sie', 'Tagessicherung' in await A.locator('[data-bk-list]').inner_text())
        await A.locator('[data-bk-create]').click(); await A.wait_for_timeout(800)
        ok('2 Manuelles Backup erstellt, geprüft und sofort in der Liste', 'geprüft und in der Liste' in await A.locator('[data-bk-msg]').inner_text())
        # Download + Integrität
        item=A.locator('[data-bk-list] > div').filter(has_text='Manuell').first
        async with A.expect_download() as dl: await item.locator('button',has_text='Herunterladen').click()
        f=json.load(open(await (await dl.value).path())); good=f['format']=='joga-backup' and hashlib.sha256(f['data'].encode()).hexdigest()==f['checksum']
        ok('3 Download: Format joga-backup, Prüfsumme stimmt, Stand 2 enthalten', good and 'Stand 2' in f['data'])
        file_text=json.dumps(f)
        # Ändern, dann wiederherstellen
        await A.locator('[data-store-panel] button',has_text='schließen').first.click(); await edit(A,'Stand 3'); await wait_status(A,'gespeichert')
        await panel(); item=A.locator('[data-bk-list] > div').filter(has_text='Manuell').first
        await item.locator('[data-bk-restore]').click(); await A.wait_for_selector('[data-rs-diff]', timeout=8000)
        ok('4 Wiederherstellung: Prüfung und Gegenüberstellung', 'in Ordnung' in await A.locator('[data-rs-check]').inner_text() and 'Content-Pieces' in await A.locator('[data-rs-diff]').inner_text(), (await A.locator('[data-rs-diff]').inner_text())[:200].replace('\n',' | '))
        ok('   Knopf erst nach Häkchen und Wort aktiv', await A.locator('[data-rs-go]').is_disabled())
        await A.locator('[data-restore-dialog] input[type=checkbox]').check(); await A.locator('[data-rs-word]').fill('WIEDERHERSTELLEN'); await A.locator('[data-rs-go]').click()
        await admin('falsch'); await A.wait_for_timeout(1000)
        ok('   falsche Admin-PIN: nicht wiederhergestellt', 'Nicht wiederhergestellt' in await A.locator('[data-restore-dialog]').inner_text())
        await A.locator('[data-rs-go]').click(); await admin(); await A.wait_for_selector('[data-rs-done]', timeout=8000)
        ok('   wiederhergestellt mit Vorab-Sicherung', 'Vorheriger Stand gesichert' in await A.locator('[data-rs-done]').inner_text())
        await A.locator('[data-restore-dialog] button',has_text='schließen').click(); await A.wait_for_timeout(1500)
        await A.locator('[data-store-panel] button',has_text='schließen').first.click(); await open_detail(A)
        ok('5 Stand nach Wiederherstellung = Backup (Stand 2), Status gespeichert', await title(A)=='Stand 2' and await status(A)=='gespeichert', (await title(A), await status(A)))
        # Rückkehr
        await panel(); item=A.locator('[data-bk-list] > div').filter(has_text='Vor Wiederherstellung').first
        await item.locator('[data-bk-restore]').click(); await A.wait_for_selector('[data-rs-diff]', timeout=8000)
        await A.locator('[data-restore-dialog] input[type=checkbox]').check(); await A.locator('[data-rs-word]').fill('WIEDERHERSTELLEN'); await A.locator('[data-rs-go]').click(); await admin(); await A.wait_for_selector('[data-rs-done]', timeout=8000)
        await A.locator('[data-restore-dialog] button',has_text='schließen').click(); await A.wait_for_timeout(1500); await A.locator('[data-store-panel] button',has_text='schließen').first.click(); await open_detail(A)
        ok('6 Rückkehr zum vorherigen Stand (Stand 3)', await title(A)=='Stand 3')
        # Datei-Wiederherstellung
        await panel(); await A.locator('[data-bk-upload]').set_input_files(files=[{'name':'backup.json','mimeType':'application/json','buffer':file_text.encode()}])
        await A.wait_for_selector('[data-rs-diff]', timeout=8000); await A.locator('[data-restore-dialog] input[type=checkbox]').check(); await A.locator('[data-rs-word]').fill('WIEDERHERSTELLEN'); await A.locator('[data-rs-go]').click(); await admin(); await A.wait_for_selector('[data-rs-done]', timeout=8000)
        await A.locator('[data-restore-dialog] button',has_text='schließen').click(); await A.wait_for_timeout(1500); await A.locator('[data-store-panel] button',has_text='schließen').first.click(); await open_detail(A)
        ok('7 Wiederherstellung aus hochgeladener Datei', await title(A)=='Stand 2')
        # beschädigte Datei
        bad=json.loads(file_text); bad['data']=bad['data'].replace('Stand 2','Stand X')
        await panel(); await A.locator('[data-bk-upload]').set_input_files(files=[{'name':'kaputt.json','mimeType':'application/json','buffer':json.dumps(bad).encode()}])
        await A.wait_for_selector('[data-rs-check]', timeout=8000); t=await A.locator('[data-rs-check]').inner_text()
        ok('8 Beschädigte Datei abgelehnt, kein Wiederherstellen-Knopf', 'Prüfsumme stimmt nicht' in t and await A.locator('[data-rs-go]').count()==0, t[:120])
        await A.locator('[data-restore-dialog] button',has_text='schließen').click()
        # Löschen
        n0=await A.locator('[data-bk-list] > div').filter(has_text='Manuell').count()
        await A.locator('[data-bk-list] > div').filter(has_text='Manuell').first.locator('button',has_text='Löschen').click(); await admin(); await A.wait_for_timeout(800)
        ok('9 Manuelles Backup mit Admin-PIN gelöscht; Tagessicherung ohne Löschknopf', await A.locator('[data-bk-list] > div').filter(has_text='Manuell').count()==n0-1 and await A.locator('[data-bk-list] > div').filter(has_text='Tagessicherung').locator('button',has_text='Löschen').count()==0)
        ok('   Admin-PIN nirgends gespeichert', 'adm-geheim' not in await A.evaluate("()=>JSON.stringify(localStorage)+JSON.stringify(sessionStorage)+location.href"))
        # Beschädigtes Backup: keine Datei, sondern Fehlermeldung
        await A.locator('[data-bk-create]').click(); await A.wait_for_timeout(800); await A.request.get(B+'/__corrupt')
        await A.locator('[data-store-panel] button',has_text='schließen').first.click(); await panel()
        got=[]; A.on('download', lambda d: got.append(d))
        await A.locator('[data-bk-list] > div').filter(has_text='Manuell').nth(0).locator('button',has_text='Herunterladen').click(); await A.wait_for_timeout(800)
        m=await A.locator('[data-bk-msg]').inner_text()
        ok('3b Beschädigtes Backup: keine Datei, verständliche Fehlermeldung', len(got)==0 and 'Nicht heruntergeladen' in m and 'beschädigt' in m, m[:200])
        # Fehlgeschlagene Tagessicherung: Speicher-Störung, Arbeitsänderung bleibt
        await A.request.get(B+'/__bkfail?on=1')
        await A.evaluate("()=>0"); await A.locator('[data-store-panel] button',has_text='schließen').first.click()
        # neuer Tag simulieren: Tagessicherung löschen
        await A.request.get(B+'/__bkfail?on=1')
        await edit(A,'Stand 4'); st=await wait_status(A,'gespeichert')
        ok('10 Gestörter Backup-Speicher: Änderung gespeichert, Fehler sichtbar gemeldet', st=='gespeichert' and await A.locator('[data-backup-error]').count()==1, await A.locator('[data-sync-banner]').inner_text() if await A.locator('[data-sync-banner]').count() else '')
        await A.request.get(B+'/__bkfail?on=0')
        # Live-Kopie: neue Sicherung „Vor Live-Kopie“ ohne „Liste neu laden“ sichtbar
        await A.request.get(B+'/__bkfail?on=0')
        await A.request.post(B+'/__live', data=json.dumps({'reels':[], 'content':[{'id':'live1','title':'Live-Piece','status':'Idee'}]}))
        if await A.locator('[data-store-panel]').count()==0: await panel()
        n0=await A.locator('[data-bk-list] > div').filter(has_text='Vor Live-Kopie').count()
        await seedgo(A); await admin(); await A.wait_for_timeout(3000); await seedclose(A)
        still_open=await A.locator('[data-store-panel]').count()==1
        n1=await A.locator('[data-bk-list] > div').filter(has_text='Vor Live-Kopie').count()
        ok('11 Nach Live-Kopie erscheint „Vor Live-Kopie“ ohne manuelles Neuladen (Anzeige blieb offen)', still_open and n1==n0+1, (still_open,n0,n1))
        print('Seitenfehler:', errs); print(sum(1 for _,x in R if x),'von',len(R),'bestanden'); await b.close()
asyncio.run(main())
