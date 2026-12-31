// Nachgebaute Womier SK75 für die Tests: beide seriellen Anschlüsse, gleiche Regeln wie die Firmware.
// Ohne Angabe ZMK v0.5.1, mit { firmware: "hirte-2" } unsere eigene samt Lichtbildern (Regeln aus firmware/modul/src/bild*.c und firmware/patches/).
// Eigener kleiner Protobuf- und CBOR-Teil, damit ein Fehler der App sich nicht selbst bestätigt.
// Läuft in Node (import "./nachbau.js") und im Browser (als Startskript) und gehört nicht zur App.
(() => {
"use strict";
const enc = new TextEncoder(), dec = new TextDecoder();
const vint = (n) => { const o = []; do { const b = n % 128; n = Math.floor(n / 128); o.push(n ? b | 128 : b); } while (n); return o; };
const pv = (f, n) => [...vint(f * 8), ...vint(n)], pm = (f, b) => [...vint(f * 8 + 2), ...vint(b.length), ...b], ps = (f, s) => pm(f, [...enc.encode(s)]), zz = (n) => (n < 0 ? -n * 2 - 1 : n * 2);
function pl(b) { const o = {}; let i = 0; const v = () => { let n = 0, f = 1; for (;;) { const x = b[i++]; n += (x & 127) * f; f *= 128; if (x < 128) return n; } }; while (i < b.length) { const k = v(), f = Math.floor(k / 8); if (k % 8 === 2) { const n = v(); o[f] = b.slice(i, i + n); i += n; } else o[f] = v(); } return o; }
const DOPPELT = Symbol("doppelt");
// CBOR mit offenen Längen, wie die Firmware heute antwortet
const ck = (t, n) => (n < 24 ? [t << 5 | n] : n < 256 ? [t << 5 | 24, n] : n < 65536 ? [t << 5 | 25, n >> 8, n & 255] : [t << 5 | 26, n >>> 24, n >> 16 & 255, n >> 8 & 255, n & 255]);
function cb(v) { if (v instanceof Uint8Array) return [...ck(2, v.length), ...v]; if (typeof v === "number" && v < 0) return ck(1, -1 - v); if (v === true) return [0xf5]; if (v === false) return [0xf4]; if (v == null) return [0xf6]; if (typeof v === "number") return ck(0, v); if (typeof v === "string") { const b = [...enc.encode(v)]; return [...ck(3, b.length), ...b]; } if (Array.isArray(v)) return [0x9f, ...v.flatMap(cb), 0xff]; return [0xbf, ...Object.entries(v).flatMap(([k, x]) => [...cb(k), ...cb(x)]), 0xff]; }
function cl(b) { let i = 0; const n = (z) => (z < 24 ? z : z === 24 ? b[i++] : z === 25 ? b[i++] * 256 + b[i++] : ((b[i++] * 256 + b[i++]) * 256 + b[i++]) * 256 + b[i++]); const l = () => { const k = b[i++], t = k >> 5, z = k & 31; if (t === 7) return z === 21 ? true : z === 20 ? false : null; const x = n(z); if (t === 0) return x; if (t === 1) return -1 - x; if (t === 2) return b.slice(i, i += x); if (t === 3) return dec.decode(Uint8Array.from(b.slice(i, i += x))); if (t === 4) return Array.from({ length: x }, l); const o = {}; for (let j = 0; j < x; j++) { const s = l(); if (Object.hasOwn(o, s)) o[DOPPELT] = true; o[s] = l(); } return o; }; return l(); }
const crc = (b) => { let c = 0; for (const x of b) { c ^= x << 8; for (let i = 0; i < 8; i++) c = (c & 0x8000 ? c << 1 ^ 0x1021 : c << 1) & 0xffff; } return c; };

const FX = ["solid", "rainbow", "plasma", "twinkle", "comet", "aurora", "reactive", "ripple", "wave", "rain", "heatmap", "speedcolour"];
const FX2 = [...FX, "matrix", "fire", "snake", "quicksand"];
const EINST = (eigen, FX) => [["rgb.on", "b", null, null, 0, true], ["rgb.effect", "e", FX, null, 0, "solid"], ["rgb.hue", "u", 0, 255, 0, 0], ["rgb.sat", "u", 0, 255, 0, 255], ["rgb.val", "u", 16, 255, 0, 200], ["rgb.speed", "u", 1, 255, 0, 32], ["rgb.boot_effect", "e", ["last", ...FX], null, 0, "last"], ["rgb.cycle", "l", FX, null, 0, []], ["rgb.val_battery", "u", 16, 255, 0, 255], ["rgb.idle_s", "u", 0, 3600, 0, 0], ["rgb.idle_mode", "e", ["off", "dim"], null, 0, "off"], ["ind.caps_style", "e", ["key", "tint", "off"], null, 0, "key"], ["ind.caps_color", "c", null, null, 0, 0xffffff], ["ind.fn_highlight", "b", null, null, 0, true], ["ind.passkey_guide", "b", null, null, 0, true], ["ind.bat_low", "u", 0, 50, 0, 0], ["kb.os", "e", ["win", "mac"], null, 0, "win"], ["kb.gui_lock", "b", null, null, 0, false], ["kb.os_keys", "u", 0, 83, 1, 2], ["kb.sleep_min", "u", 0, 120, 0, 15], ["kb.sleep_on_usb", "b", null, null, 0, false], ["rf24g.active", "b", null, null, 0, false], ["rf24g.paired", "b", null, null, 1, false], ["xy.neu", "b", null, null, 0, false], ...(eigen ? [["rgb.usb_off", "b", null, null, 0, true], ["rgb.usb_off_s", "u", 2, 600, 0, 10]] : [])];
// Verhalten: Name → Parameter (k = Konstanten, "taste", "ebene")
const RGB = ["RGB Toggle", "RGB Next Effect", "Hue +", "Hue -", "Brightness +", "Brightness -", "Speed +", "Speed -", "Battery Gauge"];
const VERHALTEN = [["Key Press", ["taste"]], ["Transparent", []], ["None", []], ["Mod-Tap", ["taste", "taste"]], ["Layer-Tap", ["ebene", "taste"]], ["Momentary Layer", ["ebene"]], ["Toggle Layer", ["ebene"]], ["Sticky Key", ["taste"]], ["Bluetooth", [{ "Next Profile": 1, "Previous Profile": 2, "Clear Selected Profile": 0 }]], ["Studio Unlock", []], ["Reset", []], ["Bootloader", []], ["Caps Word", []],
  ["RGB & Battery", [Object.fromEntries(RGB.map((n, i) => [n, i]))]], ["BLE Profile + Output", [Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`Profile ${n}`, n - 1]))]], ["2.4 GHz Dongle / Pair", []], ["Output Selection", [{ "Toggle Outputs": 0, "USB Output": 1, "BLE Output": 2 }]], ["OS Key", [{ "Win (Option on a Mac)": 0x700e3, "Alt (Command on a Mac)": 0x700e2 }]]];
