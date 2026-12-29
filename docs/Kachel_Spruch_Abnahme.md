# Kachel und Spruch des Tages – Abnahme (29.12.2026)

## Merge
| PR | Inhalt | Merge-Commit |
|---|---|---|
| #60 | Neues Corporate Design für Kachel und Spruch des Tages, eigenes Foto vom Gerät, Gestaltungsregler, Exportprüfung | `7a4f782` |

- Gemergt am 29.12.2026 um 11:56 per „Create a merge commit“, kein Squash, fest auf den freigegebenen Commit `9ae956e`.
- Stand von `main` davor: `bd31ade`.

## Abnahme
- Gestalterische Abnahme und Praxistest in der Deploy-Preview: bestanden (29.12.2026).
- Abschließende Produktionsabnahme durch Oliver: erfolgt am 29.12.2026, keine Beanstandungen.
- Inhaltliche Quellenprüfung der Kacheln bleibt Teil der redaktionellen Abnahme.

## Was sich ändert
- Kachel Folie 1 und Spruch des Tages im Corporate Design (Archivo ExtraBold, Anthrazit, Offwhite, Orange nur als Quadrat, Markenleiste mit Wortmarke). Folie 2 der Kachel und der Feed des Spruchs sind gestalterisch unverändert.
- Regler: Textgröße (Kachel: Hook und Kernsatz getrennt), Position (Kachel: getrennt oder gemeinsam), Seite links/rechts, Farbreihenfolge, Foto Original/Schwarz-Weiß. Alles wird pro Stück in `tile` gespeichert.
- Eigenes Foto vom Gerät: nur im Arbeitsspeicher, nicht im App-Zustand.
- Story: Foto vollflächig 1080 × 1920, kompakte Markenleiste innerhalb der unteren Safe Zone (340 px), kein Verlauf.
- Exportprüfung: Platzhalter (auch Platzhalter-Quellen) und fehlende Quelle bei Fakten auf Folie 2 sperren den Export. Auslassungspunkte und `??` sind erlaubt.
- Keine Änderung an Movement Engine, Content Engine, Datenbank, Server, Backup und Restore.

## Tests (Stand `9ae956e`)
| Test | Ergebnis |
|---|---|
| `npm test` | grün |
| Scope-Check gegen `origin/main` | Engines unverändert |
| `kachel_controls.py` | 12/12 |
| `own_photo.py` | 20/20 |
| `heute_fold.py` | 12/12 |
| `daily_moves.py` | 19/19 |
| `tabs_regression.py` | 17/17 |
| `pwsync.py` | 42/42 |
| `backup_regression.py` | 17/17 |
| `live_restore.py` | 17/17 |
| `preview_seed.py` | 9/9 |
| `theme.py` | 16/16 |

## Produktion
- Das ausgelieferte Bundle der Production enthält die neuen Texte („Textgröße Hook“, „Eigenes Foto vom Gerät“, `data-hvpos`).
- **Production-Deploy-ID: nicht ermittelt.** Netlify meldet für `main`-Commits keinen Status, und ohne Zugang zum Netlify-Konto ist die ID nicht abrufbar. Sie steht in Netlify unter Deploys → Production deploys beim Eintrag zu `7a4f782`: `____________________` (von Oliver einzutragen).
- Die Preview-Deploy-ID von PR #60 war `6b338e688471fcfc91d38b26`. Das ist nicht die ID der Production.

## Rückweg zum vorherigen Stand (`bd31ade`)
1. Schnell, ohne Code: In Netlify unter Deploys → Production deploys den Deploy zu `bd31ade` öffnen und „Publish deploy“ wählen. `main` bleibt dabei unverändert; der nächste Push auf `main` baut wieder den neuen Stand.
2. Sauber, in Git: `git revert -m 1 7a4f782`, als eigenen PR über „Create a merge commit“ einspielen. Netlify baut danach neu.
3. Daten: Die Änderung berührt weder App-Zustand noch Engines noch Backups. Gespeicherte Einstellungen in `tile` bleiben nach einem Rollback erhalten und werden vom alten Stand ignoriert.

# Folgeänderung: DAILY MOVES unter Content → Formate (PR #62, 29.12.2026)

## Merge
| PR | Inhalt | Merge-Commit |
|---|---|---|
| #62 | DAILY MOVES als Eintrag unter Content → Formate, Bibliotheks-Punkt entfällt | `ed4417d` |

- Gemergt am 29.12.2026 per „Create a merge commit“, kein Squash, fest auf den freigegebenen Commit `64b96b7`.
- Stand von `main` davor: `7a4f782` (Merge von PR #60).
- Abnahme: Praxistest in der Deploy-Preview bestanden, Freigabe durch Oliver am 29.12.2026.

## Änderung
- Nur Informationsarchitektur: Der Eintrag steht in Content → Formate vor den bestehenden Formaten und öffnet dieselbe Komponente wie zuvor in der Bibliothek (keine Kopie). Die Bibliothek enthält nur noch Hooks und Moves.
- Routinen, Drehskripte, Status, Export, Verknüpfungen und Engines unverändert.
- Tests: `npm test`, Scope-Check, `daily_moves.py` 22/22, `tabs_regression.py` 17/17, `heute_fold.py` 12/12, `own_photo.py` 20/20. Desktop und Smartphone ohne horizontales Überlaufen.

## Produktion
- Das ausgelieferte Bundle der Production enthält `FormatDailyMoves` und `data-format-daily-toggle`. Die Bibliotheks-Navigation hat nur noch die Punkte Hooks und Moves. Geprüft am 29.12.2026 nach dem Merge.
- **Production-Deploy-ID: nicht ermittelt** (wie bei PR #60). Netlify meldet für `main`-Commits keinen Status, und ohne Zugang zum Netlify-Konto ist die ID nicht abrufbar. Sie steht in Netlify unter Deploys → Production deploys beim Eintrag zu `ed4417d`: `____________________` (von Oliver einzutragen).

## Rückweg
1. Nur diese Änderung zurücknehmen, Stand von PR #60 bleibt: In Netlify unter Deploys → Production deploys den Deploy zu `7a4f782` öffnen und „Publish deploy“ wählen. Sauber in Git: `git revert -m 1 ed4417d`, als eigenen PR über „Create a merge commit“ einspielen.
2. Auf den Stand vor PR #60 zurück (`bd31ade`): wie im Abschnitt oben, zuerst #62 und danach #60 zurücknehmen oder direkt den Deploy zu `bd31ade` veröffentlichen.
3. Daten: Der Produktionsstatus der Routinen liegt unverändert im bestehenden Zustand (`dailyMoves`). Ein Rollback verändert gespeicherte Daten nicht.
