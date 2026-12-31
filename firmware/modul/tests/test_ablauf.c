/* SPDX-License-Identifier: Apache-2.0
 * Der echte Licht-Code im Zusammenspiel: Bild, Effekt, Live-Licht, Schlaf des PCs,
 * Speichern und Neustart. Jeder Neustart ist ein eigener Programmlauf:
 *   test_ablauf TEIL SPEICHERDATEI   (Reihenfolge: tests.sh) */
#include <errno.h>
#include <string.h>
#include "tastatur.h"
#include "bild.h"
#include <zephyr/settings/settings.h>
#include "bild_speicher.h"
#include "rainy_rgb/overlay.h"

static uint8_t maske[BILD_MASKE], farbe[BILD_FARBEN];

static void schreib(uint32_t platz, uint8_t r, uint8_t g, uint8_t b) { /* einfarbig, Taste 0 weiß */
    uint8_t rest[3] = {r, g, b};
    maske[0] = 1;
    memset(farbe, 255, 3);
    bild_sperren();
    CHECK(bild_schreiben(platz, rest, 3, maske, BILD_MASKE, farbe, BILD_FARBEN) == 0);
    bild_freigeben();
}
static bool zeigt(uint8_t r, uint8_t g, uint8_t b) { return streifen[5].r == r && streifen[5].g == g && streifen[5].b == b; }
static void pc(bool wach) { usb_eingerichtet = true; benutzt = ZMK_TRANSPORT_USB; usb = wach ? USB_DC_CONFIGURED : USB_DC_SUSPEND; }

static void teil_licht(void) {
    pc(true);
    warte(100);
    CHECK(zeigt(200, 0, 0)); /* frische Tastatur: einfarbig rot, Helligkeit 200 */

    /* leere Plätze: nichts passiert */
    rrgb_picture_key(3);
    warte(100);
    CHECK(bild_wahl() == 0 && zeigt(200, 0, 0));

    CHECK(setze_zahl(CFG_RGB_VAL, 255));
    schreib(1, 0, 255, 0);
    schreib(2, 0, 0, 255);
    warte(100);
    CHECK(zeigt(255, 0, 0)); /* Schreiben allein wählt nicht */

    /* Fn + 1, Fn + 2, noch einmal Fn + 2 */
    rrgb_picture_key(1); warte(40); CHECK(zeigt(0, 255, 0) && streifen[0].r == 255);
    rrgb_picture_key(2); warte(40); CHECK(zeigt(0, 0, 255));
    rrgb_picture_key(4); warte(40); CHECK(zeigt(0, 0, 255)); /* leer */
    rrgb_picture_key(2); warte(40); CHECK(zeigt(255, 0, 0));

    /* Fn + Enter, Farbe, Tempo: erst nur zurück zum Effekt */
    rrgb_picture_key(1); rrgb_next_effect(); warte(40);
    CHECK(zeigt(255, 0, 0) && rrgb_param_get(RRGB_P_EFFECT) == 0);
    rrgb_picture_key(1); rrgb_hue_step(1); CHECK(bild_wahl() == 0 && rrgb_param_get(RRGB_P_HUE) == 0);
    rrgb_picture_key(1); rrgb_speed_step(1); CHECK(bild_wahl() == 0 && rrgb_param_get(RRGB_P_SPEED) == 32);

    /* Gruppe 67: Effekt, Farbe, Tempo zeigen den Effekt, Helligkeit und An/Aus nicht */
    rrgb_picture_key(1);
    CHECK(setze_zahl(CFG_RGB_VAL, 127) && bild_wahl() == 1);
    warte(40); CHECK(zeigt(0, 127, 0));
    CHECK(setze_zahl(CFG_RGB_ON, 0) && bild_wahl() == 1);
    warte(40); CHECK(dunkel());
    warte(3000); CHECK(!strom);
    rrgb_picture_key(1); /* Licht war aus: Bild zeigen statt abwählen */
    warte(40); CHECK(zeigt(0, 127, 0) && strom && cfg_u(CFG_RGB_ON) == 1);
    rrgb_toggle(); warte(40); CHECK(dunkel());
    rrgb_toggle(); warte(40); CHECK(zeigt(0, 127, 0));
    CHECK(setze_text(CFG_RGB_EFFECT, "solid") && bild_wahl() == 0);
    CHECK(setze_zahl(CFG_RGB_VAL, 255));

    /* Ruhezeit und Akku-Grenze gelten auch für das Bild */
    rrgb_picture_key(1);
    CHECK(setze_zahl(CFG_RGB_IDLE_S, 5));
    warte(4900); CHECK(zeigt(0, 255, 0));
    warte(200); CHECK(dunkel());
    taste(20); warte(40); CHECK(zeigt(0, 255, 0));
    CHECK(setze_text(CFG_RGB_IDLE_MODE, "dim"));
    warte(5100); CHECK(zeigt(0, 63, 0));
    CHECK(setze_zahl(CFG_RGB_IDLE_S, 0) && setze_zahl(CFG_RGB_VAL_BATTERY, 64));
    warte(40); CHECK(zeigt(0, 64, 0));
    rrgb_set_usb_host(true); warte(40); CHECK(zeigt(0, 255, 0));

    /* Live-Licht (Gruppe 65) hat Vorrang vor Bild und Effekt, danach kommt es zurück */
    rrgb_host_fill(9, 8, 7); warte(40); CHECK(zeigt(9, 8, 7));
    rrgb_host_clear(); warte(40); CHECK(zeigt(0, 255, 0) && bild_wahl() == 1);
    rrgb_host_fill(9, 8, 7);
    rrgb_picture_key(2); warte(40); /* erster Druck beendet nur das Live-Licht */
    CHECK(zeigt(0, 255, 0));
    rrgb_host_fill(9, 8, 7);
    warte(29000); CHECK(zeigt(9, 8, 7));
    warte(1100); CHECK(zeigt(0, 255, 0)); /* 30 s Stille: Hirte ist weg */
    rrgb_picture_key(1);
    rrgb_host_fill(9, 8, 7); warte(40); rrgb_host_clear(); warte(40);
    CHECK(zeigt(255, 0, 0)); /* ohne Bild kommt der Effekt zurück */
}

