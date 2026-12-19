// Sicherung und Profile: kompletter Stand der Tastatur als JSON.
// Nutzt nur die öffentlichen Befehle aus via.js – das Protokoll selbst bleibt unverändert.
import { split, join } from "./macros.js";

export const FORMAT = "sk75-backup";
export const VERSION = 1;
const RGB = 3; // VIA-Kanal qmk_rgb_matrix
const LICHT = { hell: 1, effekt: 2, tempo: 3, farbe: 4 };

// ---------- Lesen ----------
// Liest alles frisch aus der Tastatur. info = { rows, cols, layers, macroCount, macroSize }
export async function sammeln(via, info) {
  const tasten = await via.readKeymap(info.layers, info.rows, info.cols);
  const licht = {};
  for (const [name, id] of Object.entries(LICHT)) {
    const [a, b] = await via.getValue(RGB, id);
    licht[name] = name === "farbe" ? [a, b] : a;
  }
  const makros = info.macroCount ? split(await via.readMacros(info.macroSize), info.macroCount) : [];
  return { format: FORMAT, version: VERSION, erstellt: new Date().toISOString(), tasten, licht, makros };
}

// ---------- Prüfen ----------
const byte = (v) => Number.isInteger(v) && v >= 0 && v <= 255;
const code16 = (v) => Number.isInteger(v) && v >= 0 && v <= 0xffff;

// Prüft eine geladene Datei gegen die angeschlossene Tastatur; wirft mit verständlicher Meldung.
export function pruefen(daten, info) {
  if (!daten || typeof daten !== "object" || daten.format !== FORMAT) throw new Error("Keine SK75-Sicherung");
  if (daten.version > VERSION) throw new Error("Sicherung stammt aus einer neueren Version des Treibers");
  const { tasten, licht, makros } = daten;
  if (!Array.isArray(tasten) || !tasten.length) throw new Error("Sicherung enthält keine Tastenbelegung");
  if (tasten.length > info.layers) throw new Error(`Sicherung hat ${tasten.length} Ebenen, die Tastatur nur ${info.layers}`);
  for (const ebene of tasten) {
    if (!Array.isArray(ebene) || ebene.length !== info.rows || ebene.some((z) => !Array.isArray(z) || z.length !== info.cols))
      throw new Error("Tastenbelegung passt nicht zu dieser Tastatur");
    if (ebene.some((z) => z.some((c) => !code16(c)))) throw new Error("Ungültiger Tastencode in der Sicherung");
  }
  if (licht !== undefined) {
    if (typeof licht !== "object" || !licht) throw new Error("Lichtwerte ungültig");
    for (const k of ["hell", "effekt", "tempo"]) if (licht[k] !== undefined && !byte(licht[k])) throw new Error(`Lichtwert „${k}“ ungültig`);
    if (licht.farbe !== undefined && !(Array.isArray(licht.farbe) && licht.farbe.length === 2 && licht.farbe.every(byte)))
      throw new Error("Farbe ungültig");
  }
  if (makros !== undefined) {
    if (!Array.isArray(makros) || makros.some((m) => typeof m !== "string")) throw new Error("Makros ungültig");
    if (makros.slice(info.macroCount).some((m) => m !== "")) throw new Error(`Sicherung hat mehr Makros, als die Tastatur speichern kann (${info.macroCount})`);
    if (info.macroCount) join(angleichen(makros, info.macroCount), info.macroSize); // wirft bei zu lang / unbekannter Taste
  }
  return daten;
}

const angleichen = (liste, n) => Array.from({ length: n }, (_, i) => liste[i] ?? "");