const BILDTASTE = 72, VERHALTEN2 = VERHALTEN.map(([n, p]) => (n === "RGB & Battery" ? [n, [{ ...p[0], ...Object.fromEntries([1, 2, 3, 4].map((i) => [`Light Picture ${i}`, BILDTASTE + i - 1])) }]] : [n, p]));
const ID = Object.fromEntries(VERHALTEN.map(([n], i) => [n, i * 3 + 2])); // krumme Nummern: Die App muss sie erfragen
const kp = (c) => [ID["Key Press"], 0x70000 + c, 0], med = (c) => [ID["Key Press"], 0xc0000 + c, 0], v = (n, p = 0) => [ID[n], p, 0], tr = v("Transparent");
const BASIS = () => [...[0x29, 0x3a, 0x3b, 0x3c, 0x3d, 0x3e, 0x3f, 0x40, 0x41, 0x42, 0x43, 0x44, 0x45, 0x4c, 0x4a], ...[0x35, 0x1e, 0x1f, 0x20, 0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27, 0x2d, 0x2e, 0x2a, 0x4d], ...[0x2b, 0x14, 0x1a, 0x08, 0x15, 0x17, 0x1c, 0x18, 0x0c, 0x12, 0x13, 0x2f, 0x30, 0x28], ...[0x39, 0x04, 0x16, 0x07, 0x09, 0x0a, 0x0b, 0x0d, 0x0e, 0x0f, 0x33, 0x34, 0x32, 0x4b, 0x4e], ...[0xe1, 0x64, 0x1d, 0x1b, 0x06, 0x19, 0x05, 0x11, 0x10, 0x36, 0x37, 0x38, 0xe5, 0x52]].map(kp)
  .concat([kp(0xe0), v("OS Key", 0x700e3), v("OS Key", 0x700e2), kp(0x2c), kp(0xe6), v("Momentary Layer", 1), kp(0x50), kp(0x51), kp(0x4f)]);
