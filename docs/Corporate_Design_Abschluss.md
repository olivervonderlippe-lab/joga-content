# Corporate Design – Abschluss (09.12.2026)

## Merges
| PR | Inhalt | Merge-Commit |
|---|---|---|
| #43 | Corporate Design mit Dark und Light Mode, Korrekturen aus der Abnahme | `c8b8a20` |
| #44 | Engine-Version: Herkunftsmarkierung aus dem Engine-Teil, wieder `P1-d+876be5ec` | `624fe17` |

Beide wurden per „Create a merge commit“ nach ausdrücklicher Freigabe gemergt. Vor dem Merge wurde #44 auf den Stand nach #43 gebracht und der Build neu erzeugt.

## Live-Stand
- Die Production liefert das Corporate Design aus: Theme-Schalter, Arbeitsbreiten, neue Sequenzdarstellung, Wortmarke mit Foto-O unter `/brand/`.
- Engine-Version: `P1-d+876be5ec`.
- Live-Wiederherstellung: unverändert ausgeschaltet.
- Keine Datenmigration, keine Änderung an Live-Daten.

## Testergebnisse (Stand von #44 nach dem Merge von #43)
| Test | Ergebnis |
|---|---|
| `npm test` (12 Suiten) | alle grün |
| `pwsync.py` (Speichern, Konflikte) | 42/42 |
| `tabs_regression.py` (mehrere Tabs, alter Code) | 23/23 |
| `backup_regression.py` | 17/17 |
| `live_restore.py` (Live-Simulation) | 17/17 |
| `preview_seed.py` (Neubefüllung) | 9/9 |
| `theme.py` (Dark/Light, WCAG AA, Navigation) | 16/16 |
| `real_backup_restore.py` (Live-Backup vom 08.12.) | 4/4 |
| `scripts/check_design_scope.js` (für #43) | keine Änderung an Logik, Engine, Speicher, Backup oder Server |

## Offen
- Automatischer Test der Herkunftsmarkierung mit simuliertem Lauf: siehe `LAB_Backlog.md`.
- Designsystem für alle weiteren Entwicklungen: `Designsystem.md`.
