// Die vier Lichtbilder im Licht-Feld: Reihe mit Vorschau, darunter je Platz ansehen, zeigen, ersetzen, löschen.
import { h, ico, kurz, frage, mehrzahl, melde } from "./ui.js";
import { ANZAHL, LEUCHTE, T } from "./tastatur.js";
import { Effekte, REAGIERT, schirm } from "./effekte.js";
import { NUMMERN, gleichesBild } from "./bilder.js";
import { Z, geraet, male, lichtwerte, einzelbild, einzelLeer, mehrzahlTasten, bildLeuchtet, bildAuf, bildtasteWo, legeAb, legeBild, zeigeBild, nochmalSpeichern, sendeEinzel } from "./zustand.js";

// ---------- Kleine Tastatur ----------
const E = 4;
// farbe(Taste) → [r, g, b]
function malMini(g, farbe) {
  g.clearRect(0, 0, 66, 26);
  for (let i = 0; i < ANZAHL; i++) { const [r, gr, b] = farbe(i).map(schirm); g.fillStyle = r + gr + b < 12 ? "#36193d" : `rgb(${r},${gr},${b})`; const k = T[i]; g.fillRect(Math.round(k.x * E) + 1, Math.round(k.y * E) + 1, Math.max(3, Math.round(k.w * E) - 1), Math.round(k.h * E) - 1); }
}
const leinwand = () => h("canvas", { class: "minibild", width: 66, height: 26, "aria-hidden": "true" });
export function minibild(bild) { const c = leinwand(), f = einzelbild(bild); malMini(c.getContext("2d"), (i) => f[i]); return c; }
export const minibildOderLeer = (b) => (b ? minibild(b) : h("span", { class: "minibild" }, "leer"));
// Kleine laufende Vorschau eines Effekts. Effekte, die auf Tasten antworten, bekommen ab und zu eine gedrückt.
export function minieffekt(effekt) {
  const c = leinwand(), e = new Effekte(); let naechste = 0;
  return { c, male(t) { if (REAGIERT.has(effekt) && t >= naechste) { naechste = t + .7; e.druck(Math.floor(Math.random() * ANZAHL)); } const px = e.rechne({ ...lichtwerte(), on: true, effect: effekt, val: 255 }, t); malMini(c.getContext("2d"), (i) => { const j = LEUCHTE[i] * 3; return [px[j], px[j + 1], px[j + 2]]; }); } };
}

// ---------- Reihe mit den vier Plätzen ----------
function speicherstand() {
  const b = geraet.bilder;
  if (b.wait && b.err) return h("div", { class: "bstand a-fehler", role: "alert" }, ico("warn"), h("span", {}, b.err === -28 ? "Speicher der Tastatur ist voll" : `Speichern klappt nicht (Fehler ${b.err})`), h("button", { class: "knopf", "data-f": "bnochmal", onclick: nochmalSpeichern }, "Noch einmal"));
  if (b.wait) return h("div", { class: "bstand a-verbindung", role: "status" }, ico("uhr"), "speichert noch, Kabel stecken lassen");
  return h("div", { class: "bstand" + (b.used ? " a-tasten" : " leise"), role: "status" }, b.used ? [ico("ok"), "Gespeichert"] : "Leuchten auch ohne Hirte");
}
export function bilderblock() {
  if (!geraet.bilder) return null; const an = bildLeuchtet();
  return h("div", { class: "bilder" }, h("div", { class: "bkopf" }, geraet.bilder.wait ? null : h("h3", {}, "Lichtbilder"), speicherstand()),
    h("div", { class: "plaetze", role: "group", "aria-label": "Lichtbilder" }, NUMMERN.map((n) => { const b = bildAuf(n), t = bildtasteWo(n).kurz; return h("button", { class: "platz" + (b ? "" : " frei"), "data-f": "b" + n, "aria-pressed": String(Z.platz === n), title: b ? `${t} ansehen` : `${t}: leer`, "aria-label": `Lichtbild ${n}, ${t}, ${!b ? "leer" : an === n ? "leuchtet" : "belegt"}`, onclick: () => { Z.platz = Z.platz === n ? null : n; male(); } },
      minibildOderLeer(b), h("span", { class: "ptaste" }, an === n ? ico("licht") : null, t)); })));
}

