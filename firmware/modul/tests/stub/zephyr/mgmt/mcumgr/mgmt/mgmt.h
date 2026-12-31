#ifndef STUB_MGMT_H
#define STUB_MGMT_H
#include <stddef.h>
#include <stdint.h>
/* Werte wie in Zephyrs mgmt_defines.h */
#define MGMT_GROUP_ID_PERUSER 64
enum { MGMT_ERR_EOK, MGMT_ERR_EUNKNOWN, MGMT_ERR_ENOMEM, MGMT_ERR_EINVAL, MGMT_ERR_ETIMEOUT, MGMT_ERR_ENOENT, MGMT_ERR_EBADSTATE, MGMT_ERR_EMSGSIZE, MGMT_ERR_ENOTSUP, MGMT_ERR_ECORRUPT, MGMT_ERR_EBUSY, MGMT_ERR_EACCESSDENIED };
struct smp_streamer;
typedef int (*mgmt_handler_fn)(struct smp_streamer *);
struct mgmt_handler { mgmt_handler_fn mh_read, mh_write; };
struct mgmt_group { const struct mgmt_handler *mg_handlers; uint16_t mg_handlers_count, mg_group_id; struct mgmt_group *next; };
void mgmt_register_group(struct mgmt_group *g);
#endif