const FN = (eigen) => { const e = Array.from({ length: 82 }, () => tr); [v("Studio Unlock"), v("BLE Profile + Output", 0), v("BLE Profile + Output", 1), v("BLE Profile + Output", 2), v("2.4 GHz Dongle / Pair"), med(0xb6), med(0xb5), med(0xe2), med(0xea), med(0xe9), med(0xcd), med(0x70), med(0x6f), v("Bluetooth", 0), v("Output Selection", 0)].forEach((b, i) => (e[i] = b)); e[28] = v("RGB & Battery", 0); e[43] = v("RGB & Battery", 1); e[56] = v("RGB & Battery", 2); e[65] = v("RGB & Battery", 8); e[72] = v("RGB & Battery", 4); e[79] = v("RGB & Battery", 7); e[80] = v("RGB & Battery", 5); e[81] = v("RGB & Battery", 6); if (eigen) for (let n = 0; n < 4; n++) e[16 + n] = v("RGB & Battery", BILDTASTE + n); return e; };
const NIX = [65535, 0, 0], VERLAESST = /^rgb\.(effect|hue|sat|speed)$/;
const kopie = (x) => JSON.parse(JSON.stringify(x));

class Anschluss {
  constructor(tastatur, art, usb) { Object.assign(this, { tastatur, art, usb, offen: false, belegt: false, aus: null }); }
  getInfo() { return { ...this.usb }; }
  async setSignals() {}
  async open() {
    if (this.weg || this.belegt) throw new DOMException("Failed to open serial port.", "NetworkError");
    if (this.offen) throw new DOMException("The port is already open.", "InvalidStateError");
    this.offen = true; this.puffer = [];
    this.readable = new ReadableStream({ start: (c) => (this.aus = c), cancel: () => { this.aus = null; } });
    this.writable = new WritableStream({ write: (b) => { if (this.weg) throw new DOMException("The device has been lost.", "NetworkError"); this.tastatur._rein(this, [...b]); } });
  }
  async close() { if (this.readable?.locked || this.writable?.locked) throw new TypeError("Cannot cancel a locked stream"); this.offen = false; this.aus = null; }
  sende(bytes) { if (this.offen && this.aus && !this.weg) try { this.aus.enqueue(Uint8Array.from(bytes)); } catch {} }
}

