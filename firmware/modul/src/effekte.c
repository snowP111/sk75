/*
 * SPDX-License-Identifier: Apache-2.0
 *
 * Vier Effekte nach der echten Lage der Tasten (rgb_frame.xy: x 8..255,
 * y 8..91, sechs Reihen im Abstand von etwa 17). Sie laufen über f->phase, also
 * nach Tempo und unabhängig von der Bildrate, und bleiben höchstens bei f->val.
 *
 * Nur einer läuft zur gleichen Zeit, deshalb teilen sie sich den Speicher.
 */
#include <stdbool.h>
#include <string.h>
#include <hirte/licht.h>
#include "rainy_rgb/color.h"
#include "rainy_rgb/effects.h"

#define LEUCHTEN_MAX 83 /* RRGB_N der Vorlage */
#define KEINE        0xFF

#define TROPFEN 9

#define SCHLANGE_LAENGE  14
#define SCHLANGE_SCHRITT 5  /* Phase je Taste: bei Tempo 32 etwa 5 Tasten je Sekunde */
#define NACHBAR_MAX      27 /* so weit liegen benachbarte Tasten höchstens auseinander */

static union {
    struct {
        int16_t y[TROPFEN];
        uint8_t x[TROPFEN], tempo[TROPFEN];
        uint8_t glut[LEUCHTEN_MAX];
    } matrix;
    struct {
        uint8_t koerper[SCHLANGE_LAENGE]; /* Leuchten, Kopf zuerst */
        uint8_t ziel, geduld, rest;
    } snake;
} z;

static rrgb_render_fn aktiv; /* wem z gehört */
static uint32_t letztes_bild, letzte_phase, zufall_z;

static uint8_t zufall(void) { /* xorshift32 */
    zufall_z ^= zufall_z << 13;
    zufall_z ^= zufall_z >> 17;
    zufall_z ^= zufall_z << 5;
    return (uint8_t)(zufall_z >> 11);
}

/* true: Effekt beginnt neu (gewechselt oder Pause), z ist leer. *schritt ist die
 * Phase seit dem letzten Bild. */
static bool beginnt(struct rgb_frame *f, rrgb_render_fn ich, uint8_t *schritt) {
    bool neu = aktiv != ich || f->tick != letztes_bild + 1;
    uint32_t d = (f->phase - letzte_phase) & 0xFFFFFFu; /* phase hat 24 Bit */

    *schritt = neu ? 0 : (d > 16 ? 16 : (uint8_t)d);
    letztes_bild = f->tick;
    letzte_phase = f->phase;
    if (neu) {
        aktiv = ich;
        zufall_z = 0x9E3779B9u ^ f->tick;
        if (zufall_z == 0) {
            zufall_z = 1;
        }
        memset(&z, 0, sizeof(z));
    }
    return neu;
}

/* Leuchten, die es wirklich gibt: Die Vorlage rechnet mit 83, bei der SK75 ISO
 * liegt die letzte als Platzhalter auf der vorletzten. */
static uint16_t leuchten(const struct rgb_frame *f) {
    uint16_t n = f->n > LEUCHTEN_MAX ? LEUCHTEN_MAX : f->n;

    while (n > 1 && f->xy[n - 1].x == f->xy[n - 2].x && f->xy[n - 1].y == f->xy[n - 2].y) {
        n--;
    }
    return n;
}

static bool ohne_lage(struct rgb_frame *f) {
    if (f->xy != NULL && f->n > 0) {
        return false;
    }
    for (uint16_t i = 0; i < f->n; i++) {
        f->px[i] = (struct rrgb){0, 0, 0};
    }
    return true;
}

/* ---- Weiches Rauschen (für Feuer und Sand) ---- */

static uint8_t gitter(uint32_t x, uint32_t y) {
    uint32_t h = x * 0x27d4eb2du ^ y * 0x165667b1u;

    h ^= h >> 15;
    h *= 0x85ebca6bu;
    return (uint8_t)(h >> 24);
}

/* 0..256, weich an beiden Enden (3t² - 2t³) */
static uint32_t weich(uint32_t t) { return (t * t * (768 - 2 * t)) >> 16; }

/* Koordinaten mit 8 Nachkommabits, Ergebnis 0..255 */
static uint8_t rauschen(uint32_t x, uint32_t y) {
    uint32_t gx = x >> 8, gy = y >> 8, fx = weich(x & 255), fy = weich(y & 255);
    uint32_t oben = gitter(gx, gy) * (256 - fx) + gitter(gx + 1, gy) * fx;
    uint32_t unten = gitter(gx, gy + 1) * (256 - fx) + gitter(gx + 1, gy + 1) * fx;

    return (uint8_t)((oben * (256 - fy) + unten * fy) >> 16);
}

