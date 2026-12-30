# Hirte: Gestaltung

Ein Werkzeug für die Tastatur, aufgebaut wie ein Paket-Monitor: dichte Zeilen, feste Zeichenbreite, knappe Sprache. Der Hirte zeigt, was mit den Änderungen passiert. Richtung „Nachtweide“.

## Grundsätze
- **Was nach Technik aussieht, ist echt.** Jede Protokollzeile ist ein Paket, jede Zahl gemessen. Der laufende Effekt ist nachgerechnet und heißt deshalb „berechnet“. Ohne Verbindung steht da „kein Stand“.
- **Tasten warten, Licht gilt.** Tastenänderungen stehen als Schafe vor dem Gatter und gehen erst nach dem Zurücklesen durch. Ab zwölf wird daraus eine Herde mit Zahl. Licht wirkt sofort und hat kein Gatter.
- **Die Tastatur ist die Hauptsache.** Das Protokoll zeigt wenige Zeilen und lässt sich groß ziehen. Die Leiste verdeckt nie etwas.
- **Ein Hauptknopf je Ansicht**, immer rechts oben. Selteneres hinter „⋯“, Rückfragen in der Mitte.
- Fehlertexte sagen, was zu tun ist. Kein Knopf ohne Wirkung.

## Farben (`docs/hirte.css`)
| Zweck | Wert |
|---|---|
| Grund, Tiefe, Fläche, Hoch | `#29102f` `#1c0921` `#36193d` `#472550` (Pflaume) |
| Schrift, leise Schrift | `#f4ecdf` `#d0bdd2` (Wolle) |
| Tasten | `#5fd0c8` (Petrol) |
| Licht | `#f7a3dc` (Rosa) |
| Verbindung, Warnung | `#e9b852` (Ocker) |
| Fehler, sonst nirgends | `#ff7350` (Orangerot) |

Farbe steht nie allein, immer mit Zeichen und Wort. Kontrast mindestens 4,5:1 (schwächstes Paar 4,74).

## Schrift und Maße
- Iosevka für alles, Jersey 10 nur für Name und Zahlen. Beide lokal, mindestens 13 px.
- Ziele mindestens 44 px. Ausnahme: Protokollzeilen (24 px) und die gezeichneten Tasten.
- Verchromter Rahmen nur um die Tastatur.

## Bewegung
- Ein Tipp auf die Leiste wechselt sofort. Beim Wischen folgen beide Seiten dem Finger und rasten mit einer Feder ein, höchstens ein Reiter je Wisch.
- Ein Schaf läuft 420 ms durchs Gatter, erst nach der Bestätigung. Sonst bleiben Übergänge unter 200 ms.
- „Weniger Bewegung“ schaltet Lauf, Feder und animierte Effekte im Bild ab.

## Sicherheit in der Oberfläche
Text aus Dateien und von der Tastatur kommt nur als Textknoten in die Seite. Kein `innerHTML`, dazu eine strenge Content-Security-Policy ohne Netzzugriff.
