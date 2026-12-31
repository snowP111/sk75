/*
 * SPDX-License-Identifier: Apache-2.0
 *
 * mcumgr-Gruppe 72: Lichtbilder lesen, schreiben, löschen, wählen.
 * Beschreibung für Hirte: firmware/PROTOKOLL.md.
 *
 * Ein Bild passt in ein Paket (rund 290 von 512 Bytes). Es gilt also ganz oder
 * gar nicht, ein Abbruch mitten im Senden lässt das alte Bild stehen.
 */
#include <errno.h>
#include <zephyr/kernel.h>
#include <zephyr/mgmt/mcumgr/mgmt/handlers.h>
#include <zephyr/mgmt/mcumgr/mgmt/mgmt.h>
#include <zephyr/mgmt/mcumgr/smp/smp.h>
#include <zcbor_common.h>
#include <zcbor_decode.h>
#include <zcbor_encode.h>
#include <mgmt/mcumgr/util/zcbor_bulk.h>
#include "bild.h"
#include "bild_speicher.h"
#include "rainy_rgb/engine.h"

#define BILD_GRUPPE    72
#define BILD_PROTOKOLL 1

static int als_mgmt(int rc) {
    return rc == 0 ? MGMT_ERR_EOK : rc == -ENOENT ? MGMT_ERR_ENOENT : MGMT_ERR_EINVAL;
}

static int antwort_ok(struct smp_streamer *ctxt) {
    zcbor_state_t *zse = ctxt->writer->zs;

    return zcbor_tstr_put_lit(zse, "rc") && zcbor_int32_put(zse, 0) ? MGMT_ERR_EOK
                                                                     : MGMT_ERR_EMSGSIZE;
}

/* {"s": uint}: genau dieses Feld muss da sein. */
static bool lies_platz(struct smp_streamer *ctxt, uint32_t *platz) {
    size_t n;
    struct zcbor_map_decode_key_val map[] = {
        ZCBOR_MAP_DECODE_KEY_DECODER("s", zcbor_uint32_decode, platz),
    };

    return zcbor_map_decode_bulk(ctxt->reader->zs, map, ARRAY_SIZE(map), &n) == 0 &&
           n == ARRAY_SIZE(map);
}

static int bild_mgmt_info(struct smp_streamer *ctxt) {
    zcbor_state_t *zse = ctxt->writer->zs;
    bool ok = zcbor_tstr_put_lit(zse, "rc") && zcbor_int32_put(zse, 0) &&
              zcbor_tstr_put_lit(zse, "v") && zcbor_uint32_put(zse, BILD_PROTOKOLL) &&
              zcbor_tstr_put_lit(zse, "slots") && zcbor_uint32_put(zse, BILD_PLAETZE) &&
              zcbor_tstr_put_lit(zse, "keys") && zcbor_uint32_put(zse, BILD_TASTEN) &&
              zcbor_tstr_put_lit(zse, "used") && zcbor_uint32_put(zse, bild_belegt()) &&
              zcbor_tstr_put_lit(zse, "sel") && zcbor_uint32_put(zse, bild_wahl()) &&
              zcbor_tstr_put_lit(zse, "wait") && zcbor_bool_put(zse, bild_offen() != 0) &&
              zcbor_tstr_put_lit(zse, "err") && zcbor_int32_put(zse, bild_speicherfehler());

    return ok ? MGMT_ERR_EOK : MGMT_ERR_EMSGSIZE;
}

