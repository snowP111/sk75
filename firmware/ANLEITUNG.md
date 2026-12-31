# Firmware aufspielen (Windows, Chrome)

Reihenfolge: **vorbereiten → sichern → Testversion ausprobieren → per Neustart zurück → normale Version aufspielen.**
Erst die Testversion, weil bei ihr ein Neustart genügt, um die alte Firmware zurückzubekommen. Die normale Version bestätigt sich nach etwa 5 Sekunden selbst, danach hilft nur noch Schritt 6.

## 1. Rückweg bereitlegen

1. Die offizielle App-Datei von v0.5.1 herunterladen, **bevor** irgendetwas aufgespielt wird:
   https://github.com/jfiedelak/rainy75-sk75-zmk/releases/download/v0.5.1/sk75-iso-rf24g-zmk.signed.bin
2. In PowerShell prüfen (im Download-Ordner):
   ```powershell
   Get-FileHash .\sk75-iso-rf24g-zmk.signed.bin
   ```
   Es muss herauskommen (Groß- und Kleinschreibung egal):
   `9eb07834752c19d4a59a490305e012e506391c674535bb6bfefb98e3441ed7bc`
3. Die Datei behalten, nicht nur bis morgen. Bitte **nicht** `sk75-iso-rf24g-combined.bin` nehmen, darin steckt auch der Bootloader.

## 2. Unsere Dateien holen

Auf GitHub: Actions → „Firmware bauen“ → grüner Lauf → unten bei Artifacts `hirte-firmware` laden und entpacken.

| Datei | Wofür |
|---|---|
| `hirte-…-test.bin` | zum Ausprobieren. Bestätigt sich nie selbst und geht nie in den Tiefschlaf |
| `hirte-…-normal.bin` | für den Dauerbetrieb |
| `BERICHT.md` | Prüfungen, Größen und die **Kennung** jeder Datei |

Mit `Get-FileHash .\hirte-*.bin` prüfen, ob die Werte zu `SHA256SUMS` passen.

## 3. Einstellungen sichern

