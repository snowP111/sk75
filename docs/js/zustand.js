// Gemeinsamer Zustand der Oberfläche und die Handlungen darauf. Was gilt, steht im Gerät; hier steht, was wartet.
import { Geraet } from "./geraet.js";
import { Protokoll } from "./protokoll.js";
import { T, ANZAHL } from "./tastatur.js";
import { DURCH, gleich, zeige } from "./belegung.js";
import { NAMEN, pruefeWert, gleich as gleicherWert } from "./einstellungen.js";
import { Ablage, ladeProfile, sichereProfile, pruefeVorlage, profilwerte, tastenUnterschiede, wertUnterschiede, gleichesEinzel, neueId } from "./profile.js";
import { melde, frage, kurz, zeit, mehrzahl } from "./ui.js";
import { NUMMERN, gleichesBild, kenntBildtasten, bleibende, merkeBildtasten, sucheBildtaste, fnListe } from "./bilder.js";

export const protokoll = new Protokoll(), ablage = new Ablage();
const takt = (() => { try { return new Worker(new URL("takt.js", import.meta.url)); } catch { return null; } })();
export const geraet = new Geraet({ serial: navigator.serial, hid: navigator.hid, locks: navigator.locks, protokoll, takt });

const vorlagen = () => { const l = ablage.lies("vorlagen", []); return Array.isArray(l) ? l.flatMap((v) => { try { return [pruefeVorlage(v)]; } catch { return []; } }) : []; };
// Galten zuletzt einzelne Tasten? Dann stellt Hirte sie beim nächsten Verbinden wieder her
const liesLicht = () => { const m = ablage.lies("licht", null); try { return { an: m.an === true, on: m.on, effect: m.effect, einzeln: pruefeVorlage({ name: "x", einzeln: m.einzeln }).einzeln }; } catch { return null; } };
const gemerkt = liesLicht();
export const Z = {
  seite: 0, ebene: 0, gewaehlt: new Set(), wartet: new Map(), undo: [], redo: [], bestaetigt: 0, gesichert: null, abbruch: null, hinderung: null, test: null, unten: new Set(),
  belegtab: "Zeichen", mods: new Set(), haltTeil: "tipp", halt: {},
  lichtart: "effekt", lichtwahl: new Set(), farbe: "#f7a3dc", einzel: gemerkt ? structuredClone(gemerkt.einzeln) : { rest: null, farben: {} }, will: new Map(),
  gemerkt, vorlage: ablage.lies("vorlage", null), zeigeVorlage: true,
  profile: ladeProfile(ablage), aktiv: ablage.lies("aktiv", null), platz: null, bildWartet: new Map(), blick: null, profilfilter: "", vorlagen: vorlagen(),
};
let zeichne = () => {}; export const wennZeichnen = (f) => (zeichne = f); export const male = () => zeichne();
export const beiGeschrieben = { tu: () => {} }; // Schaf geht durchs Gatter

// ---------- Lesen ----------
export const mehrzahlTasten = (n) => mehrzahl(n, "Taste", "Tasten");
export const schluessel = (e, p) => `${e}:${p}`;
export const wo = (k) => { const [e, p] = k.split(":"); return `${T[p].l} · Ebene ${+e + 1}`; };
export const karte = (e, p) => (geraet.ebenen ? geraet.ebenen[e]?.tasten[p] ?? DURCH : null);
export const binding = (e, p) => Z.wartet.get(schluessel(e, p)) ?? karte(e, p);
export const zeig = (b) => zeige(b, geraet.verhalten);
export const wert = (k) => (Z.will.has(k) ? Z.will.get(k) : geraet.wert(k));
export const lichtwerte = () => ({ on: wert("rgb.on") ?? false, effect: wert("rgb.effect") ?? "solid", hue: wert("rgb.hue") ?? 0, sat: wert("rgb.sat") ?? 255, val: wert("rgb.val") ?? 200, speed: wert("rgb.speed") ?? 32 });
// Auf der Tastatur gelten Tasten, die einen Neustart nicht überleben
export const offen = () => geraet.lesbar && geraet.ungesichert && !geraet.schreibt;
const istKarte = () => geraet.ebenen?.map((e) => e.tasten) ?? null;

// Was inzwischen schon gilt, muss nicht mehr warten
export function bereinige() { if (geraet.ebenen) for (const [k, b] of Z.wartet) { const [e, p] = k.split(":"); if (gleich(karte(+e, +p), b)) Z.wartet.delete(k); } }