static int bild_mgmt_lesen(struct smp_streamer *ctxt) {
    zcbor_state_t *zse = ctxt->writer->zs;
    const struct bild *b;
    uint32_t platz;
    bool ok;

    if (!lies_platz(ctxt, &platz) || platz < 1 || platz > BILD_PLAETZE) {
        return MGMT_ERR_EINVAL;
    }
    bild_sperren();
    b = bild_lesen(platz);
    if (b == NULL) {
        bild_freigeben();
        return MGMT_ERR_ENOENT;
    }
    ok = zcbor_tstr_put_lit(zse, "rc") && zcbor_int32_put(zse, 0) &&
         zcbor_tstr_put_lit(zse, "s") && zcbor_uint32_put(zse, platz) &&
         zcbor_tstr_put_lit(zse, "rest") &&
         zcbor_bstr_encode_ptr(zse, (const char *)b->rest, sizeof(b->rest)) &&
         zcbor_tstr_put_lit(zse, "set") &&
         zcbor_bstr_encode_ptr(zse, (const char *)b->gesetzt, sizeof(b->gesetzt)) &&
         zcbor_tstr_put_lit(zse, "px") &&
         zcbor_bstr_encode_ptr(zse, (const char *)b->farbe, sizeof(b->farbe));
    bild_freigeben();
    return ok ? MGMT_ERR_EOK : MGMT_ERR_EMSGSIZE;
}

static int bild_mgmt_schreiben(struct smp_streamer *ctxt) {
    uint32_t platz = 0;
    struct zcbor_string rest = {0}, gesetzt = {0}, farbe = {0};
    size_t n;
    int rc;
    struct zcbor_map_decode_key_val map[] = {
        ZCBOR_MAP_DECODE_KEY_DECODER("s", zcbor_uint32_decode, &platz),
        ZCBOR_MAP_DECODE_KEY_DECODER("rest", zcbor_bstr_decode, &rest),
        ZCBOR_MAP_DECODE_KEY_DECODER("set", zcbor_bstr_decode, &gesetzt),
        ZCBOR_MAP_DECODE_KEY_DECODER("px", zcbor_bstr_decode, &farbe),
    };

    if (zcbor_map_decode_bulk(ctxt->reader->zs, map, ARRAY_SIZE(map), &n) != 0 ||
        n != ARRAY_SIZE(map)) {
        return MGMT_ERR_EINVAL;
    }
    bild_sperren();
    rc = bild_schreiben(platz, rest.value, rest.len, gesetzt.value, gesetzt.len, farbe.value,
                        farbe.len);
    bild_freigeben();
    if (rc != 0) {
        return als_mgmt(rc);
    }
    rrgb_note_activity(); /* ein geändertes Bild ist auch in der Ruhezeit zu sehen */
    return antwort_ok(ctxt);
}

static int bild_mgmt_loeschen(struct smp_streamer *ctxt) {
    uint32_t platz;
    int rc;

    if (!lies_platz(ctxt, &platz)) {
        return MGMT_ERR_EINVAL;
    }
    bild_sperren();
    rc = bild_loeschen(platz);
    bild_freigeben();
    if (rc != 0) {
        return als_mgmt(rc);
    }
    rrgb_note_activity();
    return antwort_ok(ctxt);
}

/* 0 = Effekt. Ein leerer Platz wird abgelehnt. */
static int bild_mgmt_waehlen(struct smp_streamer *ctxt) {
    uint32_t platz;
    int rc;

    if (!lies_platz(ctxt, &platz)) {
        return MGMT_ERR_EINVAL;
    }
    bild_sperren();
    rc = bild_waehlen(platz);
    bild_freigeben();
    if (rc != 0) {
        return als_mgmt(rc);
    }
    rrgb_note_activity();
    return antwort_ok(ctxt);
}

static const struct mgmt_handler bild_mgmt_befehle[] = {
    [0] = {.mh_read = bild_mgmt_info, .mh_write = NULL},
    [1] = {.mh_read = bild_mgmt_lesen, .mh_write = NULL},
    [2] = {.mh_read = NULL, .mh_write = bild_mgmt_schreiben},
    [3] = {.mh_read = NULL, .mh_write = bild_mgmt_loeschen},
    [4] = {.mh_read = NULL, .mh_write = bild_mgmt_waehlen},
};

static struct mgmt_group bild_mgmt_gruppe = {
    .mg_handlers = bild_mgmt_befehle,
    .mg_handlers_count = ARRAY_SIZE(bild_mgmt_befehle),
    .mg_group_id = BILD_GRUPPE,
};

static void bild_mgmt_anmelden(void) { mgmt_register_group(&bild_mgmt_gruppe); }

MCUMGR_HANDLER_DEFINE(hirte_bild_mgmt, bild_mgmt_anmelden);
