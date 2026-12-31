#!/usr/bin/env bash
# Vorschau der vier Effekte als GIF, gerechnet mit dem Code der Firmware.
#   vorschau.sh VORLAGE ZIEL.gif [BILDER] [TEMPO]     (VORLAGE: siehe bauen.sh, python3 mit Pillow)
set -euo pipefail
HIER=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
R=$1/zmk/src/rainy_rgb
AUS=$(mktemp -d "${TMPDIR:-/tmp}/vorschau.XXXXXX")
trap 'rm -rf "$AUS"' EXIT
${CC:-gcc} -std=gnu11 -O2 -DCONFIG_HIRTE_LICHT -DCONFIG_RAINY_RGB_SK75_ISO_LEDMAP "-I$HIER/../modul/include" "-I$1/zmk/src" \
    -o "$AUS/v" "$HIER/vorschau.c" "$HIER/../modul/src/effekte.c" "$R"/{color,effects,led_map}.c
"$AUS/v" "${3:-300}" "${4:-32}" > "$AUS/roh"
# Lage der Leuchten der SK75 ISO aus led_map.c: der zweite Block der Tabelle
sed -n '/SK75_ISO_LEDMAP)/,/^};/{/led_xy led_positions/,/^};/p;}' "$R/led_map.c" | grep -oE '\{[0-9]+,[0-9]+\}' | tr '{,}' '   ' > "$AUS/lage"
"${PYTHON:-python3}" "$HIER/vorschau.py" "$AUS/roh" "$AUS/lage" "$2"
