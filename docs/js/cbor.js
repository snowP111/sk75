// CBOR, soweit die Einstellungen es brauchen. Liest feste und offene Längen, die Firmware nutzt offene.

const utf = new TextEncoder(), text = new TextDecoder("utf-8", { fatal: false });
const kopf = (typ, n) => n < 24 ? [typ << 5 | n] : n < 256 ? [typ << 5 | 24, n] : n < 65536 ? [typ << 5 | 25, n >> 8, n & 255]
  : [typ << 5 | 26, n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255];

function teile(v) {
  if (v === true) return [0xf5];
  if (v === false) return [0xf4];
  if (v == null) return [0xf6];
  if (typeof v === "number") {
    if (!Number.isInteger(v) || Math.abs(v) > 0xffffffff) throw new RangeError("Zahl passt nicht in CBOR");
    return v < 0 ? kopf(1, -1 - v) : kopf(0, v);
  }
  if (typeof v === "string") { const b = utf.encode(v); return [...kopf(3, b.length), ...b]; }
  if (v instanceof Uint8Array) return [...kopf(2, v.length), ...v];
  if (Array.isArray(v)) return [...kopf(4, v.length), ...v.flatMap(teile)];
  const e = Object.entries(v);
  return [...kopf(5, e.length), ...e.flatMap(([k, x]) => [...teile(k), ...teile(x)])];
}
export const cborPacke = (v) => Uint8Array.from(teile(v));

const ENDE = Symbol("Ende");
export function cborLies(b) {
  let i = 0;
  const kaputt = () => { throw new Error("Antwort nicht lesbar (CBOR)"); };
  const holen = (n) => { if (i + n > b.length) kaputt(); const t = b.subarray(i, i + n); i += n; return t; };
  function lies(tiefe) {
    if (tiefe > 12) kaputt();
    const k = holen(1)[0], typ = k >> 5, z = k & 31;
    if (k === 0xff) return ENDE;
    let n = z;
    if (z === 24) n = holen(1)[0];
    else if (z === 25) n = holen(2).reduce((s, x) => s * 256 + x, 0);
    else if (z === 26) n = holen(4).reduce((s, x) => s * 256 + x, 0);
    else if (z === 27) n = holen(8).reduce((s, x) => s * 256 + x, 0);
    else if (z === 31) n = null;
    else if (z > 27) kaputt();
    if (typ === 7) return z === 20 ? false : z === 21 ? true : z === 22 || z === 23 ? null : kaputt();
    if (typ === 0) return n ?? kaputt();
    if (typ === 1) return n == null ? kaputt() : -1 - n;
    if (typ === 2 || typ === 3) {
      let d;
      if (n == null) { const s = []; for (let x; (x = lies(tiefe + 1)) !== ENDE;) s.push(...(typeof x === "string" ? utf.encode(x) : x)); d = Uint8Array.from(s); }
      else d = holen(n).slice();
      return typ === 2 ? d : text.decode(d);
    }
    if (typ === 4) { const a = []; for (let j = 0; n == null || j < n; j++) { const x = lies(tiefe + 1); if (x === ENDE) { if (n == null) break; kaputt(); } a.push(x); } return a; }
    if (typ === 5) {
      const o = Object.create(null);
      for (let j = 0; n == null || j < n; j++) { const s = lies(tiefe + 1); if (s === ENDE) { if (n == null) break; kaputt(); } const w = lies(tiefe + 1); if (w === ENDE) kaputt(); o[s] = w; }
      return o;
    }
    return lies(tiefe + 1); // Markierung (typ 6) überspringen
  }
  const v = lies(0);
  return v === ENDE ? kaputt() : v;
}
