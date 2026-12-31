# Firmware bauen

GitHub baut hier die Firmware der SK75 (ISO-DE, mit 2,4-GHz-Empfänger) aus einer festen Vorlage. Aktuell ist **hirte-2**: v0.5.1 und dazu

- vier eigene Lichtbilder auf Fn + 1 bis 4, ohne Hirte und ohne Kabel,
- vier Effekte: Matrix, Fire, Snake, Quicksand,
- Licht aus, wenn der PC schläft oder aus ist (nur bei Ausgabe über Kabel).

![Die vier Effekte, gerechnet mit dem Code der Firmware](vorschau/effekte.gif)

- **Aufspielen:** [ANLEITUNG.md](ANLEITUNG.md)
- **Schnittstelle für Hirte:** [PROTOKOLL.md](PROTOKOLL.md)
- **Bauen:** auf GitHub unter Actions → „Firmware bauen“ → Run workflow (erst möglich, wenn der Workflow auf `main` liegt). Außerdem bei jedem PR, der `firmware/` ändert.
- **Ergebnis:** Artefakt `hirte-firmware` unten auf der Seite des Laufs: `…-normal.bin`, `…-test.bin`, `SHA256SUMS`, `BERICHT.md` (Prüfungen, freier Speicher, Vergleich) und `commits.txt`. Ist eine Prüfung rot, gibt es keine Dateien. Bootloader und `combined.bin` werden nicht gebaut.

| Datei | Inhalt |
|---|---|
| `quelle.env` | Vorlage mit vollem Commit, unser Versionsname, Prüfsummen |
| `west-fest.yml` | alle 58 Quellmodule mit vollem Commit. Nötig, weil die Vorlage Zephyr über einen verschiebbaren Zweig einbindet |
| `werkzeuge.txt` | Python-Pakete in fester Version |
| `bauen.sh` | alle Schritte, auch lokal nutzbar (Ubuntu 24.04) |
| `pruefen.py` | Prüfungen und Bericht |
| `patches/` | eigene Änderungen an der Vorlage |
| `modul/` | eigener Code mit Tests |
| `vorschau/` | Bild der Effekte und das Skript dafür (`vorschau.sh VORLAGE ZIEL.gif`) |

Nicht festgeschrieben ist nur das Ubuntu-Abbild von GitHub (Python 3.12, `gcc` für die Host-Tests). Compiler und Bauwerkzeuge der Firmware kommen in fester Version mit.

## Versionsname

`BAU_NAME` in `quelle.env`, dazu `-normal` oder `-test`. Er steht in der Firmware und im Dateinamen. Die Vorlage übernimmt dafür das Ergebnis von `git describe`, deshalb setzt `bauen.sh` in der Arbeitskopie genau einen eigenen Tag. **Bei jeder Änderung die Zahl nach `hirte-` erhöhen.**

Die Nummer im Kopf der Datei (`0.5.1`) kann nur aus drei Zahlen bestehen und ist deshalb dieselbe wie im Original. Im WebFlasher unterscheidet man die Dateien an der Kennung, siehe Anleitung.

## Unterschiede zur Veröffentlichung v0.5.1

Ohne eigene Änderungen (`hirte-1`), gemessen im Probebau am 31.12.2026: gleiche Größe (341.096 Bytes), 7 Stellen verschieden, alle erklärt.

| Unterschied | Grund |
|---|---|
| Versionsname | wir tragen unseren ein, im Original steht `v0.6.0-testing-5-gf636649` |
| Kurzname des Zephyr-Commits | beim Anwenden der Patches entsteht ein Commit mit Uhrzeit. Bei uns ist sie fest, damit derselbe Stand immer dieselbe Datei ergibt |
| 2 Zeiger (4 Stellen) auf den Text „l“ | der Linker legt ihn mit dem Ende von „…-normal“ zusammen |
| Prüfsumme am Ende | folgt aus den anderen |

Den Vergleich macht jeder Lauf neu. Seit `hirte-2` weicht die Datei gewollt ab, deshalb wird er nur berichtet.

„Signiert“ heißt bei dieser Firmware: mit SHA-256-Prüfsumme. Einen geheimen Schlüssel gibt es nicht, der Bootloader nimmt jede unbeschädigte Datei an (`CONFIG_BOOT_SIGNATURE_TYPE_NONE` in `conf/mcuboot.conf` der Vorlage).

## Eigene Änderungen

- **Modul** (`modul/`): unser Code als Zephyr-Modul. Die Vorlage hat dafür keinen Schalter, deshalb bindet Patch 0001 es in ihrem `build.sh` ein. Fehlt das, bricht der Bau ab.
- **Patch** (`patches/`): in einem Klon der Vorlage committen, `git format-patch` nach `patches/`. `bauen.sh` wendet alle `*.patch` in der Reihenfolge der Namen an.
- **Neue Vorlage:** `quelle.env` ändern und `west-fest.yml` neu einfrieren (Befehl steht in der Datei).
- **Effekte nur hinten anhängen**, die Nummer wird gespeichert. Mit 16 ist die Liste voll (`CFG_LIST_MAX` der Vorlage).

Freier Platz, normale Version:

| | v0.5.1 | hirte-2 |
|---|---|---|
| App-Datei (bis 440 KB) | 109.464 Bytes | 103.036 Bytes |
| RAM, der Engpass | 12.040 von 131.072 Bytes | 10.756 Bytes. Unter 6.144 wird der Bau rot, das ist für Makros reserviert |
| Einstellungsspeicher | 24.576 Bytes reserviert, aber ungenutzt | genauso. In den genutzten 32.768 brauchen die Belegung höchstens 12.792 und vier Lichtbilder höchstens 1.156 Bytes (gerechnet) |

Vorsicht beim Vergrößern des Einstellungsspeichers: Der WebFlasher sichert nur die ersten 32 KB, und ob die Tastatur ihre alten Einstellungen dabei behält, ist ungeprüft.

## Rückweg zu v0.5.1

| Was `hirte-2` hinterlässt | Was v0.5.1 damit macht | Beleg |
|---|---|---|
| Effekt 12 bis 15 | nimmt Effekt 0 (einfarbig) | `rrgb_set_persist` in `rainy_rgb/state.c` |
| `rgb.boot_effect` mit neuem Namen, `rgb.usb_off`, `rgb.usb_off_s` | übergeht sie, es gilt der Standard | `cfg_store_set` in `config/cfg_store.c` |
| `rgb.cycle` mit neuen Namen | übergeht nur diese Namen | `cfg_codec_decode` in `config/cfg_codec.c` |
| Lichtbilder (`hirte/…`) | übergeht sie, sie bleiben liegen und gelten nach erneutem Aufspielen wieder | `settings_call_set_handler` in Zephyr |
| Fn + 1 bis 4, falls von Hand gespeichert | Taste tut nichts | `&rgb` antwortet auf unbekannte Nummern mit „nicht unterstützt“ |

Die ersten vier Zeilen prüft `modul/tests/test_rueckweg.c` mit dem Original-Quelltext, die letzte ist nur gelesen.