static void teil_schlaf(void) {
    static const char *const art[] = {"Effekt", "Bild", "Live-Licht", "Feststelltaste"};
    schreib(1, 0, 255, 0);
    for (int a = 0; a < 4; a++) {
        int vorher = pruef_rot;
        pc(true);
        taste(3);
        if (a == 1) { rrgb_picture_key(1); }
        if (a == 3) { CHECK(setze_zahl(CFG_RGB_ON, 0)); rrgb_overlay_set_caps(true); }
#define LIVE() do { if (a == 2) { rrgb_host_fill(9, 8, 7); } } while (0)
        LIVE();
        warte(15000); LIVE(); CHECK(!dunkel());        /* wacher PC: bleibt an */
        pc(false);                                     /* PC schläft ein */
        warte(9900); LIVE(); CHECK(!dunkel());
        warte(200); CHECK(dunkel());
        warte(2500); CHECK(!strom);
        LIVE(); warte(100); CHECK(dunkel());           /* auch neues Live-Licht bleibt aus */
        pc(true); LIVE(); warte(60); CHECK(!dunkel() && strom); /* PC wacht auf */
        usb = USB_DC_SUSPEND; warte(11000); CHECK(dunkel());
        usb = USB_DC_RESUME; LIVE(); warte(60); CHECK(!dunkel()); /* Aufwachen ohne neue Anmeldung */
        /* Kabel gezogen: sieht genauso aus. Taste holt das Licht für 10 s zurück,
         * die Neuanmeldung bleibt ohne Antwort. */
        pc(false); warte(11000); CHECK(dunkel());
        taste(10); usb = USB_DC_CONNECTED; usb_eingerichtet = false; benutzt = ZMK_TRANSPORT_NONE; LIVE();
        warte(9900); LIVE(); CHECK(!dunkel());
        warte(200); CHECK(dunkel());
        warte(60000); CHECK(dunkel());
        /* Bluetooth gewählt, verbindet noch; dann verbunden; dann Funkstick */
        bevorzugt = ZMK_TRANSPORT_BLE; LIVE(); warte(20000); CHECK(!dunkel());
        benutzt = ZMK_TRANSPORT_BLE; LIVE(); warte(20000); CHECK(!dunkel());
        bevorzugt = ZMK_TRANSPORT_USB; LIVE(); warte(20000); CHECK(!dunkel()); /* Ersatz für USB */
        benutzt = ZMK_TRANSPORT_NONE; funkstick = true; LIVE(); warte(20000); CHECK(!dunkel());
        funkstick = false; warte(11000); CHECK(dunkel());
        /* Einstellungen: aus, und andere Wartezeit */
        CHECK(setze_zahl(CFG_RGB_USB_OFF, 0)); LIVE(); warte(20000); CHECK(!dunkel());
        CHECK(setze_zahl(CFG_RGB_USB_OFF, 1) && setze_zahl(CFG_RGB_USB_OFF_S, 30));
        LIVE(); warte(29000); LIVE(); CHECK(!dunkel()); warte(1200); CHECK(dunkel());
        CHECK(!setze_zahl(CFG_RGB_USB_OFF_S, 1) && !setze_zahl(CFG_RGB_USB_OFF_S, 601) && !setze_zahl(CFG_RGB_USB_OFF, 2));
        CHECK(setze_zahl(CFG_RGB_USB_OFF_S, 10));
        pc(true); rrgb_host_clear();
        CHECK(setze_zahl(CFG_RGB_ON, 1)); rrgb_overlay_set_caps(false);
        if (a == 1) { rrgb_picture_key(1); }
        warte(60);
        if (pruef_rot != vorher) { printf("  bei: %s\n", art[a]); }
    }
}

