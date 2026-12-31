/* SPDX-License-Identifier: Apache-2.0
 * Die vier Effekte: kein Schreiben daneben, nie heller als val, sie bewegen sich,
 * Schlange nur über Nachbartasten. Dazu die Liste: 16 Namen, alte Nummern gleich. */
#include <stdlib.h>
#include <string.h>
#include <hirte/licht.h>
#include "rainy_rgb/effects.h"
#include "rainy_rgb/led_map.h"
#include "pruef.h"

static struct { uint8_t vor[96]; struct rrgb px[83]; uint8_t nach[96]; } b;

static struct rgb_frame bild(uint16_t n, uint32_t tick, uint32_t phase, uint8_t val, uint8_t hue) {
    return (struct rgb_frame){.px = b.px, .n = n, .tick = tick, .phase = phase & 0xFFFFFF,
                              .hue = hue, .sat = 255, .val = val, .val_max = val, .speed = 32,
                              .xy = rrgb_led_xy};
}

static int max3(struct rrgb c) { int m = c.r > c.g ? c.r : c.g; return m > c.b ? m : c.b; }

static void lauf(rrgb_render_fn fx, uint16_t n, uint32_t je_bild, uint8_t val, uint32_t start) {
    static struct rrgb davor[83];
    int bewegt = 0, hell = 0;

    memset(&b, 0xA5, sizeof(b));
    for (uint32_t t = 0; t < 4000; t++) {
        struct rgb_frame f = bild(n, t, start + t * je_bild / 4, val, (uint8_t)(t / 20));
        fx(&f);
        for (uint16_t i = 0; i < n; i++) {
            CHECK(max3(b.px[i]) <= val);
            hell += max3(b.px[i]) > val / 2;
        }
        bewegt += t > 0 && memcmp(davor, b.px, n * 3u) != 0;
        memcpy(davor, b.px, sizeof(davor));
    }
    for (size_t i = 0; i < sizeof(b.vor); i++) { CHECK(b.vor[i] == 0xA5 && b.nach[i] == 0xA5); }
    for (size_t i = n * 3u; i < sizeof(b.px); i++) { CHECK(((uint8_t *)b.px)[i] == 0xA5); }
    if (val > 100 && n >= 82) { CHECK(bewegt > 500 && hell > 1000); }
}

static int kopf(void) { /* hellste Leuchte, bei hue 0 am Rot zu erkennen */
    int k = -1;
    for (int i = 0; i < 83; i++) { if (b.px[i].r == 255) { CHECK(k < 0); k = i; } }
    return k;
}

int main(void) {
    static const char *const namen[] = {"solid", "rainbow", "plasma", "twinkle", "comet", "aurora",
        "reactive", "ripple", "wave", "rain", "heatmap", "speedcolour",
        "matrix", "fire", "snake", "quicksand"};
    CHECK(rrgb_effect_count == 16);
    for (uint8_t i = 0; i < 16; i++) { CHECK(!strcmp(rrgb_effect_name(i), namen[i])); }
    CHECK(rrgb_effect_name(16) == NULL);

    for (int e = 12; e < 16; e++) {
        static const uint16_t ns[] = {1, 2, 82, 83};
        for (int i = 0; i < 4; i++) {
            lauf(rrgb_effects[e].render, ns[i], 2, 200, 0);
            lauf(rrgb_effects[e].render, ns[i], 12, 255, 0xFFF000); /* schnell, Phase läuft über */
            lauf(rrgb_effects[e].render, ns[i], 2, 16, 77);
            lauf(rrgb_effects[e].render, ns[i], 2, 0, 0);
        }
        struct rgb_frame f = bild(83, 1, 1, 200, 0); /* ohne Lage: schwarz statt Absturz */
        f.xy = NULL;
        rrgb_effects[e].render(&f);
        CHECK(max3(b.px[0]) == 0 && max3(b.px[82]) == 0);
        f = bild(0, 1, 1, 200, 0);
        rrgb_effects[e].render(&f);
    }

    /* Schlange: jeder Schritt auf eine echte Nachbartaste, und sie kommt überall hin */
    int alt = -1, besucht[83] = {0}, schritte = 0;
    for (uint32_t t = 0; t < 200000; t++) {
        struct rgb_frame f = bild(83, 100000 + t, t * 3, 255, 0);
        f.val = 255;
        hirte_fx_snake(&f);
        int k = kopf();
        CHECK(k >= 0 && k < 82);
        if (k != alt && alt >= 0) {
            schritte++;
            CHECK(hypot8(rrgb_led_xy[k].x - rrgb_led_xy[alt].x, rrgb_led_xy[k].y - rrgb_led_xy[alt].y) <= 27);
        }
        if (k >= 0) { besucht[k] = 1; alt = k; }
    }
    CHECK(schritte > 50000);
    for (int i = 0; i < 82; i++) { if (!besucht[i]) { printf("Leuchte %d nie erreicht\n", i); CHECK(0); } }

    /* Feuer: unten im Mittel deutlich heller als oben */
    long unten = 0, oben = 0;
    for (uint32_t t = 0; t < 2000; t++) {
        struct rgb_frame f = bild(83, t, t, 255, 0);
        hirte_fx_fire(&f);
        for (int i = 0; i < 15; i++) { oben += b.px[i].r; }
        for (int i = 59; i < 74; i++) { unten += b.px[i].r; }
    }
    printf("  Feuer unten %ld, oben %ld\n", unten, oben);
    CHECK(unten > 3 * oben && oben > 0);
    FERTIG();
}
