// Deutsche Namen für die Einstellungen der Gruppe 67. Welche es gibt, ihre Grenzen und Werte meldet die Tastatur.
import { effektname } from "./effekte.js";

const minuten = (s) => (s === 0 ? "nie" : s % 60 ? `${s} s` : `${s / 60} min`);
// ort: licht | verhalten | anzeige | tastatur; profil: gehört in Profile
export const NAMEN = {
  "rgb.on": { n: "Licht", ort: "licht", profil: true },
  "rgb.effect": { n: "Effekt", ort: "licht", profil: true, wert: effektname },
  "rgb.hue": { n: "Farbe", ort: "licht", profil: true }, "rgb.sat": { n: "Sättigung", ort: "licht", profil: true },
  "rgb.val": { n: "Helligkeit", ort: "licht", profil: true }, "rgb.speed": { n: "Tempo", ort: "licht", profil: true },
  "rgb.boot_effect": { n: "Nach dem Einschalten", ort: "verhalten", profil: true, wert: (w) => (w === "last" ? "letzter Effekt" : effektname(w)) },
  "rgb.cycle": { n: "Reihenfolge Fn + Enter", ort: "verhalten", profil: true, wert: effektname },
  "rgb.idle_s": { n: "In Ruhe nach", ort: "verhalten", profil: true, stufen: [0, 30, 60, 300, 900, 1800, 3600], wert: minuten },
  "rgb.idle_mode": { n: "In Ruhe", ort: "verhalten", profil: true, wert: (w) => ({ off: "aus", dim: "gedimmt" })[w] ?? w },
  "rgb.val_battery": { n: "Akku: höchstens", ort: "verhalten", profil: true, stufen: [32, 64, 128, 192, 255], wert: (w) => (w === 255 ? "volle Helligkeit" : `Helligkeit ${w}`) },
  "rgb.usb_off": { n: "Licht aus, wenn der PC schläft oder aus ist", ort: "verhalten", profil: true },
  "rgb.usb_off_s": { n: "PC schläft: Licht aus nach", ort: "verhalten", profil: true, stufen: [2, 5, 10, 30, 60, 300, 600], wert: minuten },
  "ind.caps_style": { n: "Feststelltaste", ort: "anzeige", profil: true, wert: (w) => ({ key: "Taste leuchtet", tint: "alles getönt", off: "aus" })[w] ?? w },
  "ind.caps_color": { n: "Farbe Feststelltaste", ort: "anzeige", profil: true },
  "ind.fn_highlight": { n: "Fn zeigt belegte Tasten", ort: "anzeige", profil: true },
  "ind.passkey_guide": { n: "Hilfe beim Koppeln", ort: "anzeige", profil: true },
  "ind.bat_low": { n: "Akku-Warnung auf Esc", ort: "anzeige", profil: true, stufen: [0, 10, 15, 20, 30, 50], wert: (w) => (w ? `unter ${w} %` : "aus") },
  "kb.os": { n: "Win und Alt wie", ort: "tastatur", profil: true, wert: (w) => ({ win: "Windows", mac: "Mac" })[w] ?? w },
  "kb.gui_lock": { n: "Win-Taste sperren", ort: "tastatur", profil: true },
  "kb.sleep_min": { n: "Schlafen nach", ort: "tastatur", stufen: [0, 5, 15, 30, 60, 120], wert: (w) => (w ? `${w} min` : "nie") },
  "kb.sleep_on_usb": { n: "Auch am Kabel schlafen", ort: "tastatur" },
  "rf24g.active": { n: "2,4-GHz-Stick benutzen", ort: "tastatur" },
  "rf24g.paired": { n: "2,4-GHz-Stick gekoppelt", ort: "tastatur" },
  "kb.os_keys": { n: "Tasten, die Win/Alt folgen", ort: "tastatur" },
};
export const farbe = (n) => "#" + (n >>> 0 & 0xffffff).toString(16).padStart(6, "0");
export const farbzahl = (f) => parseInt(f.slice(1), 16);
export function zeigWert(k, w) {
  if (w === undefined || w === null) return "–";
  if (typeof w === "boolean") return w ? "an" : "aus";
  if (Array.isArray(w)) return w.length ? w.map(effektname).join(", ") : "alle Effekte";
  if (k === "ind.caps_color") return farbe(w);
  return String(NAMEN[k]?.wert?.(w) ?? w);
}
// Passt der Wert zu dem, was die Tastatur für diese Einstellung meldet? → null oder Grund
export function pruefeWert(e, w) {
  if (!e) return "kennt diese Firmware nicht";
  if (e.nurLesen) return "nur lesbar";
  const ok = { b: () => typeof w === "boolean", u: () => Number.isInteger(w) && w >= e.a && w <= e.b, e: () => e.a.includes(w), c: () => Number.isInteger(w) && w >= 0 && w <= 0xffffff,
    l: () => Array.isArray(w) && w.length <= 16 && w.every((x) => e.a.includes(x)) && new Set(w).size === w.length }[e.typ];
  return ok?.() ? null : "Wert passt nicht";
}
export const gleich = (a, b) => (Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((x, i) => x === b[i]) : a === b);
