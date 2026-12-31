/* SPDX-License-Identifier: Apache-2.0
 * Übersetzt mit den unveränderten Quelldateien von v0.5.1 (ohne Modul und Patches):
 * startet mit dem Speicher, den hirte-2 hinterlassen hat. */
#include <string.h>
#include "tastatur.h"

int main(int argc, char **argv) {
    struct cfg_value l;
    (void)argc;
    einschalten(argv[1]);
    CHECK(rrgb_param_get(RRGB_P_EFFECT) == 0); /* quicksand (15) gibt es nicht: einfarbig */
    CHECK(rrgb_param_get(RRGB_P_VAL) == 100 && cfg_u(CFG_RGB_IDLE_S) == 77); /* Bekanntes bleibt */
    CHECK(cfg_u(CFG_RGB_BOOT_EFFECT) == 0);    /* „last“ */
    cfg_get(CFG_RGB_CYCLE, &l);
    CHECK(l.len == 0);                         /* matrix und snake übergangen */
    CHECK(cfg_find("rgb.usb_off", 11) < 0);
    warte(500);
    CHECK(streifen[5].r == 100 && streifen[5].g == 0);
    for (int i = 0; i < 12; i++) { rrgb_next_effect(); warte(500); } /* Fn + Enter geht trotzdem */
    CHECK(rrgb_param_get(RRGB_P_EFFECT) == 0);
    rrgb_val_step(1);
    warte(3000);
    CHECK(im_speicher("hirte/bild1") && im_speicher("hirte/wahl")); /* bleibt liegen, stört nicht */
    ausschalten(argv[1]);
    FERTIG();
}
