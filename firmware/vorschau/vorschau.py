#!/usr/bin/env python3
"""Zeichnet die Ausgabe von vorschau.c als GIF. Braucht Pillow.
  vorschau.py ROHDATEN LAGE ZIEL.gif   (LAGE: Zeilen „x y“, eine je Leuchte)"""
import sys
from PIL import Image, ImageDraw, ImageFont

roh = open(sys.argv[1], "rb").read()
lage = [tuple(map(int, z.split())) for z in open(sys.argv[2])][:82]
namen = ["Matrix", "Fire", "Snake (Farbe einstellbar)", "Quicksand"]
E1 = 16.35  # Breite einer Taste in den Einheiten der Firmware
BREIT = {28: 2, 30: 1.5, 45: 1.75, 59: 1.25, 71: 1.75, 73: 1.25, 74: 1.25, 75: 1.25, 76: 6.25}
bilder = len(roh) // (4 * 82 * 3)
M, B, H = 1.45, 400, 172  # Maßstab, Kachel


def schirm(v):  # Leuchten wirken heller als gleiche Zahlen auf dem Bildschirm (wie docs/js/effekte.js)
    return round(255 * (v / 255) ** 0.62)


def kachel(d, ox, oy, e, t):
    d.text((ox + 14, oy + 8), namen[e], fill=(200, 205, 210), font=ImageFont.load_default(13))
    for i, (x, y) in enumerate(lage):
        o = ((e * bilder + t) * 82 + i) * 3
        f = tuple(schirm(v) for v in roh[o:o + 3])
        w, h = BREIT.get(i, 1) * E1 * M / 2 - 1.5, 16.6 * M / 2 - 1.5
        cx, cy = ox + 12 + x * M, oy + 26 + y * M
        if i == 43:
            h *= 2.1
        grund = tuple(max(v, m) for v, m in zip(f, (24, 27, 31)))
        d.rounded_rectangle((cx - w, cy - h, cx + w, cy + h), 3, fill=grund)


aus = []
for t in range(0, bilder, 4):  # 12,5 Bilder je Sekunde
    b = Image.new("RGB", (2 * B, 2 * H), (13, 15, 18))
    d = ImageDraw.Draw(b)
    for e in range(4):
        kachel(d, e % 2 * B, e // 2 * H, e, t)
    aus.append(b.quantize(255, dither=Image.Dither.NONE))
aus[0].save(sys.argv[3], save_all=True, append_images=aus[1:], duration=80, loop=0, optimize=True)