static uint8_t begrenzt(int v) { return (uint8_t)(v < 0 ? 0 : v > 255 ? 255 : v); }

/* ---- Matrix: grüne Tropfen fallen und ziehen eine Spur ---- */

static void tropfen_neu(const struct rgb_frame *f, int d, bool verteilt) {
    /* über einer echten Leuchte, sonst fielen Tropfen zwischen die Tasten */
    z.matrix.x[d] = f->xy[zufall() * leuchten(f) >> 8].x;
    z.matrix.y[d] = (int16_t)(verteilt ? 91 - zufall() * 3 / 4 : -(zufall() / 4));
    z.matrix.tempo[d] = (uint8_t)(2 + zufall() % 3);
}

void hirte_fx_matrix(struct rgb_frame *f) {
    uint8_t schritt;

    if (ohne_lage(f)) {
        return;
    }
    if (beginnt(f, hirte_fx_matrix, &schritt)) {
        for (int d = 0; d < TROPFEN; d++) {
            tropfen_neu(f, d, true);
        }
    }
    for (int d = 0; d < TROPFEN; d++) {
        z.matrix.y[d] = (int16_t)(z.matrix.y[d] + z.matrix.tempo[d] * schritt);
        if (z.matrix.y[d] > 110) {
            tropfen_neu(f, d, false);
        }
    }
    for (uint16_t i = 0; i < f->n; i++) {
        bool kopf = false;

        if (i >= LEUCHTEN_MAX) {
            f->px[i] = (struct rrgb){0, 0, 0};
            continue;
        }
        for (int d = 0; d < TROPFEN; d++) {
            int dx = f->xy[i].x - z.matrix.x[d], dy = f->xy[i].y - z.matrix.y[d];

            kopf = kopf || (dx > -9 && dx < 9 && dy > -9 && dy < 9);
        }
        if (kopf) {
            z.matrix.glut[i] = 255;
            f->px[i] = (struct rrgb){scale8(150, f->val), f->val, scale8(150, f->val)};
        } else {
            int weg = schritt * 6;

            z.matrix.glut[i] = z.matrix.glut[i] > weg ? (uint8_t)(z.matrix.glut[i] - weg) : 0;
            /* quadratisch: die Spur wird schnell dunkel und läuft lang aus */
            uint8_t g = scale8(z.matrix.glut[i], z.matrix.glut[i]);

            f->px[i] = (struct rrgb){0, scale8(g, f->val), scale8(g / 6, f->val)};
        }
    }
}

/* ---- Fire: Flammen von unten ---- */

void hirte_fx_fire(struct rgb_frame *f) {
    if (ohne_lage(f)) {
        return;
    }
    for (uint16_t i = 0; i < f->n; i++) {
        uint32_t x = f->xy[i].x, y = f->xy[i].y;
        /* Zwei Lagen Rauschen steigen verschieden schnell auf: große Flammen,
         * darin kleines Züngeln. */
        uint8_t gross = rauschen(x * 7, y * 5 + f->phase * 9);
        uint8_t klein = rauschen(x * 15 + 9000, y * 9 + f->phase * 19);
        int hoehe = 91 - (int)(y > 91 ? 91 : y); /* 0 unten .. 83 oben */
        uint8_t hitze = begrenzt((gross * 3 + klein * 2) / 5 + 110 - hoehe * 11 / 4);

        /* schwarz, dunkelrot, orange, gelb */
        uint8_t r = begrenzt(hitze * 2), g = begrenzt((hitze - 90) * 5 / 4);
        uint8_t b = begrenzt((hitze - 215) * 2);

        f->px[i] = (struct rrgb){scale8(r, f->val), scale8(g, f->val), scale8(b, f->val)};
    }
}

/* ---- Snake: eine Spur wandert von Taste zu Nachbartaste ---- */

static uint8_t abstand(const struct rgb_frame *f, uint8_t a, uint8_t b) {
    return hypot8(f->xy[a].x - f->xy[b].x, f->xy[a].y - f->xy[b].y);
}

static bool im_koerper(uint8_t i) {
    for (int k = 0; k < SCHLANGE_LAENGE; k++) {
        if (z.snake.koerper[k] == i) {
            return true;
        }
    }
    return false;
}

