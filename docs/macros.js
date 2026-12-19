// Makro-Puffer der Firmware <-> lesbarer Text.
// Text wird getippt; Tasten stehen in geschweiften Klammern:
//   {Enter}  tippen      {Strg+C}  Kombination      {+Shift} / {-Shift}  halten / loslassen      {200ms}  warten

const NAMES = {
  Strg: 0xe0, Shift: 0xe1, Alt: 0xe2, Win: 0xe3, AltGr: 0xe6,
  Enter: 0x28, Esc: 0x29, Rück: 0x2a, Tab: 0x2b, Leer: 0x2c, Entf: 0x4c, Einfg: 0x49,
  Pos1: 0x4a, Ende: 0x4d, BildAuf: 0x4b, BildAb: 0x4e, Rechts: 0x4f, Links: 0x50, Runter: 0x51, Hoch: 0x52,
  Druck: 0x46, Menü: 0x65,
};
for (let i = 0; i < 26; i++) NAMES[String.fromCharCode(65 + i)] = 0x04 + i;
for (let i = 0; i < 10; i++) NAMES[String((i + 1) % 10)] = 0x1e + i;
for (let i = 0; i < 12; i++) NAMES["F" + (i + 1)] = 0x3a + i;
const BY_CODE = Object.fromEntries(Object.entries(NAMES).map(([k, v]) => [v, k]));

const TAP = 1, DOWN = 2, UP = 3, DELAY = 4;

function code(name) {
  // Tasten ohne Namen zeigt decode als {0x2d} – damit Sicherungen verlustfrei zurückgehen
  const hex = /^0x([0-9a-f]{1,2})$/i.exec(name.trim());
  if (hex) return parseInt(hex[1], 16);
  const key = Object.keys(NAMES).find((k) => k.toLowerCase() === name.trim().toLowerCase());
  if (key === undefined) throw new Error(`Unbekannte Taste „${name}“`);
  return NAMES[key];
}

export function encode(text) {
  const out = [];
  const re = /\{([^}]*)\}|([^{]+)/g;
  let m;
  while ((m = re.exec(text))) {
    if (m[2] !== undefined) {
      for (const ch of m[2]) {
        const c = ch.charCodeAt(0);
        if (c < 0x20 || c > 0x7e) throw new Error(`Zeichen „${ch}“ geht nur als Taste, z. B. {Strg+C}`);
        out.push(c);
      }
      continue;
    }
    const t = m[1].trim();
    if (/^\d+\s*ms$/i.test(t)) { out.push(1, DELAY, ...new TextEncoder().encode(parseInt(t) + "|")); continue; }
    if (t.startsWith("+")) { out.push(1, DOWN, code(t.slice(1))); continue; }
    if (t.startsWith("-")) { out.push(1, UP, code(t.slice(1))); continue; }
    const parts = t.split("+").map(code);
    const last = parts.pop();
    parts.forEach((c) => out.push(1, DOWN, c));
    out.push(1, TAP, last);
    parts.reverse().forEach((c) => out.push(1, UP, c));
  }
  return out;
}

export function decode(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (b === 1) {
      const a = bytes[++i];
      if (a === DELAY) {
        let n = "";
        while (i + 1 < bytes.length && bytes[i + 1] !== 0x7c) n += String.fromCharCode(bytes[++i]);
        i++;
        s += `{${n}ms}`;
      } else {
        const c = bytes[++i];
        const name = BY_CODE[c] ?? "0x" + c.toString(16);
        s += a === TAP ? `{${name}}` : a === DOWN ? `{+${name}}` : `{-${name}}`;
      }
    } else s += String.fromCharCode(b);
  }
  // {+Strg}{C}{-Strg} -> {Strg+C}
  for (let prev = ""; prev !== s; ) {
    prev = s;
    s = s.replace(/\{\+([^}+]+)\}\{([^}]+)\}\{-\1\}/g, "{$1+$2}");
  }
  return s;
}

// Puffer -> Liste von count Texten
export function split(buffer, count) {
  const list = [];
  let start = 0;
  for (let i = 0; i < buffer.length && list.length < count; i++) {
    if (buffer[i] === 0) { list.push(decode(buffer.slice(start, i))); start = i + 1; }
  }
  while (list.length < count) list.push("");
  return list;
}

export function join(texts, size) {
  const bytes = [];
  texts.forEach((t) => bytes.push(...encode(t), 0));
  if (bytes.length > size) throw new Error(`Makros zu lang: ${bytes.length} von ${size} Byte`);
  const out = new Uint8Array(size);
  out.set(bytes);
  return out;
}
