/* SPDX-License-Identifier: Apache-2.0
 * Das Nötigste von Zephyr für die Tests auf dem Rechner. Uhr, Arbeitsschlange und
 * Einstellungsspeicher sind nachgebaut (tastatur.c). */
#ifndef STUB_KERNEL_H
#define STUB_KERNEL_H
#include <assert.h>
#include <errno.h>
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include <sys/types.h>

#define _XXXX1 _YYYY,
#define IS_ENABLED(x) IS_EN1(x)
#define IS_EN1(x) IS_EN2(_XXXX##x)
#define IS_EN2(o) IS_EN3(o 1, 0)
#define IS_EN3(i, val, ...) val
#define ARG_UNUSED(x) (void)(x)
#define ARRAY_SIZE(a) (sizeof(a) / sizeof((a)[0]))
#define BIT(n) (1UL << (n))
#define BUILD_ASSERT(c, m) _Static_assert(c, m)
#undef __weak
#define __weak __attribute__((weak))
#define snprintk snprintf

typedef struct { int64_t ms; } k_timeout_t;
#define K_MSEC(x) ((k_timeout_t){(x)})
#define K_FOREVER ((k_timeout_t){-1})
#define K_NO_WAIT ((k_timeout_t){0})
int64_t k_uptime_get(void);
static inline uint32_t k_uptime_get_32(void) { return (uint32_t)k_uptime_get(); }
void k_sleep(k_timeout_t t);
static inline void k_msleep(int ms) { k_sleep(K_MSEC(ms)); }
void k_yield(void);

struct k_work { int unbenutzt; };
struct k_work_delayable { struct k_work work; void (*fn)(struct k_work *); int64_t faellig; bool wartet; struct k_work_delayable *next; bool bekannt; };
#define K_WORK_DELAYABLE_DEFINE(n, f) struct k_work_delayable n = {.fn = f}
int k_work_reschedule(struct k_work_delayable *w, k_timeout_t t);
int k_work_cancel_delayable(struct k_work_delayable *w);

struct k_mutex { int tiefe; };
#define K_MUTEX_DEFINE(n) struct k_mutex n
/* Doppelt sperren wäre in Zephyr erlaubt, im Modul aber ein Versehen. */
static inline int k_mutex_lock(struct k_mutex *m, k_timeout_t t) { (void)t; assert(m->tiefe == 0); m->tiefe++; return 0; }
static inline int k_mutex_unlock(struct k_mutex *m) { assert(m->tiefe == 1); m->tiefe--; return 0; }

struct k_thread { int unbenutzt; };
#define K_THREAD_STACK_DEFINE(n, s) char n[1]
typedef void (*k_thread_entry_t)(void *, void *, void *);
void test_thread(k_thread_entry_t fn);
#define k_thread_create(t, s, g, fn, a, b, c, p, o, d) ((void)(t), (void)(s), test_thread(fn))
#define k_thread_name_set(t, n) ((void)0)
#endif
