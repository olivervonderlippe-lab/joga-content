# JOGA Designsystem (Content App)

Verbindliche Grundlage für alle Oberflächen der Content App. Quelle: JOGA Brand Guide v1.0 (07.12.2026), Brand-Paket v1-3.

Umgesetzt mit dem Corporate-Design-PR: Dark und Light Mode sind gleichwertig.

## Grundsätze
- **Maximale Reduktion.** Hierarchie entsteht durch Typografie, Kontrast, Abstand und Fläche. Keine Schatten, Verläufe, Effekte oder Dekorationen.
- **Orange (#FF681F)** erscheint nur als Quadrat in der Original-Wortmarke und im Zeichen J. Nie als Text, Button, Fläche oder Akzent.
- **Keine zusätzlichen Logos** oder Farben für Bereiche (LAB, INSIGHTS, Generatoren, Themenwelten).
- **Statusfarben sind funktional.** Sie erscheinen immer mit Text, nie als einziges Signal.

## Wo was liegt
| Datei | Inhalt |
|---|---|
| `src/input.css` | Alle Theme-Variablen und Komponenten. Einzige Stelle für Farben, Schrift, Abstände und Formen. |
| `src/template.html` | Setzt den Modus vor dem ersten Zeichnen, Favicons (Zeichen J.) |
| `src/brand/` | Original-SVGs (Wortmarke typografisch, Zeichen J., je hell und anthrazit), Archivo variabel (woff2, SIL OFL) |
| `brand/` | Wortmarke mit Foto-O (je 1 MB), nur für die PIN-Abfrage, statisch ausgeliefert |
| `build.js` | Bettet Schrift und SVGs unverändert ein (`BRAND_SVG`, Data-URIs) |
| `src/app.jsx` | `Wordmark`, `ThemeToggle`, `setTheme` |

## Modus (Dark/Light)
- Attribut `data-theme="dark|light"` auf `<html>`. Alle Farben kommen aus Variablen, deshalb gibt es keine doppelte CSS- oder Komponentenstruktur.
- **Erstes Öffnen:** Es gilt die Systemeinstellung (`prefers-color-scheme`). Danach gilt die zuletzt mit dem Schalter gewählte Darstellung (`localStorage.joga_theme`). Sie ist getrennt von den Content-Daten und wird nie an den Server gesendet.
- **Wechsel:** Er wirkt sofort, ohne Neuladen und ohne Neuaufbau der App. Eingaben und laufende Generierungen bleiben unberührt.
- **Wortmarke:** Beide Original-Fassungen sind eingebettet. `.on-dark` und `.on-light` blenden die passende ein; umgefärbt wird nichts.

## Farben
| Variable | Dark | Light | Rolle |
|---|---|---|---|
| `--bg` | #242424 Anthrazit | #F2F0EB Offwhite | Grundfläche |
| `--sunk` | #1c1c1c | #e9e6df | vertiefte Fläche |
| `--panel` | #2d2d2c | #faf9f6 | Karten, Dialoge, Felder |
| `--panel2` | #363634 | #e6e3db | hervorgehobene Fläche |
| `--line` | #3f3e3b | #d8d4cb | Trennlinien |
| `--border` | #7c7a74 | #8c877c | Rahmen von Bedienelementen (≥ 3:1) |
| `--text` | #F2F0EB | #242424 | Text |
| `--muted` | #b0ada5 | #5a5751 | Sekundärtext, Tabellenköpfe, Platzhalter |
| `--primary` / `--on-primary` | Offwhite / Anthrazit | Anthrazit / Offwhite | primäre Aktion, aktive Auswahl |
| `--ok` | #72c48a | #1d7139 | gespeichert, gültig |
| `--warn` | #e6c862 | #7a5a00 | ausstehend, Warnung |
| `--bad` | #f47a80 | #b1222b | Fehler, gefährliche Aktion |
| `--conflict` | #e6a8ff | #7d2aa0 | Konflikt, Tab veraltet |
| `--info` | #8cbcf0 | #1f5a9c | Information |
| `--ok-bg`, `--warn-bg`, `--bad-bg`, `--info-bg` | getönt | getönt | Hinweisflächen mit Text in `--text` |
| `--test-bg` / `--test-fg` | #5aa0e6 / #0f1a26 | #1f5fa8 / #ffffff | Testumgebungs-Balken |

**Kontraste:** Alle Text-Variablen erreichen gegen `--bg`, `--panel` und `--panel2` mindestens 4,5:1 (WCAG AA). Rahmen erreichen mindestens 3:1. Geprüft automatisch in `tests/browser/theme.py`.

**Alte Namen:** `--accent`, `--accent-ink` und `--fg` sind Aliasse auf die neuen Rollen. Sie stehen für bestehenden Code bereit; neuer Code verwendet die Rollen-Namen.

## Typografie
Archivo ist die einzige Schriftfamilie. Ziffern sind gleich breit (Tabellen, Zähler). Zeichen, die Archivo nicht enthält (→, ✓, ✗, ≥, Σ, ★), fallen auf die Systemschrift zurück.

| Stufe | Größe | Gewicht | Einsatz |
|---|---|---|---|
| Titel `h1` | 26 px (Smartphone 23) | 800, −0,02 em | Seitentitel, sparsam |
| Abschnitt `h2` | 17 px | 700 | Abschnitte, Dialogtitel |
| `h3`, Hervorhebung `b` | 15 px | 650 | Zwischenzeilen |
| Navigation, Label, Tabellenkopf | 11,5–12,5 px | 600–650 | Tabs, Feldbeschriftung |
| Text | 15 px | 400 | Fließtext, Felder |
| Klein / Meta (`.meta`, `.hint`) | 12,5–13 px | 400 | Zeitstempel, Hinweise |

800 ist Titeln und der Marke vorbehalten.

## Abstände und Form
- Raster 4 px (`--s1` bis `--s6`: 4, 8, 12, 16, 24, 32).
- Eine Rundung: `--r` = 4 px. Kreise nur für Zähler.
- Touch-Ziele: `--touch` 40 px, auf dem Smartphone 44 px. Kleine Buttons (`.btn-sm`) 32 px.

## Arbeitsbreiten (Desktop)
Gesetzt über die Klasse an `<main>` (`w-<bereich>`), auf dem Smartphone immer volle Breite. Fließtext (`main p`, `.hint`) bleibt auf etwa 78 Zeichen begrenzt.

| Bereich | max. Breite |
|---|---|
| Heute, LAB-Generator, Generierungsergebnis, Ideen, Kosten, Content-Detail | 900 px |
| Content, Planung, Bibliotheken (Hooks, Moves), Stundenwerkstatt, LAB Bewegungen prüfen / Übergänge | 1100 px |
| Produktion, Analyse, LAB INSIGHTS | 1200 px |
| Speicherstatus und Backups (`.syncbar`) | Inhalt höchstens 1200 px |

## Komponenten
| Klasse | Verwendung |
|---|---|
| `.btn` | Sekundäraktion (Rahmen) |
| `.btn.primary`, `.btn-primary` | Primäraktion, höchstens eine je Bereich |
| `.btn.danger` | Sicherheitskritische Aktion (Live-Wiederherstellung, Überschreiben). Roter 2-px-Rahmen, getönte Fläche, nie wie die Primäraktion. |
| `.btn-sm` | kompakte Aktion in Listen |
| `.tag`, `.tag.on` | Filter, Unternavigation, Auswahl |
| `input`, `select`, `textarea`, `.field` | Felder; Fokus mit Rahmen in Textfarbe |
| `.sheet`, `.card`, `.card.slim` | Flächen. Karten nicht verschachteln; Listen mit Trennlinien bevorzugen. |
| `.tbl` | Tabellen. Breite Tabellen scrollen innerhalb von `.sheet` horizontal. |
| `.tabs` | Hauptnavigation unten. Alle fünf Bereiche sind immer vollständig sichtbar, Schriftgröße passt sich der Breite an. |
| `.testbar` | Testumgebung |
| `.syncbar` mit `.tone-bad`, `.tone-conflict`, `.tone-warn` | Speicherstatus-Hinweise |
| `.store-panel`, `.meter` | Speicherstatus, Füllstand |
| `.scrim`, `.dialog`, `.dialog.live`, `.live-badge` | Dialoge. Auf dem Smartphone als Vollbild. Live-Dialoge haben einen roten Rahmen und die Marke LIVE. |
| `.warn`, `.hint`, `.empty`, `.meta` | Hinweise, Leerzustände, Metazeilen |
| `.txt-ok`, `.txt-warn`, `.txt-bad`, `.txt-muted` | Statustext |
| `.wm`, `.theme-toggle` | Wortmarke, Modus-Schalter |
| `.btn-row` | Button-Gruppe; auf dem Smartphone ein zweispaltiges Raster mit gleich breiten Buttons |
| `.filter-grid` | Filterfelder mit Beschriftung über dem Feld, gleiche Breiten; auf dem Smartphone zwei Spalten |
| `.lab-nav` | LAB-Reiter, ab 900 px in einer Zeile |
| `.seq`, `.seq-move`, `.seq-trans` | LAB-Sequenz: Bewegungsblock (Nummer, Name, Dosierung) mit Trennlinie; Übergang als eigene Zeile zur folgenden Bewegung |

## Regeln für neue Entwicklungen
1. **Keine festen Farbwerte im Code.** Immer `var(--…)`. Neue Rollen zuerst hier und in `input.css` für beide Modi festlegen, mit Kontrastprüfung.
2. **Bausteine vor Inline-Stilen.** Inline-Stile nur für Layout (Abstand, Raster), nicht für Farbe, Schrift oder Rahmen.
3. **Gefährliche Aktionen** immer mit `.btn.danger`, Bestätigung und gegebenenfalls `.dialog.live`.
4. **Status** immer mit Text, nie nur Farbe.
5. **Themenwelten** (SKILLS, STRONG, MOVES, LAB, LIFE, MAN) bekommen keine eigenen Farben oder Logos. Sie unterscheiden sich redaktionell, nicht gestalterisch.
6. **Content-Assets** (Kacheln, Cover, Videos) sind nicht Teil dieses Systems. Dafür entsteht ein eigenes Content Design auf Basis des Brand Guides.

## Prüfungen
- `tests/browser/theme.py`: Modus, Schalter, Speicherung, Wortmarke, Archivo, Ziffern, WCAG AA beider Modi, mobile Navigation von 320 bis 390 px, Gefahr gegenüber Primäraktion.
- `tests/browser/screens.py`: Abnahme-Screenshots der echten App (8 Ansichten × Dark/Light × Desktop/Smartphone).
- `node scripts/check_design_scope.js`: Ein Design-PR ändert keine Logik-, Engine-, Speicher- oder Serverdateien.
