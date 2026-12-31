#!/usr/bin/env bash
# Baut die Firmware aus der festgeschriebenen Vorlage (quelle.env).
#
#   firmware/bauen.sh alles        alle Schritte nacheinander
#   firmware/bauen.sh holen        Vorlage holen, Tag gegenprüfen, eigene Patches anwenden
#   firmware/bauen.sh werkzeuge    Python-Pakete, Compiler, Zephyr und Module holen
#   firmware/bauen.sh testen       Host-Tests der Vorlage und des eigenen Moduls
#   firmware/bauen.sh bauen ART    ART = normal oder test
#   firmware/bauen.sh pruefen      beide Dateien prüfen, Bericht und Ausgabe anlegen
#
# Gearbeitet wird außerhalb des Repos in $ARBEIT, das Ergebnis liegt in $ARBEIT/ausgabe.
# Gedacht für Ubuntu 24.04 (GitHub). Braucht Bash 4+, git, curl, gcc, Python 3.12.
set -euo pipefail

HIER=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# shellcheck source=quelle.env
source "$HIER/quelle.env"
ARBEIT=${ARBEIT:-${RUNNER_TEMP:-${TMPDIR:-/tmp}}/hirte-firmware}
mkdir -p "$ARBEIT"
ARBEIT=$(cd "$ARBEIT" && pwd -P)
VORLAGE=$ARBEIT/vorlage
SDK=$VORLAGE/toolchain/zephyr-sdk-$SDK_VERSION
export HIRTE_MODUL=$HIER/modul
# Patches werden als Commits angewandt, deren Kurzname in der Firmware landet. Mit festem
# Datum (Commit der Vorlage) ergibt derselbe Stand immer dieselbe Datei.
export GIT_COMMITTER_DATE="2026-12-20T00:00:00Z"
GIT_ICH=(-c user.name="hirte build" -c user.email="build@localhost")

fehler() { echo "FEHLER: $*" >&2; exit 1; }

laden() { # Adresse, Zieldatei, SHA-256
    curl -fsSL --retry 3 -o "$2" "$1"
    echo "$3  $2" | sha256sum -c --quiet - || fehler "Prüfsumme passt nicht: $1"
}

