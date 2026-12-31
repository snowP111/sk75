#!/usr/bin/env python3
"""Prüft die gebauten Firmware-Dateien und schreibt den Bericht. Aufruf durch bauen.sh pruefen.

Endet mit 1, sobald eine Prüfung rot ist. Der Vergleich mit der Veröffentlichung wird nur
berichtet: Sobald wir selbst etwas ändern, soll die Datei ja abweichen.
"""
import argparse
import hashlib
import pickle
import re
import struct
import sys
from pathlib import Path

# Erwartung an jede Datei, die auf Lucas' Tastatur darf.
MAX_DATEI = 440 * 1024          # Grenze aus build.sh: 448-KB-Platz minus Reserve für den Tausch
RAM = (0x80000, 128 * 1024)     # ram_dlm in rainy75.dts
RAM_CODE = (0x0, 128 * 1024)    # ram_ilm, nur für Code
RAM_FREI_MIN = 6 * 1024         # bleibt für die Makros reserviert
PLATZ_ADRESSE = 0x20010000      # hier liegt die App-Datei (Platz 0) im Adressraum
KOPF = 0x200
SEKTOR = 4096
PARTITIONEN = {                 # Name: (Anfang, Größe), Stand v0.5.1
    "mcuboot": (0x00000, 0x10000),
    "image-0": (0x10000, 0x70000),
    "image-1": (0x80000, 0x70000),
    "storage": (0xF0000, 0x0E000),
}
BAUFORM = "Womier SK75 ISO DE"
TASTEN = 82
KONFIG = {
    "CONFIG_ZMK_KEYBOARD_NAME": '"Womier SK75"',
    "CONFIG_USB_DEVICE_PRODUCT": '"Womier SK75"',
    "CONFIG_BT_DEVICE_NAME": '"Womier SK75"',
    "CONFIG_USB_DEVICE_VID": "0x1D50",
    "CONFIG_USB_DEVICE_PID": "0x615E",
    "CONFIG_RAINY_RGB_SK75_ISO_LEDMAP": "y",
    "CONFIG_RAINY75_RF_24G": "y",
    "CONFIG_BT_HCI_B91_CTLR_OPEN": "y",
    "CONFIG_BT_HCI_B91_CTLR_BLOB": "n",
    "CONFIG_OPENTHREAD": "n",
    "CONFIG_FLASH_LOAD_OFFSET": "0x10000",
    "CONFIG_ROM_START_OFFSET": "0x200",
    "CONFIG_SETTINGS_NVS_SECTOR_COUNT": "8",
    "CONFIG_SETTINGS_NVS_SECTOR_SIZE_MULT": "1",
    "CONFIG_HIRTE_LICHT": "y",
    "CONFIG_RAINY_RGB_WALKER": "n",  # wäre der 17. Effekt, die Liste fasst 16
}
# Die Nummern werden gespeichert: nur hinten anhängen.
EFFEKTE = ["solid", "rainbow", "plasma", "twinkle", "comet", "aurora", "reactive", "ripple", "wave",
           "rain", "heatmap", "speedcolour", "matrix", "fire", "snake", "quicksand"]
# Fn-Ebene: Taste 1 bis 4 (Position 16 bis 19) rufen &rgb mit 72 bis 75 auf.
FN_BILDER = {16: 72, 17: 73, 18: 74, 19: 75}
BILD_EINTRAG = 262              # sizeof(struct bild), modul/src/bild.h
# Nur darin darf sich die Testversion unterscheiden (Wert in der Testversion).
NUR_TEST = {
    "CONFIG_RAINY75_MCUBOOT_MANUAL_CONFIRM": "y",
    "CONFIG_RAINY75_SLEEP": "n",
    "CONFIG_POWEROFF": "n",
    "CONFIG_ZMK_PM": "n",
    "CONFIG_ZMK_PM_DEVICE_SUSPEND_RESUME": "n",
}


def zahl(n):
    return f"{n:,}".replace(",", ".")


