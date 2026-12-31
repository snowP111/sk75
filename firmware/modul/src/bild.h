/*
 * SPDX-License-Identifier: Apache-2.0
 *
 * Vier Lichtbilder: je Taste eine Farbe, dazu eine Grundfarbe für den Rest.
 * Reiner Kern ohne Zephyr, auf dem Rechner getestet (tests/test_bild.c).
 *
 * Alle Bilder liegen im RAM. Ändern, Laden und Speichern sperrt der Aufrufer
 * gegeneinander (bild_speicher.c). Der Licht-Thread liest ohne Sperre: Ein halb
 * geschriebenes Bild wäre höchstens für 20 ms zu sehen.
 */
#ifndef HIRTE_BILD_H
#define HIRTE_BILD_H
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#define BILD_PLAETZE 4
#define BILD_TASTEN  82 /* SK75 ISO-DE, Position 0..81 wie in der Belegung */
#define BILD_MASKE   11 /* ein Bit je Taste, aufgerundet */
#define BILD_FARBEN  (BILD_TASTEN * 3)
#define BILD_VERSION 1

/* Genau so steht ein Bild auch im Einstellungsspeicher. Nur Bytes, also keine
 * Lücken. version 0 heißt: Platz ist leer. */
struct bild {
    uint8_t version;
    uint8_t tasten;
    uint8_t rest[3];
    uint8_t gesetzt[BILD_MASKE]; /* Taste p: Byte p / 8, Bit p % 8 */
    uint8_t farbe[BILD_TASTEN][3];
};

/* Was noch nicht gespeichert ist: Bit 0..3 = Platz 1..4, Bit 4 = Wahl. */
#define BILD_OFFEN_WAHL (1u << BILD_PLAETZE)

/* Plätze zählen überall 1..4, Wahl 0 = Effekt. Rückgabe 0 oder -EINVAL
 * (Eingabe falsch) oder -ENOENT (Platz leer). */
int bild_schreiben(uint32_t platz, const uint8_t *rest, size_t rest_n, const uint8_t *gesetzt,
                   size_t gesetzt_n, const uint8_t *farbe, size_t farbe_n);
int bild_loeschen(uint32_t platz);
int bild_waehlen(uint32_t platz);
const struct bild *bild_lesen(uint32_t platz); /* NULL: leer oder kein Platz */
uint8_t bild_wahl(void);
uint8_t bild_belegt(void); /* Bit 0..3 = Platz 1..4 */

uint8_t bild_offen(void);
void bild_gespeichert(uint8_t bits);

/* Laden beim Start: ziel füllen, dann prüfen lassen. Erst bild_geladen() macht
 * die gespeicherte Wahl gültig, die Reihenfolge der Einträge ist nicht fest. */
struct bild *bild_ladeziel(uint32_t platz);
bool bild_ladeziel_pruefen(uint32_t platz);
void bild_wahl_laden(uint8_t wahl);
void bild_geladen(void);
#endif