// ---------- Unterschiede ----------
// Ergebnis: { tasten: [{ ebene, r, c, alt, neu }], licht: [{ name, alt, neu }], makros: [{ nr, alt, neu }], anzahl }
export function unterschiede(ist, soll) {
  const tasten = [];
  soll.tasten.forEach((ebene, l) => ebene.forEach((zeile, r) => zeile.forEach((neu, c) => {
    const alt = ist.tasten[l]?.[r]?.[c];
    if (alt !== neu) tasten.push({ ebene: l, r, c, alt, neu });
  })));
  const licht = [];
  for (const name of Object.keys(LICHT)) {
    const neu = soll.licht?.[name];
    if (neu === undefined) continue;
    const alt = ist.licht[name];
    if (String(alt) !== String(neu)) licht.push({ name, alt, neu });
  }
  const makros = [];
  if (soll.makros && ist.makros.length) {
    angleichen(soll.makros, ist.makros.length).forEach((neu, i) => {
      if (neu !== ist.makros[i]) makros.push({ nr: i, alt: ist.makros[i], neu });
    });
  }
  return { tasten, licht, makros, anzahl: tasten.length + licht.length + makros.length };
}

// ---------- Schreiben ----------
// Schreibt nur, was sich unterscheidet. fortschritt(fertig, gesamt) wird nach jedem Schritt gerufen.
export async function schreiben(via, info, diff, soll, fortschritt = () => {}) {
  const gesamt = diff.tasten.length + diff.licht.length + (diff.makros.length ? 1 : 0);
  let fertig = 0;
  const schritt = () => fortschritt(++fertig, gesamt);
  for (const t of diff.tasten) { await via.setKey(t.ebene, t.r, t.c, t.neu); schritt(); }
  // Effekt zuerst, damit Helligkeit, Tempo und Farbe für den neuen Effekt gelten
  const reihenfolge = ["effekt", "hell", "tempo", "farbe"];
  for (const l of [...diff.licht].sort((a, b) => reihenfolge.indexOf(a.name) - reihenfolge.indexOf(b.name))) {
    await via.setValue(RGB, LICHT[l.name], ...(l.name === "farbe" ? l.neu : [l.neu]));
    schritt();
  }
  if (diff.licht.length) await via.save(RGB);
  if (diff.makros.length) {
    await via.writeMacros(join(angleichen(soll.makros, info.macroCount), info.macroSize));
    schritt();
  }
}

// ---------- Datei ----------
export function dateiname(datum = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `sk75-${datum.getFullYear()}-${p(datum.getMonth() + 1)}-${p(datum.getDate())}.json`;
}
// Tasten je Zeile in einer Zeile – Datei bleibt lesbar und klein
export function alsText(daten) {
  return JSON.stringify(daten, (k, v) => (Array.isArray(v) && v.every((x) => typeof x === "number") ? JSON.stringify(v) : v), 2)
    .replace(/"(\[[\d,]*\])"/g, "$1");
}

// ---------- Profile (localStorage) ----------
const SCHLUESSEL = "sk75-profile";
// Schon der Zugriff auf localStorage kann werfen (gesperrte Cookies, privates Fenster) – deshalb erst im try holen
const standard = () => globalThis.localStorage;

export function profileLesen(speicher) {
  try {
    const liste = JSON.parse((speicher ?? standard()).getItem(SCHLUESSEL) || "[]");
    return Array.isArray(liste) ? liste.filter((p) => p && typeof p.name === "string" && p.daten) : [];
  } catch { return []; }
}
// Gibt true zurück, wenn gespeichert werden konnte (privates Fenster, voller Speicher → false)
export function profileSchreiben(liste, speicher) {
  try { (speicher ?? standard()).setItem(SCHLUESSEL, JSON.stringify(liste)); return true; }
  catch { return false; }
}
export function profilMerken(name, daten, speicher) {
  const liste = profileLesen(speicher).filter((p) => p.name !== name);
  liste.unshift({ name, gespeichert: new Date().toISOString(), daten });
  return profileSchreiben(liste, speicher) ? liste : null;
}
export function profilLoeschen(name, speicher) {
  const liste = profileLesen(speicher).filter((p) => p.name !== name);
  return profileSchreiben(liste, speicher) ? liste : null;
}
