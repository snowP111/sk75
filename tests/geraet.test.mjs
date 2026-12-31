// Protokoll und Gerätemodell gegen die nachgebaute Tastatur. Start: node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import "./nachbau.js";
import { Geraet } from "../docs/js/geraet.js";
import { Protokoll } from "../docs/js/protokoll.js";
import { cborPacke, cborLies } from "../docs/js/cbor.js";
import { huelle, paket, Auspacker, crc16 } from "../docs/js/smp.js";
import { rahme, Entrahmer } from "../docs/js/studio.js";
import { pruefeSmp, pruefeStudio, SMP_ERLAUBT, STUDIO_ERLAUBT, NichtErlaubt } from "../docs/js/erlaubt.js";
import { Request } from "../docs/vendor/zmk-studio/zmk-studio-ts-client.js";
import { T, POS } from "../docs/js/tastatur.js";
import { taste, zeige, auswahl, halten, mitMods } from "../docs/js/belegung.js";

const { Tastatur, original } = globalThis.SK75Nachbau;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function verbinde(o = {}, g = {}) {
  const t = new Tastatur({ freigegeben: true, gesperrt: false, ...o }), protokoll = new Protokoll();
  const geraet = new Geraet({ serial: t.serial, protokoll, puls: 0, ...g });
  const scan = await geraet.scanne({ fragen: true });
  return { t, geraet, protokoll, scan };
}
const sauber = (t) => assert.deepEqual(t.verboten, []);

test("CBOR: hin und zurück, auch mit offenen Längen", () => {
  const w = { k: "rgb.hue", v: 200, l: ["a", "ä"], n: -5, t: true, x: null, b: Uint8Array.from([1, 2]), g: 70000 };
  assert.deepEqual({ ...cborLies(cborPacke(w)) }, w);
  assert.deepEqual({ ...cborLies(Uint8Array.from([0xbf, 0x61, 0x61, 0x9f, 1, 2, 0xff, 0xff])) }, { a: [1, 2] });
  for (const k of [[], [0xbf], [0x62, 0x61], [0xff], [0x5b, 255, 255, 255, 255, 255, 255, 255, 255]]) assert.throws(() => cborLies(Uint8Array.from(k)));
});
test("Konsole: Hülle, Prüfsumme, Zeilenlänge, Meldungen dazwischen, beliebig zerteilt", () => {
  assert.equal(crc16([..."123456789"].map((c) => c.charCodeAt(0))), 0x31c3);
  const p = paket(2, 65, 7, 0, { px: new Uint8Array(192) }), h = huelle(p);
  for (const z of String.fromCharCode(...h).split("\n")) assert.ok(z.length <= 126);
  const alles = [...new TextEncoder().encode("<inf> Meldung\r\n"), ...h, ...new TextEncoder().encode("noch eine\n"), ...h];
  for (const n of [1, 7, 64, 9999]) { const a = new Auspacker(), aus = []; for (let i = 0; i < alles.length; i += n) aus.push(...a.nimm(alles.slice(i, i + n))); assert.equal(aus.length, 2); assert.deepEqual([...aus[1]], [...p]); assert.equal(a.meldungen, 2); }
  const kaputt = h.slice(); kaputt[10] ^= 1; const a = new Auspacker(); assert.equal(a.nimm(kaputt).length, 0); assert.ok(a.kaputt > 0);
});
test("Studio: Rahmen mit Schutzzeichen, Müll davor", () => {
  const p = Uint8Array.from([1, 0xab, 0xac, 0xad, 2]), r = rahme(p);
  assert.deepEqual([...r], [0xab, 1, 0xac, 0xab, 0xac, 0xac, 0xac, 0xad, 2, 0xad]);
  assert.deepEqual([...new Entrahmer().nimm([9, 9, 0xad, ...r, 5, ...r])].map((x) => [...x]), [[...p], [...p]]);
});

