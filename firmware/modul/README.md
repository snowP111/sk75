Unser Zephyr-Modul „hirte-licht“. Eingebunden durch Patch 0001, aufgerufen aus der Licht-Steuerung der Vorlage (Patches 0002 bis 0005).

| Datei in `src/` | Inhalt |
|---|---|
| `bild` | vier Lichtbilder und die Wahl, reine Logik |
| `bild_speicher` | laden und gebündelt speichern (Zweig `hirte`) |
| `bild_mgmt` | Gruppe 72, siehe [PROTOKOLL.md](../PROTOKOLL.md) |
| `effekte` | Matrix, Fire, Snake, Quicksand |
| `usb_ruhe`, `usb_ruhe_zmk` | Licht aus, wenn der PC schläft |

**Tests** (`tests/`, laufen mit `bauen.sh testen`): einzeln und im Zusammenspiel mit dem echten Licht-Code der Vorlage, mit nachgebauter Uhr, USB-Verbindung und Speicher, Speicher- und Überlaufprüfer an. `test_rueckweg.c` läuft mit dem unveränderten Quelltext von v0.5.1 und dem Speicher, den `hirte-2` hinterlässt.
