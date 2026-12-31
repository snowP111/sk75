/*
 * SPDX-License-Identifier: Apache-2.0
 *
 * Liest den Zustand von USB und Ausgabe, ändert daran nichts: Das Wecken des PCs
 * per Taste bleibt allein Sache von ZMK (usb_hid.c, zmk-src-Patch 0004).
 * Läuft im Licht-Thread, einmal je Bild. Die Abfragen sind einzelne Speicher-
 * zugriffe, wie sie auch sleep_adapter.c der Vorlage im Sekundentakt macht.
 */
#include <zephyr/kernel.h>
#include <zmk/endpoints.h>
#include <zmk/usb.h>
#include <hirte/licht.h>
#ifdef CONFIG_RAINY75_RF_24G
#include "rf_24g/zmk_24g.h"
#endif
#include "usb_ruhe.h"

static volatile bool an = true;
static volatile uint16_t warte_s = USB_RUHE_STANDARD;

void hirte_usb_ruhe_setzen(bool neu_an, uint16_t neu_s) {
    an = neu_an;
    warte_s = neu_s;
}

static bool kabellos(void) {
#ifdef CONFIG_RAINY75_RF_24G
    if (rf24g_is_enabled()) {
        return true;
    }
#endif
    /* Bluetooth gewählt (auch wenn es noch verbindet) oder als Ersatz benutzt */
    return zmk_endpoint_get_preferred_transport() == ZMK_TRANSPORT_BLE ||
           zmk_endpoint_get_selected().transport == ZMK_TRANSPORT_BLE;
}

bool hirte_usb_ruhe(uint32_t jetzt_ms, uint32_t letzte_ms) {
    static struct usb_ruhe zustand;
    bool wach = zmk_usb_is_hid_ready() && zmk_usb_get_status() != USB_DC_SUSPEND;

    return usb_ruhe_dunkel(&zustand, jetzt_ms, letzte_ms, wach, kabellos(), an, warte_s);
}
