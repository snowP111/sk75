# SK75 – Stand

## Stand
- Auf der Tastatur läuft seit 30.12.2026 die offene Firmware ZMK v0.5.1 (`sk75-iso-rf24g`, ISO-DE, 82 Tasten).
- Der neue Treiber „Hirte“ (`docs/index.html`) ist fertig: Verbinden, Tasten auf 4 Ebenen, Licht samt einzelnen Tasten, Profile, Dateien. Der frühere VIA-Treiber ist entfernt, seine Sicherungen (`sk75-….json`) lassen sich laden. `docs/flashen.html` bleibt.
- Lucas hat Hirte am 31.12.2026 an der echten Tastatur getestet, das meiste funktioniert. Die automatischen Tests laufen mit der nachgebauten Tastatur (`tests/nachbau.js`).
- `docs/flashen.html` sieht seit 31.12.2026 aus wie Hirte: zwei Wege („Zum ersten Mal“, „Neue Version aufspielen“) als Schritte, Rückweg und Notfall zum Aufklappen.
- Makros sind nur ein Hinweis, die Firmware kann keine.
- `firmware/` baut auf GitHub (Workflow „Firmware bauen“) unsere erste eigene Version **hirte-2** auf Basis von v0.5.1: vier Lichtbilder auf Fn + 1 bis 4, Effekte Matrix, Fire, Snake und Quicksand, Licht aus bei schlafendem PC. Alle Tests am Rechner grün, **an der Tastatur noch nichts geprüft und nichts aufgespielt**.
- **Hirte bedient hirte-2** (Branch `feature/lichtbilder`): vier Lichtbilder im Licht-Feld (ansehen, zeigen, ablegen, ersetzen, löschen), „Gespeichert“ erst bei `wait` = false, die vier neuen Effekte mit bewegter Vorschau, „Licht aus, wenn der PC schläft oder aus ist“. Nur mit der nachgebauten Tastatur geprüft.
- Mit v0.5.1 (oder unbekannter Version der Gruppe 72) bleibt alles davon ausgeblendet, einzelne Tasten leuchten wie bisher nur live und kommen beim Verbinden wieder. Mit Lichtbildern entfällt beides.
- Alte Profile und Sicherungen lassen Fn + 1 bis 4 stehen, wenn sie dort „Transparent“ haben und auf der Tastatur die Bildtasten liegen. Hirte sagt es vor dem Schreiben. Neue Profile tragen `kenntBildtasten`, `lichtbilder` und `gewaehltesBild`, „Alles als Datei“ dazu die vier Bilder der Tastatur. Die Dateiversion bleibt 1.
- Frei in hirte-2: 103.036 Bytes in der App-Datei, 10.756 Bytes RAM (Engpass), 24.576 Bytes reservierter, ungenutzter Einstellungsspeicher.
- Lichtvorlagen stehen fest oben im Licht-Feld (Effekte und einzelne Tasten zusammen), mit „gilt“/„geändert“, Aktualisieren, Umbenennen, Löschen.
- Galten zuletzt einzelne Tasten, stellt Hirte sie beim nächsten Verbinden wieder her (nur ohne Lichtbilder).

## Aufgaben
- [ ] Hirte an der echten Tastatur prüfen, Liste im PR (Lucas) ➕ 2026-12-30
- [ ] Wischen mit zwei Fingern ausprobieren (Lucas) ➕ 2026-12-30
- [ ] Testversion hirte-2 nach `firmware/ANLEITUNG.md` ausprobieren samt „Neue Funktionen prüfen“, dann per Neustart zurück (Lucas, 01.01.2027) ➕ 2026-12-31
- [ ] Mit hirte-2 in Hirte: Bild ablegen, „Gespeichert“ abwarten, Fn-Taste, Neustart, ein altes Profil laden (Lucas) ➕ 2026-12-31
- [ ] In `firmware/ANLEITUNG.md` den Satz „erst mit der nächsten Hirte-Version“ streichen ➕ 2026-12-31
- [ ] Danach in eigener Firmware: Makro-Plätze (mindestens 6 KB RAM sind dafür frei) ➕ 2026-12-30
- [ ] An der echten Tastatur: Vorlagen anwenden, neu öffnen, Effekt per Fn wählen und neu öffnen (Lucas) ➕ 2026-12-31
- [ ] Neue Flashen-Seite am Rechner und iPhone durchklicken, Texte des zweiten Wegs gegen den WebFlasher prüfen (Lucas) ➕ 2026-12-31