/* Nächste Taste: der freie Nachbar, der dem Ziel am nächsten liegt. Steckt die
 * Schlange fest, darf sie über sich selbst. */
static uint8_t naechste(const struct rgb_frame *f) {
    uint8_t kopf = z.snake.koerper[0], gut = KEINE, notfalls = kopf;
    uint8_t gut_d = 255, notfalls_d = 255;

    for (uint8_t i = 0; i < leuchten(f); i++) {
        uint8_t d = abstand(f, kopf, i), zum_ziel;

        if (d == 0 || d > NACHBAR_MAX) {
            continue;
        }
        zum_ziel = abstand(f, i, z.snake.ziel);
        if (!im_koerper(i) && (gut == KEINE || zum_ziel < gut_d)) {
            gut = i;
            gut_d = zum_ziel;
        }
        if (zum_ziel <= notfalls_d) {
            notfalls = i;
            notfalls_d = zum_ziel;
        }
    }
    return gut != KEINE ? gut : notfalls;
}

static void ziel_neu(const struct rgb_frame *f) {
    z.snake.ziel = (uint8_t)(zufall() * leuchten(f) >> 8);
    z.snake.geduld = 30;
}

void hirte_fx_snake(struct rgb_frame *f) {
    uint8_t schritt;

    if (ohne_lage(f)) {
        return;
    }
    if (beginnt(f, hirte_fx_snake, &schritt)) {
        memset(z.snake.koerper, KEINE, sizeof(z.snake.koerper));
        z.snake.koerper[0] = (uint8_t)(zufall() * leuchten(f) >> 8);
        ziel_neu(f);
    }
    z.snake.rest += schritt;
    while (z.snake.rest >= SCHLANGE_SCHRITT) {
        uint8_t neu;

        z.snake.rest -= SCHLANGE_SCHRITT;
        if (z.snake.geduld-- == 0 || abstand(f, z.snake.koerper[0], z.snake.ziel) == 0) {
            ziel_neu(f);
        }
        neu = naechste(f);
        memmove(&z.snake.koerper[1], &z.snake.koerper[0], SCHLANGE_LAENGE - 1);
        z.snake.koerper[0] = neu;
    }
    for (uint16_t i = 0; i < f->n; i++) {
        f->px[i] = (struct rrgb){0, 0, 0};
    }
    for (int k = SCHLANGE_LAENGE - 1; k >= 0; k--) { /* Kopf zuletzt, er liegt oben */
        uint8_t i = z.snake.koerper[k];

        if (i < f->n) {
            /* zwischen zwei Schritten weiter abblenden, damit es nicht ruckelt */
            int alter = k * SCHLANGE_SCHRITT + z.snake.rest;
            uint8_t h = (uint8_t)(255 - alter * 255 / (SCHLANGE_LAENGE * SCHLANGE_SCHRITT));

            f->px[i] = hsv2rgb(f->hue, k == 0 ? scale8(f->sat, 150) : f->sat,
                               scale8(k == 0 ? 255 : scale8(h, h), f->val));
        }
    }
}

/* ---- Quicksand: Sand rieselt in Bahnen nach unten ---- */

void hirte_fx_quicksand(struct rgb_frame *f) {
    if (ohne_lage(f)) {
        return;
    }
    for (uint16_t i = 0; i < f->n; i++) {
        uint32_t x = f->xy[i].x, y = f->xy[i].y;
        /* nach unten: y minus Zeit. Der Vorsprung hält den Wert positiv, 2^30 ist
         * mehr als die 24 Bit der Phase mal 9. */
        uint32_t fall = (1u << 30) - f->phase * 6, koerner = (1u << 30) - f->phase * 9;
        /* breite Dünen, die langsam seitlich ziehen, darin schmale Bahnen */
        uint8_t duene = rauschen(x * 3 + f->phase, y * 4 + fall);
        uint8_t bahn = rauschen(x * 16, y * 6 + koerner);
        uint8_t h = begrenzt((duene * 3 + bahn * 4) / 7 * 2 - 70);
        /* tiefe Stellen rötlich braun, Kämme hell sandgelb */
        uint8_t farbton = (uint8_t)(20 + scale8(12, h)), satt = (uint8_t)(235 - scale8(75, h));

        f->px[i] = hsv2rgb(farbton, satt, scale8((uint8_t)(40 + scale8(215, h)), f->val));
    }
}
