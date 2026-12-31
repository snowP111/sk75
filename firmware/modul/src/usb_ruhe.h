/*
 * SPDX-License-Identifier: Apache-2.0
 *
 * Licht aus, wenn der PC schläft oder aus ist. Reine Entscheidung ohne Zephyr
 * (tests/test_usb_ruhe.c); die Zustände holt usb_ruhe_zmk.c.
 */
#ifndef HIRTE_USB_RUHE_H
#define HIRTE_USB_RUHE_H
#include <stdbool.h>
#include <stdint.h>

#define USB_RUHE_STANDARD 10 /* Sekunden; Grenzen 2 bis 600 stehen in config/cfg_table.c */

struct usb_ruhe {
    bool gesehen;  /* seit dem Einschalten war schon ein PC da */
    bool weg;      /* PC ruht und die Ausgabe steht auf Kabel */
    uint32_t seit; /* Beginn von weg */
};

/* pc_wach: Ein PC hat die Tastatur eingerichtet und der Bus ruht nicht.
 * kabellos: Ausgabe über Bluetooth oder Funkstick.
 * Dunkel, wenn der PC seit warte_s weg ist und seit warte_s keine Taste kam.
 *
 * Gezogenes Kabel und schlafender PC sehen gleich aus (kein VBUS-Pin). Nach
 * einem Tastendruck meldet sich die Tastatur neu an; antwortet niemand, ist der
 * Bus nicht mehr „ruhend“, sondern unverbunden. Auch das zählt als weg. */
bool usb_ruhe_dunkel(struct usb_ruhe *z, uint32_t jetzt_ms, uint32_t letzte_ms, bool pc_wach,
                     bool kabellos, bool an, uint16_t warte_s);
#endif
