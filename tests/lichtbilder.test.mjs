// Lichtbilder (Gruppe 72), alte Profile und neue Effekte, mit hirte-2 und mit v0.5.1. Start: node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import "./nachbau.js";
import { Geraet } from "../docs/js/geraet.js";
import { Protokoll } from "../docs/js/protokoll.js";
import { paket } from "../docs/js/smp.js";
import { pruefeSmp, SMP_ERLAUBT, NichtErlaubt } from "../docs/js/erlaubt.js";
import { bildZuFeldern, bildAusFeldern, gleichesBild, bleibende, merkeBildtasten, sucheBildtaste, kenntBildtasten, bildtaste, fnListe } from "../docs/js/bilder.js";
import { alsText, liesDatei, tastenUnterschiede, wertUnterschiede, pruefeProfil, Ablage, ladeProfile, sichereProfile } from "../docs/js/profile.js";
import { zeige, taste, DURCH, NICHTS, auswahl } from "../docs/js/belegung.js";
import { zeigWert, NAMEN } from "../docs/js/einstellungen.js";
import { Effekte, effektname } from "../docs/js/effekte.js";
import { T, POS } from "../docs/js/tastatur.js";

const { Tastatur, FX2 } = globalThis.SK75Nachbau, pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function verbinde(o = {}, g = {}) {
  const t = new Tastatur({ freigegeben: true, gesperrt: false, firmware: "hirte-2", speichernNach: 40, nochmalNach: 40, ...o }), protokoll = new Protokoll(); t.ports = [t.konsole, t.studio]; // Konsole zuerst, spart die Wartezeit beim Erkennen
  const geraet = new Geraet({ serial: t.serial, protokoll, puls: 0, ...g });
  const scan = await geraet.scanne({ fragen: false }); return { t, g: geraet, protokoll, scan };
}
const sauber = (t) => assert.deepEqual(t.verboten, []);
const bis = async (f, ms = 3000) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await pause(10)) if (await f()) return true; return false; };
const ROT = { rest: null, farben: { [POS.get("W")]: "#ff0000", 81: "#0000ff" } }, GRUND = { rest: "#102030", farben: {} };
const felder = (o = {}) => ({ s: 1, ...bildZuFeldern(ROT), ...o });