// ---------- Tasten ----------
export function merke() { Z.undo.push(new Map(Z.wartet)); if (Z.undo.length > 60) Z.undo.shift(); Z.redo = []; }
export function belege(b) {
  if (!Z.gewaehlt.size) return melde("Erst eine Taste wählen", "warn");
  if (geraet.schreibt) return melde("Hirte schreibt gerade", "uhr");
  merke(); for (const p of Z.gewaehlt) { const k = schluessel(Z.ebene, p); gleich(karte(Z.ebene, p), b) ? Z.wartet.delete(k) : Z.wartet.set(k, { ...b }); }
  male();
}
export function zuruecknehmen(k) { if (geraet.schreibt) return; merke(); k ? Z.wartet.delete(k) : Z.wartet.clear(); if (!Z.wartet.size) Z.abbruch = null; male(); }
export function rueck(vor = false) {
  const von = vor ? Z.redo : Z.undo, nach = vor ? Z.undo : Z.redo; if (!von.length || geraet.schreibt) return;
  nach.push(new Map(Z.wartet)); Z.wartet = von.pop(); bereinige(); male(); melde(vor ? "Wiederholt" : "Rückgängig gemacht");
}
// Erst nach dem laufenden Klick zeigen: Der kann selbst aus einem Dialog kommen, der sich danach schließt
const warneAusweg = (titel, text, knoepfe = [["Verstanden", () => {}]], abbrechen = "Schließen") => setTimeout(() => frage(titel, text, knoepfe, { abbrechen }));
const AUSGESPERRT = "Danach ließe sich keine Taste mehr ändern, auch nicht zurück.";
export async function speichere() {
  if (geraet.schreibt || (!Z.wartet.size && !offen())) return;
  if (!geraet.lesbar) return melde("Erst Fn + Esc drücken", "schloss");
  const liste = [...Z.wartet].map(([k, b]) => { const [e, p] = k.split(":").map(Number); return { k, e, p, b, text: `${wo(k)} = ${zeig(b).t}` }; });
  const fehlt = geraet.aussperrung(liste); if (fehlt) return void warneAusweg("Nicht gespeichert: Du würdest dich aussperren", `${fehlt} ${AUSGESPERRT}`);
  Z.bestaetigt = 0; Z.gesamt = liste.length; Z.undo = []; Z.redo = []; Z.abbruch = null; const fertig = new Set();
  const lauf = geraet.schreibeTasten(liste, (x) => { fertig.add(x.k); Z.wartet.delete(x.k); Z.bestaetigt++; beiGeschrieben.tu(liste.length); male(); });
  male(); const r = await lauf;
  if (r.abbruch) {
    Z.abbruch = { ...r.abbruch, halt: r.abbruch.bei?.k ?? null, liste: liste.map(({ k }) => ({ k, ok: fertig.has(k) })) };
    if (r.abbruch.ausweg) { Z.abbruch = null; warneAusweg("Nicht dauerhaft gespeichert: Du würdest dich aussperren", `Die Tastatur hat ${mehrzahlTasten(r.abgelehnt.length)} nicht angenommen. ${r.abbruch.grund} Bis zum Neustart gilt das trotzdem, also verwerfen oder eine andere Taste dafür wählen.`, [["Verwerfen", () => { verwerfe(); }]], "Später"); }
    else if (!Z.abbruch.halt) { Z.abbruch = null; melde(r.abbruch.grund, "warn", 6000); }
  } else {
    if (r.dauerhaft) Z.gesichert = zeit();
    if (r.abgelehnt.length) { frage(`${mehrzahl(r.abgelehnt.length, "Taste", "Tasten")} nicht angenommen`, `${r.ok} gespeichert. Diese warten weiter, eine andere Belegung wählen oder zurücknehmen: ${r.abgelehnt.slice(0, 12).map((x) => `${wo(x.k)} (${x.grund})`).join(", ")}${r.abgelehnt.length > 12 ? " …" : ""}`, [["Verstanden", () => {}]], { abbrechen: "Schließen" }); }
    else melde(r.ok ? `${mehrzahl(r.ok, "Taste", "Tasten")} gespeichert` : "Dauerhaft gespeichert");
  }
  male(); return r;
}
export async function verwerfe() {
  try { await geraet.verwerfe(); Z.abbruch = null; bereinige(); melde("Auf der Tastatur verworfen"); } catch (e) { melde(`Nicht verworfen: ${e.message}`, "warn", 5000); } male();
}

