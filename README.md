# SK75

Eigener Treiber für die Womier SK75 (USB-ID `320F:5055`) – Tasten, Ebenen, Licht und Makros über das VIA-Protokoll, direkt im Browser.

**Öffnen:** https://snowp111.github.io/sk75/ – in Chrome oder Edge (Safari kann kein WebHID). Tastatur per Kabel anschließen und auf kabelgebunden stellen.

- `docs/` – der Treiber (statische Seite, GitHub Pages)
- `docs/sk75.json` – Womiers VIA-Definition (Layout, Licht-Effekte)
- `docs/flashen.html` – Vorbereitung für die offene ZMK-Firmware: Check (liest nur), Bauform (ISO/ANSI), Checkliste, Ablauf und Rückweg. Geflasht wird im [WebFlasher](https://github.com/jfiedelak/rainy75-sk75-zmk) des Firmware-Projekts.
- `docs/backup.js` – Sicherung als JSON (alle Ebenen, Licht, Makros), Vorschau der Unterschiede, Profile im Browser

**Profile und Sicherung** (Ansicht „Profile“): aktuellen Stand unter einem Namen speichern und per Klick wechseln (es werden nur die Unterschiede geschrieben) · „Alles sichern“ lädt eine JSON-Datei herunter · „Datei laden“ zeigt erst alle Änderungen und schreibt nach Bestätigung.

**Tests:**
- `node --test tests/*.test.mjs` – Logik gegen die nachgebaute Tastatur (`tests/tastatur.js`)
- `python3 tests/e2e_backup.py` – Oberfläche mit Playwright (Mac + iPhone); `navigator.hid` ist durch die nachgebaute Tastatur ersetzt. Screenshots in `tests/screenshots/`
- `python3 tests/e2e_flashen.py` – Seite „Flashen“: Check sendet nichts, Link erst nach allen Schritten

Eine eigene Firmware liegt nicht in diesem Repo. Nach dem Flashen von ZMK funktioniert dieser Treiber nicht mehr (ZMK spricht kein VIA).
