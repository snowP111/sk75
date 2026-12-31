/* SPDX-License-Identifier: Apache-2.0
 * Kern der Lichtbilder: kaputte Eingaben, Löschen, Wahl, Zeichnen. */
#include <errno.h>
#include <string.h>
#include <hirte/licht.h>
#include "bild.h"
#include "rainy_rgb/color.h"
#include "rainy_rgb/led_map.h"
#include "pruef.h"

static uint8_t rest[3] = {1, 2, 3}, maske[BILD_MASKE], farbe[BILD_FARBEN];

static int schreib(uint32_t platz) {
    return bild_schreiben(platz, rest, 3, maske, BILD_MASKE, farbe, BILD_FARBEN);
}

int main(void) {
    struct { struct rrgb px[83]; uint8_t zaun[64]; } b;

    /* Länge, Platz, Taste */
    CHECK(schreib(0) == -EINVAL && schreib(5) == -EINVAL && schreib(0x100000001u & 0xFFFFFFFFu) == 0);
    CHECK(bild_loeschen(1) == 0);
    CHECK(bild_schreiben(1, rest, 2, maske, BILD_MASKE, farbe, BILD_FARBEN) == -EINVAL);
    CHECK(bild_schreiben(1, rest, 3, maske, BILD_MASKE - 1, farbe, BILD_FARBEN) == -EINVAL);
    CHECK(bild_schreiben(1, rest, 3, maske, BILD_MASKE, farbe, BILD_FARBEN - 1) == -EINVAL);
    CHECK(bild_schreiben(1, rest, 3, maske, BILD_MASKE, farbe, BILD_FARBEN + 1) == -EINVAL);
    CHECK(bild_schreiben(1, NULL, 0, NULL, 0, NULL, 0) == -EINVAL);
    for (int t = BILD_TASTEN; t < 88; t++) { /* Tasten 82..87 gibt es nicht */
        maske[t / 8] = (uint8_t)(1u << (t % 8));
        CHECK(schreib(1) == -EINVAL);
        maske[t / 8] = 0;
    }
    CHECK(bild_belegt() == 0 && bild_wahl() == 0);
    bild_gespeichert(0xFF);

    /* leere Plätze: nicht wählbar, die Taste tut nichts */
    CHECK(bild_waehlen(2) == -ENOENT && bild_waehlen(5) == -EINVAL && bild_loeschen(2) == -ENOENT);
    CHECK(bild_loeschen(0) == -EINVAL && bild_loeschen(9) == -EINVAL);
    CHECK(bild_lesen(0) == NULL && bild_lesen(1) == NULL && bild_lesen(5) == NULL);
    CHECK(bild_offen() == 0);

    /* Taste 0, 44 und 81 bekommen eine Farbe, der Rest die Grundfarbe */
    maske[0] |= 1; maske[44 / 8] |= 1u << (44 % 8); maske[81 / 8] |= 1u << (81 % 8);
    memset(farbe, 77, sizeof(farbe));
    farbe[0] = 200; farbe[81 * 3 + 2] = 255;
    rest[0] = 10; rest[1] = 20; rest[2] = 30;
    CHECK(schreib(2) == 0 && bild_belegt() == 2 && bild_offen() == 2);
    CHECK(bild_lesen(2)->farbe[1][0] == 0); /* nicht gesetzt: 0 */
    bild_gespeichert(2);
    farbe[3] = 99; /* Taste 1 ist nicht gesetzt: dasselbe Bild */
    CHECK(schreib(2) == 0 && bild_offen() == 0);
    farbe[0] = 201;
    CHECK(schreib(2) == 0 && bild_offen() == 2);

    memset(&b, 0xA5, sizeof(b));
    CHECK(!hirte_bild_malen(b.px, 83, 255)); /* nichts gewählt: der Effekt ist dran */
    CHECK(b.px[0].r == 0xA5);
    CHECK(bild_waehlen(2) == 0 && bild_wahl() == 2 && (bild_offen() & BILD_OFFEN_WAHL));
    CHECK(hirte_bild_malen(b.px, 83, 255));
    CHECK(b.px[0].r == 201 && b.px[0].g == 77 && b.px[0].b == 77);
    CHECK(b.px[rrgb_led_for_position(44)].r == 77 && b.px[81].b == 255 && b.px[1].r == 10);
    CHECK(b.px[82].r == 0 && b.px[82].g == 0 && b.px[82].b == 0); /* gibt es nicht */
    for (size_t i = 0; i < sizeof(b.zaun); i++) { CHECK(b.zaun[i] == 0xA5); }
    CHECK(hirte_bild_malen(b.px, 83, 0) && b.px[0].r == 0);       /* Helligkeit wirkt */
    CHECK(hirte_bild_malen(b.px, 83, 127) && b.px[0].r == 100);
    CHECK(hirte_bild_malen(b.px, 5, 255)); /* kürzerer Streifen: nicht dahinter schreiben */

    /* das gezeigte Bild löschen: zurück zum Effekt */
    bild_gespeichert(0xFF);
    CHECK(bild_loeschen(2) == 0 && bild_wahl() == 0 && bild_belegt() == 0);
    CHECK(bild_offen() == (2 | BILD_OFFEN_WAHL));
    CHECK(!hirte_bild_malen(b.px, 83, 255));
    FERTIG();
}