// ---------- Licht: gilt sofort, gebündelt gesendet und zurückgelesen ----------
const sendet = new Set(); const warte = (ms) => new Promise((r) => setTimeout(r, ms));
export async function setze(k, v) {
  if (!geraet.konsole) return melde("Nicht verbunden", "anschluss");
  if (LEBT.test(k)) vergissEinzel(); // beendet an der Tastatur die einzelnen Tasten
  Z.will.set(k, v); male(); if (sendet.has(k)) return; sendet.add(k);
  try {
    while (Z.will.has(k)) {
      const w = Z.will.get(k), ok = await geraet.setze(k, w);
      if (!ok) { if (gleicherWert(Z.will.get(k), w)) Z.will.delete(k); melde("Die Tastatur hat einen anderen Wert übernommen", "warn", 4000); }
      else if (gleicherWert(Z.will.get(k), w)) Z.will.delete(k);
      male(); await warte(120); // höchstens etwa acht Werte je Sekunde, der letzte zählt
    }
  } catch (e) { Z.will.delete(k); melde(`Nicht gesetzt: ${e.message}`, "warn", 4500); }
  finally { sendet.delete(k); male(); }
}
export const farbtripel = (f) => (f ? [1, 3, 5].map((i) => parseInt(f.slice(i, i + 2), 16)) : [0, 0, 0]);
export const einzelbild = (z) => Array.from({ length: ANZAHL }, (_, i) => farbtripel(z.farben[i] ?? z.rest));
let pixelLauf = false, pixelNochmal = false;
export async function sendeEinzel() {
  if (!geraet.konsole) return;
  if (pixelLauf) { pixelNochmal = true; return; } pixelLauf = true;
  try { do { pixelNochmal = false; const lauf = geraet.lichtSetze(einzelbild(Z.einzel)); merkeEinzel(); await lauf; male(); await warte(110); } while (pixelNochmal && Z.lichtart === "einzel"); }
  catch (e) { melde(`Licht nicht gesendet: ${e.message}`, "warn", 4500); } finally { pixelLauf = false; male(); }
}
export const einzelLeer = (z = Z.einzel) => !z.rest && !Object.keys(z.farben).length;
export async function endeEinzel() { vergissEinzel(); if (geraet.licht.an) await geraet.lichtFrei().catch(() => {}); }

const LEBT = /^rgb\.(on|effect|hue|sat|val|speed)$/;
function sichereLicht(m) { Z.gemerkt = m; ablage.schreibe("licht", m); } // ohne Speicher gilt es, solange die Seite offen ist
const merkeEinzel = () => sichereLicht({ an: !geraet.bilder && !einzelLeer(), on: wert("rgb.on"), effect: wert("rgb.effect"), einzeln: structuredClone(Z.einzel) });
export function vergissEinzel() { if (Z.gemerkt?.an) sichereLicht({ ...Z.gemerkt, an: false }); }
// Nach dem Verbinden, nur ohne Lichtbilder: Mit ihnen bleibt das Licht auf der Tastatur selbst. Zeigt die Tastatur einen anderen Effekt als damals, wurde seitdem einer gewählt: Der bleibt.
async function stelleWiederHer() {
  const m = Z.gemerkt; if (geraet.bilder) return vergissEinzel();
  if (!m?.an || !geraet.konsole || geraet.scannt || geraet.licht.an || geraet.wert("rgb.effect") === undefined) return;
  if (geraet.wert("rgb.effect") !== m.effect || geraet.wert("rgb.on") !== m.on) { vergissEinzel(); Z.lichtart = "effekt"; return; }
  Z.einzel = structuredClone(m.einzeln); Z.lichtart = "einzel"; Z.zeigeVorlage = true; await sendeEinzel();
  if (!geraet.licht.an) return;
  const v = aktuelleVorlage();
  melde(v && !geaendert(v) ? `„${kurz(v.name, 24)}“ wiederhergestellt` : "Einzelne Tasten wiederhergestellt", "licht", 5000);
}

