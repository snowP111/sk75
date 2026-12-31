/* SPDX-License-Identifier: Apache-2.0
 * Gruppe 72 und 67 mit echtem CBOR (zcbor aus der Vorlage): gültige und kaputte
 * Anfragen, Antworten passen in ein mcumgr-Paket. */
#include <stdlib.h>
#include <string.h>
#include <zcbor_common.h>
#include <zcbor_decode.h>
#include <zcbor_encode.h>
#include <zephyr/mgmt/mcumgr/mgmt/mgmt.h>
#include <zephyr/mgmt/mcumgr/smp/smp.h>
#include "tastatur.h"
#include "bild.h"

#define PAKET (512 - 8) /* CONFIG_MCUMGR_TRANSPORT_NETBUF_SIZE ohne Kopf */

extern struct mgmt_group *test_gruppen;
static uint8_t antwort[PAKET];
static size_t antwort_n;

/* Ruft einen Befehl auf wie smp.c: Eingabe beliebig, die Antwort ist eine Map. */
static int ruf(int gruppe, int befehl, bool schreiben, const uint8_t *ein, size_t n) {
    struct mgmt_group *g = test_gruppen;
    struct cbor_nb lesen, geben;
    struct smp_streamer s = {&lesen, &geben};
    uint8_t *genau = malloc(n ? n : 1); /* genau so groß: der Speicherprüfer sieht jedes Byte daneben */
    int rc;

    memcpy(genau, ein, n);
    while (g && g->mg_group_id != gruppe) { g = g->next; }
    if (!g || befehl >= g->mg_handlers_count) { free(genau); return MGMT_ERR_ENOTSUP; }
    mgmt_handler_fn fn = schreiben ? g->mg_handlers[befehl].mh_write : g->mg_handlers[befehl].mh_read;
    if (!fn) { free(genau); return MGMT_ERR_ENOTSUP; }
    zcbor_new_decode_state(lesen.zs, 8, genau, n, 1, NULL, 0);
    zcbor_new_encode_state(geben.zs, 8, antwort, sizeof(antwort), 0);
    CHECK(zcbor_map_start_encode(geben.zs, 20));
    rc = fn(&s);
    if (rc == 0) {
        CHECK(zcbor_map_end_encode(geben.zs, 20));
        antwort_n = (size_t)(geben.zs->payload - antwort);
    }
    free(genau);
    return rc;
}

/* Anfrage bauen */
static uint8_t an[600];
static zcbor_state_t e[4];
static void neu(void) { zcbor_new_encode_state(e, 4, an, sizeof(an), 0); zcbor_map_start_encode(e, 8); }
static void feld_u(const char *k, uint32_t v) { zcbor_tstr_encode_ptr(e, k, strlen(k)); zcbor_uint32_put(e, v); }
static void feld_b(const char *k, const void *d, size_t n) { zcbor_tstr_encode_ptr(e, k, strlen(k)); zcbor_bstr_encode_ptr(e, d, n); }
static int ab(int gruppe, int befehl, bool schreiben) { CHECK(zcbor_map_end_encode(e, 8)); return ruf(gruppe, befehl, schreiben, an, (size_t)(e->payload - an)); }

/* Antwort lesen: Zahl, Bool oder Bytes zu einem Schlüssel */
static bool such(const char *k, zcbor_state_t *d) {
    zcbor_new_decode_state(d, 8, antwort, antwort_n, 1, NULL, 0);
    if (!zcbor_map_start_decode(d)) { return false; }
    struct zcbor_string s;
    while (zcbor_tstr_decode(d, &s)) {
        if (s.len == strlen(k) && !memcmp(s.value, k, s.len)) { return true; }
        if (!zcbor_any_skip(d, NULL)) { return false; }
    }
    return false;
}
static int64_t zahl(const char *k) { zcbor_state_t d[8]; int64_t v = -999; bool b; if (!such(k, d)) { return -998; } if (zcbor_int64_decode(d, &v)) { return v; } if (zcbor_bool_decode(d, &b)) { return b; } return -997; }
static struct zcbor_string bytes(const char *k) { zcbor_state_t d[8]; struct zcbor_string s = {0}; if (such(k, d)) { (void)zcbor_bstr_decode(d, &s); } return s; }
static int info(void) { neu(); return ab(72, 0, false); }
static int mit_platz(int befehl, bool schreiben, uint32_t s) { neu(); feld_u("s", s); return ab(72, befehl, schreiben); }

