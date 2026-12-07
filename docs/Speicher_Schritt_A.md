# Speicherabsicherung – Schritt A (abgeschlossen)

Gemergt am 07.12.2026 als PR #36 (Merge-Commit `ad7bed6`, „Create a merge commit“).

## Umgesetzt
- **Bedingtes Schreiben:** Das App-Dokument wird nur mit ETag geschrieben (`onlyIfMatch`, beim ersten Dokument `onlyIfNew`). Das ist atomar, auch wenn mehrere Schreibvorgänge gleichzeitig eintreffen.
  - Gelesen wird stark konsistent.
  - Revision, Zeitpunkt, Größe und Gerät stehen in den Blob-Metadaten.
- **Speicherstatus:** gespeichert (vom Server bestätigt), Speicherung läuft, nicht gespeichert, Speicherfehler, Konflikt, zu groß.
- **Lokale Kopie:** `joga_state_v2` mit Basisstand und Markierung „ungespeichert“. Fehler beim lokalen Speichern werden abgefangen.
- **Fehlerbehandlung:**
  - Wiederholung mit steigendem Abstand
  - sofortiger Versuch, wenn die Verbindung zurück ist
  - Warnung beim Schließen mit ungespeicherten Änderungen
- **Konflikt:**
  - Der Serverstand bleibt unverändert, lokale Änderungen bleiben erhalten.
  - Kein automatisches Neuladen.
  - Bewusstes Überschreiben nur in vier Schritten: sichern, gegenüberstellen, bestätigen, atomar schreiben.
- **Speicheranzeige:**
  - Gemessene Servergröße, Übertragungsgröße, lokale Kopie, je Datenbereich.
  - Warnung ab 4 MB, kritisch ab 5 MB, Grenze 6 MB.
  - Keine Kürzung, keine automatische Löschung.
- **Zugriffsschutz** (`netlify/lib/auth.mjs`):
  - fail closed ohne `APP_PIN`
  - Vergleich in konstanter Zeit
  - Sperre nach 5 Fehlversuchen je IP für 15 Minuten, atomar in Netlify Blobs
  - Netlify-Rate-Limiting
  - `ADMIN_PIN` je Aktion für „Live-Daten kopieren“, nie gespeichert
- **Live-Kopie:** atomar abgesichert, Prüfstands-Regeln unverändert.

## Abnahme auf Netlify (07.12.2026, Oliver)

Erfolgreich: APP_PIN, ADMIN_PIN, Live-Kopie, Speicheranzeige, Konflikterkennung zwischen zwei Browsern, Download des Arbeitsstands, Gegenüberstellung, Sicherheitsbestätigung, bewusste Überschreibung (vom Server mit Revision 3 bestätigt).

Gemessen nach der Live-Kopie: 0,63 MB. Davon Content-Pieces 503 KB, Stundenwerkstatt 115 KB. Die Auslagerung der LAB-Daten (Schritt B) ist deshalb vorerst zurückgestellt.

Nicht manuell getestet, nur automatisiert: absichtliche IP-Sperre, Erhalt ungespeicherter Änderungen nach Neuladen.

## Konfiguration
`APP_PIN` und `ADMIN_PIN`: Secret, Scope Functions, Production und Deploy Previews.

## Offen
- Angriffe über viele IPs: Wirksam schützt erst eine Passphrase statt einer 4-stelligen PIN.
- Die APP_PIN liegt weiterhin im Browser-Speicher.
