# SK75 – Stand

## Stand
- Treiber (Tasten, Licht, Makros, Profile, Sicherung) läuft auf GitHub Pages und spricht mit der Original-Firmware über VIA/WebHID. Tasten und Licht sind an der echten Tastatur getestet, Sicherung/Profile noch nicht.
- Kein Demo-Modus mehr. Die nachgebaute Tastatur liegt in `tests/tastatur.js`.
- `docs/flashen.html` bereitet das Flashen der offenen ZMK-Firmware vor (`jfiedelak/rainy75-sk75-zmk`, v0.5.1). Geflasht wurde noch nichts; den Check an der echten Tastatur gab es noch nicht.

## Aufgaben
- [ ] Sicherung/Profile an der echten Tastatur testen (Windows, Chrome/Edge), vor allem Licht-Reihenfolge und Makro-Schreiben ➕ 2026-12-19
- [ ] Check auf der Seite „Flashen“ an der echten Tastatur ausführen ➕ 2026-12-22
- [ ] Variante (ISO-DE oder ANSI) an der Tastatur ablesen ➕ 2026-12-22
- [ ] Original-Firmware von Womier besorgen (offizieller Discord) ➕ 2026-12-22
- [ ] Entscheiden, ob geflasht wird; wenn ja, nach der Seite „Flashen“ ➕ 2026-12-22

## Entscheidungen
- 2026-12-19: Beim Laden und Profilwechsel nur Unterschiede schreiben (schneller, weniger EEPROM-Zugriffe).
- 2026-12-22: Kein eigener Flasher und keine Firmware-Dateien im Repo; geflasht wird im WebFlasher des Firmware-Projekts.
- 2026-12-22: Empfohlen sind die `-rf24g`-Dateien, weil nur diese Variante bei ISO-DE an Hardware geprüft ist.
- 2026-12-22: Der Check öffnet das Gerät nicht und sendet nichts. Er beweist weder Variante noch Chip.