def konfig(pfad):
    werte = {}
    for zeile in pfad.read_text().splitlines():
        if m := re.match(r"# (CONFIG_\w+) is not set", zeile):
            werte[m[1]] = "n"
        elif m := re.match(r"(CONFIG_\w+)=(.*)", zeile):
            werte[m[1]] = m[2]
    return werte


def zerlegen(b):
    """Kopf und Anhang (TLV) einer MCUboot-Datei."""
    magie, laden, kopf, schutz, groesse, schalter, haupt, neben, rev, nr = struct.unpack_from("<IIHHIIBBHI", b)
    ende = kopf + groesse + schutz
    info, laenge = struct.unpack_from("<HH", b, ende)
    tlvs, p = {}, ende + 4
    while p < ende + laenge:
        art, n = struct.unpack_from("<HH", b, p)
        tlvs[art] = b[p + 4 : p + 4 + n]
        p += 4 + n
    return {
        "magie": magie, "laden": laden, "kopf": kopf, "schutz": schutz, "schalter": schalter,
        "version": f"{haupt}.{neben}.{rev}+{nr}", "ende": ende, "tlv_magie": info,
        "tlv_ende": ende + laenge, "tlvs": tlvs, "hash": hashlib.sha256(b[:ende]).digest(),
    }


def speicher(elf_pfad, bereich):
    """Belegte Bytes eines Speicherbereichs, vom Anfang bis zum letzten Abschnitt."""
    from elftools.elf.elffile import ELFFile

    anfang, groesse = bereich
    ende = anfang
    with open(elf_pfad, "rb") as f:
        for s in ELFFile(f).iter_sections():
            thread_vorlage = s["sh_flags"] & 0x400  # .tbss belegt keinen Platz
            if s["sh_flags"] & 0x2 and not thread_vorlage and anfang <= s["sh_addr"] < anfang + 2 * groesse:
                ende = max(ende, s["sh_addr"] + s["sh_size"])
    return ende - anfang


def geraetebaum(vorlage, bau):
    sys.path.insert(0, str(vorlage / "zephyr/scripts/dts/python-devicetree/src"))
    with open(bau / "zephyr/edt.pickle", "rb") as f:
        edt = pickle.load(f)
    teile = {}
    for knoten in edt.nodes:
        if knoten.parent and "fixed-partitions" in knoten.parent.compats:
            teile[knoten.label] = (knoten.regs[0].addr & 0xFFFFFF, knoten.regs[0].size)
    formen = [
        (k.props["display-name"].val, len(k.props["keys"].val))
        for k in edt.nodes
        if "zmk,physical-layout" in k.compats and k.status == "okay"
    ]
    ebenen = [[(c.controller.labels[0], *c.data.values()) for c in k.props["bindings"].val]
              for k in edt.nodes if k.parent and "zmk,keymap" in k.parent.compats and "bindings" in k.props]
    return teile, formen, ebenen


def effektnamen(elf_pfad):
    """Liest rrgb_effects[] (je Eintrag zwei Zeiger: Name, Funktion) aus der gebauten Firmware."""
    from elftools.elf.elffile import ELFFile

    with open(elf_pfad, "rb") as f:
        elf = ELFFile(f)
        teile = [(s["p_vaddr"], s.data()) for s in elf.iter_segments() if s["p_type"] == "PT_LOAD"]
        tabelle = elf.get_section_by_name(".symtab").get_symbol_by_name("rrgb_effects")[0]["st_value"]
        anzahl = elf.get_section_by_name(".symtab").get_symbol_by_name("rrgb_effect_count")[0]["st_value"]

    def ab(adresse):
        for a, d in teile:
            if a <= adresse < a + len(d):
                return d[adresse - a:]
        raise ValueError(f"{adresse:#x} liegt in keinem Abschnitt")

    n = struct.unpack_from("<H", ab(anzahl))[0]
    zeiger = [struct.unpack_from("<I", ab(tabelle), i * 8)[0] for i in range(n)]
    return [ab(z).split(b"\0", 1)[0].decode() for z in zeiger]


