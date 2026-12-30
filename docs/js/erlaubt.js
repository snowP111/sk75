// Was Hirte an die Tastatur senden darf. Alles andere wird vor dem Anschluss abgewiesen.
// Gruppe 64 (Rohzugriff auf den Speicher), Gruppe 1 (Firmware hochladen) und das Zurücksetzen von ZMK Studio
// fehlen hier mit Absicht: Damit ließe sich die Tastatur unbrauchbar machen.

export const LESEN = 0, SCHREIBEN = 2;

// Gruppe → Befehl → Vorgang
export const SMP_ERLAUBT = {
  65: { 0: SCHREIBEN, 1: SCHREIBEN, 2: SCHREIBEN, 3: LESEN }, // einzelne Tasten: set, fill, clear, info
  67: { 0: LESEN, 1: LESEN, 2: LESEN, 3: SCHREIBEN, 4: SCHREIBEN }, // Einstellungen: info, list, get, set, reset
};

// Bereich (Feldnummer in der Anfrage) → erlaubte Feldnummern darin
export const STUDIO_ERLAUBT = {
  3: { 1: "get_device_info", 2: "get_lock_state" },
  4: { 1: "list_all_behaviors", 2: "get_behavior_details" },
  5: { 1: "get_keymap", 2: "set_layer_binding", 3: "check_unsaved_changes", 4: "save_changes", 5: "discard_changes", 6: "get_physical_layouts", 9: "add_layer" },
};

export class NichtErlaubt extends Error {
  constructor(was) { super(`Hirte sendet das nicht: ${was}`); this.name = "NichtErlaubt"; }
}

// Prüft das fertige SMP-Paket, nicht die Absicht dahinter
export function pruefeSmp(paket) {
  const gruppe = paket[4] << 8 | paket[5], id = paket[7], laenge = paket[2] << 8 | paket[3];
  if (paket.length < 8 || laenge !== paket.length - 8) throw new NichtErlaubt("kaputtes Paket");
  const befehle = Object.hasOwn(SMP_ERLAUBT, gruppe) ? SMP_ERLAUBT[gruppe] : null;
  if (!befehle || !Object.hasOwn(befehle, id) || befehle[id] !== paket[0]) throw new NichtErlaubt(`Gruppe ${gruppe}, Befehl ${id}, Vorgang ${paket[0]}`);
  return paket;
}

function varint(b, i) {
  let n = 0, f = 1;
  for (;; i++) { if (i >= b.length) throw new NichtErlaubt("kaputte Anfrage"); n += (b[i] & 127) * f; f *= 128; if (b[i] < 128) return [n, i + 1]; }
}
function felder(b) {
  const aus = [];
  for (let i = 0; i < b.length;) {
    let kopf, wert; [kopf, i] = varint(b, i); [wert, i] = varint(b, i);
    const art = kopf & 7;
    if (art === 2) { if (i + wert > b.length) throw new NichtErlaubt("kaputte Anfrage"); aus.push([kopf >>> 3, b.subarray(i, i + wert)]); i += wert; }
    else if (art === 0) aus.push([kopf >>> 3, wert]);
    else throw new NichtErlaubt("unbekannter Aufbau");
  }
  return aus;
}
// Prüft die fertige Studio-Anfrage (ohne Rahmen): Nummer und genau ein erlaubter Befehl
export function pruefeStudio(bytes) {
  const teile = felder(bytes).filter(([f]) => f !== 1);
  if (teile.length !== 1 || !Object.hasOwn(STUDIO_ERLAUBT, teile[0][0]) || !(teile[0][1] instanceof Uint8Array)) throw new NichtErlaubt("unbekannter Studio-Bereich");
  const innen = felder(teile[0][1]), befehle = STUDIO_ERLAUBT[teile[0][0]];
  if (innen.length !== 1 || !Object.hasOwn(befehle, innen[0][0])) throw new NichtErlaubt(`Studio-Bereich ${teile[0][0]}, Befehl ${innen[0]?.[0]}`);
  return bytes;
}
