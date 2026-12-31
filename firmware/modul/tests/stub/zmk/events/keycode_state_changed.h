#include <stdbool.h>
#include <stdint.h>
#define ZMK_HID_USAGE(p, u) (u)
static inline int raise_zmk_keycode_state_changed_from_encoded(uint32_t k, bool an, int64_t t) { (void)k; (void)an; (void)t; return 0; }
