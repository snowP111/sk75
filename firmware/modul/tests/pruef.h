/* SPDX-License-Identifier: Apache-2.0 */
#ifndef PRUEF_H
#define PRUEF_H
#include <stdio.h>
static int pruef_rot;
#define CHECK(c) do { if (!(c)) { printf("ROT %s:%d: %s\n", __FILE__, __LINE__, #c); pruef_rot++; } } while (0)
#define FERTIG() do { if (pruef_rot) { printf("%d rot\n", pruef_rot); return 1; } printf("ok\n"); return 0; } while (0)
#endif
