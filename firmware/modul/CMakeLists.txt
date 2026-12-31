if(CONFIG_HIRTE_LICHT)
  # Auch die gepatchten Dateien der Vorlage binden <hirte/...> ein.
  zephyr_include_directories(include)
  zephyr_library_named(hirte_licht)
  zephyr_library_include_directories(
    ${APPLICATION_SOURCE_DIR}/include
    ${ZEPHYR_RAINY75_ZMK_MODULE_DIR}/src)
  zephyr_library_sources(
    src/bild.c
    src/bild_speicher.c
    src/bild_mgmt.c
    src/effekte.c
    src/usb_ruhe.c
    src/usb_ruhe_zmk.c)
endif()
