/*
 * SPDX-License-Identifier: Apache-2.0
 *
 * Was die gepatchten Dateien der Vorlage vom Modul brauchen.
 */
#ifndef HIRTE_LICHT_H
#define HIRTE_LICHT_H
#include <stdbool.h>
#include <stdint.h>

struct rgb_frame;
struct rrgb;

/* Effekte 12 bis 15 (effekte.c). */
void hirte_fx_matrix(struct rgb_frame *f);
void hirte_fx_fire(struct rgb_frame *f);
void hirte_fx_snake(struct rgb_frame *f);
void hirte_fx_quicksand(struct rgb_frame *f);

/* Zeichnet das gewählte Lichtbild. false: keins gewählt, der Effekt ist dran. */
bool hirte_bild_malen(struct rrgb *px, uint16_t n, uint8_t val);
/* Zurück zum Effekt. true, wenn bis eben ein Bild gewählt war. */
bool hirte_bild_aus(void);
/* Fn + 1..4: Bild n zeigen; ist es schon zu sehen (licht_an), zurück zum Effekt.
 * false: Platz leer, nichts geändert. */
bool hirte_bild_taste(uint8_t n, bool licht_an);

/* Einstellungen rgb.usb_off und rgb.usb_off_s. */
void hirte_usb_ruhe_setzen(bool an, uint16_t warte_s);
/* Einmal je Bild im Licht-Thread: true, wenn alles Licht aus sein soll.
 * letzte_ms vor jetzt_ms lesen (wie rrgb_idle_state). */
bool hirte_usb_ruhe(uint32_t jetzt_ms, uint32_t letzte_ms);
#endif
