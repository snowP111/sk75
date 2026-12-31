// Lichtbilder der eigenen Firmware ab hirte-2 (Gruppe 72, firmware/PROTOKOLL.md): vier Plätze auf Fn + 1 bis 4.
// Ein Bild ist hier dasselbe wie „einzelne Tasten“: { rest: "#rrggbb" oder null (dunkel), farben: { Taste: "#rrggbb" } }.
import { ANZAHL, POS } from "./tastatur.js";
import { DURCH, gleich as gleicheBelegung } from "./belegung.js";

export const PLAETZE = 4, BILD_PROTOKOLL = 1, MASKE = Math.ceil(ANZAHL / 8);
export const NUMMERN = [1, 2, 3, 4];

const tripel = (f) => (f ? [1, 3, 5].map((i) => parseInt(f.slice(i, i + 2), 16)) : [0, 0, 0]);
const hex = (b, i) => "#" + [b[i], b[i + 1], b[i + 2]].map((x) => x.toString(16).padStart(2, "0")).join("");
// → Felder des Pakets. Farben von Tasten ohne eigene Farbe sind 0, so legt sie auch die Firmware ab
export function bildZuFeldern({ rest, farben }) {
  const set = new Uint8Array(MASKE), px = new Uint8Array(ANZAHL * 3);
  for (const [i, f] of Object.entries(farben)) { set[i >> 3] |= 1 << (i & 7); px.set(tripel(f), i * 3); }
  return { rest: Uint8Array.from(tripel(rest)), set, px };
}
export function bildAusFeldern({ rest, set, px }) {
  const b = (x, n) => x instanceof Uint8Array && x.length === n;
  if (!b(rest, 3) || !b(set, MASKE) || !b(px, ANZAHL * 3)) throw new Error("Lichtbild nicht lesbar");
  const farben = {}; for (let i = 0; i < ANZAHL; i++) if (set[i >> 3] >> (i & 7) & 1) farben[i] = hex(px, i * 3);
  return { rest: rest.some((x) => x) ? hex(rest, 0) : null, farben };
}
// Schwarze Grundfarbe und „dunkel“ sind auf der Tastatur dasselbe
export const gleichesBild = (a, b) => { const n = (z) => (z ? JSON.stringify([z.rest === "#000000" ? null : z.rest, Object.entries(z.farben).sort(([x], [y]) => x - y)]) : "null"); return n(a) === n(b); };

// ---------- Tasten für die Bilder ----------
const EBENE = 1, VERHALTEN = "RGB & Battery", AB = 72;
export const bildtaste = (n) => ({ v: VERHALTEN, p1: AB + n - 1, p2: 0 });
export const istBildtaste = (b) => b?.v === VERHALTEN && b.p1 >= AB && b.p1 < AB + PLAETZE;
export const kenntBildtasten = (verhalten) => verhalten.konstanten(VERHALTEN).some((k) => k.wert === AB);
const PLATZ = new Map(NUMMERN.map((n) => [POS.get(String(n)), n])); // Taste → Bild ab Werk
const leer = (b) => !b || !b.v || b.v === "Transparent";
// Ein Profil von früher kennt die Lichtbilder nicht: Durchlässig auf Fn + 1 bis 4 heißt dort „war noch nichts“, nicht „soll weg“
export const bleibtBildtaste = (e, p, ist, soll) => e === EBENE && PLATZ.has(p) && leer(soll) && gleicheBelegung(ist, bildtaste(PLATZ.get(p)));
export const bleibende = (ist, soll) => (soll ? NUMMERN.filter((n) => { const p = POS.get(String(n)); return bleibtBildtaste(EBENE, p, ist?.[EBENE]?.[p], soll[EBENE]?.[p]); }) : []);
// Diese Tasten ins Profil eintragen, damit es sie künftig kennt
export function merkeBildtasten(tasten, nummern) { while (tasten.length <= EBENE) tasten.push(Array.from({ length: ANZAHL }, () => ({ ...DURCH }))); for (const n of nummern) tasten[EBENE][POS.get(String(n))] = bildtaste(n); return tasten; }
// Wo liegt Bild n? → { fn: true } ab Werk, { e, p } woanders, null nirgends. ebenen = null: noch nicht gelesen
export function sucheBildtaste(ebenen, n) {
  const da = (e, p) => gleicheBelegung(ebenen[e]?.tasten[p], bildtaste(n)), p = POS.get(String(n));
  if (!ebenen || da(EBENE, p)) return { fn: true };
  for (let e = 0; e < ebenen.length; e++) for (let i = 0; i < ANZAHL; i++) if (da(e, i)) return { e, p: i };
  return null;
}
export const fnListe = (l) => `Fn + ${l.length > 2 && l.at(-1) - l[0] === l.length - 1 ? `${l[0]} bis ${l.at(-1)}` : l.length > 1 ? `${l.slice(0, -1).join(", ")} und ${l.at(-1)}` : l[0]}`;
