/*
 * SPDX-License-Identifier: Apache-2.0
 *
 * Entscheidung „Licht aus bei ruhendem USB“, siehe usb_ruhe.h.
 */
#include "usb_ruhe.h"

bool usb_ruhe_dunkel(struct usb_ruhe *z, uint32_t jetzt_ms, uint32_t letzte_ms, bool pc_wach,
                     bool kabellos, bool an, uint16_t warte_s) {
    uint32_t warte_ms = warte_s * 1000u;

    if (pc_wach) {
        z->gesehen = true;
    }
    if (pc_wach || kabellos || !z->gesehen) {
        z->weg = false;
        return false;
    }
    if (!z->weg) {
        z->weg = true;
        z->seit = jetzt_ms;
    }
    /* Differenzen ohne Vorzeichen: stimmen auch über den Überlauf der Uhr */
    return an && jetzt_ms - z->seit >= warte_ms && jetzt_ms - letzte_ms >= warte_ms;
}