static void gruppe72(void) {
    uint8_t rest[4] = {1, 2, 3, 4}, set[12] = {0}, px[250];
    for (int i = 0; i < 250; i++) { px[i] = (uint8_t)(i + 1); }
    memset(set, 0xFF, 10); set[10] = 0x03; /* alle 82 Tasten */

    CHECK(info() == 0 && zahl("v") == 1 && zahl("slots") == 4 && zahl("keys") == 82);
    CHECK(zahl("used") == 0 && zahl("sel") == 0 && zahl("wait") == 0 && zahl("err") == 0);
    CHECK(mit_platz(1, false, 1) == MGMT_ERR_ENOENT && mit_platz(4, true, 1) == MGMT_ERR_ENOENT);
    CHECK(mit_platz(3, true, 1) == MGMT_ERR_ENOENT);

#define SCHREIB(s, r, sn, p) (neu(), feld_u("s", s), feld_b("rest", rest, r), feld_b("set", set, sn), feld_b("px", px, p), ab(72, 2, true))
    CHECK(SCHREIB(0, 3, 11, 246) == MGMT_ERR_EINVAL && SCHREIB(5, 3, 11, 246) == MGMT_ERR_EINVAL);
    CHECK(SCHREIB(0xFFFFFFFF, 3, 11, 246) == MGMT_ERR_EINVAL && SCHREIB(257, 3, 11, 246) == MGMT_ERR_EINVAL);
    CHECK(SCHREIB(1, 2, 11, 246) == MGMT_ERR_EINVAL && SCHREIB(1, 4, 11, 246) == MGMT_ERR_EINVAL);
    CHECK(SCHREIB(1, 3, 10, 246) == MGMT_ERR_EINVAL && SCHREIB(1, 3, 12, 246) == MGMT_ERR_EINVAL);
    CHECK(SCHREIB(1, 3, 11, 245) == MGMT_ERR_EINVAL && SCHREIB(1, 3, 11, 0) == MGMT_ERR_EINVAL);
    set[10] = 0x07; CHECK(SCHREIB(1, 3, 11, 246) == MGMT_ERR_EINVAL); set[10] = 0x03; /* Taste 82 */
    /* Feld fehlt, doppelt oder falsche Art */
    neu(); feld_u("s", 1); feld_b("rest", rest, 3); feld_b("set", set, 11); CHECK(ab(72, 2, true) == MGMT_ERR_EINVAL);
    neu(); feld_b("rest", rest, 3); feld_b("set", set, 11); feld_b("px", px, 246); CHECK(ab(72, 2, true) == MGMT_ERR_EINVAL);
    neu(); feld_u("s", 1); feld_u("s", 2); CHECK(ab(72, 4, true) == MGMT_ERR_EINVAL);
    neu(); feld_b("s", rest, 1); CHECK(ab(72, 4, true) == MGMT_ERR_EINVAL);
    neu(); CHECK(ab(72, 4, true) == MGMT_ERR_EINVAL); neu(); CHECK(ab(72, 3, true) == MGMT_ERR_EINVAL);
    neu(); CHECK(ab(72, 1, false) == MGMT_ERR_EINVAL);
    CHECK(ruf(72, 5, true, an, 0) == MGMT_ERR_ENOTSUP && ruf(72, 0, true, an, 0) == MGMT_ERR_ENOTSUP);
    CHECK(info() == 0 && zahl("used") == 0 && zahl("wait") == 0);

    CHECK(SCHREIB(2, 3, 11, 246) == 0);
    size_t gross = (size_t)(e->payload - an);
    CHECK(info() == 0 && zahl("used") == 2 && zahl("sel") == 0 && zahl("wait") == 1);
    CHECK(mit_platz(1, false, 2) == 0 && zahl("s") == 2 && bytes("rest").len == 3 && !memcmp(bytes("rest").value, rest, 3));
    CHECK(bytes("set").len == 11 && !memcmp(bytes("set").value, set, 11) && bytes("px").len == 246 && !memcmp(bytes("px").value, px, 246));
    printf("  Paket Bild schreiben %zu, lesen %zu von %d Bytes\n", gross, antwort_n, PAKET);
    CHECK(mit_platz(4, true, 5) == MGMT_ERR_EINVAL && mit_platz(4, true, 3) == MGMT_ERR_ENOENT);
    CHECK(mit_platz(4, true, 2) == 0 && info() == 0 && zahl("sel") == 2 && zahl("wait") == 1);
    warte(4900); CHECK(info() == 0 && zahl("wait") == 1);
    warte(200); CHECK(info() == 0 && zahl("wait") == 0 && im_speicher("hirte/bild2") && im_speicher("hirte/wahl"));
    schreibfehler = -5; CHECK(mit_platz(4, true, 0) == 0); warte(5100);
    CHECK(info() == 0 && zahl("wait") == 1 && zahl("err") == -5);
    schreibfehler = 0; warte(10100); CHECK(info() == 0 && zahl("wait") == 0 && zahl("err") == 0);
    CHECK(mit_platz(4, true, 2) == 0 && mit_platz(3, true, 2) == 0 && info() == 0 && zahl("used") == 0 && zahl("sel") == 0);
    CHECK(mit_platz(3, true, 0) == MGMT_ERR_EINVAL && mit_platz(3, true, 5) == MGMT_ERR_EINVAL);

    /* Zufallsmüll und abgeschnittene Anfragen: nie ein Absturz, nie ein Bild daraus */
    srand(1);
    CHECK(SCHREIB(1, 3, 11, 246) == 0 && mit_platz(3, true, 1) == 0);
    uint8_t gut[600], kaputt[600];
    neu(); feld_u("s", 1); feld_b("rest", rest, 3); feld_b("set", set, 11); feld_b("px", px, 246); zcbor_map_end_encode(e, 8);
    size_t n = (size_t)(e->payload - an);
    memcpy(gut, an, n);
    for (size_t k = 0; k < n; k++) { CHECK(ruf(72, 2, true, gut, k) != 0); }
    for (int i = 0; i < 200000; i++) {
        memcpy(kaputt, gut, n);
        size_t len = i & 1 ? n : (size_t)rand() % 40;
        for (int j = 0; j < 1 + i % 4; j++) { kaputt[i & 2 ? rand() % 24 : rand() % (int)n] = (uint8_t)rand(); }
        for (int b = 0; b < 5; b++) { (void)ruf(72, b, b >= 2, kaputt, len); }
        CHECK(bild_wahl() <= 4 && bild_belegt() < 16);
    }
}