test("Erkennen: hirte-2 ja, v0.5.1, stumm und fremde Protokollversion nein, sonst läuft alles", async () => {
  let { t, g } = await verbinde(); assert.deepEqual(g.bilder, { used: 0, sel: 0, wait: false, err: 0, plaetze: [null, null, null, null] }); sauber(t);
  for (const [o, warum] of [[{ firmware: "v0.5.1" }, /kann diese Firmware nicht/], [{ protokoll72: 2 }, /Protokoll 2/]]) {
    let protokoll; ({ t, g, protokoll } = await verbinde(o)); assert.equal(g.bilder, null); assert.match(g.bildGrund, warum); assert.ok(g.lesbar && g.wert("rgb.effect") === "solid"); assert.equal(protokoll.zeilen.filter((z) => z.art === "fehler").length, 0);
    await g.lichtSetze(T.map(() => [1, 2, 3])); assert.ok(t.host); await g.setze("rgb.effect", "wave"); assert.deepEqual(t.smp.filter((x) => x.gruppe === 72).map((x) => x.id), [0]); await assert.rejects(g.schreibeBild(1, ROT)); await g.trenne(); sauber(t);
  }
  t = new Tastatur({ freigegeben: true, gesperrt: false, firmware: "hirte-2" }); t.stoerung.stumm72 = true; g = new Geraet({ serial: t.serial, protokoll: new Protokoll(), puls: 0 }); await g.scanne({ fragen: false }); assert.equal(g.bilder, null); assert.ok(g.lesbar && g.konsole);
});
test("Sperrliste: Gruppe 72 nur mit richtigem Platz, richtiger Länge und echten Tasten", () => {
  const ok = [[0, 0, {}], [0, 1, { s: 4 }], [2, 2, felder()], [2, 3, { s: 1 }], [2, 4, { s: 0 }], [2, 4, { s: 4 }]]; for (const [op, id, a] of ok) pruefeSmp(paket(op, 72, 1, id, a));
  const set = (t) => { const s = new Uint8Array(11); s[t >> 3] = 1 << (t & 7); return s; }; pruefeSmp(paket(2, 72, 1, 2, felder({ set: set(81) })));
  const schlecht = [[0, 0, { s: 1 }], [0, 1, {}], [0, 1, { s: 0 }], [0, 1, { s: 5 }], [2, 3, { s: 0 }], [2, 3, { s: 5 }], [2, 3, { s: "1" }], [2, 3, { s: 1, x: 1 }], [2, 4, { s: 5 }], [2, 4, { s: -1 }], [2, 4, { s: true }], [2, 2, { s: 1 }], [2, 2, felder({ s: 0 })], [2, 2, felder({ s: 5 })], [2, 2, felder({ rest: new Uint8Array(4) })], [2, 2, felder({ set: new Uint8Array(10) })], [2, 2, felder({ px: new Uint8Array(249) })], [2, 2, felder({ px: Array(246).fill(0) })], [2, 2, felder({ mehr: 1 })],
    ...[82, 83, 87].map((x) => [2, 2, felder({ set: set(x) })]), [2, 0, {}], [2, 1, { s: 1 }], [0, 2, felder()], [0, 3, { s: 1 }], [2, 5, {}]];
  for (const [op, id, a] of schlecht) assert.throws(() => pruefeSmp(paket(op, 72, 1, id, a)), NichtErlaubt, `${id}/${op} ${JSON.stringify(a).slice(0, 60)}`);
  const roh = (...k) => pruefeSmp(Uint8Array.from([2, 0, 0, k.length, 0, 72, 1, 3, ...k])); roh(0xa1, 0x61, 0x73, 1);
  for (const k of [[0xa2, 0x61, 0x73, 1, 0x61, 0x73, 2], [0xa1, 0x61, 0x73, 1, 0], [0xa1, 0x61, 0x73, 0x18, 1], [0xbf, 0x61, 0x73, 1, 0xff], [], [0x81, 1], [0xa1, 0x61]]) assert.throws(() => roh(...k), NichtErlaubt, k.join());
});
test("Gesperrt bleiben Gruppe 64, Firmware hochladen und Neustart, mit jedem Inhalt", () => {
  assert.deepEqual(Object.keys(SMP_ERLAUBT), ["65", "67", "72"]);
  for (const g of [0, 1, 64]) for (let id = 0; id < 256; id++) for (const op of [0, 2]) for (const a of [{}, { s: 1 }, { off: 0, data: new Uint8Array(4) }]) assert.throws(() => pruefeSmp(paket(op, g, 1, id, a)), NichtErlaubt, `${g}/${id}`);
});
test("Bildformat: hin und zurück, Tasten ohne eigene Farbe zählen nicht", () => {
  for (const b of [ROT, GRUND, { rest: null, farben: {} }, { rest: "#ffffff", farben: { 0: "#000000" } }]) assert.deepEqual(bildAusFeldern(bildZuFeldern(b)), b);
  assert.ok(gleichesBild({ rest: "#000000", farben: {} }, { rest: null, farben: {} })); assert.ok(!gleichesBild(ROT, GRUND)); assert.ok(!gleichesBild(null, { rest: null, farben: {} })); assert.throws(() => bildAusFeldern({ rest: new Uint8Array(3), set: new Uint8Array(11), px: new Uint8Array(3) }));
  assert.deepEqual([[1, 2, 3, 4], [2], [1, 2], [1, 3, 4], [2, 3, 4]].map(fnListe), ["Fn + 1 bis 4", "Fn + 2", "Fn + 1 und 2", "Fn + 1, 3 und 4", "Fn + 2 bis 4"]);
});
test("Ablegen, zeigen, ersetzen, löschen: gespeichert erst, wenn die Tastatur es meldet", async () => {
  const { t, g } = await verbinde({ speichernNach: 120 }); assert.equal(await g.schreibeBild(2, ROT), true); assert.deepEqual(g.bilder.plaetze[1], ROT); assert.equal(g.bilder.wait, true); assert.equal(g.bilder.sel, 0, "Schreiben wählt nicht"); assert.equal(t.flash.bilder[1], null);
  await pause(180); await g.pruefeBilder(); assert.equal(g.bilder.wait, false); assert.ok(t.flash.bilder[1]); assert.equal(t.flash.geschrieben, 1);
  await g.schreibeBild(2, ROT); assert.equal(g.bilder.wait, false, "dasselbe Bild schont den Speicher");
  assert.equal(await g.waehleBild(2), true); await assert.rejects(g.waehleBild(3), /Platz ist leer/); assert.equal(g.bilder.sel, 2);
  await g.setze("rgb.val", 100); await g.setze("rgb.on", true); assert.equal(g.bilder.sel, 2, "Helligkeit und An/Aus behalten das Bild"); await g.setze("rgb.effect", "solid"); assert.equal(g.bilder.sel, 0, "auch derselbe Effekt verlässt es");
  await g.waehleBild(2); assert.equal(await g.loescheBild(2), true); assert.equal(g.bilder.sel, 0); assert.equal(g.bilder.used, 0); assert.equal(await g.loescheBild(2), true, "schon leer ist auch gut"); await pause(200); assert.equal(t.flash.bilder[1], null); sauber(t);
});
test("Puls: Fn-Taste und Ende des Speicherns werden bemerkt, das Protokoll läuft nicht voll", async () => {
  const { t, g, protokoll } = await verbinde({}, { puls: 15 }); let n = 0; g.beiWechsel = () => n++; await g.schreibeBild(1, ROT); assert.ok(await bis(() => !g.bilder.wait)); t.fnBild(1); assert.ok(await bis(() => g.bilder.sel === 1)); t.fnBild(1); assert.ok(await bis(() => g.bilder.sel === 0)); t.fnBild(4); t.fnBild(1); await bis(() => g.bilder.sel === 1); t.fnEnter(); assert.ok(await bis(() => g.bilder.sel === 0)); assert.equal(g.wert("rgb.effect"), "solid", "erster Druck führt nur zurück");
  await bis(() => !g.bilder.wait); await pause(60); const vorher = protokoll.zeilen.length, m = n; await pause(150); assert.ok(protokoll.zeilen.length <= vorher + 4, `${protokoll.zeilen.length - vorher} neue Zeilen`); assert.equal(n, m, "ohne Änderung kein Neuzeichnen"); await g.trenne(); sauber(t);
});
test("Speicherfehler: bleibt offen, nennt den Fehler, noch einmal wählen stößt es neu an", async () => {
  const { t, g } = await verbinde({ speichernNach: 10, nochmalNach: 10 }); t.stoerung.flash = -28; await g.schreibeBild(1, ROT); await pause(120); await g.pruefeBilder(); assert.ok(g.bilder.wait); assert.equal(g.bilder.err, -28);
  t.stoerung.flash = 0; await pause(60); await g.pruefeBilder(); assert.ok(g.bilder.wait, "nach vier Versuchen ist Ruhe"); await g.waehleBild(g.bilder.sel); await pause(40); await g.pruefeBilder(); assert.equal(g.bilder.wait, false); assert.equal(g.bilder.err, 0); sauber(t);
});
test("Kabel gezogen beim Speichern: Akku hält, Strom weg oder Paket nicht angekommen", async () => {
  for (const [was, da] of [["akku", true], ["strom", false], ["paket", false]]) {
    const { t, g } = await verbinde({ speichernNach: 60 }); if (was === "paket") t.stoerung.abziehenBeiBild = true;
    const lauf = g.schreibeBild(3, ROT); if (was === "paket") await assert.rejects(lauf); else { await lauf; assert.ok(g.bilder.wait); t.ziehAb(); } await pause(10); assert.equal(g.bilder, null);
    t.steckAn({ neustart: was === "strom" }); await pause(100); await g.scanne({ fragen: false }); assert.equal(g.bilder.wait, false); assert.equal(gleichesBild(g.bilder.plaetze[2], ROT), da, was); sauber(t);
  }
});
test("Neustart: gewähltes Bild kommt wieder, Bild allein bleibt ungewählt", async () => {
  const { t, g } = await verbinde({ speichernNach: 10 }); await g.schreibeBild(1, ROT); await g.schreibeBild(4, GRUND); await g.waehleBild(4); await pause(40); t.ziehAb(); t.steckAn({ neustart: true }); await g.scanne({ fragen: false }); assert.equal(g.bilder.sel, 4); assert.deepEqual(g.bilder.plaetze, [ROT, null, null, GRUND]); sauber(t);
});

