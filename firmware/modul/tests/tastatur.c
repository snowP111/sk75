/* SPDX-License-Identifier: Apache-2.0  Siehe tastatur.h. */
#include <pthread.h>
#include <stdlib.h>
#include <zephyr/init.h>
#include <zephyr/kernel.h>
#include <zephyr/mgmt/mcumgr/mgmt/mgmt.h>
#include <zephyr/settings/settings.h>
#include "tastatur.h"
#include "config/cfg_store.h"
#include "rainy_rgb/overlay.h"
#include "rainy_rgb/zmk_adapter.h"

struct rrgb streifen[83];
bool strom = true, usb_eingerichtet, funkstick;
enum usb_dc_status_code usb = USB_DC_DISCONNECTED;
enum zmk_transport bevorzugt = ZMK_TRANSPORT_USB, benutzt = ZMK_TRANSPORT_NONE;
int geschrieben, schreibfehler, test_fehlermeldungen;

/* ---- Uhr und Licht-Thread: läuft nur, wenn der Test wartet ---- */
static pthread_mutex_t m = PTHREAD_MUTEX_INITIALIZER;
static pthread_cond_t c = PTHREAD_COND_INITIALIZER;
static int64_t uhr = 1000, ziel;
static bool thread_dran;
static struct k_work_delayable *arbeiten;

int64_t k_uptime_get(void) { return uhr; }

static void gib(bool an_thread) {
    thread_dran = an_thread;
    pthread_cond_broadcast(&c);
    while (thread_dran == an_thread) { pthread_cond_wait(&c, &m); }
}

static void arbeite(void) {
    for (struct k_work_delayable *w = arbeiten; w != NULL; w = w->next) {
        if (w->wartet && w->faellig <= uhr) { w->wartet = false; w->fn(&w->work); }
    }
}

void k_sleep(k_timeout_t t) {
    uhr += t.ms > 0 ? t.ms : 1;
    arbeite();
    if (uhr >= ziel) { gib(false); }
}
void k_yield(void) { k_sleep(K_MSEC(1)); }
void warte(int ms) { ziel = uhr + ms; gib(true); }

int k_work_reschedule(struct k_work_delayable *w, k_timeout_t t) {
    if (!w->bekannt) { w->bekannt = true; w->next = arbeiten; arbeiten = w; }
    w->wartet = true;
    w->faellig = uhr + t.ms;
    return 1;
}
int k_work_cancel_delayable(struct k_work_delayable *w) { w->wartet = false; return 0; }

static k_thread_entry_t licht;
static void *thread_an(void *x) {
    pthread_mutex_lock(&m);
    while (!thread_dran) { pthread_cond_wait(&c, &m); }
    licht(NULL, NULL, NULL);
    return x;
}
void test_thread(k_thread_entry_t fn) { pthread_t t; licht = fn; pthread_create(&t, NULL, thread_an, NULL); }

/* ---- Start ---- */
static struct { int stufe; int (*fn)(void); } starts[16];
static int n_starts;
void test_sys_init(int stufe, int (*fn)(void)) { starts[n_starts].stufe = stufe; starts[n_starts++].fn = fn; }

/* ---- Einstellungsspeicher ---- */
static struct eintrag { char name[64]; uint8_t wert[512]; uint32_t len; } speicher[64];
static struct test_zweig zweige[8];
static int n_zweige;
void test_zweig_an(struct test_zweig z) { zweige[n_zweige++] = z; }

