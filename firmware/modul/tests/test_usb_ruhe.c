/* SPDX-License-Identifier: Apache-2.0
 * PC schläft, wacht auf, Kabel gezogen, kabellos. */
#include "usb_ruhe.h"
#include "pruef.h"

static struct usb_ruhe z;
static uint32_t taste;
static bool an = true;
enum { SCHLAEFT = 0, WACH = 1 };

static bool d(uint32_t s, bool wach, bool kabellos) {
    return usb_ruhe_dunkel(&z, s * 1000u, taste * 1000u, wach, kabellos, an, 10);
}

static void ablauf(uint32_t t0) {
    z = (struct usb_ruhe){0};
    taste = t0;
    /* Start ohne PC (Akku, Kabel nie dran): Licht bleibt an */
    CHECK(!d(t0, SCHLAEFT, false) && !d(t0 + 500, SCHLAEFT, false));
    /* PC da, schläft ein: nach 10 s aus, wacht auf: sofort an */
    CHECK(!d(t0 + 501, WACH, false));
    CHECK(!d(t0 + 510, SCHLAEFT, false) && !d(t0 + 519, SCHLAEFT, false));
    CHECK(d(t0 + 520, SCHLAEFT, false) && d(t0 + 5000, SCHLAEFT, false));
    CHECK(!d(t0 + 5001, WACH, false));
    /* kurze Pause unter 10 s (Neustart): bleibt an, die Zeit beginnt neu */
    CHECK(!d(t0 + 5010, SCHLAEFT, false) && !d(t0 + 5015, WACH, false));
    CHECK(!d(t0 + 5016, SCHLAEFT, false) && !d(t0 + 5025, SCHLAEFT, false));
    CHECK(d(t0 + 5026, SCHLAEFT, false));
    /* Taste holt das Licht für 10 s zurück, auch ohne Antwort vom PC */
    taste = t0 + 6000;
    CHECK(!d(t0 + 6000, SCHLAEFT, false) && !d(t0 + 6009, SCHLAEFT, false));
    CHECK(d(t0 + 6010, SCHLAEFT, false));
    /* auf Bluetooth oder Funkstick umgestellt: an; zurück auf Kabel: neue 10 s */
    CHECK(!d(t0 + 7000, SCHLAEFT, true) && !d(t0 + 9000, SCHLAEFT, true));
    CHECK(!d(t0 + 9001, SCHLAEFT, false) && d(t0 + 9011, SCHLAEFT, false));
    /* Einstellung aus: Licht bleibt */
    an = false;
    CHECK(!d(t0 + 9500, SCHLAEFT, false));
    an = true;
    CHECK(d(t0 + 9501, SCHLAEFT, false));
}

int main(void) {
    ablauf(0);
    ablauf(1000);
    ablauf(4294967u - 5000); /* die Millisekunden-Uhr läuft mittendrin über */
    FERTIG();
}
