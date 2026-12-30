// Womier SK75 ISO-DE: 82 Tasten in der Reihenfolge der Firmware, dazu Namen für Tastencodes.

// { x, y, w, h, l Aufdruck (zugleich fester Name in Dateien), s Zweitzeichen, code (KeyboardEvent.code), hid }
export const T = [];
{
  const reihe = (y, x, liste) => liste.forEach(([l, code, hid, w = 1, s = null, luecke = 0, h = 1]) => { x += luecke; T.push({ x: +x.toFixed(2), y, w, h, l, code, hid, s }); x += w; });
  const f = (n, luecke) => ["F" + n, "F" + n, 0x39 + n, 1, null, luecke];
  const bu = (s) => [...s].map((c) => {
    const p = { Z: "Y", Y: "Z", "Ü": "BracketLeft", "Ö": "Semicolon", "Ä": "Quote" }[c] || c;
    return [c, p.length > 1 ? p : "Key" + p, { "Ü": 0x2f, "Ö": 0x33, "Ä": 0x34 }[c] || 4 + p.charCodeAt(0) - 65];
  });
  reihe(0, 0, [["Esc", "Escape", 0x29], f(1, .3), f(2), f(3), f(4), f(5, .3), f(6), f(7), f(8), f(9, .2), f(10), f(11), f(12), ["Entf", "Delete", 0x4c, 1, null, .2], ["Pos1", "Home", 0x4a]]);
  reihe(1.1, 0, [["^", "Backquote", 0x35, 1, "°"], ...[..."1234567890"].map((c, i) => [c, "Digit" + c, 0x1e + i, 1, "!\"§$%&/()="[i]]), ["ß", "Minus", 0x2d, 1, "?"], ["´", "Equal", 0x2e, 1, "`"], ["Rück", "Backspace", 0x2a, 2], ["Ende", "End", 0x4d]]);
  reihe(2.1, 0, [["Tab", "Tab", 0x2b, 1.65], ...bu("QWERTZUIOPÜ"), ["+", "BracketRight", 0x30, 1, "*"], ["Enter", "Enter", 0x28, 1.35, null, 0, 2]]);
  reihe(3.1, 0, [["Feststell", "CapsLock", 0x39, 1.85], ...bu("ASDFGHJKLÖÄ"), ["#", "Backslash", 0x32, 1, "'"]]);
  reihe(2.1, 15, [["Bild ↑", "PageUp", 0x4b]]); reihe(3.1, 15, [["Bild ↓", "PageDown", 0x4e]]);
  reihe(4.1, 0, [["Shift", "ShiftLeft", 0xe1, 1.25], ["<", "IntlBackslash", 0x64, 1, ">"], ...bu("YXCVBNM"), [",", "Comma", 0x36, 1, ";"], [".", "Period", 0x37, 1, ":"], ["-", "Slash", 0x38, 1, "_"], ["Shift R", "ShiftRight", 0xe5, 1.75], ["↑", "ArrowUp", 0x52]]);
  reihe(5.1, 0, [["Strg", "ControlLeft", 0xe0, 1.3], ["Win", "MetaLeft", 0xe3, 1.3], ["Alt", "AltLeft", 0xe2, 1.3], ["Leertaste", "Space", 0x2c, 6.2], ["AltGr", "AltRight", 0xe6, 1.3], ["Fn", "", 0, 1.3], ["←", "ArrowLeft", 0x50, 1, null, .3], ["↓", "ArrowDown", 0x51], ["→", "ArrowRight", 0x4f]]);
}
export const ANZAHL = T.length;
export const POS = new Map(T.map((t, i) => [t.l, i]));
export const pos = (...n) => n.map((x) => POS.get(x));
export const GRUPPEN = {
  WASD: pos("W", "A", "S", "D"), Pfeile: pos("↑", "←", "↓", "→"), "F-Reihe": T.flatMap((t, i) => (/^F\d/.test(t.l) ? [i] : [])),
  Zahlen: pos(..."1234567890"), Umschalter: pos("Shift", "Strg", "Win", "Alt", "Shift R", "AltGr", "Fn"), Alle: T.map((_, i) => i),
};

// Lichtkette (zmk/src/rainy_rgb/led_map.c, SK75 ISO): Taste → Leuchte und Ort jeder Leuchte
export const LEUCHTEN = 83;
export const LEUCHTE = T.map((_, i) => (i < 44 ? i : i < 57 ? i + 1 : i === 57 ? 44 : i));
export const LEUCHTE_ORT = [];
{
  const z = (y, xs) => xs.forEach((x) => LEUCHTE_ORT.push([x, y]));
  z(8, [8, 29, 45, 62, 78, 99, 115, 131, 147, 167, 183, 199, 215, 239, 255]);
  z(26, [8, 24, 40, 57, 73, 89, 105, 121, 138, 154, 170, 186, 202, 229, 255]);
  z(42, [13, 35, 51, 67, 83, 100, 116, 132, 148, 164, 181, 197, 213]); z(50, [234]); z(42, [255]);
  z(58, [15, 38, 54, 70, 87, 103, 119, 135, 151, 168, 184, 200, 216, 255]);
  z(74, [10, 28, 45, 61, 77, 93, 109, 125, 142, 158, 174, 190, 215, 239]);
  z(91, [11, 32, 53, 113, 188, 204, 223, 239, 255, 255]);
}