// ---------- Ein Platz im Einzelnen ----------
export function platzansicht() {
  const n = Z.platz, b = bildAuf(n), an = bildLeuchtet() === n, taste = bildtasteWo(n), eigene = b ? Object.keys(b.farben).length : 0, gemalt = Z.lichtart === "einzel" && !einzelLeer(), l = Z.vorlagen.filter((v) => v.einzeln);
  const lege = (bild, was) => { const tu = () => { legeAb(n, structuredClone(bild)); };
    if (b && gleichesBild(b, bild)) return melde("Genau das liegt hier schon"); if (!b) return tu();
    frage(`Bild ${n} ersetzen?`, `Auf ${taste.kurz} kommt ${was}. Das bisherige Bild ist danach weg.`, [["Ersetzen", tu]], { inhalt: h("div", { class: "tauschbild" }, minibild(b), ico("rechts"), minibild(bild)) }); };
  return h("div", { class: "rollt", "data-k": "platz" + n },
    h("div", { class: "pkopf" }, h("h2", {}, taste.kurz.startsWith("Fn") ? `Bild ${n} · ${taste.kurz}` : `Bild ${n}`), h("button", { class: "knopf nackt rund", "data-f": "bzu", "aria-label": "Schließen", title: "Schließen", onclick: () => { Z.platz = null; male(); } }, ico("zu"))),
    h("p", { class: "hinweis" }, b ? `${mehrzahlTasten(eigene)} mit eigener Farbe, ${b.rest ? "die übrigen in der Grundfarbe" : "die übrigen dunkel"}. ${an ? "Leuchtet gerade." : "Nur angesehen, auf der Tastatur ändert sich nichts."}` : "Dieser Platz ist leer. Ein Bild leuchtet auch, wenn Hirte zu ist."),
    taste.text ? h("p", { class: "hinweis" }, ico("tasten"), h("span", {}, taste.text)) : null,
    b ? h("div", { class: "ptun" }, h("button", { class: "knopf", "data-f": "bzeig", onclick: () => zeigeBild(an ? 0 : n) }, ico("licht"), an ? "Zurück zum Effekt" : "Auf der Tastatur zeigen"),
      h("button", { class: "knopf", "data-f": "bfarbe", onclick: () => { Z.einzel = structuredClone(b); Z.lichtart = "einzel"; Z.platz = null; sendeEinzel(); male(); } }, ico("stift"), "Weiter einfärben")) : null,
    h("h3", {}, b ? "Ersetzen durch" : "Ablegen"),
    h("button", { class: "knopf quelle", "data-f": "bgemalt", disabled: !gemalt, onclick: () => lege(Z.einzel, "das, was gerade eingefärbt ist") }, gemalt ? minibild(Z.einzel) : ico("tasten"), "Gerade eingefärbt"),
    gemalt ? null : h("p", { class: "hinweis" }, "Dafür zuerst oben „Einzelne Tasten“ wählen und einfärben."),
    l.length ? [h("h3", {}, "Aus einer Vorlage"), h("ul", { class: "liste" }, l.map((v) => h("li", {}, h("button", { class: "name", title: v.name, "data-f": "bv" + v.id, onclick: () => lege(v.einzeln, `die Vorlage „${kurz(v.name, 40)}“`) }, minibild(v.einzeln), h("span", { class: "t" }, v.name)))))] : h("p", { class: "hinweis" }, "Vorlagen mit einzelnen Tasten erscheinen hier. Effekte passen nicht in ein Bild."),
    b ? h("button", { class: "knopf gefahr", "data-f": "bweg", onclick: () => frage(`Bild ${n} löschen?`, `Es verschwindet von der Tastatur, ${taste.kurz} tut dann nichts mehr.${an ? " Danach leuchtet wieder der Effekt." : ""}`, [["Löschen", () => { legeBild(n, null); }]], { inhalt: h("div", { class: "tauschbild" }, minibild(b)) }) }, ico("weg"), "Löschen …") : null);
}
