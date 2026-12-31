#ifndef STUB_ZMK_USB_H
#define STUB_ZMK_USB_H
#include <stdbool.h>
enum usb_dc_status_code { USB_DC_ERROR, USB_DC_RESET, USB_DC_CONNECTED, USB_DC_CONFIGURED, USB_DC_DISCONNECTED, USB_DC_SUSPEND, USB_DC_RESUME };
bool zmk_usb_is_hid_ready(void);
enum usb_dc_status_code zmk_usb_get_status(void);
#endif