class Tastatur extends EventTarget {
  constructor(o = {}) {
    super();
    this.o = { name: "Womier SK75", layout: "Womier SK75 ISO DE", gesperrt: true, gruppe67: true, freigegeben: false, verzug: 0, meldungen: true, firmware: "v0.5.1", speichernNach: 5000, nochmalNach: 10000, protokoll72: 1, ...o };
    this.eigen = this.o.firmware === "hirte-2"; this.fx = this.eigen ? FX2 : FX; this.verhalten = this.eigen ? VERHALTEN2 : VERHALTEN;
    const usb = this.o.usb ?? { usbVendorId: 0x1d50, usbProductId: 0x615e };
    this.konsole = new Anschluss(this, "konsole", usb); this.studio = new Anschluss(this, "studio", usb);
    this.ports = this.o.ports ?? [this.studio, this.konsole]; this.frei = new Set(this.o.freigegeben ? this.ports : []); this.waehle = null;
    this.gesperrt = this.o.gesperrt; this.ebenen = [{ id: 0, name: "Base", t: BASIS() }, { id: 1, name: "Fn", t: FN(this.eigen) }]; this.fest = kopie(this.ebenen); this.ungesichert = false;
    this.werte = new Map(EINST(this.eigen, this.fx).map(([k, typ, a, b, f, w]) => [k, { typ, a, b, f, w }])); this.rev = 1; this.host = null; this.farben = Array.from({ length: 83 }, () => [0, 0, 0]);
    this.smp = []; this.rpc = []; this.verboten = []; this.stoerung = {}; this.gesetzt = 0; this.ID = ID;
    // Lichtbilder: Arbeitsspeicher, was noch nicht im Speicher steht (Bit 0–3 Bilder, Bit 4 Wahl) und der Speicher selbst
    this.bilder = [null, null, null, null]; this.wahl = 0; this.ungespeichert = 0; this.fehler = 0; this.fehlversuche = 0; this.flash = { bilder: [null, null, null, null], wahl: 0, geschrieben: 0 };
    const t = this;
    this.serial = new (class extends EventTarget {
      async getPorts() { return t.ports.filter((p) => t.frei.has(p) && !p.weg); }
      async requestPort() {
        t.gefragt = (t.gefragt ?? 0) + 1;
        const p = t.waehle ? t.waehle(t.gefragt) : t.ports.find((x) => !t.frei.has(x) && !x.weg);
        if (!p) throw new DOMException("No port selected by the user.", "NotFoundError");
        t.frei.add(p); return p;
      }
    })();
  }
  entsperre() { this.gesperrt = false; this._melde(pm(2, pm(2, pv(1, 1)))); }
  sperre() { this.gesperrt = true; this._melde(pm(2, pm(2, pv(1, 0)))); }
  ziehAb() { for (const p of [this.konsole, this.studio]) { p.weg = true; if (p.offen) { try { p.aus?.error(new DOMException("The device has been lost.", "NetworkError")); } catch {} p.offen = false; } this.serial.dispatchEvent(Object.assign(new Event("disconnect"), { port: p })); } this.gesperrt = true; this.host = null; }
  // Wieder anstecken ohne Neustart (Akku hält sie wach): Nicht gespeicherte Tasten gelten noch
  steckAn({ neustart = false } = {}) { if (neustart) { this._ladeBilder(); this.host = null; this.ebenen = kopie(this.fest); this.ungesichert = false; } this.rev++; for (const p of [this.konsole, this.studio]) { p.weg = false; } this.serial.dispatchEvent(new Event("connect")); }
  fnTaste(k, w) { this.werte.get(k).w = w; this.rev++; this.host = null; }
  // ---------- Lichtbilder: bild.c und bild_speicher.c ----------
  _setzeWahl(n) { if (this.wahl !== n) { this.wahl = n; this.ungespeichert |= 16; } }
  _freigeben() { if (!this.ungespeichert) return; this.fehlversuche = 0; this._plane(this.o.speichernNach); }
  _plane(ms) { clearTimeout(this.speicheruhr); this.speicheruhr = setTimeout(() => this._speichere(), ms); this.speicheruhr.unref?.(); }
  _speichere() {
    let letzter = 0;
    for (let bit = 0; bit < 5; bit++) if (this.ungespeichert & 1 << bit) { if (this.stoerung.flash) letzter = this.stoerung.flash; else { bit < 4 ? (this.flash.bilder[bit] = kopie(this.bilder[bit])) : (this.flash.wahl = this.wahl); this.flash.geschrieben++; this.ungespeichert &= ~(1 << bit); } }
    this.fehler = letzter; if (!letzter) this.fehlversuche = 0; else if (++this.fehlversuche <= 3) this._plane(this.o.nochmalNach);
  }
  _ladeBilder() { // nach einem Neustart zählt nur der Speicher
    clearTimeout(this.speicheruhr); this.bilder = kopie(this.flash.bilder); this.ungespeichert = 0; this.fehler = 0; this.wahl = this.flash.wahl && this.bilder[this.flash.wahl - 1] ? this.flash.wahl : 0;
    if (this.flash.wahl && !this.wahl) { this.ungespeichert = 16; this._freigeben(); }
  }
  _waehle(n) { if (!(n >= 0 && n <= 4)) return 3; if (n && !this.bilder[n - 1]) return 5; this._setzeWahl(n); return 0; }
  bildAus() { const war = this.wahl !== 0; if (war) this._waehle(0); this._freigeben(); return war; }
  // Fn + 1 bis 4 und Fn + Enter an der Tastatur (engine.c: rrgb_picture_key, rrgb_next_effect)
  fnBild(n) { if (this.host) { this.host = null; return; } const rc = this._waehle(this.werte.get("rgb.on").w && this.wahl === n ? 0 : n); this._freigeben(); if (rc) return; this.werte.get("rgb.on").w = true; this.rev++; }
  fnEnter() { if (this.host) { this.host = null; return; } if (this.eigen && this.bildAus()) { this.rev++; return; } const e = this.werte.get("rgb.effect"), l = this.werte.get("rgb.cycle").w, r = l.length ? l : this.fx; e.w = r[(r.indexOf(e.w) + 1) % r.length]; this.rev++; }
  _bilder(id, op, a) {
    const ganz = (x) => Number.isInteger(x) && x >= 0, by = (x, n) => Array.isArray(x) && x.length === n, frei = (rc) => { this._freigeben(); return { rc }; };
    if (id === 0 && op === 0) return { rc: 0, v: this.o.protokoll72, slots: 4, keys: 82, used: this.bilder.reduce((m, b, i) => m | (b ? 1 << i : 0), 0), sel: this.wahl, wait: this.ungespeichert !== 0, err: this.fehler };
    if (![1, 2, 3, 4].includes(id) || op !== (id === 1 ? 0 : 2)) return { rc: 8 };
    if (a[DOPPELT] || !ganz(a.s)) return { rc: 3 };
    if (id === 4) return frei(this._waehle(a.s));
    if (a.s < 1 || a.s > 4) return { rc: 3 };
    const b = this.bilder[a.s - 1];
    if (id === 1) return b ? { rc: 0, s: a.s, rest: Uint8Array.from(b.rest), set: Uint8Array.from(b.set), px: Uint8Array.from(b.px) } : { rc: 5 };
    if (id === 3) { if (!b) return frei(5); if (this.wahl === a.s) this._setzeWahl(0); this.bilder[a.s - 1] = null; this.ungespeichert |= 1 << (a.s - 1); return frei(0); }
    if (!by(a.rest, 3) || !by(a.set, 11) || !by(a.px, 246) || a.set[10] >> 2) return { rc: 3 };
    const neu = { rest: a.rest, set: a.set, px: a.px.map((x, i) => { const t = Math.floor(i / 3); return a.set[t >> 3] >> (t & 7) & 1 ? x : 0; }) };
    if (JSON.stringify(neu) !== JSON.stringify(b)) this.ungespeichert |= 1 << (a.s - 1); this.bilder[a.s - 1] = neu; return frei(0);
  }
  gilt(e, p) { const [id, p1, p2] = this.ebenen[e].t[p]; return [VERHALTEN.find(([n]) => ID[n] === id)?.[0] ?? "", p1, p2]; }
  _melde(b) { this.studio.sende(this._rahmen(b)); }
  _rahmen(b) { return [0xab, ...b.flatMap((x) => (x === 0xab || x === 0xac || x === 0xad ? [0xac, x] : [x])), 0xad]; }
  _spaeter(f) { this.o.verzug ? setTimeout(f, this.o.verzug) : queueMicrotask(f); }

