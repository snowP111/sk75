#ifndef STUB_LOG_H
#define STUB_LOG_H
extern int test_fehlermeldungen;
#define LOG_MODULE_REGISTER(...) extern int test_fehlermeldungen
#define LOG_ERR(...) ((void)test_fehlermeldungen++)
#define LOG_WRN(...) ((void)0)
#define LOG_INF(...) ((void)0)
#define LOG_DBG(...) ((void)0)
#endif
