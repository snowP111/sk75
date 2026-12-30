// Aussperren verhindern: Ohne „Studio Unlock“ (Fn + Esc) lässt sich keine Taste mehr ändern, auch nicht zurück.
// Hier wird nur gerechnet: Gibt es mit einer Belegung noch einen Weg dorthin? karten = [{ id, tasten }], unterste zuerst.
import { T } from "./tastatur.js";

const FREI = "Studio Unlock", HALTEN = new Set(["Momentary Layer", "Layer-Tap"]);
// So viele gleichwertige Tasten je Wechsel genügen: Ein Weg braucht danach nie mehr als acht andere Tasten, eine der neun ist also frei.
// Ohne Grenze rechnet eine Datei voller Ebenentasten viele Sekunden.
const GLEICHE = 9;
const durchlaessig = (b) => !b || !b.v || b.v === "Transparent";
export const ort = ({ e, p }) => `${T[p].l} · Ebene ${e + 1}`;

// Kürzester Weg vom Zustand nach dem Einschalten → [{ e, p, b }] oder null. e ist die Ebene, aus der die Taste wirklich kommt.
// Zustand: fest = eingeschaltete Ebenen, halt = [[Taste, Ebene]], einmal = Sticky für die nächste Taste, letzte = Taste des letzten Wechsels.
export function findeWeg(karten) {
  if (!karten?.length) return null;
  const da = new Set(karten.map((k) => k.id)), basis = karten[0].id, gesehen = new Set(), offen = [];
  const dazu = (fest, halt, einmal, letzte, weg) => {
    fest = [...fest].sort((a, b) => a - b); halt = [...halt].sort((a, b) => a[0] - b[0]);
    const k = JSON.stringify([fest, halt, einmal, letzte]); if (!gesehen.has(k)) { gesehen.add(k); offen.push({ fest, halt, einmal, letzte, weg }); }
  };
  dazu([], [], null, null, []);
  for (let i = 0; i < offen.length; i++) {
    const { fest, halt, einmal, letzte, weg } = offen[i], gehalten = new Set(halt.map(([p]) => p)), an = new Set([basis, ...fest, ...halt.map(([, l]) => l), ...(einmal === null ? [] : [einmal])]);
    const wechsel = [];
    for (let p = 0; p < T.length; p++) {
      if (gehalten.has(p)) continue; // liegt schon unter einem Finger
      let e = karten.length - 1; while (e >= 0 && (!an.has(karten[e].id) || durchlaessig(karten[e].tasten[p]))) e--;
      if (e < 0) continue;
      const b = karten[e].tasten[p], ziel = b.p1, schritt = [...weg, { e, p, b }];
      if (b.v === FREI) { if (p !== letzte) return schritt; continue; }
      if (!da.has(ziel)) continue;
      const schonAn = ziel === basis || an.has(ziel);
      if (HALTEN.has(b.v)) { if (!schonAn || ziel === einmal) wechsel.push([fest, [...halt, [p, ziel]], null, p, schritt]); }
      else if (b.v === "Sticky Layer") { if (!schonAn) wechsel.push([fest, halt, ziel, p, schritt]); }
      else if (b.v === "Toggle Layer") { if (fest.includes(ziel)) wechsel.push([fest.filter((x) => x !== ziel), halt, null, p, schritt]); else if (!schonAn) wechsel.push([[...fest, ziel], halt, null, p, schritt]); }
      else if (b.v === "To Layer") { if (ziel === basis) wechsel.push([[], [], null, p, schritt]); else if (!halt.some(([, l]) => l === ziel)) wechsel.push([[ziel], [], null, p, schritt]); }
    }
    const zahl = new Map();
    for (const w of wechsel) { const b = w[4].at(-1).b, k = `${HALTEN.has(b.v) ? "halten" : b.v}:${b.p1}`, n = (zahl.get(k) ?? 0) + 1; zahl.set(k, n); if (n <= GLEICHE) dazu(...w); }
    for (const h of halt) dazu(fest, halt.filter((x) => x !== h), einmal, letzte, weg); // eine gehaltene Taste loslassen
  }
  return null;
}

// Belegung nach dem Schreiben. liste: [{ e, p, b }], nummern: Ebenen-Nummern samt der noch nicht angelegten
export function danach(karten, liste, nummern) {
  const neu = karten.map(({ id, tasten }) => ({ id, tasten: [...tasten] }));
  for (const { e, p, b } of liste) { while (neu.length <= e && nummern[neu.length] !== undefined) neu.push({ id: nummern[neu.length], tasten: [] }); if (neu[e]) neu[e].tasten[p] = b; }
  return neu;
}

// null, wenn ein Weg bleibt, sonst ein Text, welche Taste fehlt. alt: die Belegung, die bis jetzt gilt.
export function aussperrung(neu, alt, zeig) {
  if (findeWeg(neu)) return null;
  const frei = neu.flatMap(({ tasten }, e) => tasten.flatMap((b, p) => (b?.v === FREI ? [{ e, p }] : []))), bisher = findeWeg(alt) ?? [];
  const weg = bisher.filter(({ e, p, b }) => { const n = neu[e]?.tasten[p]; return !n || n.v !== b.v || n.p1 !== b.p1; }), fehlt = weg.length ? weg : bisher;
  const grund = frei.length ? `„Bearbeiten freigeben“ liegt auf ${frei.slice(0, 3).map(ort).join(", ")}, aber keine andere Taste führt dorthin.` : "„Bearbeiten freigeben“ läge auf keiner Taste mehr.";
  return `${grund}${fehlt.length ? ` Es fehlt: ${fehlt.map((x) => `${ort(x)} (${zeig(x.b).t})`).join(" und ")}.` : ""}`;
}