test("Tasten: Bildtasten haben Namen, sind belegbar und auffindbar", async () => {
  const { t, g } = await verbinde(), p = POS.get("2"); assert.equal(zeige(g.ebenen[1].tasten[p], g.verhalten).t, "Lichtbild 2 zeigen"); assert.equal(zeige(bildtaste(3)).l, "Bild 3", "auch ohne Verbindung"); assert.equal(zeige({ v: "RGB & Battery", p1: 8, p2: 0 }).l, "Akku"); assert.ok(kenntBildtasten(g.verhalten)); assert.equal(auswahl(g.verhalten, [0, 1]).licht.length, 13);
  assert.deepEqual(sucheBildtaste(g.ebenen, 2), { fn: true }); assert.deepEqual(sucheBildtaste(null, 2), { fn: true }); await g.schreibeTasten([{ e: 1, p, b: DURCH }]); assert.equal(sucheBildtaste(g.ebenen, 2), null); await g.schreibeTasten([{ e: 1, p: 40, b: bildtaste(2) }]); assert.deepEqual(sucheBildtaste(g.ebenen, 2), { e: 1, p: 40 }); sauber(t);
  const alt = await verbinde({ firmware: "v0.5.1" }); assert.ok(!kenntBildtasten(alt.g.verhalten)); const r = await alt.g.schreibeTasten([{ e: 1, p, b: bildtaste(2) }]); assert.equal(r.abgelehnt[0].grund, "Wert ungültig");
});
test("Alte Profile: Durchlässig auf Fn + 1 bis 4 lässt die Bildtasten stehen, Selbstbelegtes gilt", async () => {
  const neu = (await verbinde()).g.ebenen.map((e) => e.tasten), alt = (await verbinde({ firmware: "v0.5.1" })).g.ebenen.map((e) => e.tasten), s = { schuetze: true };
  assert.equal(tastenUnterschiede(neu, alt).length, 4, "ohne Schutz gingen sie verloren"); assert.deepEqual(tastenUnterschiede(neu, alt, s), []); assert.deepEqual(bleibende(neu, alt), [1, 2, 3, 4]); assert.deepEqual(bleibende(neu, [alt[0]]), [1, 2, 3, 4], "fehlende Ebene");
  const eigen = structuredClone(alt); eigen[1][POS.get("1")] = taste(0x70004); eigen[1][POS.get("2")] = NICHTS; eigen[1][POS.get("5")] = taste(0x70005); assert.deepEqual(tastenUnterschiede(neu, eigen, s).map((x) => x.p), [16, 17, 20]); assert.deepEqual(bleibende(neu, eigen), [3, 4]);
  const um = structuredClone(neu); um[1][POS.get("1")] = taste(0x70009); assert.deepEqual(tastenUnterschiede(um, alt, s).map((x) => x.p), [16], "auf der Tastatur schon umbelegt: Das Profil gilt"); const tausch = structuredClone(neu); tausch[1][POS.get("1")] = bildtaste(2); assert.deepEqual(tastenUnterschiede(tausch, alt, s).map((x) => x.p), [16]);
  assert.deepEqual(tastenUnterschiede(neu, merkeBildtasten(structuredClone(alt), [1, 2, 3, 4])), []); assert.deepEqual(tastenUnterschiede(neu, merkeBildtasten([structuredClone(alt[0])], [2])).filter((x) => x.p === 17), []);
  assert.deepEqual(tastenUnterschiede(alt, neu, { ohneBilder: true }), [], "neues Profil auf v0.5.1"); assert.deepEqual(tastenUnterschiede(alt, alt, s), []); assert.deepEqual(bleibende(alt, alt), []);
});
test("Datei: neue Profile und „Alles als Datei“ tragen Lichtbilder, alte Dateien laden wie bisher", () => {
  const ebene = () => T.map(() => ({ ...DURCH })), p = pruefeProfil({ name: "Neu", tasten: [ebene(), ebene()], bildtasten: true, einstellungen: {}, bilder: [ROT, null, GRUND, null], bild: 3 }), t = alsText([p], [], null, [null, ROT, null, null]), r = liesDatei(t);
  for (const k of ["bilder", "bild", "bildtasten"]) assert.deepEqual(r.profile[0][k], p[k], k); assert.deepEqual(r.bilder, [null, ROT, null, null]); assert.match(t, /"W":"#ff0000"/); assert.deepEqual(liesDatei(alsText([], [], null, [ROT, null, null, null])).bilder[0], ROT);
  const alt = liesDatei(alsText([pruefeProfil({ name: "Alt", tasten: [ebene()], einstellungen: {} })])); assert.deepEqual([alt.bilder, alt.profile[0].bilder, alt.profile[0].bild, alt.profile[0].bildtasten], [null, null, 0, false]);
  const d = JSON.parse(t), mit = (f) => { const x = structuredClone(d); f(x, x.profile[0]); return JSON.stringify(x); }; for (const f of [(x) => (x.lichtbilder = [null]), (x) => (x.lichtbilder = "x"), (x) => (x.lichtbilder[0] = 5), (x) => (x.lichtbilder[1].farben.W = "rot"), (x, q) => (q.lichtbilder[0].farben.Quatsch = "#ffffff"), (x) => { x.profile = []; x.lichtbilder = [null, null, null, null]; }]) assert.throws(() => liesDatei(mit(f)));
  assert.equal(liesDatei(mit((x, q) => (q.gewaehltesBild = 2))).profile[0].bild, 0, "leerer Platz ist nicht gewählt");
  const m = new Map(), a = new Ablage({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }); sichereProfile(a, [p]); assert.deepEqual(ladeProfile(a)[0], p);
});
test("Einstellungen: Licht aus bei schlafendem PC heißt verständlich, v0.5.1 kennt es nicht", async () => {
  const { t, g } = await verbinde(); assert.match(NAMEN["rgb.usb_off"].n, /^Licht aus, wenn der PC schläft oder aus ist$/); assert.equal(zeigWert("rgb.usb_off_s", 10), "10 s"); assert.equal(zeigWert("rgb.usb_off_s", 60), "1 min"); assert.equal(await g.setze("rgb.usb_off_s", 30), true); assert.equal(await g.setze("rgb.usb_off", false), true); assert.equal(g.bilder.sel, 0); sauber(t);
  const alt = await verbinde({ firmware: "v0.5.1" }); assert.deepEqual(wertUnterschiede(alt.g.werte, { "rgb.usb_off": true, "rgb.effect": "fire" }).weg.length, 2);
});
test("Effekte: Namen, und die Vorschau rechnet wie die Firmware", async () => {
  const { g } = await verbinde(); assert.deepEqual(g.info.fx, FX2); assert.deepEqual(FX2.slice(12).map(effektname), ["Matrix", "Feuer", "Schlange", "Treibsand"]); assert.equal(await g.setze("rgb.cycle", FX2.slice(4)), true); assert.equal(await g.setze("rgb.boot_effect", "snake"), true);
  // Prüfsummen aus firmware/modul/src/effekte.c mit color.c und led_map.c der Vorlage, am Rechner übersetzt: je 600 Bilder nacheinander, Farbton 140, Sättigung 230
  for (const [speed, val, soll] of [[32, 200, ["60ef9e5c9f810128", "e076f2d53316e67d", "f3ab174a5121aec1", "86c05427b501589b"]], [255, 255, ["6881c9db2f48b3ff", "188ecf8c4d77b57a", "acf7159614a7a0f4", "36a552d24c0fb441"]]]) {
    const e = new Effekte(); let t = 0; FX2.slice(12).forEach((effect, i) => { const s = createHash("sha256"); for (let n = 0; n < 600; n++) s.update(e.rechne({ on: true, effect, hue: 140, sat: 230, val, speed }, (t += .02))); assert.equal(s.digest("hex").slice(0, 16), soll[i], effect); });
  }
  for (const effect of FX2.slice(12)) { const e = new Effekte(), L = { on: true, effect: "solid", hue: 0, sat: 255, val: 200, speed: 32 }; e.rechne(L, 1); assert.ok(e.rechne({ ...L, effect }, 1).filter((x) => x > 20).length > 5, `${effect}: auch bei „Weniger Bewegung“ etwas zu sehen`); }
});