static void gruppe67(void) {
    /* Info mit allen 16 Effektnamen */
    neu(); CHECK(ab(67, 0, false) == 0 && zahl("n") == CFG_ID_COUNT);
    printf("  Gruppe 67 info %zu Bytes, Einstellungen %d von %d\n", antwort_n, CFG_ID_COUNT, CFG_MAX);
    /* Beschreibung (list) und Werte (get) seitenweise: jede kommt genau einmal */
    for (int befehl = 1; befehl <= 2; befehl++) {
        uint32_t i = 0; int seiten = 0; size_t gross = 0; int boot = 0;
        do {
            neu(); feld_u("i", i); CHECK(ab(67, befehl, false) == 0);
            if (antwort_n > gross) { gross = antwort_n; }
            boot += memmem(antwort, antwort_n, "rgb.boot_effect", 15) != NULL;
            if (befehl == 1 && memmem(antwort, antwort_n, "rgb.boot_effect", 15)) {
                uint8_t *a = memmem(antwort, antwort_n, "rgb.boot_effect", 15);
                CHECK(memmem(a, antwort_n - (size_t)(a - antwort), "last", 4) && memmem(a, antwort_n - (size_t)(a - antwort), "quicksand", 9));
            }
            int64_t w = zahl("next");
            CHECK(w == -998 || w > (int64_t)i);
            i = w == -998 ? 0 : (uint32_t)w;
        } while (i != 0 && ++seiten < 40);
        CHECK(boot == 1);
        printf("  Gruppe 67 %s: %d Seiten, groesste %zu von %d Bytes\n", befehl == 1 ? "list" : "get", seiten + 1, gross, PAKET);
    }
    /* rgb.boot_effect hat 17 Namen (last + 16): alle setzen, lesen, speichern */
    CHECK(cfg_name_count(cfg_def(CFG_RGB_BOOT_EFFECT)) == 17 && cfg_name_count(cfg_def(CFG_RGB_CYCLE)) == 16);
    for (uint8_t x = 0; x < 17; x++) {
        const char *name = cfg_def(CFG_RGB_BOOT_EFFECT)->names(x);
        neu(); zcbor_tstr_put_lit(e, "k"); zcbor_tstr_put_lit(e, "rgb.boot_effect"); zcbor_tstr_put_lit(e, "v"); zcbor_tstr_encode_ptr(e, name, strlen(name));
        CHECK(ab(67, 3, true) == 0 && cfg_u(CFG_RGB_BOOT_EFFECT) == x);
        warte(2100);
        CHECK(im_speicher("rainy_cfg/rgb.boot_effect") == (x != 0)); /* Standard: kein Eintrag */
        cfg_table_loaded();
        CHECK(x == 0 || rrgb_param_get(RRGB_P_EFFECT) == x - 1u);
    }
}

int main(void) {
    einschalten(NULL);
    CHECK(cfg_count() == CFG_ID_COUNT); /* Tabelle angenommen */
    gruppe72();
    gruppe67();
    FERTIG();
}