def text_ab(b, adresse):
    p = adresse - PLATZ_ADRESSE
    return b[p : b.index(b"\0", p)] if 0 <= p < len(b) else None


def zeigerziel(b, stelle):
    """Adresse, die ein Befehlspaar lui + addi rund um diese Stelle lädt (sonst None)."""
    for p in range((stelle & ~1) - 14, stelle + 1, 2):
        lui = struct.unpack_from("<I", b, p)[0]
        reg = lui >> 7 & 31
        if lui & 0x7F != 0x37 or reg == 0:
            continue
        for q in range(p + 4, p + 14, 2):
            addi = struct.unpack_from("<I", b, q)[0]
            if addi & 0x707F == 0x13 and addi >> 7 & 31 == reg == addi >> 15 & 31:
                if p <= stelle < q + 4:
                    imm = addi >> 20
                    return (lui & 0xFFFFF000) + imm - (4096 if imm > 2047 else 0)
    return None


def vergleichen(neu, alt, name):
    """Liste (Stelle, Bytes, Erklärung oder None) aller Unterschiede bei gleicher Größe."""
    gruppen = []
    for i, (x, y) in enumerate(zip(alt, neu)):
        if x != y:
            if gruppen and i - gruppen[-1][1] <= 4:
                gruppen[-1][1] = i
            else:
                gruppen.append([i, i])
    name_ab = neu.find(name.encode() + b"\0")
    zephyr = re.search(rb"Booting Zephyr OS build ([0-9a-f]+)", neu)
    bereiche = [
        (name_ab, name_ab + len(name), "unser Versionsname statt des Git-Namens der Veröffentlichung"),
        (zephyr.start(1), zephyr.end(1), "Kurzname des Zephyr-Commits; er enthält den Zeitpunkt, zu dem die Patches angewandt wurden"),
        (zerlegen(neu)["ende"], len(neu), "Prüfsumme am Dateiende, folgt aus den anderen Unterschieden"),
    ]
    liste = []
    for a, e in gruppen:
        grund = next((t for von, bis, t in bereiche if von <= a and e < bis), None)
        if not grund:
            ziele = zeigerziel(alt, a), zeigerziel(neu, a)
            if None not in ziele and ziele[0] != ziele[1]:
                texte = text_ab(alt, ziele[0]), text_ab(neu, ziele[1])
                if texte[0] and texte[0] == texte[1]:
                    grund = (f"Zeiger auf denselben Text „{texte[0].decode('ascii', 'replace')}“ an anderer Stelle "
                             "(der Linker legt gleiche Textenden zusammen)")
        liste.append((a, e - a + 1, grund))
    return liste


