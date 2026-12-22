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
