// Sicherungen des früheren Treibers (Original-Firmware, VIA) in Profile übersetzen, soweit es geht.
import { T, TASTATUR, MEDIEN, MODS } from "./tastatur.js";
import { pruefeProfil } from "./profile.js";
import { DURCH, NICHTS, taste } from "./belegung.js";

// Verdrahtung [Reihe, Spalte] je Taste, gleich bei beiden Firmwares (rainy75.dts, SK75 ISO)
export const MATRIX = [];
[[0, 15], [1, 15], [2, 14]].forEach(([r, n]) => { for (let c = 0; c < n; c++) MATRIX.push([r, c]); });
for (let c = 0; c <= 12; c++) MATRIX.push([3, c]);
MATRIX.push([3, 14], [3, 15]);
for (let c = 0; c <= 11; c++) MATRIX.push([4, c]);
MATRIX.push([4, 13], [4, 14], ...[0, 1, 2, 8, 10, 11, 13, 14, 15].map((c) => [5, c]));

const M = { 0xa8: 0xe2, 0xa9: 0xe9, 0xaa: 0xea, 0xab: 0xb5, 0xac: 0xb6, 0xad: 0xb7, 0xae: 0xcd, 0xb1: 0x18a, 0xb2: 0x192, 0xb3: 0x194, 0xb4: 0x221, 0xb5: 0x223, 0xbd: 0x6f, 0xbe: 0x70 };
const LICHT = { 0x20: 0, 0x21: 1, 0x23: 2, 0x24: 3, 0x27: 4, 0x28: 5, 0x29: 6, 0x2a: 7 };
const EIGEN = ["2.4 GHz Dongle / Pair", "Output Selection", 0, 1, 2, "Win-Taste sperren", "Windows/Mac umschalten", "Verzögerung der Tasten", "VIA-Version umschalten", "Akku", "Tastatur ausschalten"];

// QMK-Code → Belegung oder { grund }
export function ausQmk(c) {
  if (c === 0) return NICHTS;
  if (c === 1) return DURCH;
  const einfach = (n) => (M[n] ? taste(MEDIEN + M[n]) : (n >= 4 && n <= 0x73) || (n >= 0xe0 && n <= 0xe7) ? taste(TASTATUR + n) : null);
  const mods = (m) => (m & 15) << (m & 16 ? 4 : 0); // QMK: Bit 4 = rechte Seite
  const ebene = (v, n) => (n < 4 ? { v, p1: n, p2: 0 } : { grund: `Ebene ${n + 1} gibt es nicht` });
  if (c < 0x100) return einfach(c) ?? { grund: `Taste 0x${c.toString(16)}` };
  if (c < 0x2000) { const b = einfach(c & 255); return b && b.p1 < MEDIEN ? { ...b, p1: b.p1 + mods(c >> 8 & 31) * 0x1000000 } : { grund: "Tastenkombination" }; }
  if (c < 0x4000) { const b = einfach(c & 255), m = mods(c >> 8 & 31), i = MODS.findIndex(([, w]) => w === m); return b && i >= 0 ? { v: "Mod-Tap", p1: TASTATUR + 0xe0 + i, p2: b.p1 } : { grund: "getippt/gehalten mit mehreren Zusatztasten" }; }
  if (c < 0x5000) { const b = einfach(c & 255), n = c >> 8 & 15; return b && n < 4 ? { v: "Layer-Tap", p1: n, p2: b.p1 } : { grund: "Ebene beim Halten" }; }
  for (const [ab, v] of [[0x5220, "Momentary Layer"], [0x5100, "Momentary Layer"], [0x5260, "Toggle Layer"], [0x5300, "Toggle Layer"], [0x5200, "To Layer"], [0x5010, "To Layer"]]) if (c >= ab && c < ab + 16) return ebene(v, c - ab);
  if (c >= 0x7820 && c <= 0x782f) return LICHT[c & 255] !== undefined ? { v: "RGB & Battery", p1: LICHT[c & 255], p2: 0 } : { grund: "Lichtbefehl ohne Gegenstück" };
  if ((c >= 0x7700 && c < 0x7780) || (c >= 0x5f12 && c < 0x5f22)) return { grund: `Makro ${(c >= 0x7700 ? c - 0x7700 : c - 0x5f12) + 1}` };
  const e = EIGEN[c >= 0x7e00 ? c - 0x7e00 : c >= 0x5f80 ? c - 0x5f80 : -1];
  if (typeof e === "number") return { v: "BLE Profile + Output", p1: e, p2: 0 };
  if (e === "Akku") return { v: "RGB & Battery", p1: 8, p2: 0 };
  if (e === EIGEN[0] || e === EIGEN[1]) return { v: e, p1: 0, p2: 0 };
  return { grund: e ?? `Code 0x${c.toString(16)}` };
}
// Nur Effekte, die hier wirklich ähnlich aussehen
const EFFEKT = { 1: "wave", 6: "solid", 10: "twinkle", 14: "comet", 15: "rain", 17: "reactive", 18: "ripple" };
const ALT = ["aus", "Wave", "Colour cloud", "Vortex", "Mix colour", "Breathe", "Light", "Slowly off", "Stone", "Laser", "Starry", "Flowers open", "Traverse", "Wave bar", "Meteor", "Rain", "Scan", "Trigger colour", "Center spread"];

