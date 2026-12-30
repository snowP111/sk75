// Die 12 Effekte der Firmware, nachgerechnet nach zmk/src/rainy_rgb/effects.c, color.c und reactive.c
// (Womier/Rainy-ZMK v0.5.1, Apache-2.0). Die Tastatur meldet ihre Farben nicht, deshalb steht im Bild „berechnet“.
import { LEUCHTEN, LEUCHTE, LEUCHTE_ORT } from "./tastatur.js";

export const EFFEKTNAME = { solid: "Einfarbig", rainbow: "Regenbogen", plasma: "Plasma", twinkle: "Funkeln", comet: "Komet", aurora: "Nordlicht", reactive: "Anschlag", ripple: "Ringe", wave: "Welle", rain: "Regen", heatmap: "Wärme", speedcolour: "Tippfarbe" };
export const effektname = (e) => EFFEKTNAME[e] ?? e;
export const REAGIERT = new Set(["reactive", "ripple", "heatmap", "speedcolour"]);
const BILDER = 50; // Bilder je Sekunde auf der Tastatur

const s8 = (v, s) => v * (s + 1) >> 8;
const sin8 = (t) => { t &= 255; let o = t & 0x40 ? 255 - t : t; o &= 63; const y = o * o * 2 >> 6; return t & 0x80 ? 128 - y : 128 + y; };
const hash8 = (x) => { x = (x ^ 61 ^ x >>> 16) >>> 0; x = Math.imul(x, 9) >>> 0; x = (x ^ x >>> 4) >>> 0; x = Math.imul(x, 0x27d4eb2d) >>> 0; return (x ^ x >>> 15) & 255; };
export function hsv(h, s, v) {
  h &= 255; if (!s) return [v, v, v];
  const g = h / 43 | 0, r = (h - g * 43) * 6 & 255, p = s8(v, 255 - s), q = s8(v, 255 - s8(s, r)), t = s8(v, 255 - s8(s, 255 - r));
  return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][Math.min(g, 5)];
}

export class Effekte {
  constructor() { this.bild = 0; this.phase = 0; this.zuletzt = null; this.anschlag = -99; this.ringe = []; this.waerme = new Uint8Array(LEUCHTEN); this.tropfen = null; this.px = new Uint8Array(LEUCHTEN * 3); }
  druck(taste) {
    const i = LEUCHTE[taste]; if (i == null) return;
    this.anschlag = this.bild; this.ringe.push([...LEUCHTE_ORT[i], this.bild]); if (this.ringe.length > 8) this.ringe.shift();
    this.waerme[i] = Math.min(255, this.waerme[i] + 200);
  }
  // L = { on, effect, hue, sat, val, speed }; t in Sekunden. Ergebnis: Farbe je Leuchte
  rechne(L, t) {
    const n = this.zuletzt == null ? 1 : Math.max(0, Math.min(25, Math.round((t - this.zuletzt) * BILDER)));
    if (n || this.zuletzt == null) this.zuletzt = t;
    for (let j = 0; j < n; j++) {
      this.bild++; this.phase += (1792 + L.speed * 144) / BILDER | 0;
      for (let i = 0; i < LEUCHTEN; i++) this.waerme[i] = Math.max(0, this.waerme[i] - 4);
      if (L.effect === "rain") this.#regne(L.speed);
    }
    this.px.fill(0); if (L.on) this.#male(L);
    return this.px;
  }
  #regne(tempo) {
    this.tropfen ??= Array.from({ length: 6 }, (_, d) => [hash8(d * 7), -(hash8(d * 40) % 120)]);
    this.tropfen.forEach((p, d) => { p[1] += (tempo / 32 | 0) + 1; if (p[1] > 110) { p[1] = -(hash8((d * 40 ^ this.bild) >>> 0) % 120); p[0] = hash8((d * 7 ^ this.bild) >>> 0); } });
  }
  #male({ effect, hue, sat, val, speed }) {
    const N = LEUCHTEN, p = this.phase >>> 8, t = p & 255, px = this.px;
    const setz = (i, [r, g, b]) => { px[i * 3] = r; px[i * 3 + 1] = g; px[i * 3 + 2] = b; }, heller = (i, f) => { for (let k = 0; k < 3; k++) px[i * 3 + k] = Math.max(px[i * 3 + k], f[k]); }, alle = (f) => { for (let i = 0; i < N; i++) setz(i, f); };
    const je = (f) => { for (let i = 0; i < N; i++) setz(i, f(i)); };
    switch (effect) {
      case "rainbow": return je((i) => hsv(hue + (i * 256 / N | 0) + t, sat, val));
      case "plasma": return je((i) => hsv(hue + (sin8(i * 6 + t) >> 1) + (sin8(i * 3 - t * 2) >> 1), sat, val));
      case "twinkle": return je((i) => { const b = sin8(hash8(i) + t); return hsv(hue + hash8(i + 99), sat, b > 128 ? s8((b - 128) * 2 & 255, val) : 0); });
      case "comet": { const k = p % N; return je((i) => { const d = k >= i ? k - i : N - i + k; return hsv(hue, sat, d < 12 ? s8(val, 255 - d * 21) : 0); }); }
      case "aurora": return je((i) => hsv(hue + s8(64, sin8(i * 4 + t)), sat, val));
      case "reactive": { const a = this.bild - this.anschlag; return alle(hsv(hue, sat, Math.min(255, (val / 5 | 0) + (a < 32 ? 255 - a * 8 : 0)))); }
      case "ripple": {
        const v = ((speed / 16 | 0) + 1) * 10;
        for (const [x, y, ab] of this.ringe) {
          const r = (this.bild - ab) * v >> 4; if (r >= 255) continue;
          for (let i = 0; i < N; i++) { const dx = Math.abs(LEUCHTE_ORT[i][0] - x), dy = Math.abs(LEUCHTE_ORT[i][1] - y), d = Math.abs(Math.min(255, Math.max(dx, dy) + (Math.min(dx, dy) >> 1)) - r); if (d < 22) heller(i, hsv(hue + r * 2, sat, s8(s8((22 - d) * 11, 255 - r), val))); }
        }
        return;
      }
      case "wave": return je((i) => { const b = sin8(LEUCHTE_ORT[i][0] + LEUCHTE_ORT[i][1] - t); return hsv(hue + (b >> 1), sat, s8(b, val)); });
      case "rain": return this.tropfen?.forEach(([x, y]) => { for (let i = 0; i < N; i++) { const d = y - LEUCHTE_ORT[i][1]; if (Math.abs(LEUCHTE_ORT[i][0] - x) <= 14 && d >= 0 && d < 34) heller(i, hsv(hue, sat, s8(255 - d * 7, val))); } });
      case "heatmap": return je((i) => { const w = this.waerme[i]; return hsv(s8(w, 40), 255 - s8(w, 90), s8(w, val)); });
      case "speedcolour": { const s = this.waerme.reduce((a, b) => a + b, 0), d = s >= 1530 ? 255 : s / 6 | 0; return alle(hsv(hue, s8(sat, 80 + s8(175, d)), s8(val, 96 + s8(159, d)))); }
      default: return alle(hsv(hue, sat, val));
    }
  }
}
// Leuchten wirken heller als gleiche Zahlen auf dem Bildschirm
export const schirm = (v) => Math.round(255 * (v / 255) ** .62);
