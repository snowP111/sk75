# zmk-studio-ts-client

Nachrichtenformat und Rahmen für den Tasten-Anschluss (ZMK Studio, Protobuf).

| Paket | Version | Lizenz | Quelle |
|---|---|---|---|
| @zmkfirmware/zmk-studio-ts-client | 0.0.18 | MIT | https://github.com/zmkfirmware/zmk-studio-ts-client |
| protobufjs (nur „minimal“) samt @protobufjs/* | 7.6.6 | BSD-3-Clause | https://github.com/protobufjs/protobuf.js |
| long | 5.3.2 | Apache-2.0 | https://github.com/dcodeIO/long.js |

Unverändert von npm geholt und zu einer Datei gebündelt, damit die Seite nichts aus dem Internet nachlädt:

```
echo 'export { Request, Response } from "@zmkfirmware/zmk-studio-ts-client/studio";
export { get_encoder, get_decoder } from "@zmkfirmware/zmk-studio-ts-client/framing";' > huelle.js
npx esbuild@0.28.2 huelle.js --bundle --format=esm --target=es2022 --legal-comments=none --outfile=zmk-studio-ts-client.js
```

Aufbau der Verbindung, Zeitgrenzen und Fehlertexte sind eigener Code (`docs/js/studio.js`), weil der Client
ohne Antwort endlos wartet.
