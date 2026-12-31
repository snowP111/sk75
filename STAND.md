# SK75 – Stand

## Stand
- Auf der Tastatur läuft seit 30.12.2026 die offene Firmware ZMK v0.5.1 (`sk75-iso-rf24g`, ISO-DE, 82 Tasten).
- Der neue Treiber „Hirte“ (`docs/index.html`) ist fertig: Verbinden, Tasten auf 4 Ebenen, Licht samt einzelnen Tasten, Profile, Dateien. Der frühere VIA-Treiber ist entfernt, seine Sicherungen (`sk75-….json`) lassen sich laden. `docs/flashen.html` bleibt.
- Getestet nur mit der nachgebauten Tastatur (`tests/nachbau.js`). An der echten Tastatur ist noch nichts geprüft.
- Makros sind nur ein Hinweis, die Firmware kann keine.
- `firmware/` baut auf GitHub (Workflow „Firmware bauen“) die Version v0.5.1 ohne eigene Änderung, als `hirte-1-zmk-v0.5.1-normal.bin` und `-test.bin`. Probebau auf dem Mac: gleicher Programmcode wie die Veröffentlichung, nur Namen und Prüfsumme anders. Auf GitHub gelaufen und aufgespielt ist noch nichts.
- Frei in der Firmware: 109.464 Bytes in der App-Datei, 12.040 Bytes RAM (Engpass), 24.576 Bytes reservierter, ungenutzter Einstellungsspeicher.

## Aufgaben
- [ ] Hirte an der echten Tastatur prüfen, Liste im PR (Lucas) ➕ 2026-12-30
- [ ] Wischen mit zwei Fingern ausprobieren (Lucas) ➕ 2026-12-30
- [ ] Bedientest „Tastentest zählt“ schlägt zeitweise fehl (2 von 5 Läufen, schon vor der Aussperr-Prüfung), Ursache offen ➕ 2026-12-30
- [ ] Ersten GitHub-Lauf „Firmware bauen“ ansehen: grün, Vergleich im Bericht ohne ungeklärte Stelle (Lucas) ➕ 2026-12-31
- [ ] Testversion nach `firmware/ANLEITUNG.md` ausprobieren, dann per Neustart zurück (Lucas) ➕ 2026-12-31
- [ ] Danach in eigener Firmware: Makro-Plätze, gespeichertes Licht je Taste, neue Effekte ➕ 2026-12-30

## Entscheidungen
- 2026-12-22: Kein eigener Flasher und keine Firmware-Dateien im Repo; geflasht wird im WebFlasher des Firmware-Projekts. Gebaute Dateien gibt es nur als Artefakt des GitHub-Laufs.
- 2026-12-30: Gestaltung „Nachtweide“, Regeln in `DESIGN.md`.
- 2026-12-30: `docs/js/erlaubt.js` prüft die fertigen Bytes direkt vor dem Senden. Erlaubt sind nur Gruppe 65, Gruppe 67 und ausgewählte Studio-Befehle. Gruppe 64, Firmware-Upload und Zurücksetzen nie.
- 2026-12-30: USB 1D50:615E teilen sich viele ZMK-Tastaturen. Darum zählt die Antwort: vor Fn + Esc der Name „Womier SK75“, danach die Bauform „Womier SK75 ISO DE“ mit 82 Tasten. Sonst schreibt Hirte nichts.
- 2026-12-30: Tasten werden geschrieben, zurückgelesen und am Ende zusammen gespeichert (`save_changes`). Unter 12 Änderungen einzeln, sonst in Zwölfergruppen, weil `get_keymap` immer alles liefert.
- 2026-12-30: Nach einem Abbruch gelten bestätigte Tasten bis zum Neustart. Beim Neuverbinden fragt Hirte: fertig speichern oder verwerfen.
- 2026-12-30: Einzelne Tasten leuchten nur, solange Hirte offen ist. Ein Web Worker frischt alle 10 s auf, weil Chrome Zeitgeber im Hintergrund bremst. Je Paket höchstens 48 Tasten.
- 2026-12-30: Nur ein Tab spricht mit der Tastatur (Web Lock). Der zweite kann sie übernehmen.
- 2026-12-30: Profile liegen im Browser (`localStorage`), Dateien haben Format `hirte`, Version 1.
- 2026-12-30: Hirte schreibt nur, wenn danach noch ein Weg zu „Studio Unlock“ bleibt (`docs/js/ausweg.js`). Geprüft vor dem ersten Byte und noch einmal vor `save_changes`, falls die Tastatur einzelne Tasten ablehnt.
- 2026-12-30: Aufdruck „Fn, Strg“: Rechts kommt AltGr hin, sonst fehlen @, €, \, [ ] und { }. Strg rechts nur von Hand.
- 2026-12-31: Firmware aus fester Vorlage: alle Quellen mit vollem Commit (`quelle.env`, `west-fest.yml`), weil die Vorlage Zephyr über einen verschiebbaren Zweig einbindet. Fremder Quelltext kommt nicht ins Repo.
- 2026-12-31: Eigener Versionsname (`BAU_NAME`) in Firmware und Dateinamen, bei jeder Änderung die Zahl erhöhen. Der Vergleich mit v0.5.1 wird nur berichtet, Größe, RAM, Kopf, Name, Bauform und Speicheraufteilung machen den Lauf rot.
- 2026-12-31: Die Testversion wird nicht bestätigt (kein Tiefschlaf). Dauerhaft kommt nur die normale Version auf die Tastatur, der Bootloader bleibt unverändert.
