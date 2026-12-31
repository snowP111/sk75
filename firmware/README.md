# Firmware bauen

GitHub baut hier die Firmware der SK75 (ISO-DE, mit 2,4-GHz-Empfänger) aus einer festen Vorlage. Zurzeit **ohne eigene Änderung**: derselbe Programmcode wie die Veröffentlichung v0.5.1.

- **Aufspielen:** [ANLEITUNG.md](ANLEITUNG.md)
- **Bauen:** auf GitHub unter Actions → „Firmware bauen“ → Run workflow (erst möglich, wenn der Workflow auf `main` liegt). Außerdem bei jedem PR, der `firmware/` ändert.
- **Ergebnis:** Artefakt `hirte-firmware` unten auf der Seite des Laufs: `…-normal.bin`, `…-test.bin`, `SHA256SUMS`, `BERICHT.md` (Prüfungen, freier Speicher, Vergleich) und `commits.txt`. Ist eine Prüfung rot, gibt es keine Dateien. Bootloader und `combined.bin` werden nicht gebaut.

| Datei | Inhalt |
|---|---|
| `quelle.env` | Vorlage mit vollem Commit, unser Versionsname, Prüfsummen |
| `west-fest.yml` | alle 58 Quellmodule mit vollem Commit. Nötig, weil die Vorlage Zephyr über einen verschiebbaren Zweig einbindet |
| `werkzeuge.txt` | Python-Pakete in fester Version |
| `bauen.sh` | alle Schritte, auch lokal nutzbar (Ubuntu 24.04) |
| `pruefen.py` | Prüfungen und Bericht |
| `patches/` | Platz für eigene Änderungen an der Vorlage |
| `modul/` | Platz für eigenen Code |

Nicht festgeschrieben ist nur das Ubuntu-Abbild von GitHub (Python 3.12, `gcc` für die Host-Tests). Compiler und Bauwerkzeuge der Firmware kommen in fester Version mit.

## Versionsname

`BAU_NAME` in `quelle.env`, dazu `-normal` oder `-test`. Er steht in der Firmware und im Dateinamen. Die Vorlage übernimmt dafür das Ergebnis von `git describe`, deshalb setzt `bauen.sh` in der Arbeitskopie genau einen eigenen Tag. **Bei jeder Änderung die Zahl nach `hirte-` erhöhen.**

Die Nummer im Kopf der Datei (`0.5.1`) kann nur aus drei Zahlen bestehen und ist deshalb dieselbe wie im Original. Im WebFlasher unterscheidet man die Dateien an der Kennung, siehe Anleitung.

## Unterschiede zur Veröffentlichung v0.5.1

Gemessen im Probebau am 31.12.2026: gleiche Größe (341.096 Bytes), 7 Stellen verschieden, alle erklärt.

| Unterschied | Grund |
|---|---|
| Versionsname | wir tragen unseren ein, im Original steht `v0.6.0-testing-5-gf636649` |
| Kurzname des Zephyr-Commits | beim Anwenden der Patches entsteht ein Commit mit Uhrzeit. Bei uns ist sie fest, damit derselbe Stand immer dieselbe Datei ergibt |
| 2 Zeiger (4 Stellen) auf den Text „l“ | der Linker legt ihn mit dem Ende von „…-normal“ zusammen |
| Prüfsumme am Ende | folgt aus den anderen |

Den Vergleich macht jeder Lauf neu. Er wird nur berichtet und macht den Lauf nie rot, denn spätere Änderungen sollen ja abweichen.

„Signiert“ heißt bei dieser Firmware: mit SHA-256-Prüfsumme. Einen geheimen Schlüssel gibt es nicht, der Bootloader nimmt jede unbeschädigte Datei an (`CONFIG_BOOT_SIGNATURE_TYPE_NONE` in `conf/mcuboot.conf` der Vorlage).

## Eigene Änderungen (später)

- **Patch:** in einem Klon der Vorlage committen, `git format-patch -1` nach `patches/`. `bauen.sh` wendet alle `*.patch` in der Reihenfolge der Namen an.
- **Modul:** eigener Code als Zephyr-Modul in `modul/` (mit `zephyr/module.yml`). Die Vorlage hat dafür keinen Schalter: Der erste Patch muss in ihrem `build.sh` beim App-Bau `-DZMK_EXTRA_MODULES` um `;$HIRTE_MODUL` ergänzen (`bauen.sh` setzt die Variable). Fehlt das, bricht der Bau ab.
- **Neue Vorlage:** `quelle.env` ändern und `west-fest.yml` neu einfrieren (Befehl steht in der Datei).

Freier Platz für Makros und Licht, normale Version:

| | frei |
|---|---|
| App-Datei (bis 440 KB) | 109.464 Bytes |
| RAM | 12.040 von 131.072 Bytes, das ist der Engpass |
| Einstellungsspeicher | 24.576 Bytes reserviert, aber ungenutzt. In den genutzten 32.768 kann die Belegung bis zu 12.792 Bytes brauchen (gerechnet) |

Vorsicht beim Vergrößern des Einstellungsspeichers: Der WebFlasher sichert nur die ersten 32 KB, und ob die Tastatur ihre alten Einstellungen dabei behält, ist ungeprüft.
