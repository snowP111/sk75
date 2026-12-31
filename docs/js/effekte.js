// Die 12 Effekte der Firmware, nachgerechnet nach zmk/src/rainy_rgb/effects.c, color.c und reactive.c
// (Womier/Rainy-ZMK v0.5.1, Apache-2.0), dazu die vier von hirte-2 nach firmware/modul/src/effekte.c. Die Tastatur meldet ihre Farben nicht, deshalb steht im Bild „berechnet“.
import { LEUCHTEN, LEUCHTE, LEUCHTE_ORT } from "./tastatur.js";

export const EFFEKTNAME = { solid: "Einfarbig", rainbow: "Regenbogen", plasma: "Plasma", twinkle: "Funkeln", comet: "Komet", aurora: "Nordlicht", reactive: "Anschlag", ripple: "Ringe", wave: "Welle", rain: "Regen", heatmap: "Wärme", speedcolour: "Tippfarbe", matrix: "Matrix", fire: "Feuer", snake: "Schlange", quicksand: "Treibsand" };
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

// ---------- Matrix, Feuer, Schlange, Treibsand: Zeile für Zeile wie im Firmware-Modul, auch der Zufall ----------
const LETZTE = LEUCHTEN - 1, TROPFEN = 9, LAENGE = 14, SCHRITT = 5, NACHBAR = 27; // die 83. Leuchte ist nur ein Platzhalter
const klemm = (v) => (v < 0 ? 0 : v > 255 ? 255 : v), ganz = Math.trunc;
const gitter = (x, y) => { let g = (Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1)) >>> 0; g = (g ^ g >>> 15) >>> 0; return Math.imul(g, 0x85ebca6b) >>> 24; };
const weich = (t) => t * t * (768 - 2 * t) >>> 16;
const rauschen = (x, y) => {
  const gx = x >>> 8, gy = y >>> 8, fx = weich(x & 255), fy = weich(y & 255), zeile = (z) => gitter(gx, z) * (256 - fx) + gitter(gx + 1, z) * fx;
  return (zeile(gy) * (256 - fy) + zeile(gy + 1) * fy) >>> 16 & 255;
};
const abstand = (a, b) => { const dx = Math.abs(LEUCHTE_ORT[a][0] - LEUCHTE_ORT[b][0]), dy = Math.abs(LEUCHTE_ORT[a][1] - LEUCHTE_ORT[b][1]); return Math.min(255, Math.max(dx, dy) + (Math.min(dx, dy) >> 1)); };
class MitGedaechtnis { // Matrix und Schlange merken sich etwas von Bild zu Bild
  constructor(effekt, bild, phase) {
    Object.assign(this, { effekt, phase, z: (0x9e3779b9 ^ bild) >>> 0 || 1 });
    if (effekt === "matrix") { this.glut = new Uint8Array(LEUCHTEN); this.kopf = new Uint8Array(LEUCHTEN); this.tropfen = Array.from({ length: TROPFEN }, () => this.#tropfen(true)); }
    else { this.koerper = [this.#leuchte()]; this.rest = 0; this.#ziel(); }
  }
  #zufall() { let z = this.z; z = (z ^ z << 13) >>> 0; z = (z ^ z >>> 17) >>> 0; z = (z ^ z << 5) >>> 0; this.z = z; return z >>> 11 & 255; }
  #leuchte() { return this.#zufall() * LETZTE >> 8; }
  #tropfen(verteilt) { const x = LEUCHTE_ORT[this.#leuchte()][0], y = verteilt ? 91 - ganz(this.#zufall() * 3 / 4) : -(this.#zufall() >> 2); return { x, y, tempo: 2 + this.#zufall() % 3 }; }
  #ziel() { this.ziel = this.#leuchte(); this.geduld = 30; }
  #naechste() {
    const kopf = this.koerper[0]; let gut = -1, gutD = 255, not = kopf, notD = 255;
    for (let i = 0; i < LETZTE; i++) { const d = abstand(kopf, i); if (!d || d > NACHBAR) continue; const z = abstand(i, this.ziel); if (!this.koerper.includes(i) && (gut < 0 || z < gutD)) { gut = i; gutD = z; } if (z <= notD) { not = i; notD = z; } }
    return gut >= 0 ? gut : not;
  }
  weiter(phase, neu) {
    const schritt = neu ? 0 : Math.min(16, phase - this.phase & 0xffffff); this.phase = phase;
    if (this.effekt === "matrix") {
      this.tropfen.forEach((t, d) => { t.y += t.tempo * schritt; if (t.y > 110) this.tropfen[d] = this.#tropfen(false); });
      for (let i = 0; i < LEUCHTEN; i++) { const [x, y] = LEUCHTE_ORT[i]; this.kopf[i] = this.tropfen.some((t) => Math.abs(x - t.x) < 9 && Math.abs(y - t.y) < 9) ? 1 : 0; this.glut[i] = this.kopf[i] ? 255 : Math.max(0, this.glut[i] - schritt * 6); }
      return;
    }
    for (this.rest += schritt; this.rest >= SCHRITT;) { this.rest -= SCHRITT; if (this.geduld-- === 0 || !abstand(this.koerper[0], this.ziel)) this.#ziel(); this.koerper = [this.#naechste(), ...this.koerper].slice(0, LAENGE); }
  }
}
const GEDAECHTNIS = new Set(["matrix", "snake"]);

export class Effekte {
  constructor() { this.eigen = null; this.bild = 0; this.phase = 0; this.zuletzt = null; this.anschlag = -99; this.ringe = []; this.waerme = new Uint8Array(LEUCHTEN); this.tropfen = null; this.px = new Uint8Array(LEUCHTEN * 3); }
  druck(taste) {
    const i = LEUCHTE[taste]; if (i == null) return;
    this.anschlag = this.bild; this.ringe.push([...LEUCHTE_ORT[i], this.bild]); if (this.ringe.length > 8) this.ringe.shift();
    this.waerme[i] = Math.min(255, this.waerme[i] + 200);
  }
  // L = { on, effect, hue, sat, val, speed }; t in Sekunden. Ergebnis: Farbe je Leuchte
  rechne(L, t) {
    const steht = t === this.zuletzt, neu = GEDAECHTNIS.has(L.effect) && this.eigen?.effekt !== L.effect; if (!GEDAECHTNIS.has(L.effect)) this.eigen = null;
    let n = this.zuletzt == null ? 1 : Math.max(0, Math.min(25, Math.round((t - this.zuletzt) * BILDER)));
    if (neu) n = steht ? 150 : Math.max(1, n); // „Weniger Bewegung“ hält die Uhr an: ein Bild, auf dem schon etwas zu sehen ist
    if (n || this.zuletzt == null) this.zuletzt = t;
    for (let j = 0; j < n; j++) {
      this.bild++; this.phase += (1792 + L.speed * 144) / BILDER | 0;
      for (let i = 0; i < LEUCHTEN; i++) this.waerme[i] = Math.max(0, this.waerme[i] - 4);
      if (L.effect === "rain") this.#regne(L.speed);
      if (GEDAECHTNIS.has(L.effect)) { const anfang = this.eigen?.effekt !== L.effect, p = this.phase >>> 8; if (anfang) this.eigen = new MitGedaechtnis(L.effect, this.bild, p); this.eigen.weiter(p, anfang); }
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
      case "matrix": return je((i) => { if (this.eigen.kopf[i]) return [s8(150, val), val, s8(150, val)]; const g = s8(this.eigen.glut[i], this.eigen.glut[i]); return [0, s8(g, val), s8(ganz(g / 6), val)]; });
      case "fire": return je((i) => {
        const [x, y] = LEUCHTE_ORT[i], gross = rauschen(x * 7, y * 5 + p * 9), klein = rauschen(x * 15 + 9000, y * 9 + p * 19);
        const hitze = klemm(ganz((gross * 3 + klein * 2) / 5) + 110 - ganz((91 - Math.min(91, y)) * 11 / 4));
        return [klemm(hitze * 2), klemm(ganz((hitze - 90) * 5 / 4)), klemm((hitze - 215) * 2)].map((v) => s8(v, val));
      });
      case "snake": {
        const { koerper, rest } = this.eigen;
        for (let k = koerper.length - 1; k >= 0; k--) { const h = 255 - ganz((k * SCHRITT + rest) * 255 / (LAENGE * SCHRITT)); setz(koerper[k], hsv(hue, k ? sat : s8(sat, 150), s8(k ? s8(h, h) : 255, val))); }
        return;
      }
      case "quicksand": return je((i) => {
        const [x, y] = LEUCHTE_ORT[i], duene = rauschen(x * 3 + p, y * 4 + 2 ** 30 - p * 6), bahn = rauschen(x * 16, y * 6 + 2 ** 30 - p * 9), h = klemm(ganz((duene * 3 + bahn * 4) / 7) * 2 - 70);
        return hsv(20 + s8(12, h), 235 - s8(75, h), s8(40 + s8(215, h), val));
      });
      default: return alle(hsv(hue, sat, val));
    }
  }
}
// Leuchten wirken heller als gleiche Zahlen auf dem Bildschirm
export const schirm = (v) => Math.round(255 * (v / 255) ** .62);