/* Speichern: gebündelt, nur Geändertes, „wartet“ stimmt. */
static void teil_speichern(void) {
    warte(100);
    int vor = geschrieben;
    CHECK(bild_offen() == 0 && vor == 0);
    for (int i = 0; i < 50; i++) { schreib(1, (uint8_t)i, 255, 0); warte(200); }
    schreib(3, 1, 2, 3);
    CHECK(bild_offen() == 5);
    warte(4900); CHECK(bild_offen() == 5 && geschrieben == 0);
    warte(200); CHECK(bild_offen() == 0 && geschrieben == 2 && im_speicher("hirte/bild1") && im_speicher("hirte/bild3"));
    schreib(1, 49, 255, 0); warte(6000); CHECK(geschrieben == 2); /* dasselbe Bild */
    rrgb_picture_key(3); CHECK(bild_offen() == BILD_OFFEN_WAHL);
    warte(5100); CHECK(bild_offen() == 0 && geschrieben == 3 && im_speicher("hirte/wahl"));
}

int main(int argc, char **argv) {
    const char *teil = argv[1], *datei = argv[2];
    (void)argc;
    einschalten(strstr(teil, "neu") ? NULL : datei);
    if (!strcmp(teil, "licht-neu")) { teil_licht(); }
    if (!strcmp(teil, "schlaf-neu")) { teil_schlaf(); }
    if (!strcmp(teil, "speichern-neu")) { teil_speichern(); ausschalten(datei); }
    if (!strcmp(teil, "bild-kommt-wieder")) { /* vom ersten Lichtbild an, kein Effekt dazwischen */
        pc(true); warte(1);
        CHECK(bild_wahl() == 3 && bild_offen() == 0 && streifen[5].b == scale8(3, 200) && streifen[0].r == 200);
        bild_sperren(); CHECK(bild_loeschen(3) == 0); bild_freigeben();
        warte(40); CHECK(zeigt(200, 0, 0));
        warte(5100); CHECK(!im_speicher("hirte/bild3") && !im_speicher("hirte/wahl") && bild_offen() == 0);
        rrgb_picture_key(1); warte(5100);
        ausschalten(datei);
        /* für den nächsten Start: Platz weg, Wahl noch da (Strom fiel dazwischen aus) */
    }
    if (!strcmp(teil, "platz-geloescht")) {
        CHECK(bild_wahl() == 1);
        settings_delete("hirte/bild1");
        ausschalten(datei);
    }
    if (!strcmp(teil, "wahl-ohne-bild")) {
        pc(true); warte(1);
        CHECK(bild_wahl() == 0 && zeigt(200, 0, 0) && im_speicher("hirte/wahl"));
        warte(5100); CHECK(!im_speicher("hirte/wahl")); /* spätere Bilder springen nicht von selbst an */
        lege("hirte/bild1", "zu kurz", 7); lege("hirte/bild2", (uint8_t[263]){1, 82}, 263);
        lege("hirte/bild3", (uint8_t[262]){9, 82}, 262); lege("hirte/bild9", "x", 1);
        uint8_t falsch[262] = {1, 82}; falsch[5 + 10] = 0x80; /* Taste 87 */
        lege("hirte/bild4", falsch, 262); lege("hirte/wahl", (uint8_t[]){200}, 1); lege("hirte/xyz", "x", 1);
        lege("hirte", "x", 1);
        ausschalten(datei);
    }
    if (!strcmp(teil, "kaputter-speicher")) {
        pc(true); warte(40);
        CHECK(bild_belegt() == 0 && bild_wahl() == 0 && zeigt(200, 0, 0));
        /* Speichern scheitert: „wartet“ bleibt, Fehler wird gemeldet, später klappt es */
        schreibfehler = -ENOSPC; schreib(2, 1, 1, 1);
        warte(6000); CHECK(bild_offen() & 2); CHECK(bild_speicherfehler() == -ENOSPC);
        schreibfehler = 0; warte(10000); CHECK(bild_offen() == 0 && bild_speicherfehler() == 0);
        schreibfehler = -ENOSPC; schreib(2, 1, 1, 2); warte(120000); CHECK(bild_offen() == 2);
        schreibfehler = 0; warte(60000); CHECK(bild_offen() == 2); /* nach 3 Versuchen Ruhe ... */
        schreib(2, 1, 1, 3); warte(5100); CHECK(bild_offen() == 0); /* ... bis zur nächsten Änderung */
    }
    if (!strcmp(teil, "vor-rueckweg-neu")) { /* alles, was v0.5.1 nicht kennt */
        struct cfg_value l = {.len = 2, .idx = {12, 14}};
        warte(10);
        schreib(1, 5, 6, 7); schreib(4, 0, 0, 0);
        CHECK(setze_text(CFG_RGB_EFFECT, "quicksand") && setze_text(CFG_RGB_BOOT_EFFECT, "quicksand"));
        CHECK(setze_zahl(CFG_RGB_VAL, 100) && setze_zahl(CFG_RGB_USB_OFF, 0) && setze_zahl(CFG_RGB_USB_OFF_S, 60));
        CHECK(setze_zahl(CFG_RGB_IDLE_S, 77));
        CHECK(cfg_set(CFG_RGB_CYCLE, &l, NULL) == 0); /* matrix, snake */
        rrgb_picture_key(4);
        warte(8000);
        CHECK(im_speicher("rainy_cfg/rgb.usb_off_s") && im_speicher("hirte/wahl") && im_speicher("rainy_rgb/state"));
        ausschalten(datei);
    }
    if (!strcmp(teil, "nach-rueckweg")) { /* wieder hirte-2: Bilder sind noch da */
        warte(1);
        CHECK(bild_wahl() == 4 && bild_belegt() == 9 && cfg_u(CFG_RGB_USB_OFF_S) == 60 && cfg_u(CFG_RGB_VAL) == 116);
    }
    FERTIG();
}
