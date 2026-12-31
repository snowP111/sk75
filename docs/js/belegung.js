// Zwischen dem, was die Tastatur speichert (Verhalten + zwei Zahlen), und dem, was auf der Taste steht.
// Eine Belegung ist hier immer { v: Name des Verhaltens, p1, p2 }. Nummern vergibt die Firmware, Namen bleiben.
import { tastenname, ZEICHEN, F_TASTEN, ZIFFERN, SELTEN, MEDIENTASTEN, HALTETASTEN, TASTATUR } from "./tastatur.js";

export const DURCH = { v: "Transparent", p1: 0, p2: 0 }, NICHTS = { v: "None", p1: 0, p2: 0 };
export const taste = (code) => ({ v: "Key Press", p1: code, p2: 0 });
export const gleich = (a, b) => !!a && !!b && a.v === b.v && a.p1 === b.p1 && a.p2 === b.p2;

// Name der Konstanten in der Firmware → [kurz, ausgeschrieben, Gruppe]
const KONST = {
  "RGB & Battery": { "RGB Toggle": ["Licht", "Licht an / aus"], "RGB Next Effect": ["Effekt", "nächster Effekt"], "Hue +": ["Farbe +", "nächste Farbe"], "Hue -": ["Farbe −", "vorige Farbe"], "Brightness +": ["Licht +", "Licht heller"], "Brightness -": ["Licht −", "Licht dunkler"], "Speed +": ["Tempo +", "Effekt schneller"], "Speed -": ["Tempo −", "Effekt langsamer"], "Battery Gauge": ["Akku", "Akkustand zeigen"], "Light Picture 1": ["Bild 1", "Lichtbild 1 zeigen"], "Light Picture 2": ["Bild 2", "Lichtbild 2 zeigen"], "Light Picture 3": ["Bild 3", "Lichtbild 3 zeigen"], "Light Picture 4": ["Bild 4", "Lichtbild 4 zeigen"] },
  "Output Selection": { "Toggle Outputs": ["USB BT", "USB / Bluetooth wechseln"], "USB Output": ["USB", "über Kabel tippen"], "BLE Output": ["BT", "über Bluetooth tippen"], "2.4GHz Output": ["2,4 G", "über 2,4-GHz-Stick tippen"], "No Output": ["stumm", "nirgends tippen"] },
  Bluetooth: { "Next Profile": ["BT +", "nächster Bluetooth-Platz"], "Previous Profile": ["BT −", "voriger Bluetooth-Platz"], "Clear All Profiles": ["BT leer", "alle Kopplungen löschen"], "Clear Selected Profile": ["BT neu", "Kopplung löschen"], "Select Profile": ["BT", "Bluetooth-Platz"], "Disconnect Profile": ["BT ab", "Bluetooth trennen, Platz"] },
  "BLE Profile + Output": { "Profile 1": ["BT 1", "Bluetooth Platz 1"], "Profile 2": ["BT 2", "Bluetooth Platz 2"], "Profile 3": ["BT 3", "Bluetooth Platz 3"], "Profile 4": ["BT 4", "Bluetooth Platz 4"], "Profile 5": ["BT 5", "Bluetooth Platz 5"] },
  "OS Key": { "Win (Option on a Mac)": ["Win", "Win, am Mac Option"], "Alt (Command on a Mac)": ["Alt", "Alt, am Mac Befehl"] },
};
const EINFACH = { "2.4 GHz Dongle / Pair": ["2,4 G", "2,4-GHz-Stick, halten koppelt"], "Studio Unlock": ["Frei", "Bearbeiten freigeben"], "Caps Word": ["WORT", "ein Wort groß schreiben"], "Grave/Escape": ["Esc ^", "Esc, mit Shift ^"], "Key Repeat": ["nochmal", "letzte Taste wiederholen"] };
const LICHT = ["RGB & Battery"], FUNK = ["BLE Profile + Output", "2.4 GHz Dongle / Pair", "Output Selection", "Bluetooth", "Studio Unlock"];
// Starten neu oder schalten ab. Werden angezeigt, wenn sie schon belegt sind, aber nicht zur Wahl gestellt.
const NICHT_ANBIETEN = /^(Reset|Bootloader|Soft Off|External Power|Matter)/;