// ---------- Lichtbilder: liegen auf der Tastatur und leuchten auch ohne Hirte ----------
// Welches Bild ist gerade zu sehen? 0: keins, sondern Effekt, einzelne Tasten oder nichts
export const bildLeuchtet = () => (geraet.bilder && !geraet.licht.an && wert("rgb.on") ? geraet.bilder.sel : 0);
export const bildAuf = (n) => geraet.bilder?.plaetze[n - 1] ?? null;
// → { kurz, text }: wie man das Bild an der Tastatur aufruft
export function bildtasteWo(n) {
  const w = sucheBildtaste(geraet.lesbar ? geraet.ebenen : null, n);
  return w?.fn ? { kurz: `Fn + ${n}`, text: null } : w ? { kurz: `Bild ${n}`, text: `Liegt auf ${wo(schluessel(w.e, w.p))}.` } : { kurz: `Bild ${n}`, text: `Liegt auf keiner Taste. Unter „Tasten“ bei „Licht“ gibt es „Lichtbild ${n} zeigen“.` };
}
const bildFehler = (e, was) => melde(`${was}: ${e.message}`, "warn", 6000);
// Legt ein Bild auf Platz n, null leert ihn. Bis die Tastatur es gespeichert hat, merkt Hirte sich, was dort stehen soll.
export async function legeBild(n, bild) {
  if (!geraet.bilder) { melde("Erst verbinden", "anschluss"); return false; }
  Z.bildWartet.set(n, bild && structuredClone(bild)); male();
  try {
    const ok = bild ? await geraet.schreibeBild(n, bild) : await geraet.loescheBild(n);
    if (!ok) { Z.bildWartet.delete(n); melde(`Bild ${n} kam anders zurück, noch einmal versuchen`, "warn", 6000); }
    return ok;
  } catch (e) { if (geraet.verbunden) { Z.bildWartet.delete(n); bildFehler(e, bild ? "Bild nicht abgelegt" : "Bild nicht gelöscht"); } return false; }
  finally { male(); }
}
// Bild n zeigen, 0 = zurück zum Effekt. Beendet einzelne Tasten, die nur über Hirte leuchten.
export async function zeigeBild(n) {
  try {
    if (!(await geraet.waehleBild(n))) { melde("Die Tastatur hat anders gewählt", "warn", 4000); return false; }
    if (!wert("rgb.on")) await geraet.setze("rgb.on", true);
    if (geraet.licht.an) await geraet.lichtFrei();
    return true;
  } catch (e) { bildFehler(e, "Nicht gewählt"); return false; } finally { male(); }
}
// Leuchtet genau das schon über Hirte, übernimmt die Tastatur es gleich selbst
export async function legeAb(n, bild) {
  const leuchtet = geraet.licht.an && gleichesBild(Z.einzel, bild), ok = await legeBild(n, bild);
  if (ok && leuchtet && gleichesBild(Z.einzel, bild)) await zeigeBild(n);
  return ok;
}
export const nochmalSpeichern = () => geraet.waehleBild(geraet.bilder.sel).catch((e) => bildFehler(e, "Nicht gespeichert"));
// Nach dem Neuverbinden: Ist angekommen, was beim Abziehen noch nicht gespeichert war?
function pruefeAbgebrochene() {
  if (!geraet.bilder || !Z.bildWartet.size) return;
  const weg = [...Z.bildWartet].filter(([n, b]) => !gleichesBild(bildAuf(n), b)); for (const [n] of weg) Z.bildWartet.delete(n);
  if (!weg.length) return;
  const eins = weg.length === 1;
  setTimeout(() => frage(eins ? `Bild ${weg[0][0]} ist nicht gespeichert` : `${weg.length} Lichtbilder sind nicht gespeichert`, `Die Verbindung brach ab, bevor die Tastatur fertig war. Auf ${fnListe(weg.map(([n]) => n).sort())} steht deshalb noch der alte Stand.`, [["Noch einmal ablegen", () => { (async () => { for (const [n, b] of weg) await legeBild(n, b); })(); }]], { abbrechen: "So lassen" }));
}