## Entscheidungen
- 2026-12-22: Kein eigener Flasher und keine Firmware-Dateien im Repo; geflasht wird im WebFlasher des Firmware-Projekts. Gebaute Dateien gibt es nur als Artefakt des GitHub-Laufs.
- 2026-12-30: Gestaltung „Nachtweide“, Regeln in `DESIGN.md`.
- 2026-12-30: `docs/js/erlaubt.js` prüft die fertigen Bytes direkt vor dem Senden. Erlaubt sind nur Gruppe 65, Gruppe 67, seit 31.12.2026 Gruppe 72 (Platz, Länge und Tasten geprüft) und ausgewählte Studio-Befehle. Gruppe 64, Firmware-Upload und Zurücksetzen nie.
- 2026-12-30: USB 1D50:615E teilen sich viele ZMK-Tastaturen. Darum zählt die Antwort: vor Fn + Esc der Name „Womier SK75“, danach die Bauform „Womier SK75 ISO DE“ mit 82 Tasten. Sonst schreibt Hirte nichts.
- 2026-12-30: Tasten werden geschrieben, zurückgelesen und am Ende zusammen gespeichert (`save_changes`). Unter 12 Änderungen einzeln, sonst in Zwölfergruppen, weil `get_keymap` immer alles liefert.
- 2026-12-30: Nach einem Abbruch gelten bestätigte Tasten bis zum Neustart. Beim Neuverbinden fragt Hirte: fertig speichern oder verwerfen.
- 2026-12-30: Einzelne Tasten leuchten nur, solange Hirte offen ist. Ein Web Worker frischt alle 10 s auf, weil Chrome Zeitgeber im Hintergrund bremst. Je Paket höchstens 48 Tasten.
- 2026-12-31: Ob seit dem letzten eigenen Licht ein Effekt gewählt wurde, erkennt Hirte beim Verbinden nur an `rgb.effect` und `rgb.on` (gemerkt in `hirte-licht`). Helligkeit oder Farbe an der Tastatur verhindern das Wiederherstellen nicht. Mit eigener Firmware, die Tastenfarben speichert, entfallen Wiederherstellen und Hinweis.
- 2026-12-30: Nur ein Tab spricht mit der Tastatur (Web Lock). Der zweite kann sie übernehmen.
- 2026-12-30: Profile liegen im Browser (`localStorage`), Dateien haben Format `hirte`, Version 1.
- 2026-12-30: Hirte schreibt nur, wenn danach noch ein Weg zu „Studio Unlock“ bleibt (`docs/js/ausweg.js`). Geprüft vor dem ersten Byte und noch einmal vor `save_changes`, falls die Tastatur einzelne Tasten ablehnt.
- 2026-12-30: Aufdruck „Fn, Strg“: Rechts kommt AltGr hin, sonst fehlen @, €, \, [ ] und { }. Strg rechts nur von Hand.
- 2026-12-31: Firmware aus fester Vorlage: alle Quellen mit vollem Commit (`quelle.env`, `west-fest.yml`), weil die Vorlage Zephyr über einen verschiebbaren Zweig einbindet. Fremder Quelltext kommt nicht ins Repo.
- 2026-12-31: Eigener Versionsname (`BAU_NAME`) in Firmware und Dateinamen, bei jeder Änderung die Zahl erhöhen. Der Vergleich mit v0.5.1 wird nur berichtet, Größe, RAM, Kopf, Name, Bauform und Speicheraufteilung machen den Lauf rot.
- 2026-12-31: Die Testversion wird nicht bestätigt (kein Tiefschlaf). Dauerhaft kommt nur die normale Version auf die Tastatur, der Bootloader bleibt unverändert.
- 2026-12-31: Auf der Flashen-Seite gibt nur der erste Weg den WebFlasher-Link frei (nach Check, Bauform, Checkliste). Der zweite Weg nennt die Adresse als Text, damit die Sperre nicht umgangen wird. Seine Kurzfassung folgt `firmware/ANLEITUNG.md` und muss bei Änderungen dort mitziehen.
- 2026-12-31: Eigene Firmware-Funktionen liegen als Modul in `firmware/modul/`, fremder Quelltext wird nur über `firmware/patches/` geändert. Neue Effekte nur hinten anhängen, die Nummer wird gespeichert; mit 16 ist die Liste voll.
- 2026-12-31: Lichtbilder haben die eigene Gruppe 72 mit Protokollversion. Ein Bild passt in ein Paket, halbe Bilder gibt es nicht. Gespeichert wird 5 s nach der letzten Änderung.
- 2026-12-31: Vorrang beim Licht: PC schläft (alles aus) > Live-Licht > Lichtbild > Effekt. Ein gewähltes Bild gewinnt beim Start auch gegen `rgb.boot_effect`.
- 2026-12-31: Kabel gezogen und PC schläft sehen für die Tastatur gleich aus. Darum geht das Licht auch dann nach 10 s aus, außer Bluetooth oder Funkstick sind aktiv.
- 2026-12-31: Abgelegt wird, was gerade eingefärbt ist, oder eine Vorlage mit einzelnen Tasten. Leuchtet genau das schon live, wählt Hirte das neue Bild und beendet das Live-Licht, damit es ohne Hirte weiterleuchtet. Aus einer Vorlage wird nur abgelegt.
- 2026-12-31: Jede Einstellung von Effekt, Farbton, Sättigung oder Tempo schaltet das Lichtbild ab, auch mit gleichem Wert. Beim Profilwechsel gilt darum: Bilder, dann Werte, dann Wahl.
- 2026-12-31: Bringt ein Profil andere Bilder mit und liegen die jetzigen sonst nirgends (Profil, Vorlage), fragt Hirte vor dem Ersetzen.
- 2026-12-31: Die Vorschau der neuen Effekte rechnet wie `firmware/modul/src/effekte.c`. Prüfsummen in `tests/lichtbilder.test.mjs` halten das fest.
