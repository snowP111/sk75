/*
 * SPDX-License-Identifier: Apache-2.0
 *
 * Kern der Lichtbilder, siehe bild.h.
 */
#include <errno.h>
#include <string.h>
#include <hirte/licht.h>
#include "bild.h"
#include "rainy_rgb/color.h"
#include "rainy_rgb/led_map.h"

_Static_assert(sizeof(struct bild) == 5 + BILD_MASKE + BILD_FARBEN, "struct bild hat Lücken");
_Static_assert(BILD_MASKE == (BILD_TASTEN + 7) / 8, "BILD_MASKE passt nicht");

static struct bild bilder[BILD_PLAETZE];
static volatile uint8_t wahl;      /* 0 = Effekt, 1..4 = Bild */
static uint8_t wahl_geladen;       /* aus dem Speicher, gilt erst ab bild_geladen() */
static volatile uint8_t offen;

static bool platz_ok(uint32_t platz) { return platz >= 1 && platz <= BILD_PLAETZE; }

static bool ist_gesetzt(const uint8_t *maske, uint32_t taste) {
    return maske[taste / 8] & (1u << (taste % 8));
}

/* Kein Bit für eine Taste, die es nicht gibt. */
static bool maske_ok(const uint8_t *maske) {
    for (uint32_t t = BILD_TASTEN; t < BILD_MASKE * 8u; t++) {
        if (ist_gesetzt(maske, t)) {
            return false;
        }
    }
    return true;
}

static void setze_wahl(uint8_t neu) {
    if (wahl != neu) {
        wahl = neu;
        offen |= BILD_OFFEN_WAHL;
    }
}

const struct bild *bild_lesen(uint32_t platz) {
    return platz_ok(platz) && bilder[platz - 1].version != 0 ? &bilder[platz - 1] : NULL;
}

int bild_schreiben(uint32_t platz, const uint8_t *rest, size_t rest_n, const uint8_t *gesetzt,
                   size_t gesetzt_n, const uint8_t *farbe, size_t farbe_n) {
    struct bild *b;
    bool anders;

    if (!platz_ok(platz) || rest_n != 3 || gesetzt_n != BILD_MASKE || farbe_n != BILD_FARBEN ||
        !maske_ok(gesetzt)) {
        return -EINVAL;
    }
    b = &bilder[platz - 1];
    anders = b->version == 0 || memcmp(b->rest, rest, 3) != 0 ||
             memcmp(b->gesetzt, gesetzt, BILD_MASKE) != 0;
    memcpy(b->rest, rest, 3);
    memcpy(b->gesetzt, gesetzt, BILD_MASKE);
    for (uint32_t t = 0; t < BILD_TASTEN; t++) {
        for (int k = 0; k < 3; k++) {
            /* Farben nicht gesetzter Tasten sind bedeutungslos: immer 0 ablegen */
            uint8_t neu = ist_gesetzt(gesetzt, t) ? farbe[t * 3 + k] : 0;

            anders = anders || b->farbe[t][k] != neu;
            b->farbe[t][k] = neu;
        }
    }
    b->tasten = BILD_TASTEN;
    b->version = BILD_VERSION;
    if (anders) { /* dasselbe Bild noch einmal schont den Speicher */
        offen |= 1u << (platz - 1);
    }
    return 0;
}

int bild_loeschen(uint32_t platz) {
    if (!platz_ok(platz)) {
        return -EINVAL;
    }
    if (bild_lesen(platz) == NULL) {
        return -ENOENT;
    }
    if (wahl == platz) {
        setze_wahl(0);
    }
    memset(&bilder[platz - 1], 0, sizeof(struct bild));
    offen |= 1u << (platz - 1);
    return 0;
}

int bild_waehlen(uint32_t platz) {
    if (platz > BILD_PLAETZE) {
        return -EINVAL;
    }
    if (platz != 0 && bild_lesen(platz) == NULL) {
        return -ENOENT;
    }
    setze_wahl((uint8_t)platz);
    return 0;
}

uint8_t bild_wahl(void) { return wahl; }

uint8_t bild_belegt(void) {
    uint8_t m = 0;

    for (uint32_t i = 0; i < BILD_PLAETZE; i++) {
        m |= (bilder[i].version != 0) << i;
    }
    return m;
}

uint8_t bild_offen(void) { return offen; }
void bild_gespeichert(uint8_t bits) { offen &= (uint8_t)~bits; }

struct bild *bild_ladeziel(uint32_t platz) { return platz_ok(platz) ? &bilder[platz - 1] : NULL; }

bool bild_ladeziel_pruefen(uint32_t platz) {
    struct bild *b = bild_ladeziel(platz);

    if (b == NULL) {
        return false;
    }
    if (b->version != BILD_VERSION || b->tasten != BILD_TASTEN || !maske_ok(b->gesetzt)) {
        memset(b, 0, sizeof(*b));
        return false;
    }
    return true;
}

void bild_wahl_laden(uint8_t w) { wahl_geladen = w; }

void bild_geladen(void) {
    uint8_t w = wahl_geladen;

    wahl_geladen = 0;
    if (w == 0) {
        return;
    }
    if (bild_lesen(w) != NULL) {
        wahl = w; /* so gespeichert, also nichts offen */
    } else {
        /* Platz inzwischen leer: Effekt. Die alte Wahl auch im Speicher
         * löschen, sonst spränge ein späteres Bild nach dem Neustart an. */
        offen |= BILD_OFFEN_WAHL;
    }
}

bool hirte_bild_malen(struct rrgb *px, uint16_t n, uint8_t val) {
    const struct bild *b = bild_lesen(wahl);

    if (b == NULL) {
        return false;
    }
    for (uint16_t i = 0; i < n; i++) {
        px[i] = (struct rrgb){0, 0, 0};
    }
    for (uint32_t t = 0; t < BILD_TASTEN; t++) {
        const uint8_t *c = ist_gesetzt(b->gesetzt, t) ? b->farbe[t] : b->rest;
        int led = rrgb_led_for_position(t);

        if (led >= 0 && led < (int)n) {
            px[led] = (struct rrgb){scale8(c[0], val), scale8(c[1], val), scale8(c[2], val)};
        }
    }
    return true;
}
