# SK75

**Hirte**, ein eigener Treiber für die Womier SK75 (ISO-DE) mit der offenen Firmware [ZMK v0.5.1](https://github.com/jfiedelak/rainy75-sk75-zmk): Tasten, Licht und Profile, direkt im Browser.

**Öffnen:** https://snowp111.github.io/sk75/ in Chrome oder Edge am Rechner. Tastatur per Kabel anschließen und auf USB stellen, dann „Scannen“. Für die Tasten einmal Fn + Esc drücken.

![Hirte, Ansicht Tasten](docs/screenshots/2-tasten.png)

- `docs/` ist die ganze App (statische Seite, GitHub Pages), reines JavaScript ohne Bauschritt und ohne Verbindung ins Internet.
  - `js/geraet.js` Verbinden, Lesen, Schreiben mit Zurücklesen · `js/smp.js` Licht und Einstellungen (SMP, Gruppen 65 und 67, Lichtbilder in 72) · `js/studio.js` Tasten (ZMK Studio) · `js/erlaubt.js` lässt nur erlaubte Befehle durch
  - `js/profile.js` Profile und Dateien · `js/alt.js` Sicherungen des früheren Treibers · `js/bilder.js`, `js/bilderansicht.js` Lichtbilder (nur mit unserer Firmware) · `js/effekte.js` rechnet die Effekte der Firmware nach
  - `vendor/` fremde Bibliothek und Schriften, je mit Herkunft und Lizenz
- `docs/flashen.html` führt in Schritten durchs Flashen: zum ersten Mal (Check, liest nur; Bauform, Checkliste, Ablauf) oder eine neue Version, wenn ZMK schon läuft. Geflasht wird im WebFlasher des Firmware-Projekts.
- `firmware/` baut auf GitHub die Tastatur-Firmware aus einer festen Vorlage: [Bau](firmware/README.md) · [Aufspielen](firmware/ANLEITUNG.md)
- [DESIGN.md](DESIGN.md) Gestaltung · [STAND.md](STAND.md) Stand und Entscheidungen

**Tests** (nachgebaute Tastatur in `tests/nachbau.js`, beide Anschlüsse):
- `node --test tests/*.test.mjs` Protokoll, Gerät, Profile, Dateien
- `PW=<Ordner mit playwright-core> node tests/hirte.e2e.mjs` Bedienung mit v0.5.1, dazu `tests/lichtbilder.e2e.mjs` (hirte-2) und `tests/flashen.e2e.mjs`. Schneller in Teilen nebeneinander: `TEIL=1/3` davor
- `PW=… node tests/bilder.mjs` erneuert `docs/screenshots/`

Hirte spricht die Gruppe 64 der Firmware und das Hochladen von Firmware nie an.
