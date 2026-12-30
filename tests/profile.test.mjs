// Profile, Dateien und alte Sicherungen, ohne Tastatur. Start: node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { T, POS, ANZAHL } from "../docs/js/tastatur.js";
import { taste, DURCH, NICHTS, halten } from "../docs/js/belegung.js";
import { alsText, liesDatei, dateiname, tastenUnterschiede, wertUnterschiede, warnungen, pruefeProfil, Ablage, ladeProfile, sichereProfile } from "../docs/js/profile.js";
import { MATRIX, ausQmk, ausAlt, istAlt } from "../docs/js/alt.js";
import { pruefeWert, NAMEN } from "../docs/js/einstellungen.js";

const basis = () => T.map((t, p) => taste(0x70004 + p % 30));
const profil = (o = {}) => ({ id: "a", name: "Alltag", farbe: 1, tasten: [basis(), Array.from({ length: ANZAHL }, () => ({ ...DURCH }))], einstellungen: { "rgb.effect": "wave", "rgb.hue": 120, "rgb.cycle": ["rain", "wave"], "ind.caps_color": 0xffffff }, einzeln: { rest: "#101010", farben: { [POS.get("W")]: "#ff0000" } }, makros: [{ name: "Gruß", ausloeser: "Fn + 1", schritte: [{ text: "Hallo" }, { pause: 50 }, { taste: "Enter" }] }], ...o });