def main():
    ap = argparse.ArgumentParser()
    for a in ("vorlage", "arbeit", "offiziell", "bericht"):
        ap.add_argument("--" + a, type=Path, required=True)
    ap.add_argument("--name", required=True)
    ap.add_argument("--version", required=True)
    o = ap.parse_args()

    offiziell = o.offiziell.read_bytes()
    off = zerlegen(offiziell)
    pruefungen, dateien, konfigs = [], {}, {}

    def pruefe(art, was, gut, wert):
        pruefungen.append((art, was, bool(gut), wert))

    for art in ("normal", "test"):
        bau = o.vorlage / f"build-{art}"
        name = f"{o.name}-{art}"
        b = (bau / "zephyr/zmk.signed.bin").read_bytes()
        k = konfigs[art] = konfig(bau / "zephyr/.config")
        z = zerlegen(b)
        ram, ram_code = (speicher(bau / "zephyr/zmk.elf", r) for r in (RAM, RAM_CODE))
        dateien[art] = {"name": name, "bytes": b, "z": z, "ram": ram, "ram_code": ram_code}

        pruefe(art, "Größe höchstens 440 KB", len(b) <= MAX_DATEI, f"{zahl(len(b))} von {zahl(MAX_DATEI)} Bytes")
        pruefe(art, "Passt ins RAM", 0 < ram <= RAM[1] and ram_code <= RAM_CODE[1], f"{zahl(ram)} von {zahl(RAM[1])} Bytes")

        pruefe(art, "Mindestens 6 KB RAM frei für Makros", RAM[1] - ram >= RAM_FREI_MIN, f"{zahl(RAM[1] - ram)} Bytes frei")

        # Der Bootloader von v0.5.1 nimmt genau die Form an, die auch die Veröffentlichung hat.
        gleich = all(z[f] == off[f] for f in ("magie", "laden", "kopf", "schutz", "schalter", "tlv_magie"))
        pruefe(art, "Kopf wie in v0.5.1", gleich and z["kopf"] == KOPF and z["version"] == f"{o.version}+0",
               f"Version {z['version']}, Kopf {z['kopf']} Bytes")
        pruefe(art, "Prüfsumme (SHA-256) stimmt, keine weitere Signatur wie in v0.5.1",
               z["tlvs"] == {0x10: z["hash"]} and off["tlvs"].keys() == {0x10} and z["tlv_ende"] == len(b),
               z["hash"].hex()[:16] + "…")

        falsch = {n: k.get(n, "n") for n, soll in KONFIG.items() if k.get(n, "n") != soll}
        pruefe(art, "Name, USB-Kennung, Funk und Startadresse unverändert", not falsch, falsch or "Womier SK75, 1D50:615E")
        teile, formen, ebenen = geraetebaum(o.vorlage, bau)
        pruefe(art, "Bauform unverändert", formen == [(BAUFORM, TASTEN)] and BAUFORM.encode() + b"\0" in b, ", ".join(f"{n}, {t} Tasten" for n, t in formen))
        pruefe(art, "Speicheraufteilung unverändert", teile == PARTITIONEN,
               ", ".join(f"{n} {a:#x}+{g:#x}" for n, (a, g) in sorted(teile.items(), key=lambda t: t[1])))
        effekte = effektnamen(bau / "zephyr/zmk.elf")
        pruefe(art, "Effekte 0 bis 11 wie in v0.5.1, dahinter die vier neuen", effekte == EFFEKTE, ", ".join(effekte[12:]))
        fn = {p: b[1] for p, b in enumerate(ebenen[1]) if b[0] == "rgb" and b[1] >= 72}
        pruefe(art, "Fn + 1 bis 4 rufen die Lichtbilder auf", fn == FN_BILDER and len(ebenen[1]) == TASTEN, f"Position {list(fn)}")
        pruefe(art, "Versionsname steht in der Datei", name.encode() + b"\0" in b, name)

    alle = konfigs["normal"].keys() | konfigs["test"].keys()
    anders = {n: konfigs["test"].get(n, "n") for n in alle
              if konfigs["normal"].get(n, "n") != konfigs["test"].get(n, "n")}
    pruefe("test", "Unterschied zur normalen Version: nur Bestätigung von Hand und kein Tiefschlaf",
           anders == NUR_TEST, ", ".join(f"{n[7:]}={w}" for n, w in sorted(anders.items())))

    rot = [p for p in pruefungen if not p[2]]
    zeilen = [f"# Firmware {o.name}", "", "**Alle Prüfungen grün.**" if not rot else f"**{len(rot)} Prüfungen rot.**", ""]
    zeilen += ["| Datei | Größe | Kennung im WebFlasher | SHA-256 der Datei |", "|---|---|---|---|"]
    for d in dateien.values():
        zeilen.append(f"| `{d['name']}.bin` | {zahl(len(d['bytes']))} | `{d['z']['hash'].hex()[:16]}` | `{hashlib.sha256(d['bytes']).hexdigest()}` |")
    zeilen.append(f"| v0.5.1 offiziell | {zahl(len(offiziell))} | `{off['hash'].hex()[:16]}` | `{hashlib.sha256(offiziell).hexdigest()}` |")

    zeilen += ["", "## Prüfungen", "", "| | Version | Prüfung | Wert |", "|---|---|---|---|"]
    zeilen += [f"| {'✅' if gut else '❌'} | {art} | {was} | {wert} |" for art, was, gut, wert in pruefungen]

    zeilen += ["", "## Freier Speicher", "", "| Bytes | normal | test |", "|---|---|---|"]
    n, t = dateien["normal"], dateien["test"]
    for was, f in (
        ("App-Datei belegt", lambda d: len(d["bytes"])),
        ("**App-Datei frei** (bis 440 KB)", lambda d: MAX_DATEI - len(d["bytes"])),
        ("RAM belegt (fest vergeben, mit Stapeln und Puffern)", lambda d: d["ram"]),
        ("**RAM frei**", lambda d: RAM[1] - d["ram"]),
        ("RAM nur für Code, frei", lambda d: RAM_CODE[1] - d["ram_code"]),
    ):
        zeilen.append(f"| {was} | {zahl(f(n))} | {zahl(f(t))} |")
    sektoren = int(konfigs["normal"]["CONFIG_SETTINGS_NVS_SECTOR_COUNT"])
    genutzt = sektoren * SEKTOR
    # Je Eintrag: Name und Wert als zwei Datensätze mit je 8 Bytes Verwaltung (nvs_priv.h),
    # Wert einer Taste höchstens 10 Bytes (zmk_behavior_binding_setting in keymap.c).
    taste = 2 * 8 + len("keymap/l/3/81") + 10
    zeilen += [
        "",
        f"Einstellungsspeicher: {zahl(PARTITIONEN['storage'][1])} Bytes sind reserviert, die Firmware nutzt davon "
        f"{sektoren} × {zahl(SEKTOR)} = {zahl(genutzt)}. **{zahl(PARTITIONEN['storage'][1] - genutzt)} Bytes sind ganz ungenutzt.** "
        f"Von den genutzten bleibt immer ein Sektor zum Aufräumen leer, gleichzeitig passen also höchstens rund "
        f"{zahl((sektoren - 1) * SEKTOR)} Bytes hinein.",
        f"Wie viel davon auf der Tastatur belegt ist, weiß der Bau nicht. Gerechnete Obergrenze für die Belegung: "
        f"4 Ebenen × {TASTEN} Tasten × {taste} Bytes = {zahl(4 * TASTEN * taste)}, wenn jede Taste geändert ist. "
        f"Dazu kommen für vier Lichtbilder höchstens {zahl(4 * (2 * 8 + len('hirte/bild1') + BILD_EINTRAG))} Bytes.",
        "",
        "## Vergleich der normalen Version mit v0.5.1",
        "",
    ]
    neu = n["bytes"]
    if neu == offiziell:
        zeilen.append("Bytegleich.")
    elif len(neu) != len(offiziell):
        zeilen.append(f"Andere Größe ({len(neu) - len(offiziell):+d} Bytes): Der Inhalt ist verschoben, ein Vergleich Byte für Byte sagt nichts aus.")
    else:
        liste = vergleichen(neu, offiziell, n["name"])
        offen = [x for x in liste if not x[2]]
        zeilen.append(f"Gleiche Größe, {len(liste)} Stellen verschieden, davon {len(offen)} ohne Erklärung."
                      + ("" if offen else " **Der Programmcode ist gleich.**"))
        zeilen += ["", "| Stelle | Bytes | Erklärung |", "|---|---|---|"]
        zeilen += [f"| {a:#x} | {g} | {grund or '**ungeklärt**'} |" for a, g, grund in liste[:40]]
        if len(liste) > 40:
            zeilen.append(f"| … | | {len(liste) - 40} weitere |")

    o.bericht.write_text("\n".join(zeilen) + "\n")
    print("\n".join(zeilen))
    return 1 if rot else 0


if __name__ == "__main__":
    sys.exit(main())
