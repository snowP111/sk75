// QMK-Keycodes mit Beschriftung. Die Codes beschreiben US-Tastenpositionen;
// mit „DE“ steht auf der Taste, was ein deutsch eingestelltes System daraus macht.

const US = {
  0x2d: "-", 0x2e: "=", 0x2f: "[", 0x30: "]", 0x31: "\\", 0x32: "#", 0x33: ";", 0x34: "'",
  0x35: "`", 0x36: ",", 0x37: ".", 0x38: "/", 0x64: "\\|",
};
const DE = {
  0x1c: "Z", 0x1d: "Y", 0x2d: "ß", 0x2e: "´", 0x2f: "Ü", 0x30: "+", 0x31: "#", 0x32: "#",
  0x33: "Ö", 0x34: "Ä", 0x35: "^", 0x36: ",", 0x37: ".", 0x38: "-", 0x64: "<",
};

const BASE = [
  [0x00, "—", "Sonstiges", "Keine Funktion"],
  [0x01, "▽", "Sonstiges", "Durchlässig (Taste der Ebene darunter)"],
  ...[..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map((ch, i) => [0x04 + i, ch, "Buchstaben"]),
  ...[..."1234567890"].map((ch, i) => [0x1e + i, ch, "Zahlen"]),
  [0x28, "Enter", "Steuerung"], [0x29, "Esc", "Steuerung"], [0x2a, "Rück", "Steuerung"],
  [0x2b, "Tab", "Steuerung"], [0x2c, "Leer", "Steuerung"], [0x39, "Feststell", "Steuerung"],
  [0x65, "Menü", "Steuerung"],
  ...[0x2d, 0x2e, 0x2f, 0x30, 0x31, 0x32, 0x33, 0x34, 0x35, 0x36, 0x37, 0x38, 0x64].map((c) => [c, null, "Zeichen"]),
  ...Array.from({ length: 12 }, (_, i) => [0x3a + i, "F" + (i + 1), "Funktion"]),
  ...Array.from({ length: 12 }, (_, i) => [0x68 + i, "F" + (i + 13), "Funktion"]),
  [0x46, "Druck", "Navigation"], [0x47, "Rollen", "Navigation"], [0x48, "Pause", "Navigation"],
  [0x49, "Einfg", "Navigation"], [0x4a, "Pos1", "Navigation"], [0x4b, "Bild ↑", "Navigation"],
  [0x4c, "Entf", "Navigation"], [0x4d, "Ende", "Navigation"], [0x4e, "Bild ↓", "Navigation"],
  [0x4f, "→", "Navigation"], [0x50, "←", "Navigation"], [0x51, "↓", "Navigation"], [0x52, "↑", "Navigation"],
  [0xe0, "Strg", "Modifier"], [0xe1, "Shift", "Modifier"], [0xe2, "Alt", "Modifier"], [0xe3, "Win", "Modifier"],
  [0xe4, "Strg R", "Modifier"], [0xe5, "Shift R", "Modifier"], [0xe6, "AltGr", "Modifier"], [0xe7, "Win R", "Modifier"],
  [0xa8, "Stumm", "Medien"], [0xa9, "Laut +", "Medien"], [0xaa, "Laut −", "Medien"],
  [0xae, "Play", "Medien"], [0xab, "Weiter", "Medien"], [0xac, "Zurück", "Medien"], [0xad, "Stopp", "Medien"],
  [0xb2, "Rechner", "Medien"], [0xb1, "Mail", "Medien"], [0xb3, "Explorer", "Medien"],
  [0xbd, "Hell +", "Medien"], [0xbe, "Hell −", "Medien"],
];

// Ebenen, Makros und Licht haben je nach Protokoll andere Nummern
function versioned(protocol, layers, macros, custom) {
  const neu = protocol >= 12;
  const out = [];
  for (let n = 0; n < layers; n++) {
    out.push([(neu ? 0x5220 : 0x5100) + n, `Fn ${n + 1}`, "Ebenen", `Ebene ${n + 1}, solange gedrückt`]);
    out.push([(neu ? 0x5260 : 0x5300) + n, `⇄ ${n + 1}`, "Ebenen", `Ebene ${n + 1} umschalten`]);
    out.push([(neu ? 0x5200 : 0x5010) + n, `→ ${n + 1}`, "Ebenen", `Zu Ebene ${n + 1} wechseln`]);
  }
  for (let n = 0; n < macros; n++) out.push([(neu ? 0x7700 : 0x5f12) + n, `M${n + 1}`, "Makros", `Makro ${n + 1}`]);
  if (neu) {
    [["An/Aus", 0x7820], ["Effekt +", 0x7821], ["Effekt −", 0x7822], ["Farbe +", 0x7823], ["Farbe −", 0x7824],
     ["Sätt. +", 0x7825], ["Sätt. −", 0x7826], ["Hell +", 0x7827], ["Hell −", 0x7828], ["Tempo +", 0x7829], ["Tempo −", 0x782a]]
      .forEach(([l, c]) => out.push([c, l, "Licht", "Licht: " + l]));
  }
  custom.forEach((k, i) => out.push([(neu ? 0x7e00 : 0x5f80) + i, k.shortName, "Womier", k.title]));
  return out;
}

export function keycodes({ protocol, layers, macros, custom, de }) {
  const list = [...BASE, ...versioned(protocol, layers, macros, custom)].map(([code, label, group, title]) => {
    if (label === null || (de && DE[code])) label = (de ? DE[code] : null) || US[code];
    return { code, label, group, title: title || label };
  });
  const byCode = new Map(list.map((k) => [k.code, k]));
  return {
    list,
    groups: [...new Set(list.map((k) => k.group))],
    label: (code) => byCode.get(code)?.label ?? "0x" + code.toString(16).toUpperCase().padStart(4, "0"),
    get: (code) => byCode.get(code),
  };
}

// Beschriftung der Original-Belegung für die Demo (Reihenfolge wie im Layout)
export const DEMO_ORDER = [
  0x29, 0x3a, 0x3b, 0x3c, 0x3d, 0x3e, 0x3f, 0x40, 0x41, 0x42, 0x43, 0x44, 0x45, 0x4c, 0x4a,
  0x35, 0x1e, 0x1f, 0x20, 0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27, 0x2d, 0x2e, 0x2a, 0x4d,
  0x2b, 0x14, 0x1a, 0x08, 0x15, 0x17, 0x1c, 0x18, 0x0c, 0x12, 0x13, 0x2f, 0x30, 0x31, 0x4b,
  0x39, 0x04, 0x16, 0x07, 0x09, 0x0a, 0x0b, 0x0d, 0x0e, 0x0f, 0x33, 0x34, 0x28, 0x4e,
  0xe1, 0x1d, 0x1b, 0x06, 0x19, 0x05, 0x11, 0x10, 0x36, 0x37, 0x38, 0xe5, 0x52,
  0xe0, 0xe3, 0xe2, 0x2c, 0x5222, 0xe4, 0x50, 0x51, 0x4f,
];