// ---------- Lichtvorlagen ----------
export function nimmVorlage(id) { Z.vorlage = id; Z.zeigeVorlage = true; ablage.schreibe("vorlage", id); }
// Die zuletzt gewählte Vorlage, solange ihre Art (Effekt oder einzelne Tasten) noch leuchtet
export function aktuelleVorlage() {
  const v = Z.vorlagen.find((x) => x.id === Z.vorlage), einzeln = !!v?.einzeln;
  return v && geraet.konsole && !(bildLeuchtet() && !einzeln) && einzeln === (Z.lichtart === "einzel") && einzeln === geraet.licht.an ? v : null;
}
export const geaendert = (v) => (v.einzeln ? !gleichesEinzel(Z.einzel, v.einzeln) : Object.entries(v.einstellungen).some(([k, w]) => !pruefeWert(geraet.werte.get(k), w) && !gleicherWert(wert(k), w)));
// Was gerade gilt, als Inhalt einer Vorlage
export const vorlageInhalt = () => (Z.lichtart === "einzel" ? { einstellungen: null, einzeln: structuredClone(Z.einzel) }
  : { einstellungen: Object.fromEntries(Object.keys(profilwerte(geraet.werte)).filter((k) => NAMEN[k].ort === "licht").map((k) => [k, wert(k)])), einzeln: null });

// ---------- Profile ----------
export function sichereListe() { if (!sichereProfile(ablage, Z.profile)) melde("Browser speichert nichts: Profile als Datei sichern", "warn", 6000); ablage.schreibe("aktiv", Z.aktiv); }
export function sichereVorlagen(gut) { if (!ablage.schreibe("vorlagen", Z.vorlagen)) melde("Browser speichert nichts: Vorlagen als Datei sichern", "warn", 5000); else if (gut) melde(gut); }
export const profil = (id) => Z.profile.find((p) => p.id === id);
export function stand(mitWartenden = true) {
  const tasten = istKarte()?.map((e, i) => e.map((b, p) => ({ ...((mitWartenden && Z.wartet.get(schluessel(i, p))) || (b.v ? b : DURCH)) }))) ?? null;
  if (tasten && mitWartenden) for (const [k, b] of Z.wartet) { const [e, p] = k.split(":").map(Number); while (tasten.length <= e) tasten.push(Array.from({ length: ANZAHL }, () => ({ ...DURCH }))); tasten[e][p] = { ...b }; }
  return { tasten, bildtasten: !!tasten && kenntBildtasten(geraet.verhalten), einstellungen: profilwerte(geraet.werte), einzeln: geraet.licht.an ? structuredClone(Z.einzel) : null, bilder: geraet.bilder ? structuredClone(geraet.bilder.plaetze) : null, bild: geraet.bilder?.sel ?? 0, makros: [] };
}
// Welches Bild soll nach dem Wechsel gelten? null: Das Profil sagt nichts dazu. Ein Profil mit Effekt, aber ohne Bild will den Effekt.
const sollBild = (p) => (!geraet.bilder ? null : p.bilder ? p.bild : p.einstellungen["rgb.effect"] !== undefined ? 0 : null);
export function unterschied(p) {
  const lesbar = geraet.lesbar && !!p.tasten, bild = sollBild(p), tasten = lesbar ? tastenUnterschiede(istKarte(), p.tasten, { schuetze: !p.bildtasten, ohneBilder: !kenntBildtasten(geraet.verhalten) }) : null, w = geraet.konsole ? wertUnterschiede(geraet.werte, p.einstellungen) : null;
  return { tasten, bleibt: lesbar && !p.bildtasten ? bleibende(istKarte(), p.tasten) : [], bilder: geraet.bilder && p.bilder ? NUMMERN.filter((n) => !gleichesBild(p.bilder[n - 1], bildAuf(n))) : [], bild: bild != null && geraet.bilder.sel !== bild, werte: w?.anders ?? null, weg: w?.weg ?? [], einzel: geraet.konsole ? !gleichesEinzel(geraet.licht.an ? Z.einzel : null, p.einzeln) : false };
}
export const anders = (u) => (u.tasten?.length ?? 0) + (u.werte?.length ?? 0) + (u.einzel ? 1 : 0) + u.bilder.length + (u.bild ? 1 : 0);
export function freierName(name) { let n = name, i = 2; while (Z.profile.some((p) => p.name === n)) n = `${name} (${i++})`; return n; }
export function legeAn(p) { const neu = { ...structuredClone(p), id: neueId(), name: freierName(p.name) }; Z.profile.unshift(neu); sichereListe(); return neu; }

