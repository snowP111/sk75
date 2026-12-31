/*
 * SPDX-License-Identifier: Apache-2.0
 *
 * Zephyr-Seite der Lichtbilder: Sperre und gebündeltes Speichern.
 */
#ifndef HIRTE_BILD_SPEICHER_H
#define HIRTE_BILD_SPEICHER_H

void bild_sperren(void);
/* Gibt die Sperre frei und plant das Speichern, falls etwas offen ist. */
void bild_freigeben(void);
/* 0, sonst der Fehler des letzten Speicherversuchs. */
int bild_speicherfehler(void);
#endif