static struct eintrag *finde(const char *name) {
    for (int i = 0; i < 64; i++) { if (!strcmp(speicher[i].name, name)) { return &speicher[i]; } }
    return NULL;
}
bool im_speicher(const char *name) { return finde(name) != NULL; }
void lege(const char *name, const void *wert, size_t len) {
    struct eintrag *e = finde(name);
    if (e == NULL) { e = finde(""); }
    assert(e != NULL && len <= sizeof(e->wert));
    snprintf(e->name, sizeof(e->name), "%s", name);
    memcpy(e->wert, wert, len);
    e->len = (uint32_t)len;
}
int settings_save_one(const char *name, const void *wert, size_t len) {
    if (schreibfehler) { return schreibfehler; }
    geschrieben++;
    lege(name, wert, len);
    return 0;
}
int settings_delete(const char *name) {
    struct eintrag *e = finde(name);
    if (schreibfehler) { return schreibfehler; }
    if (e != NULL) { geschrieben++; memset(e, 0, sizeof(*e)); }
    return 0;
}
int settings_name_steq(const char *name, const char *key, const char **next) {
    size_t n = strlen(key);
    if (next) { *next = NULL; }
    if (strncmp(name, key, n) != 0) { return 0; }
    if (name[n] == '/') { if (next) { *next = name + n + 1; } return 1; }
    return name[n] == '\0';
}
static ssize_t lies(void *arg, void *data, size_t len) {
    struct eintrag *e = arg;
    size_t n = len < e->len ? len : e->len;
    memcpy(data, e->wert, n);
    return (ssize_t)n;
}

void einschalten(const char *datei) {
    FILE *f = datei ? fopen(datei, "rb") : NULL;
    if (f) { assert(fread(speicher, sizeof(speicher), 1, f) == 1); fclose(f); }
    pthread_mutex_lock(&m);
    for (int s = 0; s < 2; s++) { for (int i = 0; i < n_starts; i++) { if (starts[i].stufe == s) { starts[i].fn(); } } }
    rrgb_overlay_init(false);
    /* wie settings_load() in Zephyr: neueste zuerst, unbekannte Zweige übergehen */
    for (int i = 63; i >= 0; i--) {
        for (int z = 0; speicher[i].name[0] && z < n_zweige; z++) {
            const char *rest;
            if (settings_name_steq(speicher[i].name, zweige[z].name, &rest)) { (void)zweige[z].set(rest, speicher[i].len, lies, &speicher[i]); }
        }
    }
    for (int z = 0; z < n_zweige; z++) { if (zweige[z].commit) { zweige[z].commit(); } }
}
void ausschalten(const char *datei) {
    FILE *f = fopen(datei, "wb");
    assert(f && fwrite(speicher, sizeof(speicher), 1, f) == 1);
    fclose(f);
}

/* ---- Leuchten, USB, Ausgabe ---- */
int rrgb_strip_init(void) { return 0; }
void rrgb_strip_show(const struct rrgb *px, uint16_t n) { assert(n == 83); memcpy(streifen, px, sizeof(streifen)); }
void rrgb_strip_power(bool an) { strom = an; }
uint8_t rrgb_strip_rail_state(void) { return strom ? 7 : 0; }
bool dunkel(void) {
    for (int i = 0; i < 83; i++) { if (streifen[i].r | streifen[i].g | streifen[i].b) { return false; } }
    return true;
}
bool zmk_usb_is_hid_ready(void) { return usb_eingerichtet; }
enum usb_dc_status_code zmk_usb_get_status(void) { return usb; }
struct zmk_endpoint_instance zmk_endpoint_get_selected(void) { return (struct zmk_endpoint_instance){benutzt}; }
enum zmk_transport zmk_endpoint_get_preferred_transport(void) { return bevorzugt; }
bool rf24g_is_enabled(void) { return funkstick; }
int rf24g_set_enabled(bool an) { funkstick = an; return 0; }
uint32_t rf24g_get_pair_id(void) { return 0; }
int8_t rf24g_get_rssi_dbm(void) { return 0; }
void rf24g_set_tx_power(uint8_t p) { (void)p; }

void taste(int pos) { rrgb_on_key((uint32_t)pos, true); rrgb_on_key((uint32_t)pos, false); }
bool setze_zahl(uint8_t id, uint32_t v) {
    struct cfg_value w = {.u = v};
    bool ok = cfg_set(id, &w, NULL) == 0;
    cfg_store_request_save();
    return ok;
}
bool setze_text(uint8_t id, const char *name) {
    int i = cfg_name_find(cfg_def(id), name, strlen(name));
    return i >= 0 && setze_zahl(id, (uint32_t)i);
}

/* ---- mcumgr ---- */
struct mgmt_group *test_gruppen;
void mgmt_register_group(struct mgmt_group *g) { g->next = test_gruppen; test_gruppen = g; }
