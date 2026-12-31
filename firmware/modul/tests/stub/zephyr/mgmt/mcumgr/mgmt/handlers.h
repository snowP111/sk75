#define MCUMGR_HANDLER_DEFINE(n, fn) __attribute__((constructor)) static void n##_an(void) { fn(); }
