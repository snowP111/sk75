/* SPDX-License-Identifier: Apache-2.0
 * Rechnet die vier Effekte mit dem echten Firmware-Code, 50 Bilder je Sekunde.
 * Ausgabe: 4 Effekte x BILDER x 82 Leuchten x RGB. Siehe vorschau.sh. */
#include <stdio.h>
#include <stdlib.h>
#include "rainy_rgb/effects.h"
#include "rainy_rgb/led_map.h"

int main(int argc, char **argv) {
    int bilder = argc > 1 ? atoi(argv[1]) : 300, tempo = argc > 2 ? atoi(argv[2]) : 32;
    static struct rrgb px[83];

    for (int e = 12; e < 16; e++) {
        uint32_t phase_q8 = 0; /* wie rrgb_speed_increment() in engine.c */
        for (int t = 0; t < bilder; t++) {
            phase_q8 += (1792u + (uint32_t)tempo * 144u) / 50u;
            struct rgb_frame f = {.px = px, .n = 83, .tick = (uint32_t)t, .phase = phase_q8 >> 8, .hue = 140,
                                  .sat = 255, .val = 255, .val_max = 255, .speed = (uint8_t)tempo, .xy = rrgb_led_xy};
            rrgb_effects[e].render(&f);
            fwrite(px, 3, 82, stdout);
        }
    }
    return 0;
}
