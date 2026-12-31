#!/usr/bin/env bash
# Tests des Moduls auf dem Rechner, mit dem gepatchten Quelltext der Vorlage.
#   run_host_tests.sh VORLAGE V051
# VORLAGE: gepatchte Vorlage samt modules/lib/zcbor und zephyr. V051: Ordner mit
# dem unveränderten zmk/src von v0.5.1 (für den Rückweg). bauen.sh ruft das auf.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
VORLAGE=$1 V051=$2
CC=${CC:-gcc}
AUS=$(mktemp -d "${TMPDIR:-/tmp}/hirte-test.XXXXXX")
trap 'rm -rf "$AUS"' EXIT
Q=$VORLAGE/zmk/src R=$VORLAGE/zmk/src/rainy_rgb
ZCBOR=$VORLAGE/modules/lib/zcbor
# Speicherprüfer an: Ein Zugriff neben einem Feld bricht den Test ab.
WARN=(-std=gnu11 -Wall -Wextra -g -O1 -fsanitize=address,undefined -fno-sanitize-recover=all)
DEF=(-DCONFIG_RAINY_RGB_SK75_ISO_LEDMAP -DCONFIG_RAINY75_RF_24G -DCONFIG_RGB_MGMT -DCONFIG_RGB_MGMT_HOST_TIMEOUT_S=30)
NEU=("${WARN[@]}" -Wno-pointer-sign "${DEF[@]}" -DCONFIG_HIRTE_LICHT -I. -Istub -I../include -I../src "-I$Q")
RGB=("$R"/{color,effects,led_map}.c ../src/effekte.c)
engine() { echo "$1"/rainy_rgb/{color,effects,led_map,engine,state,overlay,ble_status,lighting,reactive}.c "$1"/config/cfg_{registry,codec,store,table}.c; }

$CC "${NEU[@]}" -o "$AUS/bild" test_bild.c ../src/bild.c "${RGB[@]}" &
$CC "${NEU[@]}" -o "$AUS/effekte" test_effekte.c "${RGB[@]}" &
$CC "${NEU[@]}" -o "$AUS/usb_ruhe" test_usb_ruhe.c ../src/usb_ruhe.c &
# shellcheck disable=SC2046
$CC "${NEU[@]}" -pthread -o "$AUS/ablauf" test_ablauf.c tastatur.c $(engine "$Q") \
    ../src/{bild,bild_speicher,effekte,usb_ruhe,usb_ruhe_zmk}.c &
# shellcheck disable=SC2046
$CC "${NEU[@]}" -D_GNU_SOURCE -pthread "-I$ZCBOR/include" "-I$VORLAGE/zephyr/subsys/mgmt/mcumgr/util/include" -o "$AUS/protokoll" \
    test_protokoll.c tastatur.c $(engine "$Q") "$Q/config/cfg_mgmt.c" \
    ../src/{bild,bild_speicher,bild_mgmt,effekte,usb_ruhe,usb_ruhe_zmk}.c \
    "$ZCBOR"/src/zcbor_{common,decode,encode}.c "$VORLAGE/zephyr/subsys/mgmt/mcumgr/util/src/zcbor_bulk.c" &
# Der Rückweg: nur Quelltext von v0.5.1, kein Modul.
# shellcheck disable=SC2046
$CC "${WARN[@]}" "${DEF[@]}" -pthread -I. -Istub "-I$V051" -o "$AUS/rueckweg" test_rueckweg.c tastatur.c $(engine "$V051") &
for p in $(jobs -p); do wait "$p"; done

lauf() { echo "== $* =="; local t=$1; shift; "$AUS/$t" "$@"; }
S=$AUS/speicher
lauf bild
lauf effekte
lauf usb_ruhe
lauf ablauf licht-neu "$S"
lauf ablauf schlaf-neu "$S"
# Neustarts: jeder Aufruf ist ein Start mit dem Speicher des vorigen
for t in speichern-neu bild-kommt-wieder platz-geloescht wahl-ohne-bild kaputter-speicher; do lauf ablauf $t "$S"; done
lauf ablauf vor-rueckweg-neu "$S"
lauf rueckweg "$S"
lauf ablauf nach-rueckweg "$S"
lauf protokoll