1. In Hirte unter Profile den aktuellen Stand als Profil anlegen und über das Menü als Datei speichern. Danach Hirte trennen und den Tab schließen, sonst ist der Anschluss belegt.
2. Den [WebFlasher](https://jfiedelak.github.io/rainy75-sk75-zmk/flasher/) öffnen, Teil 3 „ZMK Backup, Settings & Stock Restore“ → **Connect USB (Console)**. Chrome zeigt zwei Anschlüsse. Meldet die Seite „Port did not answer“, den anderen nehmen.
3. **Backup ZMK Settings (32 KB)** speichern. Die Datei enthält auch die Bluetooth-Kopplungen: privat halten, nicht ins Repo.
4. **Disconnect**.

In Teil 3 sonst nichts anklicken. „Stage, Verify & Restore Firmware to 0x0“ überschreibt den Bootloader und ist für unsere Dateien falsch.

## 4. Testversion ausprobieren

1. Im WebFlasher Teil 2 „Update ZMK to newer Firmware“ → **Connect USB (Console)**. Bei Slot 0 muss **active** und **confirmed** stehen, darunter die Kennung `41b0083643954a9a` (offizielle v0.5.1).
2. Bei „Or local file“ die Datei `hirte-…-test.bin` wählen. **Erst weiter, wenn daneben „Valid MCUboot v0.5.1“ und die Größe der Testversion aus `BERICHT.md` steht.** Ohne gültige eigene Datei nimmt die Seite sonst die Veröffentlichung aus der Auswahlliste.
3. **Upload to Slot 1 & Test Boot**. Die Datei kommt in Platz 1, dann startet die Tastatur neu und tauscht die Plätze (etwa 12 Sekunden). Kabel solange stecken lassen.
4. Wieder **Connect USB (Console)**. Slot 0 zeigt jetzt die Kennung der Testversion, **ohne** „confirmed“, und der Knopf „Confirm Running Image“ ist da. **Nicht drücken**, siehe unten.
5. Prüfen: alle Tasten, eigene Belegung auf allen Ebenen, Licht, Fn + Esc und Hirte, dazu Bluetooth oder 2,4 GHz, falls benutzt.
6. Zurück: im WebFlasher **Reset Keyboard**. Nach etwa 12 Sekunden neu verbinden: Slot 0 zeigt wieder `41b0083643954a9a`.

**Warum nicht bestätigen?** Das ginge, dann bliebe aber eine Version ohne Tiefschlaf dauerhaft auf der Tastatur, und der Akku wäre schneller leer. Für den Dauerbetrieb ist die normale Version da.

## 5. Normale Version aufspielen

Nur, wenn die Testversion in Ordnung war und Schritt 1 erledigt ist. Vorgehen wie in Schritt 4, aber mit `hirte-…-normal.bin`. Nach dem Neuverbinden zeigt Slot 0 die Kennung der normalen Version **mit** „confirmed“. **Ab jetzt bringt ein Neustart die alte Version nicht mehr zurück.**

## 6. Zurück zur offiziellen Version

Wie Schritt 4, aber mit der Datei aus Schritt 1 (`sk75-iso-rf24g-zmk.signed.bin`). Neben der Auswahl muss „Valid MCUboot v0.5.1 (341096 B)“ stehen. Sie bestätigt sich nach etwa 5 Sekunden selbst. Fertig, wenn Slot 0 `41b0083643954a9a` und „confirmed“ zeigt.

Achtung: Unsere normale Version ist genauso groß und trägt dieselbe Nummer. Verlass dich auf Dateinamen und Kennung.

Antwortet die Tastatur über das Kabel nicht mehr, geht dasselbe in Teil 2 über **Connect Bluetooth**. Geht auch das nicht, bleibt nur der Weg über den Programmieradapter (`docs/recovery.md` der Vorlage).

## Welche Version läuft gerade?

WebFlasher, Teil 2, verbinden, **Slot 0** ansehen:

| Slot 0 zeigt | Es läuft |
|---|---|
| `41b0083643954a9a`, confirmed | offizielle v0.5.1 |
| Kennung „test“ aus `BERICHT.md`, nicht confirmed | unsere Testversion |
| Kennung „normal“ aus `BERICHT.md`, confirmed | unsere normale Version |

Die Kennung ist **nicht** der Anfang der SHA-256-Summe der Datei: Sie wird nur über den Inhalt gebildet, die Prüfsumme am Dateiende zählt nicht mit. Beide stehen im Bericht.

Der Versionsname (`hirte-…`) steht außerdem in der Startmeldung „Rainy 75 Pro — build …“. Zu sehen wäre sie im [Serial Monitor](https://jfiedelak.github.io/rainy75-sk75-zmk/console/) direkt nach einem Neustart (*ungeprüft*).

## Was passiert mit Belegung und Einstellungen?

Aus dem Quelltext der Vorlage (Commit `f6366499`) belegt, **an der Tastatur noch nicht geprüft**:

| Aussage | Beleg |
|---|---|
| Belegung, Licht und Kopplungen bleiben beim Aufspielen erhalten. Sie liegen in einem eigenen Bereich ab `0xF0000`, getauscht werden nur Platz 0 und Platz 1 | `zmk/boards/rainy75/rainy75.dts`, Zeilen 296–319 |
| Alle Versionen teilen sich diesen Bereich. **Was du in der Testversion änderst und speicherst, gilt nach der Rückkehr weiter** | derselbe Bereich, kein zweiter je Platz |
| Gespeichert sind nur geänderte Tasten, der Rest kommt aus der Firmware. Die Grundbelegung ist gleich | `keymap/l/<Ebene>/<Taste>` in ZMK `app/src/keymap.c`, Zeilen 496–529; Vergleich in `BERICHT.md` |
| In ZMK Studio oder Hirte geänderte, aber nicht gespeicherte Tasten gehen beim Neustart verloren | `set_layer_binding` ändert nur den Arbeitsspeicher |
| Schlaf-Einstellungen bleiben in der Testversion gespeichert, wirken dort aber nicht | `docs/config-protocol.md`, `conf/test-image.conf` |

Falls doch etwas fehlt: Hirte-Datei aus Schritt 3 laden. Als zweite Möglichkeit im WebFlasher Teil 3 „Write Settings & Reboot“ mit der 32-KB-Sicherung. Das startet die Tastatur neu, beendet also auch eine laufende Testversion.

## Wann kommt die alte Version zurück?

| Auslöser | Testversion | normale Version |
|---|---|---|
| **Reset Keyboard** im WebFlasher | ja | nein, nur in den ersten etwa 5 Sekunden |
| Strom ganz weg (Akku leer, oder Kabel ab und Funkschalter unter Caps Lock aus) | ja | nein, nur in den ersten etwa 5 Sekunden |
| Kabel ab, Akku versorgt weiter | nein, kein Neustart | nein |
| Absturz mit Neustart | ja | nur vor der Bestätigung |
| Hängt beim Start | ja, die Überwachung startet nach höchstens 11 Sekunden neu | ja, genauso |
| Hängt später | nicht von allein, die Überwachung ist nach 5 Sekunden aus | nein |
| Tiefschlaf | kommt nicht vor | nein, sie ist bestätigt |

Belege: `zmk/src/mcuboot_confirm.c` (Bestätigung nach 5 s in Zeile 39 und 74, Testversion in Zeile 72, Überwachung in Zeile 87), `conf/test-image.conf` (Funkschalter, kein Tiefschlaf) und MCUboot `boot/bootutil/src/bootutil_public.c`, Zeilen 139–149: Ist die laufende Version getauscht, aber nicht bestätigt, tauscht der Bootloader beim nächsten Start zurück.

## Ungeprüft

- Alles an der echten Tastatur: Aufspielen, Rückkehr und Erhalt der Einstellungen mit unseren Dateien. Die Vorlage meldet die Rückkehr einer Testversion per Neustart auf der SK75 ISO als geprüft (`docs/sk75-iso-rf24g.md`), das war aber nicht deine.
- Ob der Funkschalter auf deiner SK75 unter Caps Lock sitzt und den Strom trennt. Deshalb zum Zurückkehren **Reset Keyboard** nehmen.
- Der Weg über Bluetooth und der Versionsname im Serial Monitor.
- Knöpfe und Texte des WebFlashers stammen aus seinem Quelltext vom 31.12.2026 und können sich ändern.