test("Datei: schreiben und laden ergibt dasselbe, lesbar und mit Version", () => {
  const p = profil({ tasten: [basis().map((b, i) => (i === 47 ? halten(taste(0x70007), taste(0x700e0)) : b)), basis()] }), t = alsText([p], [{ id: "v", name: "Rot", einstellungen: { "rgb.hue": 0 }, einzeln: null }]), d = JSON.parse(t);
  assert.equal(d.version, 1); assert.equal(d.profile[0].ebenen[0].D.heisst, "D, gehalten Strg");
  const r = liesDatei(t); assert.deepEqual(r.hinweise, []); for (const k of ["name", "farbe", "tasten", "einstellungen", "einzeln", "makros"]) assert.deepEqual(r.profile[0][k], p[k], k); assert.equal(r.vorlagen[0].name, "Rot");
  assert.match(dateiname('../böse: "Name"/\\'), /^[^/\\:"<>|?*]+\.json$/); assert.match(dateiname("CON"), /hirte/i);
});
test("Datei: Falsches wird mit Erklärung abgelehnt, nichts halb übernommen", () => {
  const gut = JSON.parse(alsText([profil()])), mit = (f) => { const d = structuredClone(gut); f(d, d.profile[0]); return JSON.stringify(d); };
  for (const [t, warum] of [["{", /JSON/], ["null", /Hirte/], ["[]", /Hirte/], [mit((d) => (d.version = 2)), /neueren Hirte/], [mit((d) => delete d.version), /Version/], [mit((d) => (d.profile = {})), /./], [mit((d, p) => (p.name = 5)), /./], [mit((d, p) => (p.ebenen = [{}])), /./], [mit((d, p) => (p.ebenen[0].A.p1 = -1)), /./], [mit((d, p) => (p.ebenen[0].A.p1 = 2 ** 40)), /./], [mit((d, p) => (p.einzelneTasten.farben.W = "red;background:url(//x)")), /./], [mit((d, p) => (p.einzelneTasten.farben.Quatsch = "#ffffff")), /./], [mit((d, p) => (p.makros = [{ name: "x", schritte: [{ los: 1 }] }])), /./]]) assert.throws(() => liesDatei(t), warum, t.slice(0, 80));
  const neun = liesDatei(mit((d, p) => (p.ebenen = Array(9).fill(p.ebenen[0])))); assert.equal(neun.profile[0].tasten.length, 4); assert.match(neun.hinweise[0], /Ebene 5 und höher/);
  assert.throws(() => pruefeProfil(JSON.parse('{"name": "p", "einstellungen": {"__proto__": {"y": 1}}}'))); assert.equal(({}).y, undefined);
});
test("Unterschiede: nur was anders ist, fremde Werte werden genannt", () => {
  const ist = [basis(), basis()], soll = [basis(), basis()]; soll[1][3] = NICHTS;
  assert.deepEqual(tastenUnterschiede(ist, soll).map((x) => [x.e, x.p]), [[1, 3]]); assert.deepEqual(tastenUnterschiede(ist, ist), []);
  assert.equal(tastenUnterschiede([...ist, basis()], ist).length, ANZAHL, "zusätzliche Ebene der Tastatur wird geleert"); assert.equal(tastenUnterschiede(ist, null).length, 0);
  assert.equal(tastenUnterschiede([basis()], [basis(), Array(ANZAHL).fill(DURCH)]).length, 0, "leere neue Ebene kostet nichts");
  const w = new Map([["rgb.hue", { typ: "u", a: 0, b: 255, f: 0, wert: 5 }], ["rgb.effect", { typ: "e", a: ["solid"], b: null, f: 0, wert: "solid" }]]), u = wertUnterschiede(w, { "rgb.hue": 5, "rgb.effect": "gibtsnicht", "rgb.sat": 3 });
  assert.deepEqual(u.anders, []); assert.deepEqual(u.weg.map((x) => x.k).sort(), ["rgb.effect", "rgb.sat"]);
});
test("Einstellungen: Grenzen aus der Tastatur gelten", () => {
  const u = { typ: "u", a: 16, b: 255 }; assert.equal(pruefeWert(u, 16), null); assert.ok(pruefeWert(u, 15)); assert.ok(pruefeWert({ typ: "b" }, 1)); assert.ok(pruefeWert({ typ: "e", a: ["x"] }, "y")); assert.match(pruefeWert(undefined, 1), /kennt/); assert.ok(NAMEN["rgb.effect"].n);
});
test("Makros: warnt vor Befehlen", () => {
  assert.ok(warnungen({ name: "x", schritte: [{ taste: "Win+R" }, { text: "powershell -enc abc" }, { taste: "Enter" }] }).length >= 2); assert.deepEqual(warnungen({ name: "x", schritte: [{ text: "Hallo Welt" }] }), []);
});
test("Ablage: kaputter oder gesperrter Speicher stört nicht", () => {
  const m = new Map(), s = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }, a = new Ablage(s); assert.ok(sichereProfile(a, [profil()])); assert.equal(ladeProfile(a)[0].name, "Alltag"); m.set("hirte-profile", "[{\"name\":5},"); assert.deepEqual(ladeProfile(a), []);
  const zu = new Ablage({ getItem() { throw new Error("SecurityError"); }, setItem() { throw new Error("QuotaExceededError"); }, removeItem() {} }); assert.deepEqual(ladeProfile(zu), []); assert.equal(sichereProfile(zu, [profil()]), false);
});
test("Alte Sicherung: übersetzt, was geht, und nennt den Rest", () => {
  assert.equal(new Set(MATRIX.map(String)).size, 82);
  assert.deepEqual(ausQmk(0x04), taste(0x70004)); assert.deepEqual(ausQmk(0x0104), taste(0x1070004)); assert.deepEqual(ausQmk(0x5221), { v: "Momentary Layer", p1: 1, p2: 0 }); assert.match(ausQmk(0x7702).grund, /Makro 3/); assert.match(ausQmk(0x5226).grund, /Ebene 7/);
  const z = Array.from({ length: 6 }, () => Array(16).fill(0)), tasten = Array.from({ length: 5 }, () => structuredClone(z)); MATRIX.forEach(([r, c], i) => { tasten[0][r][c] = T[i].hid && T[i].hid < 0x100 ? T[i].hid : 0; }); tasten[0][3][0] = 0x7700;
  const alt = ausAlt({ format: "sk75-backup", version: 1, erstellt: "", tasten, licht: { hell: 9, effekt: 1, tempo: 2, farbe: [10, 200] }, makros: ["Hallo{Enter}", ""] }, "Früher"); assert.deepEqual(alt.profil.tasten[0][POS.get("W")], taste(0x7001a)); assert.equal(alt.profil.tasten.length, 4); assert.deepEqual(alt.profil.einstellungen, { "rgb.on": true, "rgb.effect": "wave", "rgb.val": 255, "rgb.speed": 40, "rgb.hue": 10, "rgb.sat": 200 }); assert.equal(alt.profil.makros.length, 1); assert.ok(alt.hinweise.some((h) => /Feststell.*Makro 1/.test(h)));
  assert.ok(istAlt({ format: "sk75-backup", version: 1 })); assert.ok(!istAlt({ format: "hirte" })); assert.throws(() => ausAlt({ format: "sk75-backup", version: 1, tasten: "x" }, "x"));
});
