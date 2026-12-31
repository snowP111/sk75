#ifndef STUB_SMP_H
#define STUB_SMP_H
#include <zcbor_common.h>
struct cbor_nb { zcbor_state_t zs[8]; };
struct smp_streamer { struct cbor_nb *reader, *writer; };
#endif
