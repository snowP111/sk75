/* SPDX-License-Identifier: Apache-2.0
 * Nachgebaute Tastatur: der echte Code (engine.c, state.c, config/, das Modul)
 * läuft mit nachgebauter Uhr, USB-Verbindung und einem Speicher in einer Datei. */
#ifndef TASTATUR_H
#define TASTATUR_H
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <zmk/endpoints.h>
#include <zmk/usb.h>
#include "rainy_rgb/color.h"
#include "rainy_rgb/engine.h"
#include "config/cfg_registry.h"
#include "config/cfg_table.h"
#include "pruef.h"

extern struct rrgb streifen[83];      /* zuletzt gesendetes Bild */
extern bool strom;                    /* Versorgung der Leuchten */
extern enum usb_dc_status_code usb;
extern bool usb_eingerichtet, funkstick;
extern enum zmk_transport bevorzugt, benutzt;
extern int geschrieben;               /* Schreibvorgänge im Einstellungsspeicher */
extern int schreibfehler;             /* != 0: so antwortet der Speicher */

void einschalten(const char *speicherdatei); /* lädt sie, falls es sie gibt */
void ausschalten(const char *speicherdatei); /* so wie sie jetzt ist, ohne Nachspeichern */
void warte(int ms);
void taste(int pos);
bool dunkel(void);                    /* alle Leuchten aus */
bool im_speicher(const char *name);
void lege(const char *name, const void *wert, size_t len);
bool setze_text(uint8_t id, const char *name); /* Einstellung mit Namen (Effekt) */
bool setze_zahl(uint8_t id, uint32_t v);
#endif
