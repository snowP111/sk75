#ifndef STUB_ZMK_ENDPOINTS_H
#define STUB_ZMK_ENDPOINTS_H
enum zmk_transport { ZMK_TRANSPORT_NONE, ZMK_TRANSPORT_USB, ZMK_TRANSPORT_BLE };
struct zmk_endpoint_instance { enum zmk_transport transport; };
struct zmk_endpoint_instance zmk_endpoint_get_selected(void);
enum zmk_transport zmk_endpoint_get_preferred_transport(void);
#endif