// Aufdruck, wenn die Tastatur keine Namen meldet (z. B. beim Ansehen einer Datei ohne Verbindung)
// Die Lichtbilder haben die Nummern 72 bis 75, alle anderen zählen ab 0
const REIHE = { "RGB & Battery": Object.fromEntries(Object.keys(KONST["RGB & Battery"]).map((n, i) => [i < 9 ? i : 72 + i - 9, n])), "BLE Profile + Output": Object.keys(KONST["BLE Profile + Output"]) };
const OS = { [0x700e3]: "Win (Option on a Mac)", [0x700e2]: "Alt (Command on a Mac)" };

export class Verhalten {
  constructor(liste = []) { this.nach = new Map(liste.map((d) => [d.id, d])); this.namen = new Map(liste.map((d) => [d.displayName, d])); }
  get da() { return this.nach.size > 0; }
  hat(name) { return this.namen.has(name); }
  // Zahlen der Tastatur → Belegung. Leere Plätze neuer Ebenen haben kein Verhalten und wirken durchlässig.
  aus({ behaviorId, param1, param2 }) { const d = this.nach.get(behaviorId); return d ? { v: d.displayName, p1: param1, p2: param2 } : { v: "", p1: 0, p2: 0 }; }
  zu(b) { const d = this.namen.get(b.v); return d ? { behaviorId: d.id, param1: b.p1, param2: b.p2 } : null; }
  konstanten(name) { return (this.namen.get(name)?.metadata ?? []).flatMap((s) => s.param1.filter((x) => x.constant !== undefined).map((x) => ({ name: x.name, wert: x.constant, zweit: s.param2 }))); }
  grenzen(name = "Key Press") { for (const s of this.namen.get(name)?.metadata ?? []) for (const x of s.param1) if (x.hidUsage) return x.hidUsage; return null; }
}

export const ebenenname = (id) => (id === 1 ? "Fn" : "E " + (id + 1));
// → { l, s, t, durch? }: kurz, zweite Zeile, ausgeschrieben
export function zeige(b, verhalten) {
  const eb = (p) => `Ebene ${p + 1}`;
  switch (b.v) {
    case "Key Press": return tastenname(b.p1);
    case "Transparent": case "": return { l: "", s: null, t: "durchlässig", durch: true };
    case "None": return { l: "aus", s: null, t: "ohne Funktion" };
    case "Mod-Tap": { const h = tastenname(b.p1), k = tastenname(b.p2); return { l: k.l, s: h.l, t: `${k.t}, gehalten ${h.t}` }; }
    case "Layer-Tap": { const k = tastenname(b.p2); return { l: k.l, s: ebenenname(b.p1), t: `${k.t}, gehalten ${eb(b.p1)}` }; }
    case "Momentary Layer": return { l: ebenenname(b.p1), s: null, t: `${eb(b.p1)}, solange gehalten` };
    case "Toggle Layer": return { l: ebenenname(b.p1), s: "an/aus", t: `${eb(b.p1)} an und aus` };
    case "To Layer": return { l: ebenenname(b.p1), s: "fest", t: `nur noch ${eb(b.p1)}` };
    case "Sticky Layer": return { l: ebenenname(b.p1), s: "1×", t: `${eb(b.p1)} für die nächste Taste` };
    case "Sticky Key": { const k = tastenname(b.p1); return { l: k.l, s: "1×", t: `${k.t} für die nächste Taste` }; }
    case "Key Toggle": { const k = tastenname(b.p1); return { l: k.l, s: "rastet", t: `${k.t}, rastet ein` }; }
  }
  if (EINFACH[b.v]) { const [l, t] = EINFACH[b.v]; return { l, s: null, t }; }
  const k = verhalten?.konstanten(b.v).find((x) => x.wert === b.p1), name = k?.name ?? (b.v === "OS Key" ? OS[b.p1] : REIHE[b.v]?.[b.p1]), d = KONST[b.v]?.[name];
  if (d) { const nr = k?.zweit?.length ? ` ${b.p2 + 1}` : ""; return { l: d[0] + nr, s: null, t: d[1] + nr }; }
  return { l: name ?? b.v, s: null, t: [b.v, name ?? (b.p1 || null)].filter((x) => x != null).join(": ") };
}