  _rein(port, bytes) {
    port.puffer.push(...bytes);
    if (port.art === "konsole") {
      for (let i; (i = port.puffer.indexOf(10)) >= 0;) {
        const z = port.puffer.splice(0, i + 1).slice(0, -1); if (!(z[0] === 6 && z[1] === 9) && !(z[0] === 4 && z[1] === 20)) continue;
        if (z.length + 1 > 127) { this.verboten.push("Zeile zu lang"); continue; }
        const d = [...atob(String.fromCharCode(...z.slice(2)))].map((c) => c.charCodeAt(0)); port.rahmen = z[0] === 6 ? d : (port.rahmen ?? []).concat(d);
        const n = port.rahmen[0] * 256 + port.rahmen[1]; if (port.rahmen.length - 2 < n) continue;
        const p = port.rahmen.slice(2); port.rahmen = null; if (crc(p) !== 0) continue;
        this._smp(p.slice(0, -2));
      }
    } else {
      for (;;) {
        const a = port.puffer.indexOf(0xab); if (a < 0) { port.puffer = []; return; }
        const p = []; let i = a + 1, fertig = false; for (; i < port.puffer.length; i++) { const x = port.puffer[i]; if (x === 0xac) p.push(port.puffer[++i]); else if (x === 0xad) { fertig = true; break; } else p.push(x); }
        if (!fertig) return; port.puffer.splice(0, i + 1); this._rpc(p);
      }
    }
  }
  _smp(p) {
    const [op, , , , g1, g2, seq, id] = p, gruppe = g1 * 256 + g2, a = cl(p.slice(8)); this.smp.push({ op, gruppe, id, a, zeit: Date.now() });
    if (![65, 67, 72].includes(gruppe) || op & 1 || (gruppe === 72 && op && !this.eigen)) this.verboten.push(`smp ${gruppe}/${id}/${op}`);
    if (this.stoerung.stummSmp) return;
    if (this.stoerung.stumm72 && gruppe === 72) return;
    if (this.stoerung.abziehenBeiBild && gruppe === 72 && id === 2) { this.stoerung.abziehenBeiBild = false; return this.ziehAb(); }
    const r = this._antwort(gruppe, id, op, a), k = cb(r), q = [op + 1, 0, k.length >> 8, k.length & 255, g1, g2, seq, id, ...k], n = q.length + 2, c = crc(q), b = btoa(String.fromCharCode(n >> 8, n & 255, ...q, c >> 8, c & 255));
    if (k.length > 512) this.verboten.push("Antwort größer als der Puffer");
    let t = this.o.meldungen ? "[00:00:01.000] <inf> zmk: Licht läuft\r\n" : ""; for (let i = 0; i < b.length; i += 124) t += (i ? "\x04\x14" : "\x06\x09") + b.slice(i, i + 124) + "\n";
    const roh = [...t].map((x) => x.charCodeAt(0)); this._spaeter(() => { this.konsole.sende(roh.slice(0, 50)); this.konsole.sende(roh.slice(50)); });
  }
  _antwort(gruppe, id, op, a) {
    if (gruppe === 65) {
      if (this.host && Date.now() - this.host > 30000) this.host = null;
      if (id === 0 && op === 2) { if (!a.px?.length || a.px.length % 4 || a.px.length / 4 > 83) return { rc: 3 }; if (!this.host) this.farben = this.farben.map(() => [0, 0, 0]); for (let i = 0; i < a.px.length; i += 4) this.farben[a.px[i]] = a.px.slice(i + 1, i + 4); this.host = Date.now(); return { rc: 0 }; }
      if (id === 1 && op === 2) { this.farben = this.farben.map(() => [a.r, a.g, a.b]); this.host = Date.now(); return { rc: 0 }; }
      if (id === 2 && op === 2) { this.host = null; return { rc: 0 }; }
      if (id === 3 && op === 0) return { rc: 0, n: 83, host: !!this.host, beat: this.rev, sfree: 400 };
      return { rc: 8 };
    }
    if (gruppe === 72 && this.eigen) return this._bilder(id, op, a);
    if (gruppe !== 67 || !this.o.gruppe67) return { rc: 8 };
    const l = [...this.werte], seite = (liste, i, f) => { const s = liste.slice(i, i + 5).map(f); return [s, i + 5 < liste.length ? i + 5 : null]; };
    if (id === 0 && op === 0) return { rc: 0, v: 1, n: l.length, fx: this.fx, rev: this.rev };
    if (id === 1 && op === 0) { const [s, next] = seite(l, a.i ?? 0, ([k, e]) => [k, e.typ, e.a, e.b, e.f]); return { rc: 0, s, ...(next && { next }) }; }
    if (id === 2 && op === 0) { const q = a.k ? a.k.map((k) => [k, this.werte.get(k)]) : l; if (q.some(([, e]) => !e)) return { rc: 5 }; const [s, next] = seite(q, a.i ?? 0, ([k, e]) => [k, e.w]); return { rc: 0, v: Object.fromEntries(s), ...(next && { next }) }; }
    if (id === 3 && op === 2) {
      const e = this.werte.get(a.k), w = a.v; if (!e) return { rc: 5 }; if (e.f & 1) return { rc: 11 };
      const ok = { b: typeof w === "boolean", u: Number.isInteger(w) && w >= e.a && w <= e.b, e: e.a?.includes?.(w), c: Number.isInteger(w) && w <= 0xffffff, l: Array.isArray(w) && w.every((x) => e.a.includes(x)) }[e.typ]; if (!ok) return { rc: 3 };
      if (/^rgb\.(on|effect|hue|sat|val|speed)$/.test(a.k)) this.host = null;
      if (this.eigen && VERLAESST.test(a.k)) this.bildAus(); // auch bei gleichem Wert: rrgb_param_set in engine.c
      if (this.stoerung.wertVerbiegen !== a.k) e.w = w; this.rev++; return { rc: 0, v: e.w };
    }
    if (id === 4 && op === 2) { const neu = new Map(EINST(this.eigen, this.fx).map(([k, , , , , w]) => [k, w])); for (const k of a.k ?? l.filter(([, e]) => !(e.f & 1)).map(([x]) => x)) { this.werte.get(k).w = neu.get(k); if (this.eigen && VERLAESST.test(k)) this.bildAus(); } this.rev++; this.host = null; return { rc: 0 }; }
    return { rc: 8 };
  }
  _rpc(p) {
    const r = pl(p), nr = r[1], bereich = r[3] ? 3 : r[4] ? 4 : r[5] ? 5 : 0, a = pl(r[bereich] ?? []), feld = +Object.keys(a)[0]; this.rpc.push({ bereich, feld, a: a[feld], zeit: Date.now() });
    const erlaubt = { 3: [1, 2], 4: [1, 2], 5: [1, 2, 3, 4, 5, 6, 9] }; if (!erlaubt[bereich]?.includes(feld)) this.verboten.push(`studio ${bereich}/${feld}`);
    const s = this.stoerung; if (s.stummStudio) return;
    const ab = (b) => this._spaeter(() => this.studio.sende(this._rahmen(pm(1, [...pv(1, nr), ...b])))), gesichert = !(bereich === 3 || (bereich === 4 && feld === 1));
    if (this.gesperrt && gesichert) return ab(pm(2, pv(2, 1)));
    const aus = (b) => ab(pm(bereich, b)), karte = () => [...this.ebenen.flatMap((e) => pm(1, [...pv(1, e.id), ...ps(2, e.name), ...e.t.flatMap(([i, x, y]) => pm(3, [...pv(1, zz(i)), ...pv(2, x), ...pv(3, y)]))])), ...pv(2, 4 - this.ebenen.length), ...pv(3, 20)];
    if (bereich === 3) return feld === 1 ? aus(pm(1, [...ps(1, this.o.name), ...pm(2, [0xab, 0xac, 0xad, 1])])) : aus(pv(2, this.gesperrt ? 0 : 1));
    if (bereich === 4) {
      if (feld === 1) return aus(pm(1, pm(1, VERHALTEN.flatMap(([n]) => vint(ID[n])))));
      const id = pl(a[2])[1], [n, param] = this.verhalten.find(([x]) => ID[x] === id), wert = (x) => (x === "taste" ? [[...ps(1, "Key"), ...pm(5, [...pv(1, 0xe7), ...pv(2, 0xff)])]] : x === "ebene" ? [[...ps(1, "Layer"), ...pm(6, [])]] : Object.entries(x ?? {}).map(([k, w]) => [...ps(1, k), ...pv(3, w)]));
      return aus(pm(2, [...pv(1, id), ...ps(2, n), ...(param.length ? pm(3, [...wert(param[0]).flatMap((x) => pm(1, x)), ...(param[1] ? wert(param[1]).flatMap((x) => pm(2, x)) : [])]) : [])]));
    }
    switch (feld) {
      case 1: return aus(pm(1, karte()));
      case 2: {
        const q = pl(a[2]), b = pl(q[3] ?? []), id = (b[1] ?? 0) / 2, e = this.ebenen.find((x) => x.id === (q[1] ?? 0)), pos = (q[2] ?? 0); this.gesetzt++;
        if (s.abziehenNach && this.gesetzt > s.abziehenNach) { s.abziehenNach = 0; return this.ziehAb(); }
        if (s.sperrenNach && this.gesetzt > s.sperrenNach) { s.sperrenNach = 0; this.sperre(); return ab(pm(2, pv(2, 1))); }
        if (!e || pos > 81) return aus(pv(2, 1)); if (!VERHALTEN.some(([n]) => ID[n] === id)) return aus(pv(2, 2)); if (s.lehneAb === pos || (id === ID["RGB & Battery"] && !Object.values(this.verhalten.find(([n]) => n === "RGB & Battery")[1][0]).includes(b[2] ?? 0))) return aus(pv(2, 3));
        e.t[pos] = s.verbiege === pos ? kp(4) : [id, b[2] ?? 0, b[3] ?? 0]; if (!this.ungesichert) { this.ungesichert = true; this._melde(pm(2, pm(5, pv(1, 1)))); }
        return aus(pv(2, 0));
      }
      case 3: return aus(pv(3, this.ungesichert ? 1 : 0));
      case 4: if (s.speicherVoll) return aus(pm(4, pv(2, 3))); this.fest = kopie(this.ebenen); this.ungesichert = false; this.gespeichert = (this.gespeichert ?? 0) + 1; return aus(pm(4, pv(1, 1)));
      case 5: this.ebenen = kopie(this.fest); this.ungesichert = false; return aus(pv(5, 1));
      case 6: return aus(pm(6, pm(2, [...ps(1, this.o.layout), ...Array.from({ length: this.o.tasten ?? 82 }, (_, i) => pm(2, [...pv(1, 200), ...pv(2, 200), ...pv(3, i * 200)])).flat()])));
      case 9: { if (this.ebenen.length > 3) return aus(pm(9, pv(2, 2))); const e = { id: this.ebenen.length, name: "", t: Array.from({ length: 82 }, () => NIX) }; this.ebenen.push(e); this.ungesichert = true; return aus(pm(9, pm(1, [...pv(1, e.id), ...pm(2, pv(1, e.id))]))); }
      default: return ab(pm(2, pv(2, 2)));
    }
  }
}
const original = { getDevices: async () => [{ vendorId: 0x320f, productId: 0x5055 }], requestDevice: async () => [{ vendorId: 0x320f, productId: 0x5055 }] };
globalThis.SK75Nachbau = {
  Tastatur, original, FX, FX2,
  // Im Browser vor der Seite aufrufen
  einbauen(o = {}) {
    const t = o.ohne ? null : new Tastatur(o), serial = t?.serial ?? Object.assign(new EventTarget(), { getPorts: async () => [], requestPort: async () => { throw new DOMException("No port selected by the user.", "NotFoundError"); } });
    Object.defineProperty(navigator, "serial", { value: serial, configurable: true });
    Object.defineProperty(navigator, "hid", { value: o.original ? original : { getDevices: async () => [], requestDevice: async () => [] }, configurable: true });
    globalThis.__sk75 = t; return t;
  },
};
})();
