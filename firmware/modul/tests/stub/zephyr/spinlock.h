#include <zephyr/kernel.h>
struct k_spinlock { int x; };
typedef struct { int key; } k_spinlock_key_t;
static inline k_spinlock_key_t k_spin_lock(struct k_spinlock *l) { (void)l; return (k_spinlock_key_t){0}; }
static inline void k_spin_unlock(struct k_spinlock *l, k_spinlock_key_t k) { (void)l; (void)k; }