// Was sich belegen lässt: nur, was diese Firmware meldet
export function auswahl(verhalten, ebenen) {
  const g = verhalten.grenzen(), passt = (c) => { const n = c & 0xffff; return !g || (c >>> 16 === 7 ? n <= g.keyboardMax || n >= 0xe0 : n <= g.consumerMax); };
  const fest = (n) => verhalten.konstanten(n).flatMap((k) => (k.zweit?.length ? Array.from({ length: Math.min(5, (k.zweit[0].range?.max ?? 4) + 1) }, (_, i) => ({ v: n, p1: k.wert, p2: i })) : [{ v: n, p1: k.wert, p2: 0 }]));
  const gruppe = (namen) => namen.filter((n) => verhalten.hat(n)).flatMap((n) => { const l = fest(n); return l.length ? l : [{ v: n, p1: 0, p2: 0 }]; });
  const ebene = (n) => (verhalten.hat(n) ? ebenen.map((id) => ({ v: n, p1: id, p2: 0 })) : []);
  const bekannt = new Set(["Key Press", "Mod-Tap", "Layer-Tap", "Momentary Layer", "Toggle Layer", "To Layer", "Sticky Layer", "Sticky Key", "Key Toggle", "Transparent", "None", "OS Key", ...LICHT, ...FUNK]);
  return {
    zeichen: ZEICHEN.filter(passt).map(taste), f: F_TASTEN.filter(passt).map(taste), ziffern: ZIFFERN.filter(passt).map(taste), selten: SELTEN.filter(passt).map(taste), halte: HALTETASTEN.map(taste),
    medien: MEDIENTASTEN.filter(passt).map(taste), os: fest("OS Key"),
    halten: ebene("Momentary Layer"), umschalten: ebene("Toggle Layer"), einmal: ebene("Sticky Layer"), leer: [DURCH, NICHTS].filter((b) => verhalten.hat(b.v)),
    licht: gruppe(LICHT), funk: gruppe(FUNK), weitere: gruppe([...verhalten.namen.keys()].filter((n) => !bekannt.has(n) && !NICHT_ANBIETEN.test(n) && (EINFACH[n] || verhalten.konstanten(n).length))),
    maus: [...verhalten.namen.keys()].some((n) => /mouse/i.test(n)),
  };
}
// Zusatztasten auf eine normale Taste legen: Strg + S
export const mitMods = (b, mods) => ({ ...b, p1: (b.p1 & 0xffffff) + mods * 0x1000000 });
// getippt / gehalten aus zwei Belegungen bauen
export function halten(tipp, halt) {
  if (tipp?.v !== "Key Press") return null;
  if (halt?.v === "Key Press" && (halt.p1 & 0xffffff) >= TASTATUR + 0xe0) return { v: "Mod-Tap", p1: halt.p1, p2: tipp.p1 };
  if (halt?.v === "Momentary Layer") return { v: "Layer-Tap", p1: halt.p1, p2: tipp.p1 };
  return null;
}
// Aus Dateien: nur saubere Einträge
export function pruefeBelegung(b) {
  const zahl = (n) => Number.isInteger(n) && n >= 0 && n <= 0xffffffff;
  return !!b && typeof b === "object" && typeof b.v === "string" && b.v.length <= 60 && zahl(b.p1) && zahl(b.p2);
}
