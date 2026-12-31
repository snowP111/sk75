#ifndef STUB_SETTINGS_H
#define STUB_SETTINGS_H
#include <zephyr/kernel.h>
typedef ssize_t (*settings_read_cb)(void *arg, void *data, size_t len);
struct test_zweig { const char *name; int (*set)(const char *, size_t, settings_read_cb, void *); int (*commit)(void); };
void test_zweig_an(struct test_zweig z);
#define SETTINGS_STATIC_HANDLER_DEFINE(n, baum, get, set, commit, export) \
    __attribute__((constructor)) static void n##_zweig(void) { test_zweig_an((struct test_zweig){baum, set, commit}); }
int settings_save_one(const char *name, const void *wert, size_t len);
int settings_delete(const char *name);
int settings_name_steq(const char *name, const char *key, const char **next);
#endif