schritt_holen() {
    [ ! -e "$VORLAGE" ] || fehler "$VORLAGE gibt es schon"
    git init -q "$VORLAGE"
    git -C "$VORLAGE" remote add origin "$VORLAGE_ADRESSE"
    # Nur der eine Commit, ohne Tags: Fremde Tags sollen den Versionsnamen nicht bestimmen.
    git -C "$VORLAGE" fetch -q --depth 1 --no-tags origin "$VORLAGE_COMMIT"
    git -C "$VORLAGE" -c advice.detachedHead=false checkout -q "$VORLAGE_COMMIT"

    # Gegenprobe: Zeigt der Tag noch auf unseren Commit? (^{} = Commit hinter dem Tag-Objekt)
    local tag
    tag=$(git ls-remote "$VORLAGE_ADRESSE" "refs/tags/$VORLAGE_TAG^{}" | cut -f1)
    if [ -z "$tag" ]; then
        echo "WARNUNG: Tag $VORLAGE_TAG gibt es bei der Vorlage nicht mehr. Gebaut wird trotzdem der feste Commit." >&2
    elif [ "$tag" != "$VORLAGE_COMMIT" ]; then
        fehler "Tag $VORLAGE_TAG zeigt jetzt auf $tag statt $VORLAGE_COMMIT. Bitte nachsehen, warum."
    fi

    local p
    for p in "$HIER"/patches/*.patch; do
        [ -e "$p" ] || continue
        echo "Patch: $(basename "$p")"
        git -C "$VORLAGE" "${GIT_ICH[@]}" am -q --3way "$p"
    done
    git -C "$VORLAGE" log --oneline -5
}

schritt_werkzeuge() {
    cd "$VORLAGE"
    if [ ! -d .venv ]; then
        python3 -m venv .venv
        .venv/bin/pip install -q --disable-pip-version-check -r "$HIER/werkzeuge.txt"
    fi

    if [ ! -d "$SDK" ]; then
        local basis=https://github.com/zephyrproject-rtos/sdk-ng/releases/download/v$SDK_VERSION
        mkdir -p toolchain
        laden "$basis/zephyr-sdk-${SDK_VERSION}_linux-x86_64_minimal.tar.xz" "$ARBEIT/sdk.tar.xz" "$SDK_SHA256"
        laden "$basis/toolchain_linux-x86_64_riscv64-zephyr-elf.tar.xz" "$ARBEIT/riscv.tar.xz" "$SDK_RISCV_SHA256"
        tar xf "$ARBEIT/sdk.tar.xz" -C toolchain
        tar xf "$ARBEIT/riscv.tar.xz" -C "$SDK"
        rm "$ARBEIT/sdk.tar.xz" "$ARBEIT/riscv.tar.xz"
    fi

    # west-fest.yml nennt für jedes Modul den vollen Commit. Das Original (zmk/west.yml)
    # zeigt über ZMK auf einen Zweig von Zephyr, der sich verschieben kann.
    if [ ! -d .west ]; then
        cp "$HIER/west-fest.yml" zmk/west-fest.yml
        .venv/bin/west init -l --mf west-fest.yml zmk
    fi
    .venv/bin/west update --narrow -o=--depth=1 > "$ARBEIT/west.log" 2>&1 ||
        { tail -30 "$ARBEIT/west.log"; fehler "west update"; }
    echo "Module geholt: $(grep -c 'revision:' zmk/west-fest.yml)"
}

schritt_testen() {
    cd "$VORLAGE"
    local t
    # Eigenes Modul. Für den Rückweg zusätzlich der unveränderte Quelltext der Vorlage.
    rm -rf "$ARBEIT/original"
    mkdir -p "$ARBEIT/original"
    git archive "$VORLAGE_COMMIT" zmk/src | tar x -C "$ARBEIT/original"
    echo ">>> firmware/modul/tests"
    bash "$HIRTE_MODUL/tests/run_host_tests.sh" "$VORLAGE" "$ARBEIT/original/zmk/src" > "$ARBEIT/test.log" 2>&1 ||
        { tail -40 "$ARBEIT/test.log"; fehler "Host-Tests des Moduls"; }
    echo "$(grep -c '^ok$' "$ARBEIT/test.log") Testläufe ok"
    grep '^  ' "$ARBEIT/test.log" | grep Bytes || true

    # Alles, was die Vorlage in ihrem Release-Lauf testet.
    while IFS= read -r t; do
        echo ">>> $t"
        bash "$t" > "$ARBEIT/test.log" 2>&1 || { tail -40 "$ARBEIT/test.log"; fehler "Host-Test $t"; }
    done < <(find zmk -name run_host_tests.sh | sort)
    for t in reverse/tools ha-integration ha-bridge; do
        echo ">>> $t"
        .venv/bin/python -m unittest discover -s "$t" -p 'test_*.py' > "$ARBEIT/test.log" 2>&1 ||
            { tail -40 "$ARBEIT/test.log"; fehler "Python-Test $t"; }
        tail -3 "$ARBEIT/test.log"
    done
}

schritt_bauen() {
    local art=$1 name schalter=()
    case "$art" in
        normal) ;;
        test) schalter=(--test-image) ;;
        *) fehler "Art muss normal oder test sein" ;;
    esac
    name=$BAU_NAME-$art
    cd "$VORLAGE"

    # Die Vorlage nimmt als Versionsnamen das Ergebnis von „git describe“. Ein eigener,
    # einziger Tag auf dem gebauten Stand legt ihn fest, ohne den Quelltext zu ändern.
    git tag -l | xargs -r git tag -d > /dev/null
    git "${GIT_ICH[@]}" tag -a "$name" -m "$name"
    [ "$(git describe --always --dirty)" = "$name" ] || fehler "Versionsname ist $(git describe --always --dirty)"

    # Statt „west zephyr-export“, das ins Benutzerverzeichnis schreibt.
    export CMAKE_PREFIX_PATH=$VORLAGE/zephyr
    # FW_VERSION und BUILD_DIR liest build.sh aus der Umgebung.
    FW_VERSION=$FW_VERSION BUILD_DIR=build-$art \
        bash build.sh -p --sk75 --iso --rf24g "${schalter[@]}" > "$ARBEIT/bau-$art.log" 2>&1 ||
        { tail -60 "$ARBEIT/bau-$art.log"; fehler "Bau $art"; }
    grep -E 'Building ZMK|^ +[A-Z_]+: +[0-9]+ (B|KB)|Signed app' "$ARBEIT/bau-$art.log"

    if [ -f "$HIRTE_MODUL/zephyr/module.yml" ] && ! grep -q "$HIRTE_MODUL" "build-$art/zephyr_modules.txt"; then
        fehler "firmware/modul ist nicht eingebunden (siehe firmware/README.md)"
    fi
}

schritt_pruefen() {
    local art aus=$ARBEIT/ausgabe
    rm -rf "$aus"
    mkdir -p "$aus"
    laden "$VORLAGE_ADRESSE/releases/download/$VORLAGE_TAG/$VERGLEICH_DATEI" "$ARBEIT/$VERGLEICH_DATEI" "$VERGLEICH_SHA256"

    cd "$VORLAGE"
    {
        echo "# Beim Bau genutzte Commits"
        echo "sk75 ${GITHUB_SHA:-$(git -C "$HIER" rev-parse HEAD)}"
        echo "vorlage $VORLAGE_COMMIT ($VORLAGE_ADRESSE, $VORLAGE_TAG)"
        echo "eigene Patches: $(find "$HIER/patches" -name '*.patch' | wc -l | tr -d ' ')"
        .venv/bin/west list -f '{name} {revision} {url}' | grep -v '^manifest '
        echo
        echo "# Werkzeuge"
        "$SDK/riscv64-zephyr-elf/bin/riscv64-zephyr-elf-gcc" --version | head -1
        .venv/bin/python --version
        .venv/bin/pip freeze
    } > "$aus/commits.txt"

    # Bericht immer schreiben, auch wenn eine Prüfung rot ist.
    local rc=0
    .venv/bin/python "$HIER/pruefen.py" --vorlage "$VORLAGE" --arbeit "$ARBEIT" --name "$BAU_NAME" \
        --version "$FW_VERSION" --offiziell "$ARBEIT/$VERGLEICH_DATEI" --bericht "$aus/BERICHT.md" || rc=$?
    [ -z "${GITHUB_STEP_SUMMARY:-}" ] || cat "$aus/BERICHT.md" >> "$GITHUB_STEP_SUMMARY"
    [ "$rc" -eq 0 ] || fehler "Mindestens eine Prüfung ist rot, siehe Bericht"

    for art in normal test; do
        cp "build-$art/zephyr/zmk.signed.bin" "$aus/$BAU_NAME-$art.bin"
    done
    (cd "$aus" && sha256sum -- *.bin | tee SHA256SUMS)
}

case "${1:-}" in
    holen) schritt_holen ;;
    werkzeuge) schritt_werkzeuge ;;
    testen) schritt_testen ;;
    bauen) schritt_bauen "${2:-}" ;;
    pruefen) schritt_pruefen ;;
    alles)
        for s in holen werkzeuge testen "bauen normal" "bauen test" pruefen; do
            # shellcheck disable=SC2086
            "$HIER/bauen.sh" $s
        done ;;
    *) sed -n '2,13p' "$HIER/bauen.sh"; exit 1 ;;
esac
