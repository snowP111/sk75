# Lichtbilder und neue Einstellungen über USB

Für den Hirte-Auftrag. Gilt ab `hirte-2`. Transport wie bei den Gruppen 65 und 67: mcumgr (SMP) über die USB-Konsole, Inhalt CBOR. Die Gruppen 65 und 67 sind unverändert, ihre Beschreibung steht in der Vorlage (`docs/config-protocol.md`).

## Gruppe 72: Lichtbilder, Protokoll 1

Vier Plätze (1 bis 4). Ein Bild ist eine Grundfarbe und je Taste wahlweise eine eigene Farbe.

| Nr. | Art | Anfrage | Antwort |
|---|---|---|---|
| 0 Info | lesen | – | `v` Protokollversion, `slots` 4, `keys` 82, `used` belegte Plätze (Bit 0 = Platz 1), `sel` gewähltes Bild (0 = Effekt), `wait`, `err` |
| 1 Lesen | lesen | `s` 1–4 | `s`, `rest`, `set`, `px` |
| 2 Schreiben | schreiben | `s` 1–4, `rest`, `set`, `px` | `rc` 0 |
| 3 Löschen | schreiben | `s` 1–4 | `rc` 0 |
| 4 Wählen | schreiben | `s` 0–4, 0 = Effekt | `rc` 0 |

| Feld | Art | Bedeutung |
|---|---|---|
| `rest` | 3 Bytes | Grundfarbe R, G, B für alle Tasten ohne eigene Farbe |
| `set` | 11 Bytes | Taste n hat eine eigene Farbe: Byte n / 8, Bit n % 8. Bits über 81 müssen 0 sein |
| `px` | 246 Bytes | R, G, B je Taste, Reihenfolge wie die Tasten in Gruppe 65 und in der Belegung |
| `wait` | Wahrheitswert | `true`: Etwas ist noch nicht im Speicher. **Erst bei `false` „fertig“ zeigen**, vorher geht es beim Stromausfall verloren |
| `err` | Zahl | 0, sonst der Fehler des letzten Speicherversuchs. `wait` bleibt dann `true` |

Alle Antworten enthalten `rc`. Bei Erfolg ist es 0.

- **Erkennen:** Info abfragen. Ältere Firmware antwortet mit `rc` 8 (nicht unterstützt). Eine höhere Version als 1 nicht beschreiben.
- **Strenge Prüfung:** Falsche Länge, falscher Platz, falsches Tastenbit, fehlendes oder doppeltes Feld ergeben `rc` 3, und es ändert sich nichts. Leeren Platz lesen, löschen oder wählen ergibt `rc` 5. Zusätzliche unbekannte Felder werden übergangen.
- **Ein Bild passt in ein Paket** (281 von 504 Bytes). Halbe Bilder gibt es deshalb nicht.
- **Speichern:** von selbst, 5 Sekunden nach der letzten Änderung, nur Geändertes. Schlägt es fehl, folgen drei weitere Versuche im Abstand von 10 Sekunden, danach erst wieder bei der nächsten Änderung.
- **Schreiben wählt nicht.** Zum Anzeigen danach Befehl 4. Löschen des gewählten Bildes führt zurück zum Effekt.
- Gruppe 64 (direkter Zugriff auf den Flash) bleibt tabu.

## Was gerade leuchtet

1. PC schläft oder ist aus (nur bei Ausgabe über Kabel): alles aus, auch Live-Licht und Anzeigen.
2. Live-Licht aus Gruppe 65. Danach kommt das vorherige Licht zurück.
3. Gewähltes Lichtbild.
4. Effekt.

Helligkeit, Ruhezeit, Akku-Grenze und „Licht aus“ gelten auch für Bilder. Wer in Gruppe 67 Effekt, Farbe, Sättigung oder Tempo setzt, verlässt das Bild. Die Helligkeit und An/Aus tun das nicht.

## Neue Einstellungen in Gruppe 67

| Name | Art | Standard | Bedeutung |
|---|---|---|---|
| `rgb.usb_off` | an/aus | an | Licht aus, wenn der PC schläft oder aus ist |
| `rgb.usb_off_s` | 2–600 | 10 | Wartezeit in Sekunden |

Neue Namen in `rgb.effect`, `rgb.boot_effect` und `rgb.cycle`, hinten angehängt: `matrix`, `fire`, `snake`, `quicksand`. Damit ist die Liste `rgb.cycle` voll (16 von 16). `rgb.boot_effect` hat mit `last` 17 Namen; die Grenze gilt nur für Listen, geprüft mit Lesen, Setzen und Speichern aller 17.

## Tasten

`RGB & Battery` mit Parameter 72 bis 75 schaltet Bild 1 bis 4 („Light Picture 1“ bis „4“ in den Metadaten). Ab Werk auf Fn + 1 bis 4 (Ebene 1, Positionen 16 bis 19).

## Für den Hirte-Auftrag

- **Alte Profile überschreiben Fn + 1 bis 4.** `tastenUnterschiede` in `docs/js/profile.js` vergleicht alle vier Ebenen. Profile von vor `hirte-2` enthalten dort „Transparent“, fehlt die Ebene, gilt dasselbe. Beide Fälle ergeben genau vier Änderungen (Position 16 bis 19), Profile ohne Tasten keine. Alte VIA-Sicherungen laufen durch dieselbe Funktion.
- Ein gespeichertes `rgb.cycle` mit den zwölf alten Namen lässt die neuen Effekte bei Fn + Enter aus.
- `docs/js/erlaubt.js` lässt nur die Gruppen 65 und 67 durch und braucht Gruppe 72.
- Hirte stellt beim Verbinden einzelne Tasten über Gruppe 65 wieder her. Das verdeckt ein gewähltes Bild, solange Hirte offen ist.
- Die neuen Effekte haben in Hirte noch keinen deutschen Namen und keine eigene Vorschau.
