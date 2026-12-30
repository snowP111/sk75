# SK75 – Stand

## Stand
- Auf der Tastatur läuft seit 30.12.2026 die offene Firmware ZMK v0.5.1 (`sk75-iso-rf24g`, ISO-DE, 82 Tasten). VIA gibt es damit nicht mehr, der alte Treiber in `docs/` (außer `flashen.html`) spricht ins Leere.
- Neuer Treiber „Hirte“ (Arbeitsname), Richtung „Nachtweide“: **Stufe 1 (Entwurf) fertig**, `docs/entwurf.html` mit erfundenen Daten, Bilder in `docs/screenshots/entwurf-*.png`. Zustände über den Knopf oben rechts oder `#getrennt`, `#gesperrt`, `#normal`, `#abbruch`, `#herde`, `#einzel`, `#makros`, `#viele`, `#datei`.
- Stufe 2 (Umsetzung) beginnt erst nach Lucas' Ja.

## Aufgaben
- [ ] Entwurf ansehen und entscheiden: Ja zu Stufe 2, Name „Hirte“ (Lucas) ➕ 2026-12-30
- [ ] Stufe 2: Hirte umsetzen, VIA-Teil, `entwurf.html` und Entwurfsbilder entfernen ➕ 2026-12-30
- [ ] Prüfen, ob die Tastatur nach jeder Taste `get_keymap` schnell genug beantwortet ➕ 2026-12-30
- [ ] Makros zur Laufzeit: eigene Firmware (Auftrag 2) ➕ 2026-12-30

## Entscheidungen
- 2026-12-22: Kein eigener Flasher und keine Firmware-Dateien im Repo; geflasht wird im WebFlasher des Firmware-Projekts.
- 2026-12-30: Gestaltung „Nachtweide“ (Lucas): Grund Pflaume, Petrol = Tasten, Rosa = Licht, Ocker = Verbindung, Orangerot nur für Fehler, Farbe immer mit Zeichen und Wort.
- 2026-12-30: Tasten warten vor dem Gatter bis zum Hauptknopf. Jede wird geschrieben (`set_layer_binding`), zurückgelesen (`get_keymap`) und geht erst dann durch. Dauerhaft werden alle zusammen mit `save_changes`. Bricht es vorher ab, sind bestätigte Tasten nur vorläufig, und das steht so da.
- 2026-12-30: Licht gilt sofort und braucht kein Gatter. Der laufende Effekt ist nachgerechnet und heißt „berechnet“, weil die Firmware keine Farben je Taste meldet.
- 2026-12-30: Ohne Fn + Esc gibt die Firmware auch die Belegung nicht heraus; dann zeigt Hirte nur den Aufdruck.
- 2026-12-30: Gruppe 64 und Firmware-Upload werden nie angesprochen, nur 65, 67 und Studio.
- 2026-12-30: Schriften liegen lokal in `docs/vendor/schriften/` (Iosevka, Jersey 10, beide OFL).
