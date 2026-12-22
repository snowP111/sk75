// Nachgebaute SK75 für die Tests – verhält sich wie die Original-Firmware.
// Klassisches Skript: Node importiert es, die Oberflächentests laden es in den Browser
// und bekommen dort statt navigator.hid dieses Gerät (dann läuft auch HidTransport mit).
(() => {
// Original-Belegung (Reihenfolge wie im Layout)
const DEMO_ORDER = [
  0x29, 0x3a, 0x3b, 0x3c, 0x3d, 0x3e, 0x3f, 0x40, 0x41, 0x42, 0x43, 0x44, 0x45, 0x4c, 0x4a,
  0x35, 0x1e, 0x1f, 0x20, 0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27, 0x2d, 0x2e, 0x2a, 0x4d,
  0x2b, 0x14, 0x1a, 0x08, 0x15, 0x17, 0x1c, 0x18, 0x0c, 0x12, 0x13, 0x2f, 0x30, 0x31, 0x4b,
  0x39, 0x04, 0x16, 0x07, 0x09, 0x0a, 0x0b, 0x0d, 0x0e, 0x0f, 0x33, 0x34, 0x28, 0x4e,
  0xe1, 0x1d, 0x1b, 0x06, 0x19, 0x05, 0x11, 0x10, 0x36, 0x37, 0x38, 0xe5, 0x52,
  0xe0, 0xe3, 0xe2, 0x2c, 0x5222, 0xe4, 0x50, 0x51, 0x4f,
];

  class MockTransport {
    constructor(def, defaults) {
      this.rows = def.matrix.rows;
      this.cols = def.matrix.cols;
      this.layers = 4;
      this.keys = new Uint8Array(this.layers * this.rows * this.cols * 2);
      defaults.forEach(([l, r, c, code]) => {
        const i = ((l * this.rows + r) * this.cols + c) * 2;
        this.keys[i] = code >> 8;
        this.keys[i + 1] = code & 0xff;
      });
      this.light = { 1: [6, 0], 2: [1, 0], 3: [2, 0], 4: [0, 255] };
      this.macros = new Uint8Array(512);
      new TextEncoder().encodeInto("Hallo SK75\0", this.macros);
    }
    async send(id, a) {
      await new Promise((r) => setTimeout(r, 4));
      const out = new Uint8Array(32);
      out[0] = id;
      const off = (a[0] << 8) | a[1];
      switch (id) {
        case 0x01: out[2] = 12; break; // Protokollversion
        case 0x11: out[1] = this.layers; break;
        case 0x12: out.set(this.keys.slice(off, off + a[2]), 4); break;
        case 0x05: { // Taste setzen
          const i = ((a[0] * this.rows + a[1]) * this.cols + a[2]) * 2;
          this.keys[i] = a[3]; this.keys[i + 1] = a[4]; break;
        }
        case 0x08: out[1] = a[0]; out[2] = a[1]; out.set(this.light[a[1]] || [0, 0], 3); break;
        case 0x07: this.light[a[1]] = a.slice(2, 4); break;
        case 0x09: break;
        case 0x0c: out[1] = 16; break;
        case 0x0d: out[1] = this.macros.length >> 8; out[2] = this.macros.length & 0xff; break;
        case 0x0e: out.set(this.macros.slice(off, off + a[2]), 4); break;
        case 0x0f: this.macros.set(a.slice(3, 3 + a[2]), off); break;
        default: out[0] = 0xff;
      }
      return out;
    }
  }

  // Original-Belegung auf Ebene 1, in der Reihenfolge des Layouts
  function belegung(def) {
    const tasten = [];
    for (const row of def.layouts.keymap) {
      let x = 0, w = 1;
      for (const item of row) {
        if (typeof item === "object") { x += item.x || 0; w = item.w || w; continue; }
        const [r, c] = item.split(",").map(Number);
        if (x < 16) tasten.push([r, c]);
        x += w; w = 1;
      }
    }
    return tasten.map(([r, c], i) => [0, r, c, DEMO_ORDER[i] ?? 0]);
  }

  // navigator.hid ersetzen. Alles, was die Seite mit dem Gerät tut, steht in window.__hid.
  // geraete: Liste aus { productId, seiten: [[usagePage, usage], …] } – eine je Schnittstelle
  function einbauen(def, geraete) {
    const protokoll = (globalThis.__hid = { geoeffnet: 0, gesendet: [], filter: [] });
    const firmware = new MockTransport(def, belegung(def));
    const liste = geraete.map(({ productId, seiten }) => Object.assign(new EventTarget(), {
      vendorId: 0x320f, productId, productName: "SK75", opened: false,
      collections: seiten.map(([usagePage, usage]) => ({ usagePage, usage })),
      async open() { this.opened = true; protokoll.geoeffnet++; },
      async sendReport(reportId, data) {
        protokoll.gesendet.push([reportId, ...data]);
        const antwort = await firmware.send(data[0], Array.from(data.slice(1)));
        const e = new Event("inputreport");
        e.data = new DataView(antwort.buffer);
        this.dispatchEvent(e);
      },
      async sendFeatureReport(reportId, data) { protokoll.gesendet.push([reportId, ...data]); },
    }));
    const passt = (d, f) => (f.vendorId === undefined || f.vendorId === d.vendorId) && (f.productId === undefined || f.productId === d.productId);
    const hid = Object.assign(new EventTarget(), {
      async requestDevice({ filters }) {
        protokoll.filter = filters;
        return liste.filter((d) => !filters.length || filters.some((f) => passt(d, f)));
      },
      async getDevices() { return liste; },
    });
    Object.defineProperty(navigator, "hid", { configurable: true, value: hid });
  }

  globalThis.SK75Test = { MockTransport, einbauen };
})();
