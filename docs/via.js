// VIA-Protokoll über WebHID – spricht mit der Original-Firmware der SK75.
// Jede Nachricht ist 32 Byte lang; Byte 0 ist der Befehl, die Antwort beginnt mit demselben Byte.

export const CMD = {
  PROTOCOL: 0x01,
  GET_KEY: 0x04,
  SET_KEY: 0x05,
  CUSTOM_SET: 0x07,
  CUSTOM_GET: 0x08,
  CUSTOM_SAVE: 0x09,
  MACRO_COUNT: 0x0c,
  MACRO_SIZE: 0x0d,
  MACRO_GET: 0x0e,
  MACRO_SET: 0x0f,
  LAYER_COUNT: 0x11,
  KEYMAP_GET: 0x12,
  UNHANDLED: 0xff,
};

const CHUNK = 28; // Nutzdaten pro Nachricht

export class Via {
  constructor(transport) {
    this.t = transport;
    this.queue = Promise.resolve();
  }

  // Befehle laufen nacheinander, nie parallel
  cmd(id, ...args) {
    const p = this.queue.then(() => this.t.send(id, args));
    this.queue = p.catch(() => {});
    return p;
  }

  async protocol() {
    const d = await this.cmd(CMD.PROTOCOL);
    return (d[1] << 8) | d[2];
  }
  async layerCount() {
    return (await this.cmd(CMD.LAYER_COUNT))[1];
  }
  async readKeymap(layers, rows, cols) {
    const total = layers * rows * cols * 2;
    const bytes = new Uint8Array(total);
    for (let off = 0; off < total; off += CHUNK) {
      const n = Math.min(CHUNK, total - off);
      const d = await this.cmd(CMD.KEYMAP_GET, off >> 8, off & 0xff, n);
      bytes.set(d.slice(4, 4 + n), off);
    }
    const map = [];
    for (let l = 0; l < layers; l++) {
      map[l] = [];
      for (let r = 0; r < rows; r++) {
        map[l][r] = [];
        for (let c = 0; c < cols; c++) {
          const i = ((l * rows + r) * cols + c) * 2;
          map[l][r][c] = (bytes[i] << 8) | bytes[i + 1];
        }
      }
    }
    return map;
  }
  setKey(layer, row, col, code) {
    return this.cmd(CMD.SET_KEY, layer, row, col, code >> 8, code & 0xff);
  }

  // Licht (VIA 3: Kanal 3 = qmk_rgb_matrix)
  async getValue(channel, id) {
    const d = await this.cmd(CMD.CUSTOM_GET, channel, id);
    return [d[3], d[4]];
  }
  setValue(channel, id, ...data) {
    return this.cmd(CMD.CUSTOM_SET, channel, id, ...data);
  }
  save(channel) {
    return this.cmd(CMD.CUSTOM_SAVE, channel);
  }

  // Makros
  async macroCount() {
    return (await this.cmd(CMD.MACRO_COUNT))[1];
  }
  async macroSize() {
    const d = await this.cmd(CMD.MACRO_SIZE);
    return (d[1] << 8) | d[2];
  }
  async readMacros(size) {
    const bytes = new Uint8Array(size);
    for (let off = 0; off < size; off += CHUNK) {
      const n = Math.min(CHUNK, size - off);
      const d = await this.cmd(CMD.MACRO_GET, off >> 8, off & 0xff, n);
      bytes.set(d.slice(4, 4 + n), off);
    }
    return bytes;
  }
  async writeMacros(bytes) {
    for (let off = 0; off < bytes.length; off += CHUNK) {
      const n = Math.min(CHUNK, bytes.length - off);
      await this.cmd(CMD.MACRO_SET, off >> 8, off & 0xff, n, ...bytes.slice(off, off + n));
    }
  }
}

// Echte Tastatur über WebHID
export class HidTransport {
  constructor(device) {
    this.dev = device;
    this.waiting = null;
    device.addEventListener("inputreport", (e) => {
      const d = new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength);
      if (this.waiting && (d[0] === this.waiting.id || d[0] === CMD.UNHANDLED)) {
        const w = this.waiting;
        this.waiting = null;
        w.done(d);
      }
    });
  }
  send(id, args) {
    return new Promise((resolve, reject) => {
      const buf = new Uint8Array(32);
      buf[0] = id;
      args.forEach((v, i) => (buf[i + 1] = v));
      const timer = setTimeout(() => {
        this.waiting = null;
        reject(new Error("Tastatur antwortet nicht"));
      }, 1500);
      this.waiting = {
        id,
        done: (d) => {
          clearTimeout(timer);
          if (d[0] === CMD.UNHANDLED) reject(new Error("Befehl wird von der Firmware nicht unterstützt"));
          else resolve(d);
        },
      };
      this.dev.sendReport(0, buf).catch((err) => {
        clearTimeout(timer);
        this.waiting = null;
        reject(err);
      });
    });
  }
}

// Sucht die Konfigurations-Schnittstelle (VIA nutzt Usage Page 0xFF60)
export async function connectHid(vendorId, productId) {
  const found = await navigator.hid.requestDevice({ filters: [{ vendorId, productId }] });
  const all = found.length ? found : (await navigator.hid.getDevices()).filter((d) => d.vendorId === vendorId && d.productId === productId);
  const score = (d) =>
    d.collections.some((c) => c.usagePage === 0xff60 && c.usage === 0x61) ? 2 :
    d.collections.some((c) => c.usagePage >= 0xff00) ? 1 : 0;
  const dev = all.sort((a, b) => score(b) - score(a))[0];
  if (!dev || score(dev) === 0) throw new Error("Konfigurations-Schnittstelle nicht gefunden");
  if (!dev.opened) await dev.open();
  return dev;
}

// Nachgebaute Tastatur für die Demo – verhält sich wie die Firmware
export class MockTransport {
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
      case CMD.PROTOCOL: out[2] = 12; break;
      case CMD.LAYER_COUNT: out[1] = this.layers; break;
      case CMD.KEYMAP_GET: out.set(this.keys.slice(off, off + a[2]), 4); break;
      case CMD.SET_KEY: {
        const i = ((a[0] * this.rows + a[1]) * this.cols + a[2]) * 2;
        this.keys[i] = a[3]; this.keys[i + 1] = a[4]; break;
      }
      case CMD.CUSTOM_GET: out[1] = a[0]; out[2] = a[1]; out.set(this.light[a[1]] || [0, 0], 3); break;
      case CMD.CUSTOM_SET: this.light[a[1]] = a.slice(2, 4); break;
      case CMD.CUSTOM_SAVE: break;
      case CMD.MACRO_COUNT: out[1] = 16; break;
      case CMD.MACRO_SIZE: out[1] = this.macros.length >> 8; out[2] = this.macros.length & 0xff; break;
      case CMD.MACRO_GET: out.set(this.macros.slice(off, off + a[2]), 4); break;
      case CMD.MACRO_SET: this.macros.set(a.slice(3, 3 + a[2]), off); break;
      default: out[0] = CMD.UNHANDLED;
    }
    return out;
  }
}
