#ifndef STUB_INIT_H
#define STUB_INIT_H
/* POST_KERNEL läuft vor APPLICATION, wie in Zephyr */
#define TEST_POST_KERNEL 0
#define TEST_APPLICATION 1
void test_sys_init(int stufe, int (*fn)(void));
#define SYS_INIT(fn, stufe, prio) __attribute__((constructor)) static void fn##_an(void) { test_sys_init(TEST_##stufe, fn); }
#endif
