/*
 * SPDX-License-Identifier: Apache-2.0
 *
 * Lichtbilder im Einstellungsspeicher: Zweig "hirte", Einträge "bild1".."bild4"
 * (struct bild) und "wahl" (1 Byte). Ein leerer Platz und die Wahl 0 haben
 * keinen Eintrag. v0.5.1 kennt den Zweig nicht und übergeht ihn.
 *
 * Gespeichert wird 5 s nach der letzten Änderung und nur, was sich geändert
 * hat. bild_offen() bleibt gesetzt, bis der Eintrag wirklich geschrieben ist.
 */
#include <errno.h>
#include <string.h>
#include <zephyr/kernel.h>
#include <zephyr/logging/log.h>
#include <zephyr/settings/settings.h>
#include <hirte/licht.h>
#include "bild.h"
#include "bild_speicher.h"

LOG_MODULE_REGISTER(hirte_bild, CONFIG_LOG_DEFAULT_LEVEL);

#define SPEICHERN_NACH_MS 5000
#define NOCHMAL_NACH_MS   10000
#define VERSUCHE          3

static K_MUTEX_DEFINE(sperre);
static int fehler;
static uint8_t fehlversuche;

static void speichern(struct k_work *w);
static K_WORK_DELAYABLE_DEFINE(speicher_work, speichern);

static int eintrag_schreiben(uint8_t bit) {
    char pfad[] = "hirte/bild0";

    if (bit == BILD_PLAETZE) {
        uint8_t w = bild_wahl();

        return w == 0 ? settings_delete("hirte/wahl") : settings_save_one("hirte/wahl", &w, 1);
    }
    pfad[sizeof(pfad) - 2] = (char)('1' + bit);

    const struct bild *b = bild_lesen(bit + 1u);

    return b == NULL ? settings_delete(pfad) : settings_save_one(pfad, b, sizeof(*b));
}

static void speichern(struct k_work *w) {
    ARG_UNUSED(w);
    int letzter = 0;

    k_mutex_lock(&sperre, K_FOREVER);
    for (uint8_t bit = 0; bit <= BILD_PLAETZE; bit++) {
        if (!(bild_offen() & BIT(bit))) {
            continue;
        }
        int rc = eintrag_schreiben(bit);

        if (rc == 0) {
            bild_gespeichert(BIT(bit));
        } else {
            LOG_ERR("speichern %u: %d", bit, rc);
            letzter = rc;
        }
    }
    fehler = letzter;
    if (letzter == 0) {
        fehlversuche = 0;
    } else if (++fehlversuche <= VERSUCHE) {
        k_work_reschedule(&speicher_work, K_MSEC(NOCHMAL_NACH_MS));
    }
    k_mutex_unlock(&sperre);
}

void bild_sperren(void) { k_mutex_lock(&sperre, K_FOREVER); }

void bild_freigeben(void) {
    if (bild_offen() != 0) {
        fehlversuche = 0;
        k_work_reschedule(&speicher_work, K_MSEC(SPEICHERN_NACH_MS));
    }
    k_mutex_unlock(&sperre);
}

int bild_speicherfehler(void) { return fehler; }

bool hirte_bild_aus(void) {
    bool war;

    bild_sperren();
    war = bild_wahl() != 0;
    if (war) {
        (void)bild_waehlen(0);
    }
    bild_freigeben();
    return war;
}

bool hirte_bild_taste(uint8_t n, bool licht_an) {
    int rc;

    bild_sperren();
    rc = bild_waehlen(licht_an && bild_wahl() == n ? 0 : n);
    bild_freigeben();
    return rc == 0;
}

/* Falsche Einträge werden gemeldet und übergangen, nie ein Fehler beim Start. */
static int laden(const char *name, size_t len, settings_read_cb lies, void *arg) {
    if (name == NULL) {
        return 0;
    }
    bild_sperren();
    if (strcmp(name, "wahl") == 0) {
        uint8_t w;

        if (len == 1 && lies(arg, &w, 1) == 1) {
            bild_wahl_laden(w);
        }
    } else if (strncmp(name, "bild", 4) == 0 && name[4] >= '1' && name[4] < '1' + BILD_PLAETZE &&
               name[5] == '\0') {
        uint32_t platz = (uint32_t)(name[4] - '0');
        struct bild *b = bild_ladeziel(platz);

        if (len != sizeof(*b) || lies(arg, b, sizeof(*b)) != (ssize_t)sizeof(*b)) {
            memset(b, 0, sizeof(*b));
        }
        if (!bild_ladeziel_pruefen(platz)) {
            LOG_WRN("Bild %u ungueltig, Platz bleibt leer", platz);
        }
    }
    k_mutex_unlock(&sperre);
    return 0;
}

static int geladen(void) {
    bild_sperren();
    bild_geladen();
    bild_freigeben();
    return 0;
}

SETTINGS_STATIC_HANDLER_DEFINE(hirte, "hirte", NULL, laden, geladen, NULL);
