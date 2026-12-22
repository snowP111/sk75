// Tests für Sicherung und Profile – laufen gegen die nachgebaute Tastatur aus tastatur.js.
// Start: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Via, CMD } from "../docs/via.js";
import "./tastatur.js";
import { encode, decode } from "../docs/macros.js";
import { sammeln, pruefen, unterschiede, schreiben, alsText, dateiname, profileLesen, profilMerken, profilLoeschen } from "../docs/backup.js";

const { MockTransport } = globalThis.SK75Test;
const def = JSON.parse(readFileSync(new URL("../docs/sk75.json", import.meta.url)));

async function tastatur() {
  const t = new MockTransport(def, [[0, 0, 0, 0x29], [0, 0, 1, 0x3a]]);
  const befehle = [];
  const send = t.send.bind(t);
  t.send = (id, a) => { befehle.push(id); return send(id, a); };
  const via = new Via(t);
  const info = { rows: def.matrix.rows, cols: def.matrix.cols, layers: await via.layerCount(), macroCount: await via.macroCount(), macroSize: await via.macroSize() };
  return { via, info, befehle };
}

const speicher = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const kaputt = { getItem: () => { throw new Error("SecurityError"); }, setItem: () => { throw new Error("QuotaExceededError"); } };

test("sammeln liest Tasten aller Ebenen, Licht und Makros", async () => {
  const { via, info } = await tastatur();
  const d = await sammeln(via, info);
  assert.equal(d.format, "sk75-backup");
  assert.equal(d.tasten.length, 4);
  assert.equal(d.tasten[0][0][0], 0x29);
  assert.deepEqual(d.licht, { hell: 6, effekt: 1, tempo: 2, farbe: [0, 255] });
  assert.equal(d.makros.length, 16);
  assert.equal(d.makros[0], "Hallo SK75");
});

test("Datei-Text ist gültiges JSON und kommt unverändert zurück", async () => {
  const { via, info } = await tastatur();
  const d = await sammeln(via, info);
  const text = alsText(d);
  assert.deepEqual(JSON.parse(text), d);
  assert.match(text, /\[41,58,/); // eine Zeile je Tastenreihe
  assert.match(dateiname(new Date(2026, 11, 19)), /^sk75-2026-12-19\.json$/);
});

test("pruefen lehnt fremde und kaputte Dateien ab", async () => {
  const { via, info } = await tastatur();
  const d = await sammeln(via, info);
  assert.throws(() => pruefen({ foo: 1 }, info), /Keine SK75-Sicherung/);
  assert.throws(() => pruefen({ ...d, tasten: [...d.tasten, d.tasten[0]] }, info), /5 Ebenen/);
  assert.throws(() => pruefen({ ...d, tasten: [d.tasten[0].slice(1)] }, info), /passt nicht/);
  const falsch = structuredClone(d); falsch.tasten[0][0][0] = -1;
  assert.throws(() => pruefen(falsch, info), /Tastencode/);
  assert.throws(() => pruefen({ ...d, licht: { ...d.licht, hell: 300 } }, info), /hell/);
  assert.throws(() => pruefen({ ...d, makros: ["{Quatsch}"] }, info), /Unbekannte Taste/);
  assert.throws(() => pruefen({ ...d, makros: [...d.makros, "zu viel"] }, info), /mehr Makros/);
  assert.equal(pruefen(d, info), d);
  // Teil-Sicherung (nur Ebene 1, ohne Licht/Makros) ist erlaubt
  assert.ok(pruefen({ format: "sk75-backup", version: 1, tasten: [d.tasten[0]] }, info));
});

test("unterschiede findet genau die Änderungen", async () => {
  const { via, info } = await tastatur();
  const ist = await sammeln(via, info);
  assert.equal(unterschiede(ist, ist).anzahl, 0);
  const soll = structuredClone(ist);
  soll.tasten[2][1][3] = 0x04;
  soll.licht.effekt = 5;
  soll.licht.farbe = [128, 200];
  soll.makros[3] = "{Strg+C}";
  const d = unterschiede(ist, soll);
  assert.equal(d.anzahl, 4);
  assert.deepEqual(d.tasten, [{ ebene: 2, r: 1, c: 3, alt: 0, neu: 0x04 }]);
  assert.deepEqual(d.licht.map((l) => l.name), ["effekt", "farbe"]);
  assert.deepEqual(d.makros, [{ nr: 3, alt: "", neu: "{Strg+C}" }]);
});

test("schreiben ändert nur Unterschiede, danach stimmt die Tastatur", async () => {
  const { via, info, befehle } = await tastatur();
  const ist = await sammeln(via, info);
  const soll = structuredClone(ist);
  soll.tasten[0][0][0] = 0x35;
  soll.tasten[3][5][15] = 0x52;
  soll.licht.hell = 9;
  soll.makros[1] = "Gruß{Enter}".replace("ß", "ss");
  const diff = unterschiede(ist, soll);
  befehle.length = 0;
  const schritte = [];
  await schreiben(via, info, diff, soll, (n, g) => schritte.push(`${n}/${g}`));
  assert.equal(befehle.filter((b) => b === CMD.SET_KEY).length, 2);
  assert.equal(befehle.filter((b) => b === CMD.CUSTOM_SET).length, 1);
  assert.equal(befehle.filter((b) => b === CMD.CUSTOM_SAVE).length, 1);
  assert.ok(befehle.includes(CMD.MACRO_SET));
  assert.deepEqual(schritte, ["1/4", "2/4", "3/4", "4/4"]);
  const neu = await sammeln(via, info);
  assert.equal(unterschiede(neu, soll).anzahl, 0);
});

test("ohne Unterschiede wird nichts geschrieben", async () => {
  const { via, info, befehle } = await tastatur();
  const ist = await sammeln(via, info);
  befehle.length = 0;
  await schreiben(via, info, unterschiede(ist, ist), ist);
  assert.deepEqual(befehle, []);
});

test("Makro-Tasten ohne Namen gehen verlustfrei hin und zurück", () => {
  const bytes = encode("{0x2d}a{Strg+0x33}");
  assert.equal(decode(bytes), "{0x2d}a{Strg+0x33}");
});

test("Profile: speichern, überschreiben, löschen", () => {
  const s = speicher();
  assert.deepEqual(profileLesen(s), []);
  profilMerken("Arbeit", { a: 1 }, s);
  profilMerken("Spiel", { a: 2 }, s);
  const liste = profilMerken("Arbeit", { a: 3 }, s);
  assert.deepEqual(liste.map((p) => p.name), ["Arbeit", "Spiel"]);
  assert.deepEqual(profileLesen(s)[0].daten, { a: 3 });
  assert.deepEqual(profilLoeschen("Arbeit", s).map((p) => p.name), ["Spiel"]);
});

test("Profile: gesperrter oder kaputter Speicher wirft nie", () => {
  assert.deepEqual(profileLesen(kaputt), []);
  assert.equal(profilMerken("x", {}, kaputt), null);
  assert.equal(profilLoeschen("x", kaputt), null);
  // Ohne Argument: globalThis.localStorage fehlt oder wirft beim Zugriff
  Object.defineProperty(globalThis, "localStorage", { configurable: true, get() { throw new Error("SecurityError"); } });
  assert.deepEqual(profileLesen(), []);
  assert.equal(profilMerken("x", {}), null);
  delete globalThis.localStorage;
  const s = speicher();
  s.setItem("sk75-profile", "{kaputt");
  assert.deepEqual(profileLesen(s), []);
});