// ---------- Tastencodes: Seite << 16 | Code, Zusatztasten ab Bit 24 ----------
export const TASTATUR = 0x70000, MEDIEN = 0xc0000;
const HID = new Map(T.filter((t) => t.hid).map((t) => [t.hid, [t.l, t.s, t.l]]));
[[0x31, "#", "'", "# (US-Taste)"], [0x46, "Druck"], [0x47, "Rollen"], [0x48, "Pause"], [0x49, "Einfg"], [0x65, "Menü"], [0xe4, "Strg R", null, "Strg rechts"], [0xe7, "Win R", null, "Win rechts"],
  [0x53, "Num"], [0x54, "Num /"], [0x55, "Num *"], [0x56, "Num −"], [0x57, "Num +"], [0x58, "Num ↵"], [0x63, "Num ,"], [0x67, "Num ="]].forEach(([c, l, s = null, t = l]) => HID.set(c, [l, s, t]));
for (let i = 0; i < 12; i++) HID.set(0x68 + i, ["F" + (13 + i), null, "F" + (13 + i)]);
for (let i = 0; i < 10; i++) HID.set(0x59 + i, ["Num " + (i + 1) % 10, null, "Ziffernblock " + (i + 1) % 10]);
HID.set(0xe5, ["Shift R", null, "Shift rechts"]);
const GERAET = new Map([[0xb6, "Titel ←", "voriger Titel"], [0xb5, "Titel →", "nächster Titel"], [0xcd, "Play", "Wiedergabe / Pause"], [0xb7, "Stopp", "Wiedergabe stoppen"], [0xe2, "Ton aus", "Ton aus"], [0xea, "Ton −", "Ton leiser"], [0xe9, "Ton +", "Ton lauter"], [0x70, "Bild −", "Bildschirm dunkler"], [0x6f, "Bild +", "Bildschirm heller"], [0xb8, "Auswurf", "Auswerfen"], [0x192, "Rechner", "Taschenrechner öffnen"], [0x18a, "Mail", "Mailprogramm öffnen"], [0x194, "Dateien", "Dateien öffnen"], [0x221, "Suchen", "Suche öffnen"], [0x223, "Browser", "Startseite öffnen"]].map(([c, l, t]) => [c, [l, null, t]]));

export const MODS = [["Strg", 1], ["Shift", 2], ["Alt", 4], ["Win", 8], ["Strg R", 16], ["Shift R", 32], ["AltGr", 64], ["Win R", 128]];
// → { l kurz, s Zweitzeichen, t ausgeschrieben }
export function tastenname(p) {
  const seite = p >>> 16 & 0xff, code = p & 0xffff, mods = MODS.filter(([, b]) => p >>> 24 & b).map(([n]) => n);
  const [l, s, t] = (seite === 7 ? HID.get(code) : seite === 0xc ? GERAET.get(code) : null) ?? [`x${code.toString(16)}`, null, `Code ${seite.toString(16)}:${code.toString(16)}`];
  return mods.length ? { l: [...mods, l].join(" "), s: null, t: [...mods, t].join(" + ") } : { l, s, t };
}
const rang = (l) => (/^[A-ZÄÖÜ]$/.test(l) ? 0 : /^\d$/.test(l) ? 1 : l.length === 1 ? 2 : 3);
const ohne = new Set([0x31]);
export const ZEICHEN = [...HID].filter(([c, [l]]) => !ohne.has(c) && !/^F\d|^Num|^Rollen|^Pause/.test(l)).sort(([, [a]], [, [b]]) => rang(a) - rang(b) || a.localeCompare(b, "de")).map(([c]) => TASTATUR + c);
export const F_TASTEN = Array.from({ length: 24 }, (_, i) => TASTATUR + (i < 12 ? 0x3a + i : 0x68 + i - 12));
export const ZIFFERN = [0x5f, 0x60, 0x61, 0x5c, 0x5d, 0x5e, 0x59, 0x5a, 0x5b, 0x62, 0x63, 0x53, 0x54, 0x55, 0x56, 0x57, 0x58].map((c) => TASTATUR + c);
export const SELTEN = [0x47, 0x48].map((c) => TASTATUR + c);
export const MEDIENTASTEN = [...GERAET.keys()].map((c) => MEDIEN + c);
export const HALTETASTEN = [0xe0, 0xe1, 0xe2, 0xe3, 0xe4, 0xe5, 0xe6].map((c) => TASTATUR + c);

// KeyboardEvent.code → HID, für Tastentest und mitleuchtende Effekte
const NACH_CODE = new Map(T.filter((t) => t.code).map((t) => [t.code, t.hid]));
[["ControlRight", 0xe4], ["MetaRight", 0xe7], ["ContextMenu", 0x65], ["PrintScreen", 0x46], ["ScrollLock", 0x47], ["Pause", 0x48], ["Insert", 0x49], ["NumLock", 0x53]].forEach(([c, h]) => NACH_CODE.set(c, h));
for (let i = 0; i < 12; i++) NACH_CODE.set("F" + (13 + i), 0x68 + i);
export const hidVon = (code) => NACH_CODE.get(code);