// Bilder auf der Tastatur, die sonst nirgends liegen und beim Wechsel verschwänden
const gingeVerloren = (p) => unterschied(p).bilder.filter((n) => bildAuf(n) && ![...Z.profile.flatMap((x) => x.bilder ?? []), ...Z.vorlagen.map((v) => v.einzeln)].some((b) => b && gleichesBild(b, bildAuf(n))));
// Was vor dem Schreiben gesagt werden muss. gesagt: Der Dialog der Datei hat schon erklärt, dass Fn + 1 bis 4 bleiben.
function fragtVorher(p, { mitTasten = true, gesagt = false } = {}) {
  const u = unterschied(p), weg = gingeVerloren(p), bleibt = mitTasten && !gesagt ? u.bleibt : [];
  const satz = bleibt.length ? `„${kurz(p.name, 40)}“ ist älter als die Lichtbilder und lässt ${fnListe(bleibt)} leer. Diese Tasten schalten jetzt die Bilder und bleiben deshalb, wie sie sind.` : "";
  if (weg.length) return void setTimeout(() => frage("Lichtbilder ersetzen?", [`${fnListe(weg)}: ${weg.length === 1 ? "Dieses Bild liegt" : "Diese Bilder liegen"} nur auf der Tastatur. „${kurz(p.name, 40)}“ bringt eigene mit, danach ${weg.length === 1 ? "ist es" : "sind sie"} weg.`, satz].filter(Boolean).join(" "), [["Bilder behalten", () => { tuWechsel(p, { mitTasten, mitBildern: false }); }], ["Ersetzen", () => { tuWechsel(p, { mitTasten }); }]]));
  if (bleibt.length) return void setTimeout(() => frage(`${fnListe(bleibt)} ${bleibt.length === 1 ? "bleibt" : "bleiben"}`, `${satz} Alles andere aus dem Profil wird geschrieben. „Merken“ trägt sie ins Profil ein, dann fragt Hirte nicht mehr.`, [["Nur wechseln", () => { tuWechsel(p, { mitTasten }); }], ["Wechseln und merken", () => { p.tasten = merkeBildtasten(p.tasten, bleibt); p.bildtasten = true; sichereListe(); tuWechsel(p, { mitTasten }); }]]));
  return tuWechsel(p, { mitTasten });
}
export async function wechsle(id, { gesagt = false } = {}) {
  const p = profil(id); if (!p) return;
  if (!geraet.verbunden) return melde("Erst die Tastatur verbinden", "anschluss");
  if (geraet.schreibt) return melde("Hirte schreibt gerade", "uhr");
  if (p.tasten && !geraet.lesbar) return frage("Tasten sind gesperrt", `„${kurz(p.name, 40)}“ enthält auch Tasten. Erst Fn + Esc drücken, dann wechselt Hirte alles. Oder jetzt nur das Licht.`, [["Nur Licht wechseln", () => { fragtVorher(p, { mitTasten: false }); }]]);
  const neu = unterschied(p).tasten, fehlt = neu?.length ? geraet.aussperrung(neu) : null; // vor allem anderen, auch vor dem Licht
  if (fehlt) return warneAusweg("Nicht gewechselt: Du würdest dich aussperren", `Mit „${kurz(p.name, 40)}“: ${fehlt} ${AUSGESPERRT}`);
  if (Z.wartet.size) return frage(`${mehrzahl(Z.wartet.size, "Taste wartet", "Tasten warten")} noch`, `Vor dem Wechsel zu „${kurz(p.name, 40)}“: Was soll mit den Änderungen passieren?`, [["Verwerfen", () => { Z.wartet.clear(); fragtVorher(p, { gesagt }); }], [profil(Z.aktiv) ? `In „${kurz(profil(Z.aktiv).name, 18)}“ sichern` : "Als neues Profil sichern", () => { const s = stand(), a = profil(Z.aktiv); a ? Object.assign(a, { ...s, makros: a.makros }) : legeAn({ name: "Vor dem Wechsel", farbe: 5, ...s }); sichereListe(); Z.wartet.clear(); fragtVorher(p, { gesagt }); }]]);
  return fragtVorher(p, { gesagt });
}
async function tuWechsel(p, { mitTasten = true, mitBildern = true } = {}) {
  const u = unterschied(p); Z.aktiv = p.id; Z.blick = null; sichereListe(); let schief = 0;
  Z.einzel = p.einzeln ? structuredClone(p.einzeln) : Z.einzel;
  if (u.werte?.length || u.einzel) await endeEinzel();
  if (mitBildern) for (const n of u.bilder) if (!(await legeBild(n, p.bilder[n - 1]))) schief++;
  for (const { k, neu } of u.werte ?? []) try { if (!(await geraet.setze(k, neu))) schief++; } catch { schief++; }
  // Erst nach den Werten: Effekt, Farbe und Tempo schalten das Bild ab. Behaltene Bilder nur wählen, wenn es dasselbe ist.
  const soll = sollBild(p), bild = soll && !gleichesBild(bildAuf(soll), p.bilder[soll - 1]) ? 0 : soll;
  if (bild != null && geraet.bilder && geraet.bilder.sel !== bild) try { if (!(await geraet.waehleBild(bild))) schief++; } catch { schief++; }
  if (p.einzeln && geraet.konsole) { Z.lichtart = "einzel"; await sendeEinzel(); } else { Z.lichtart = "effekt"; if (geraet.konsole) vergissEinzel(); }
  if (mitTasten && u.tasten?.length) { Z.wartet = new Map(u.tasten.map(({ e, p: t, b }) => [schluessel(e, t), { ...b }])); male(); const r = await speichere(); if (r && !r.abbruch && !r.abgelehnt.length && !schief) melde(`„${kurz(p.name, 24)}“ gilt, ${mehrzahl(r.ok, "Taste", "Tasten")} geschrieben`); }
  else melde(schief ? `${mehrzahl(schief, "Einstellung", "Einstellungen")} nicht übernommen` : anders(u) ? `„${kurz(p.name, 24)}“ gilt` : `„${kurz(p.name, 24)}“ galt schon`, schief ? "warn" : "ok");
  male();
}
// Ein zweiter Tab hat Profile geändert
addEventListener("storage", (e) => { if (e.key === "hirte-profile") { Z.profile = ladeProfile(ablage); male(); } if (e.key === "hirte-vorlagen") { Z.vorlagen = vorlagen(); male(); } if (e.key === "hirte-licht") Z.gemerkt = liesLicht(); if (e.key === "hirte-vorlage") { Z.vorlage = ablage.lies("vorlage", null); male(); } });