test("Nur erlaubte Gruppen und Befehle: SMP, alle übrigen werden abgewiesen", () => {
  let ja = 0; const BILD = { 1: { s: 1 }, 2: { s: 1, rest: new Uint8Array(3), set: new Uint8Array(11), px: new Uint8Array(246) }, 3: { s: 4 }, 4: { s: 0 } };
  for (let g = 0; g < 300; g++) for (let id = 0; id < 12; id++) for (const op of [0, 1, 2, 3]) {
    const p = paket(op, g, 1, id, g === 72 ? BILD[id] ?? {} : {}), soll = SMP_ERLAUBT[g]?.[id] === op;
    if (soll) { pruefeSmp(p); ja++; } else assert.throws(() => pruefeSmp(p), NichtErlaubt, `${g}/${id}/${op}`);
  }
  assert.equal(ja, 14);
  assert.deepEqual(Object.keys(SMP_ERLAUBT), ["65", "67", "72"]);
  assert.throws(() => pruefeSmp(paket(0, 64, 1, 0, {}))); assert.throws(() => pruefeSmp(paket(2, 1, 1, 1, {})), "Firmware hochladen");
  const lang = paket(0, 67, 1, 0, {}); assert.throws(() => pruefeSmp(Uint8Array.from([...lang, 1, 2])));
});
test("Nur erlaubte Befehle: Studio, vor allem nie zurücksetzen", () => {
  const b = (o) => Request.encode({ requestId: 1, ...o }).finish();
  pruefeStudio(b({ keymap: { getKeymap: true } }));
  for (const o of [{ core: { resetSettings: true } }, { core: { lock: true } }, { keymap: { setActivePhysicalLayout: 1 } }, { keymap: { removeLayer: { layerIndex: 1 } } }, { keymap: { moveLayer: { startIndex: 0, destIndex: 1 } } }, { keymap: { restoreLayer: { layerId: 1, atIndex: 1 } } }, { keymap: { setLayerProps: { layerId: 1, name: "x" } } }, {}]) assert.throws(() => pruefeStudio(b(o)), NichtErlaubt);
  const zwei = Uint8Array.from([...b({ keymap: { getKeymap: true } }), ...b({ core: { resetSettings: true } }).slice(2)]); assert.throws(() => pruefeStudio(zwei), NichtErlaubt);
  assert.deepEqual(Object.values(STUDIO_ERLAUBT).flatMap((x) => Object.values(x)).filter((n) => /reset|remove|move|lock$/.test(n)), []);
});
test("Jeder Schreibweg zum Anschluss geht durch die Prüfung", () => {
  const ordner = new URL("../docs/js/", import.meta.url);
  for (const f of readdirSync(ordner)) {
    const s = readFileSync(new URL(f, ordner), "utf8");
    if (f !== "leitung.js") assert.ok(!/\.getWriter\(|port\.writable/.test(s), f);
    for (const z of s.split("\n").filter((x) => /leitung\.schreibe/.test(x))) assert.ok(/pruefeSmp|huelle\(p\)|schreibe\(b\)/.test(z), `${f}: ${z}`);
    assert.ok(!/fetch\(|XMLHttpRequest|WebSocket|sendBeacon|innerHTML|insertAdjacentHTML|outerHTML|document\.write/.test(s), f);
  }
});

test("Scan: erkennt beide Anschlüsse in jeder Reihenfolge und liest alles", async () => {
  for (const dreh of [false, true]) {
    const t0 = new Tastatur(); const ports = dreh ? [t0.konsole, t0.studio] : [t0.studio, t0.konsole];
    Object.assign(t0, { ports, gesperrt: false });
    const g = new Geraet({ serial: t0.serial, protokoll: new Protokoll(), puls: 0 }), s = await g.scanne();
    assert.equal(t0.gefragt, 2); assert.deepEqual(s.fehlt, []); assert.equal(s.zeilen.length, 2);
    assert.equal(g.name, "Womier SK75"); assert.equal(g.layout, "Womier SK75 ISO DE"); assert.ok(g.lesbar);
    assert.equal(g.werte.size, 24); assert.equal(g.wert("rgb.effect"), "solid"); assert.equal(g.werte.get("kb.os_keys").nurLesen, true);
    assert.equal(g.ebenen.length, 2); assert.equal(g.ebenen[0].tasten.length, 82); assert.equal(g.ungesichert, false);
    g.ebenen[0].tasten.forEach((b, i) => { const z = zeige(b, g.verhalten); assert.equal(z.l, T[i].l, `Taste ${i}`); });
    assert.equal(zeige(g.ebenen[1].tasten[POS.get("F4")], g.verhalten).t, "2,4-GHz-Stick, halten koppelt"); assert.equal(zeige(g.ebenen[1].tasten[POS.get("B")], g.verhalten).l, "Akku");
    await g.trenne(); assert.ok(!g.verbunden); assert.ok(!t0.konsole.offen && !t0.studio.offen); sauber(t0);
  }
});
test("Scan: gesperrt, dann Fn + Esc", async () => {
  const { t, geraet: g } = await verbinde({ gesperrt: true });
  assert.ok(g.verbunden && g.gesperrt && !g.lesbar); assert.equal(g.ebenen, null);
  await assert.rejects(g.schreibeTasten([{ e: 0, p: 1, b: taste(0x70004) }]), /Fn \+ Esc/); assert.equal(t.gesetzt, 0);
  t.entsperre(); await pause(60); assert.ok(g.lesbar); t.sperre(); await pause(10); assert.ok(!g.lesbar); sauber(t);
});
test("Scan: falsche, belegte und fremde Anschlüsse sagen, was los ist", async () => {
  let t = new Tastatur({ freigegeben: true, name: "Corne", gesperrt: false }), g = new Geraet({ serial: t.serial, protokoll: new Protokoll(), puls: 0 }), s = await g.scanne();
  assert.match(s.zeilen.find((z) => z.zustand === "fremd").text, /Corne/); assert.ok(!g.studio);
  t = new Tastatur({ freigegeben: true }); t.studio.belegt = true; g = new Geraet({ serial: t.serial, protokoll: new Protokoll(), puls: 0 }); s = await g.scanne(); assert.equal(s.zeilen[0].zustand, "belegt"); assert.ok(g.konsole && !g.studio); assert.deepEqual(s.fehlt, ["studio"]);
  t = new Tastatur({ freigegeben: true, gruppe67: false }); g = new Geraet({ serial: t.serial, protokoll: new Protokoll(), puls: 0 }); s = await g.scanne(); assert.match(s.zeilen.find((z) => z.zustand === "ungeeignet").text, /OTA Bridge/); assert.ok(!g.konsole && g.studio); sauber(t);
  t = new Tastatur(); t.waehle = () => t.konsole; g = new Geraet({ serial: t.serial, protokoll: new Protokoll(), puls: 0 }); s = await g.scanne(); assert.ok(s.doppelt); assert.ok(g.konsole);
  t = new Tastatur(); t.waehle = () => null; g = new Geraet({ serial: t.serial, protokoll: new Protokoll(), puls: 0, hid: original }); s = await g.scanne(); assert.ok(s.abgebrochen && s.original && !g.verbunden); assert.equal(t.smp.length + t.rpc.length, 0);
  await assert.rejects(new Geraet({ serial: undefined, protokoll: new Protokoll() }).scanne(), /Chrome oder Edge/);
});
test("Nur ISO-DE: ANSI und andere Tastenzahl werden nicht beschrieben", async () => {
  for (const o of [{ layout: "Womier SK75 ANSI", tasten: 81 }, { tasten: 81 }]) { const { t, geraet: g } = await verbinde(o); assert.ok(!g.passt && !g.lesbar); await assert.rejects(g.schreibeTasten([{ e: 0, p: 0, b: taste(0x70004) }])); assert.equal(t.gesetzt, 0); }
});
test("Zwei Tabs: Der zweite bekommt eine Meldung, nach dem Trennen geht es", async () => {
  const halter = { frei: true, schlange: [], request(n, o, f) { const lauf = () => { this.frei = false; return Promise.resolve(f({})).finally(() => { this.frei = true; this.schlange.shift()?.(); }); }; if (this.frei) return lauf(); if (o.ifAvailable) return Promise.resolve(f(null)); return new Promise((ja) => this.schlange.push(() => ja(lauf()))); } };
  const t = new Tastatur({ freigegeben: true, gesperrt: false }), a = new Geraet({ serial: t.serial, protokoll: new Protokoll(), puls: 0, locks: halter }), b = new Geraet({ serial: t.serial, protokoll: new Protokoll(), puls: 0, locks: halter });
  await a.scanne(); const vorher = t.smp.length; await assert.rejects(b.scanne(), (e) => e.art === "tab"); assert.equal(t.smp.length, vorher);
  const wartet = b.scanne({ uebernehmen: 2000 }); await a.trenne(); await wartet; assert.ok(b.lesbar); await b.trenne();
});

test("Schreiben: je Taste zurücklesen, dann dauerhaft speichern", async () => {
  const { t, geraet: g } = await verbinde(), durch = []; t.rpc.length = 0;
  const l = [{ e: 0, p: POS.get("Feststell"), b: taste(0x70029) }, { e: 1, p: POS.get("S"), b: mitMods(taste(0x70016), 1) }, { e: 0, p: POS.get("S"), b: halten(taste(0x70016), taste(0x700e0)) }];
  const r = await g.schreibeTasten(l, (x) => { assert.deepEqual(t.gilt(x.e, x.p), [x.b.v, x.b.p1, x.b.p2]); durch.push(x.p); });
  assert.deepEqual(r, { ok: 3, abgelehnt: [], abbruch: null, dauerhaft: true }); assert.equal(durch.length, 3);
  assert.deepEqual(t.rpc.map((x) => x.feld), [2, 1, 2, 1, 2, 1, 4]); assert.equal(t.gespeichert, 1); assert.equal(g.ungesichert, false); sauber(t);
});
test("Schreiben: ab zwölf in Gruppen, ein ganzes Profil bleibt schnell", async () => {
  const { t, geraet: g } = await verbinde(); t.rpc.length = 0;
  const l = T.map((_, p) => ({ e: 0, p, b: taste(0x70004 + p % 26) })).filter((x) => x.p !== POS.get("Fn")), r = await g.schreibeTasten(l);
  assert.equal(r.ok, 81); assert.equal(t.rpc.filter((x) => x.feld === 1).length, 7); assert.equal(t.gespeichert, 1); sauber(t);
});
test("Schreiben: neue Ebene wird erst beim Speichern angelegt", async () => {
  const { t, geraet: g } = await verbinde(); assert.deepEqual(g.ebenenNummern(), [0, 1, 2, 3]);
  const r = await g.schreibeTasten([{ e: 3, p: 5, b: taste(0x70004) }]); assert.equal(r.ok, 1); assert.equal(t.ebenen.length, 4); assert.deepEqual(t.gilt(3, 5), ["Key Press", 0x70004, 0]); assert.ok(zeige(g.ebenen[2].tasten[0], g.verhalten).durch); sauber(t);
});
test("Schreiben: abgelehnte und verbogene Tasten gelten nicht als geschrieben", async () => {
  const { t, geraet: g } = await verbinde(); t.stoerung = { lehneAb: 3, verbiege: 5 }; const durch = [];
  const r = await g.schreibeTasten([1, 3, 5, 7].map((p) => ({ e: 0, p, b: taste(0x70029) })), (x) => durch.push(x.p));
  assert.deepEqual(durch, [1, 7]); assert.deepEqual(r.abgelehnt.map((x) => [x.p, x.grund]), [[3, "Wert ungültig"], [5, "kam anders zurück"]]); assert.ok(r.dauerhaft);
  const fremd = await g.schreibeTasten([{ e: 0, p: 9, b: { v: "Gibt es nicht", p1: 0, p2: 0 } }]); assert.match(fremd.abgelehnt[0].grund, /kennt/);
});
test("Aussperren: ohne Weg zu Studio Unlock geht kein Byte hinaus", async () => {
  const fn = { v: "Momentary Layer", p1: 1, p2: 0 }, frei = { v: "Studio Unlock", p1: 0, p2: 0 }, strg = taste(0x700e4), F = POS.get("Fn"), G = POS.get("AltGr"), E = POS.get("Esc"); let { t, geraet: g } = await verbinde();
  for (const [l, warum] of [[[{ e: 0, p: F, b: strg }], /Es fehlt: Fn · Ebene 1/], [[{ e: 1, p: E, b: taste(0x70029) }], /auf keiner Taste.*Es fehlt: Esc · Ebene 2/], [[{ e: 0, p: F, b: strg }, { e: 0, p: E, b: fn }], /keine andere Taste führt dorthin.*Fn · Ebene 1/]]) {
    t.rpc.length = 0; await assert.rejects(g.schreibeTasten(l), (e) => e.art === "ausweg" && warum.test(e.message)); assert.equal(t.rpc.length, 0); assert.equal(g.schreibt, false); sauber(t);
  }
  const um = [{ e: 0, p: F, b: taste(0x700e6) }, { e: 0, p: G, b: fn }]; assert.equal((await g.schreibeTasten(um)).ok, 2); assert.equal(t.gespeichert, 1); // Fn umgezogen
  ({ t, geraet: g } = await verbinde()); assert.equal((await g.schreibeTasten([{ e: 0, p: F, b: strg }, { e: 0, p: 3, b: frei }])).ok, 2); // direkt auf der Basis
  ({ t, geraet: g } = await verbinde()); assert.equal((await g.schreibeTasten([{ e: 0, p: F, b: { ...fn, p1: 2 } }, { e: 2, p: 3, b: frei }])).ok, 2); // auf einer neuen Ebene
  // Die Tastatur nimmt das neue Fn nicht an: Das alte ist weg, also nichts dauerhaft machen
  ({ t, geraet: g } = await verbinde()); t.stoerung.lehneAb = G; const r = await g.schreibeTasten(um); assert.ok(r.abbruch.ausweg); assert.equal(r.dauerhaft, false); assert.equal(t.gespeichert, undefined); assert.equal(g.ungesichert, true); await g.verwerfe(); assert.equal(t.gilt(0, F)[0], "Momentary Layer"); sauber(t);
});
test("Abbruch: Kabel weg, danach fertig speichern oder verwerfen", async () => {
  for (const weg of ["speichern", "verwerfen"]) {
    const { t, geraet: g } = await verbinde(); t.stoerung.abziehenNach = 2; const durch = []; let ende = 0; g.beiEnde = () => ende++;
    const l = [1, 2, 3, 4].map((p) => ({ e: 0, p, b: taste(0x70029) })), r = await g.schreibeTasten(l, (x) => durch.push(x.p));
    assert.equal(r.ok, 2); assert.equal(r.abbruch.bei.p, 3); assert.equal(r.dauerhaft, false); assert.deepEqual(durch, [1, 2]); assert.ok(!g.verbunden); assert.equal(ende, 1); assert.equal(t.gespeichert, undefined);
    t.steckAn(); await g.scanne({ fragen: false }); assert.ok(g.gesperrt); t.entsperre(); await pause(60);
    assert.equal(g.ungesichert, true); assert.equal(g.ebenen[0].tasten[1].p1, 0x70029); assert.equal(g.ebenen[0].tasten[3].p1, 0x7003c);
    if (weg === "speichern") { const e = await g.schreibeTasten(l.slice(2)); assert.equal(e.ok, 2); assert.equal(t.fest[0].t[1][1], 0x70029); }
    else { await g.verwerfe(); assert.equal(g.ebenen[0].tasten[1].p1, 0x7003a); assert.equal(t.fest[0].t[1][1], 0x7003a); }
    assert.equal(g.ungesichert, false); sauber(t);
  }
});
test("Abbruch: sperrt sich mittendrin, Speicher voll, Tastatur stumm", async () => {
  let { t, geraet: g } = await verbinde(); t.stoerung.sperrenNach = 1; let r = await g.schreibeTasten([1, 2, 3].map((p) => ({ e: 0, p, b: taste(0x70029) }))); assert.equal(r.ok, 1); assert.ok(r.abbruch.gesperrt); assert.ok(g.gesperrt && g.verbunden);
  ({ t, geraet: g } = await verbinde()); t.stoerung.speicherVoll = true; r = await g.schreibeTasten([{ e: 0, p: 1, b: taste(0x70029) }]); assert.equal(r.ok, 1); assert.ok(!r.dauerhaft); assert.match(r.abbruch.grund, /voll/); assert.equal(g.ungesichert, true);
  ({ t, geraet: g } = await verbinde()); t.stoerung.stummStudio = true; r = await g.schreibeTasten([{ e: 0, p: 1, b: taste(0x70029) }]); assert.equal(r.ok, 0); assert.match(r.abbruch.grund, /antwortet nicht/);
});

test("Einstellungen: setzen, zurücklesen, Abweichung bemerken, Fn-Tasten bemerken", async () => {
  const { t, geraet: g } = await verbinde({}, { puls: 20 });
  assert.equal(await g.setze("rgb.hue", 77), true); assert.equal(t.werte.get("rgb.hue").w, 77); assert.equal(await g.setze("rgb.cycle", ["rain", "wave"]), true);
  t.stoerung.wertVerbiegen = "rgb.sat"; assert.equal(await g.setze("rgb.sat", 9), false); assert.equal(g.wert("rgb.sat"), 255);
  await assert.rejects(g.setze("rgb.val", 3), /abgelehnt/); await assert.rejects(g.setze("kb.os_keys", 3), /nur lesbar/);
  t.fnTaste("rgb.effect", "wave"); await pause(80); assert.equal(g.wert("rgb.effect"), "wave");
  await g.setzeZurueck(["rgb.effect"]); assert.equal(g.wert("rgb.effect"), "solid"); await g.trenne(); sauber(t);
});
test("Einzelne Tasten: Pakete zu 48, Auffrischen im Takt, clear beim Trennen, Ende an der Tastatur", async () => {
  const takt = { gesendet: [], postMessage(n) { this.gesendet.push(n); } }, { t, geraet: g } = await verbinde({}, { takt });
  const farben = T.map((_, i) => [i, 2, 3]); await g.lichtSetze(farben); assert.deepEqual(t.farben.slice(0, 82), farben); assert.equal(takt.gesendet.at(-1), 10000);
  assert.deepEqual(t.smp.filter((x) => x.gruppe === 65).map((x) => x.a.px.length / 4), [48, 34]);
  t.smp.length = 0; takt.onmessage(); await pause(30); assert.deepEqual(t.smp.map((x) => [x.gruppe, x.id]), [[65, 3], [65, 0], [65, 0]]);
  let meldung; g.beiMeldung = (m) => (meldung = m); t.fnTaste("rgb.effect", "rain"); takt.onmessage(); await pause(30); assert.ok(!g.licht.an); assert.match(meldung, /beendet/); assert.equal(takt.gesendet.at(-1), 0);
  await g.lichtSetze(farben); t.smp.length = 0; await g.trenne(); assert.deepEqual(t.smp.map((x) => [x.gruppe, x.id]), [[65, 2]]); assert.equal(t.host, null); sauber(t);
});
test("Einzelne Tasten: Effekt wählen beendet sie, Seite schließen sendet clear", async () => {
  const { t, geraet: g } = await verbinde(); await g.lichtSetze(T.map(() => [1, 1, 1])); await g.setze("rgb.effect", "wave"); assert.ok(!g.licht.an && !t.host);
  await g.lichtSetze(T.map(() => [1, 1, 1])); g.schliesseSeite(); await pause(10); assert.equal(t.host, null); sauber(t);
});
test("Protokoll: echte Bytes, Felder decken das Paket, Nachfragen zählen mit", async () => {
  const { protokoll: p, geraet: g } = await verbinde({}, { puls: 10 }); await pause(120); await g.trenne();
  const puls = p.zeilen.filter((z) => z.befehl === "info" && z.mal > 1); assert.ok(puls.length >= 2);
  for (const z of p.zeilen.filter((x) => x.bytes.length)) { const f = z.felder(); assert.equal(f[0][2], 0); assert.equal(f.at(-1)[3], z.bytes.length); f.reduce((a, x) => { assert.equal(x[2], a, z.befehl); assert.ok(x[3] >= x[2]); return x[3]; }, 0); }
});
test("Auswahl bietet nur an, was die Firmware meldet", async () => {
  const { geraet: g } = await verbinde(), a = auswahl(g.verhalten, g.ebenenNummern()), alle = Object.values(a).flat().filter((b) => b?.v);
  assert.ok(!alle.some((b) => /Reset|Bootloader/.test(b.v))); assert.equal(a.maus, false); assert.ok(alle.every((b) => g.verhalten.zu(b)));
  assert.ok(!a.medien.some((b) => (b.p1 & 0xffff) > 0xff)); assert.equal(a.licht.length, 9); assert.ok(a.weitere.some((b) => b.v === "Caps Word"));
});
