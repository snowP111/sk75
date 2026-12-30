// Findet Hirte noch einen Weg zu „Studio Unlock“? Reine Rechnung, ohne Tastatur.
import { test } from "node:test";
import assert from "node:assert/strict";
import { findeWeg, danach, aussperrung, ort } from "../docs/js/ausweg.js";
import { taste, zeige, DURCH, NICHTS } from "../docs/js/belegung.js";
import { ANZAHL, POS } from "../docs/js/tastatur.js";

const FREI = { v: "Studio Unlock", p1: 0, p2: 0 }, zu = (v, id, p2 = 0) => ({ v, p1: id, p2 }), mo = (id) => zu("Momentary Layer", id), A = taste(0x70004);
// ebenen: je Ebene { Aufdruck: Belegung }, auf der Basis sonst A, darüber sonst durchlässig
const karten = (...ebenen) => ebenen.map((x, id) => ({ id, tasten: Array.from({ length: ANZAHL }, (_, p) => Object.entries(x).find(([l]) => POS.get(l) === p)?.[1] ?? (id ? DURCH : A)) }));
const weg = (...e) => findeWeg(karten(...e))?.map(ort) ?? null;

test("Weg: direkt auf der Basis oder über jede Art von Ebenentaste", () => {
  assert.deepEqual(weg({ Esc: FREI }), ["Esc · Ebene 1"]);
  for (const v of ["Momentary Layer", "Toggle Layer", "To Layer", "Sticky Layer"]) assert.deepEqual(weg({ Fn: zu(v, 1) }, { Esc: FREI }), ["Fn · Ebene 1", "Esc · Ebene 2"], v);
  assert.ok(weg({ Fn: zu("Layer-Tap", 1, 0x7002c) }, { Esc: FREI }));
});
test("Kein Weg: Fn fehlt, Esc überschrieben, beides auf derselben Taste, falsche Ebene", () => {
  assert.equal(weg({}, { Esc: FREI }), null); assert.equal(weg({ Fn: mo(1) }, { Esc: A }), null); assert.equal(weg({ Fn: mo(2) }, { Esc: FREI }, {}), null); assert.equal(weg({ Fn: mo(9) }, { Esc: FREI }), null);
  for (const v of ["Momentary Layer", "Toggle Layer", "To Layer", "Sticky Layer"]) assert.equal(weg({ Esc: zu(v, 1) }, { Esc: FREI }), null, v);
});
test("Weg über Zwischenebenen", () => {
  assert.deepEqual(weg({ Fn: mo(1) }, { Strg: mo(2) }, { Esc: FREI }), ["Fn · Ebene 1", "Strg · Ebene 2", "Esc · Ebene 3"]);
  assert.ok(weg({ Fn: zu("Sticky Layer", 1) }, { Strg: zu("To Layer", 2) }, { Esc: FREI }));
  assert.equal(weg({ Fn: mo(1) }, { Fn: mo(2) }, { Esc: FREI }), null, "Fn wird schon gehalten");
  assert.ok(weg({ Fn: zu("To Layer", 1) }, { Fn: zu("To Layer", 2) }, { Esc: FREI }), "zweimal tippen geht");
  assert.ok(weg({ Fn: mo(1) }, { Strg: mo(2) }, { Fn: FREI }), "Strg hält Ebene 3, Fn ist nach dem Loslassen frei"); assert.equal(weg({ Fn: mo(1) }, { Strg: mo(2) }, { Strg: FREI }), null, "Unlock unter der gehaltenen Taste");
  assert.ok(weg({ Fn: mo(1) }, { Strg: zu("Toggle Layer", 2) }, { Fn: FREI }), "nach dem Loslassen ist Fn frei");
});
test("Durchlässig zählt mit der Belegung darunter, „ohne Funktion“ nicht", () => {
  assert.deepEqual(weg({ Fn: mo(1), Win: mo(2) }, { Esc: FREI }, {}), ["Fn · Ebene 1", "Esc · Ebene 2"]);
  assert.deepEqual(weg({ Fn: mo(2), Strg: mo(1) }, { Esc: FREI }, { Strg: NICHTS, Esc: A }), ["Strg · Ebene 1", "Esc · Ebene 2"]);
  assert.deepEqual(weg({ Fn: mo(1), Esc: A }, { Win: mo(2) }, { Esc: FREI }), ["Fn · Ebene 1", "Win · Ebene 2", "Esc · Ebene 3"]);
  assert.ok(weg({ Fn: zu("To Layer", 1), Win: mo(2) }, {}, { Esc: FREI }), "Win bleibt durch Ebene 2 hindurch erreichbar");
  assert.equal(weg({ Fn: mo(1) }, { Win: mo(2) }, { Esc: DURCH }), null); assert.equal(weg({ Fn: mo(1) }, { Win: { v: "", p1: 0, p2: 0 } }), null);
});
test("Text nennt die fehlende Taste, neue Ebenen zählen mit", () => {
  const alt = karten({ Fn: mo(1) }, { Esc: FREI }), text = (l) => aussperrung(danach(alt, l, [0, 1, 2, 3]), alt, zeige);
  assert.equal(text([]), null); assert.match(text([{ e: 0, p: POS.get("Fn"), b: A }]), /liegt auf Esc · Ebene 2, aber.*Es fehlt: Fn · Ebene 1 \(Ebene 2, solange gehalten\)\.$/); assert.match(text([{ e: 1, p: POS.get("Esc"), b: DURCH }]), /keiner Taste mehr.*Es fehlt: Esc · Ebene 2 \(Bearbeiten freigeben\)/);
  assert.equal(text([{ e: 1, p: POS.get("Esc"), b: A }, { e: 0, p: POS.get("Fn"), b: mo(3) }, { e: 3, p: 5, b: FREI }]), null);
  assert.equal(alt[0].tasten[POS.get("Fn")].p1, 1, "die geltende Belegung bleibt unberührt");
});
test("Auch bösartige Belegungen rechnen in kurzer Zeit", () => {
  const voll = (id) => ({ id, tasten: Array.from({ length: ANZAHL }, () => mo((id + 1) % 4)) }), t0 = performance.now(); assert.equal(findeWeg([0, 1, 2, 3].map(voll)), null); assert.ok(performance.now() - t0 < 5000, `${performance.now() - t0} ms`);
});