// ---------- Verbinden ----------
const funk = typeof BroadcastChannel === "function" ? new BroadcastChannel("hirte") : null;
if (funk) funk.onmessage = (e) => { if (e.data !== "gib frei" || !geraet.verbunden) return; if (geraet.schreibt) return funk.postMessage("schreibt noch"); geraet.trenne().then(() => { Z.hinderung = { art: "uebergeben", text: "Ein anderer Tab hat die Tastatur übernommen." }; male(); }); if (Z.seite !== 0) melde("Anderer Tab hat übernommen", "anschluss", 5000); };
export async function scanne(wahl = {}) {
  Z.hinderung = null; if (wahl.uebernehmen) funk?.postMessage("gib frei");
  const lauf = geraet.scanne(wahl); male();
  try {
    const s = await lauf; bereinige();
    if (geraet.verbunden) { if (s.fehlt.length === 0 && geraet.lesbar) Z.abbruch = null; melde(s.fehlt.length ? "Ein Anschluss fehlt noch" : `Scan fertig: 2 Anschlüsse`, s.fehlt.length ? "warn" : "ok"); pruefeAbgebrochene(); await stelleWiederHer(); }
  } catch (e) { if (!e.art) throw e; Z.hinderung = { art: e.art, text: e.message }; }
  male();
}
let warLesbar = false;
geraet.beiWechsel = () => { bereinige(); if (!geraet.bilder) Z.platz = null; else if (Z.bildWartet.size && !geraet.bilder.wait && !geraet.scannt && !geraet.offen && [...Z.bildWartet].every(([n, b]) => gleichesBild(bildAuf(n), b))) { Z.bildWartet.clear(); melde("Lichtbilder gespeichert"); } const l = geraet.lesbar; if (l && !warLesbar && geraet.lief && !geraet.scannt) melde("Fn + Esc hat geklappt", "ok", 4000); warLesbar = l; male(); };
geraet.beiMeldung = (t, i) => { if (i === "licht") { vergissEinzel(); Z.lichtart = "effekt"; } melde(t, i, 4000); }; // „licht“: an der Tastatur beendet
geraet.beiEnde = () => { Z.will.clear(); if (geraet.lief) Z.bildWartet.size ? melde("Kabel weg, bevor „gespeichert“ kam: wieder anstecken", "warn", 9000) : melde("Verbindung verloren", "warn", 5000); male(); };