export const istAlt = (d) => !!d && typeof d === "object" && d.format === "sk75-backup";
// daten = alte Sicherung → { profil, hinweise: [Text] }
export function ausAlt(daten, name) {
  if (!istAlt(daten)) throw new Error("Keine Sicherung des früheren Treibers");
  if (daten.version !== 1) throw new Error("Diese alte Sicherung hat eine unbekannte Version.");
  if (!Array.isArray(daten.tasten) || !daten.tasten.length || daten.tasten.some((e) => !Array.isArray(e) || MATRIX.some(([r, c]) => !Number.isInteger(e[r]?.[c]) || e[r][c] < 0 || e[r][c] > 0xffff))) throw new Error("Die alte Sicherung ist beschädigt: Tasten fehlen.");
  const hinweise = [], tasten = daten.tasten.slice(0, 4).map((e, n) => MATRIX.map(([r, c], i) => { const b = ausQmk(e[r][c]); if (!b.grund) return { ...b }; hinweise.push(`${T[i].l} · Ebene ${n + 1}: ${b.grund}, bleibt durchlässig`); return { ...DURCH }; }));
  if (daten.tasten.length > 4) hinweise.push(`Ebene 5 und höher: diese Firmware hat vier`);
  const l = daten.licht && typeof daten.licht === "object" ? daten.licht : {}, ein = {}, zahl = (x, max) => Number.isInteger(x) && x >= 0 && x <= max;
  if (zahl(l.effekt, 255)) {
    ein["rgb.on"] = l.effekt !== 0;
    if (EFFEKT[l.effekt]) ein["rgb.effect"] = EFFEKT[l.effekt]; else if (l.effekt) hinweise.push(`Effekt „${ALT[l.effekt] ?? l.effekt}“: ohne Gegenstück, der jetzige bleibt`);
  }
  if (zahl(l.hell, 255)) ein["rgb.val"] = Math.max(16, Math.round(Math.min(l.hell, 9) / 9 * 255));
  if (zahl(l.tempo, 255)) ein["rgb.speed"] = [12, 24, 40, 72, 128][Math.min(l.tempo, 4)];
  if (Array.isArray(l.farbe) && l.farbe.length === 2 && l.farbe.every((x) => zahl(x, 255))) { ein["rgb.hue"] = l.farbe[0]; ein["rgb.sat"] = l.farbe[1]; }
  const makros = (Array.isArray(daten.makros) ? daten.makros : []).flatMap((m, i) => (typeof m === "string" && m ? [{ name: `Makro ${i + 1}`, ausloeser: "", schritte: schritte(m) }] : []));
  if (makros.length) hinweise.push(`${makros.length === 1 ? "1 Makro" : `${makros.length} Makros`}: bleibt im Profil liegen, diese Firmware kann keine Makros`);
  return { profil: pruefeProfil({ name, farbe: 2, tasten, einstellungen: ein, einzeln: null, makros }), hinweise };
}
// „Hallo{Enter}{Strg+C}{+Shift}{200ms}“ → Schritte
function schritte(m) {
  return [...m.matchAll(/\{([^}]*)\}|([^{]+)/g)].slice(0, 500).map(([, k, t]) => (t !== undefined ? { text: t } : /^\d+\s*ms$/i.test(k) ? { pause: parseInt(k) } : k[0] === "+" ? { halten: k.slice(1) } : k[0] === "-" ? { loslassen: k.slice(1) } : { taste: k.replace(/\+/g, " + ") }));
}
