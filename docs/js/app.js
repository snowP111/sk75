// Start, Weide, Kapsel, Wechsel der Ansichten, Suche und Tastenkürzel.
import { $, STRG, h, ico, pixel, HIRTE, SCHAF, GATTER, ruhig, kurz, melde, meldung, wennMeldung, zeit, mehrzahl } from "./ui.js";
import { T, TASTATUR, hidVon } from "./tastatur.js";
import { effektname } from "./effekte.js";
import { Z, geraet, wennZeichnen, male, wo, karte, zeig, zuruecknehmen, rueck, speichere, lichtwerte, beiGeschrieben, scanne, offen, wechsle, mehrzahlTasten, bildLeuchtet } from "./zustand.js";
import { SEITEN, S, baue, wennGehe, maleAnschluss, maleTasten, maleLichtseite, maleMakros, maleProfile, starteTest, waehleEffekt, frageOffen } from "./seiten.js";
import { maleLicht, druck, zieht } from "./brett.js";
import { maleLog, protoHoehe } from "./protokollansicht.js";
import { waehleDatei } from "./datei.js";
import { ZMK } from "./geraet.js";

const MALE = [maleAnschluss, maleTasten, maleLichtseite, maleMakros, maleProfile];

// ---------- Weide: links wartet, rechts gilt ----------
function maleWeide() {
  const n = Z.wartet.size, schreibt = geraet.schreibt, v = geraet.verbunden, frei = geraet.lesbar, zu = !(schreibt || Z.abbruch), figur = Z.abbruch ? "haelt" : !v ? "sitzt" : schreibt ? "treibt" : "steht", unfest = offen();
  const schafe = n >= 12 ? [h("button", { class: "schaf herde", "aria-label": `Herde: ${n} Änderungen warten`, onclick: (e) => zeigeHerde(e.currentTarget) }, h("span", { class: "pixel" }, String(n)), h("span", { class: "traube" }, pixel(SCHAF), pixel(SCHAF), pixel(SCHAF)))]
    : [...Z.wartet].reverse().map(([k, b]) => h("button", { class: "schaf", "aria-label": `${wo(k)}: ${zeig(b).t}, wartet`, onclick: (e) => zeigeHerde(e.currentTarget, k), onpointerenter: (e) => e.pointerType === "mouse" && zeigeHerde(e.currentTarget, k, true) }, pixel(SCHAF)));
  const l = n ? [n < 12 && h("span", { class: "pixel" }, String(n)), h("span", {}, "wartet", h("small", {}, !v ? "bis die Tastatur da ist" : !frei ? "bis Fn + Esc gedrückt ist" : n === 1 ? "Tastenänderung" : "Tastenänderungen"))] : [h("span", {}, "nichts wartet", h("small", {}, "Tastenänderungen sammeln sich hier"))];
  const bestaetigt = Z.abbruch?.liste.filter((x) => x.ok).length ?? 0;
  const tasten = schreibt ? ["a-tasten", "tasten", `${Z.bestaetigt} bestätigt`, "wird geschrieben"] : Z.abbruch ? ["a-fehler", "warn", `${bestaetigt} bestätigt, nicht dauerhaft`, "Schreiben abgebrochen"] : unfest ? ["a-verbindung", "warn", "Tasten gelten bis zum Neustart", "noch nicht dauerhaft"] : ["a-tasten", "tasten", !v ? "Tasten unbekannt" : frei ? "Tasten gelten" : "Tasten nicht lesbar", !v ? "keine Verbindung" : frei ? (Z.gesichert ? "gespeichert " + Z.gesichert : "gelesen " + zeit(geraet.gelesen)) : geraet.studio ? "erst nach Fn + Esc" : "Anschluss fehlt"];
  const L = lichtwerte(), bild = bildLeuchtet(), sichert = geraet.bilder?.wait && (geraet.bilder.err ? "ein Bild ist nicht gespeichert" : "speichert noch, Kabel stecken lassen"), licht = !geraet.konsole ? ["Licht unbekannt", v ? "Anschluss fehlt" : "keine Verbindung"] : Z.will.size ? ["Licht wird gesetzt", "gleich gilt es"] : [`Licht gilt: ${geraet.licht.an ? mehrzahlTasten(Object.keys(Z.einzel.farben).length) + " einzeln" : bild ? `Lichtbild ${bild}` : L.on ? effektname(L.effect) : "aus"}`, sichert ? sichert : geraet.licht.an ? (geraet.bilder ? "liegt noch auf keinem Platz" : "nur solange Hirte offen ist") : bild ? "leuchtet auch ohne Hirte" : "wirkt sofort"];
  $("#weide").replaceChildren(h("div", { class: "links" }, h("div", { class: "text" }, l.filter(Boolean)), schafe), h("div", { class: "gatter", title: zu ? "Gatter zu" : "Gatter offen" }, pixel(GATTER[zu ? "zu" : "auf"]), pixel(HIRTE[figur])),
    h("div", { class: "rechts" }, [tasten, ["a-licht", "licht", ...licht]].map(([c, i, a, b]) => h("div", { class: "text" }, h("span", { class: c }, ico(i)), h("span", {}, a, h("small", {}, b))))));
}
let zuletzt = 0;
beiGeschrieben.tu = (gesamt) => { // ein Schaf geht durchs Gatter, erst nach dem Zurücklesen
  const jetzt = performance.now(); if (ruhig.matches || document.hidden || (gesamt >= 12 && jetzt - zuletzt < 90)) return; zuletzt = jetzt;
  const s = $("#weide .links .schaf:last-child svg"), g = $("#weide .rechts"); if (!s) return; const a = s.getBoundingClientRect(), z = g.getBoundingClientRect(), k = h("div", { class: "laeufer", style: `left:${a.left}px;top:${a.top}px` }, s.cloneNode(true)), x = z.left - a.left; document.body.append(k);
  k.animate([{ transform: "none", opacity: 1 }, { transform: `translateX(${x - 10}px)`, opacity: 1, offset: .8 }, { transform: `translateX(${x + 14}px)`, opacity: 0 }], { duration: 420, easing: "cubic-bezier(.77,0,.175,1)" }).finished.finally(() => k.remove());
};
let herdeUhr;
function zeigeHerde(an, k, schwebt) {
  const p = $("#herde"); clearTimeout(herdeUhr); if (schwebt && p.matches(":popover-open") && !p.dataset.schwebt) return; if (schwebt) p.dataset.schwebt = 1; else delete p.dataset.schwebt;
  const voll = () => p.replaceChildren(h("header", {}, h("b", {}, mehrzahl(Z.wartet.size, "Änderung wartet", "Änderungen warten")), h("span", { class: "dehn" }), h("button", { class: "knopf nackt", disabled: geraet.schreibt, onclick: () => { p.hidePopover(); zuruecknehmen(); } }, "alle zurücknehmen")),
    h("ul", {}, [...Z.wartet].map(([x, b]) => { const [e, i] = x.split(":").map(Number), alt = karte(e, i), za = alt && zeig(alt), zn = zeig(b), k2 = (z) => (z.durch ? "durchlässig" : z.s?.length > 1 ? `${z.l}/${z.s}` : z.l); return h("li", { class: x === k ? "an" : "" }, h("span", { class: "wo" }, wo(x)), h("span", { class: "leise" }, za ? kurz(k2(za), 11) : "?"), ico("rechts"), h("span", { title: zn.t }, kurz(k2(zn), 12)), h("button", { class: "knopf nackt rund", "aria-label": `${wo(x)} zurücknehmen`, title: "zurücknehmen", disabled: geraet.schreibt, onclick: () => { zuruecknehmen(x); Z.wartet.size ? voll() : p.hidePopover(); } }, ico("zurueck"))); })));
  voll(); const r = an.getBoundingClientRect(); p.style.left = Math.max(20, Math.min(r.left + r.width / 2 - 220, innerWidth - 460)) + "px"; p.style.bottom = innerHeight - r.top + 4 + "px"; p.style.setProperty("--ur", "bottom center"); if (!p.matches(":popover-open")) p.showPopover(); $("li.an", p)?.scrollIntoView({ block: "nearest" });
}
document.addEventListener("pointermove", (e) => { const p = $("#herde"); if (!p.dataset.schwebt || !p.matches(":popover-open")) return; const drin = e.target.closest?.("#herde,.schaf"); clearTimeout(herdeUhr); if (!drin) herdeUhr = setTimeout(() => p.hidePopover(), 220); });

function kapsel() {
  const k = $("#kapsel"), v = geraet.verbunden;
  const [t, i, f, c] = meldung ? [...meldung, "", ""] : geraet.schreibt ? [`schreibt ${Z.bestaetigt} von ${Z.gesamt}`, "tasten", "", "a-tasten"] : geraet.scannt ? ["sucht Anschlüsse", "suche", "", ""] : Z.abbruch && !geraet.lesbar ? [v ? "Schreiben abgebrochen: Fn + Esc" : "Verbindung verloren", "warn", "fehler", ""] : !v ? ["nicht verbunden", "anschluss", "", ""] : geraet.lesbar ? ["verbunden, frei zum Bearbeiten", "ok", "", "a-tasten"] : geraet.studio && geraet.passt ? ["verbunden, gesperrt: Fn + Esc", "schloss", "", "a-verbindung"] : ["verbunden, nur Licht", "licht", "", "a-licht"];
  if (k.dataset.sig === t + i + f) return; k.dataset.sig = t + i + f; k.dataset.art = f; k.replaceChildren(h("span", { class: c }, ico(i)), t);
}

// ---------- Zeichnen: höchstens einmal je Bild, nie unter einem Regler, der gerade gezogen wird ----------
let geplant = 0, haelt = false, nachher = false;
addEventListener("pointerdown", (e) => { haelt = !!e.target.closest?.("input[type=range],select"); }, true);
for (const n of ["pointerup", "pointercancel"]) addEventListener(n, () => { haelt = false; if (nachher) { nachher = false; male(); } }, true);
function zeichne() {
  geplant = 0; maleWeide(); kapsel(); if (haelt) { nachher = true; return; }
  for (const i of [Z.seite, Z.seite - 1, Z.seite + 1]) MALE[i]?.();
  frageOffen();
}
wennZeichnen(() => { if (!geplant) { geplant = 1; document.hidden ? setTimeout(zeichne) : requestAnimationFrame(zeichne); } });
wennMeldung(kapsel);

// ---------- Wechsel der Ansichten ----------
let versch = 0, feder = 0;
const breite = () => $("#buehne").clientWidth, stelle = () => ($("#bahn").style.transform = `translateX(${-Z.seite * breite() + versch}px)`);
function leiste() {
  const l = $("#leiste"); if (!l.firstChild) l.append(...SEITEN.map(([id, n], k) => h("button", { onclick: () => geheZu(k) }, ico(id), n)));
  [...l.children].forEach((b, k) => (k === Z.seite ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"))); SEITEN.forEach(([id], k) => (S[id].el.inert = k !== Z.seite));
}
export function geheZu(k) { cancelAnimationFrame(feder); versch = 0; if (k !== Z.seite) { Z.blick = null; if (k !== 1) Z.test = null; } Z.seite = k; stelle(); leiste(); zeichne(); maleLicht(0); }
function raste(ziel, tempo = 0) { // ziel −1, 0, +1; Feder ab der jetzigen Stelle
  if (ziel) { Z.seite += ziel; versch += ziel * breite(); Z.blick = null; Z.test = null; leiste(); zeichne(); }
  if (ruhig.matches) { versch = 0; return stelle(); }
  let v = tempo, t0 = performance.now(); cancelAnimationFrame(feder);
  (function schritt(t) { const dt = Math.min(.032, Math.max(0, (t - t0) / 1000)); t0 = t; for (let i = 0; i < 4; i++) { v += (-340 * versch - 31 * v) * dt / 4; versch += v * dt / 4; } if (Math.abs(versch) < .4 && Math.abs(v) < 8) { versch = 0; return stelle(); } stelle(); feder = requestAnimationFrame(schritt); })(t0);
}
function schiebe(dx) { const w = breite(), ende = (Z.seite === 0 && versch + dx > 0) || (Z.seite === SEITEN.length - 1 && versch + dx < 0); versch += ende ? dx * .22 * (1 - Math.min(.95, Math.abs(versch) / (w * .18))) : dx; versch = Math.max(-w, Math.min(w, versch)); stelle(); }
const richtung = () => { const w = breite(), z = versch < -w * .16 ? 1 : versch > w * .16 ? -1 : 0; return SEITEN[Z.seite + z] ? z : 0; };
const waagerecht = (el) => { for (; el && el.id !== "buehne"; el = el.parentElement) if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true; return false; };
{
  const b = $("#buehne"); let ruhe, fertig = false, wischt = false, s = null;
  b.addEventListener("wheel", (e) => {
    clearTimeout(ruhe); ruhe = setTimeout(() => { if (wischt && !fertig) raste(richtung()); wischt = fertig = false; }, 90);
    if (fertig) return e.preventDefault(); if (!wischt && (Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.3 || zieht || e.ctrlKey || waagerecht(e.target) || e.target.closest("input[type=range]"))) return;
    e.preventDefault(); if (!wischt) { wischt = true; cancelAnimationFrame(feder); } schiebe(-e.deltaX);
    if (Math.abs(versch) > breite() * .34) { fertig = true; raste(richtung(), -e.deltaX * 20); } // höchstens ein Reiter je Wisch, der Nachlauf zählt nicht
  }, { passive: false });
  b.addEventListener("pointerdown", (e) => { if (e.pointerType !== "touch" || e.target.closest(".gehaeuse,input") || waagerecht(e.target)) return; s = { x: e.clientX, y: e.clientY, l: e.clientX, id: e.pointerId, v: 0, t: e.timeStamp }; });
  b.addEventListener("pointermove", (e) => { if (!s || e.pointerId !== s.id) return; if (!s.an) { if (Math.abs(e.clientX - s.x) < 12) return; if (Math.abs(e.clientY - s.y) > Math.abs(e.clientX - s.x)) return (s = null); s.an = true; b.setPointerCapture(s.id); cancelAnimationFrame(feder); } const d = e.clientX - s.l; s.v = d / Math.max(1, e.timeStamp - s.t) * 1000; s.l = e.clientX; s.t = e.timeStamp; schiebe(d); });
  const ende = () => { if (s?.an) raste(Math.abs(s.v) > 500 && Math.sign(s.v) === Math.sign(versch) ? Math.max(-Z.seite, Math.min(SEITEN.length - 1 - Z.seite, -Math.sign(s.v))) : richtung(), s.v); s = null; };
  b.addEventListener("pointerup", ende); b.addEventListener("pointercancel", ende);
}
addEventListener("resize", stelle);

// ---------- Suche ----------
function suche() {
  const d = $("#suche"); if (d.open) return d.close(); if (document.querySelector("dialog[open]")) return;
  const alles = [...T.map((t, i) => { const b = karte(0, i), z = b && zeig(b); return ["Taste", "tasten", t.l, z && z.l !== t.l ? z.t : "", () => { geheZu(1); Z.gewaehlt = new Set([i]); Z.ebene = 0; male(); }]; }), ...(geraet.info?.fx ?? []).map((e) => ["Effekt", "licht", effektname(e), e, () => { geheZu(2); waehleEffekt(e); }]), ...Z.profile.map((p) => ["Profil", "profile", p.name, p.id === Z.aktiv ? "aktiv" : "wechseln", () => { geheZu(4); wechsle(p.id); }]),
    ...[["Tasten speichern", "tasten", `${STRG} + S`, speichere], [geraet.verbunden ? "Neu scannen" : "Scannen", "suche", "", () => { geheZu(0); scanne(); }], ["Tastentest", "tasten", "", () => { geheZu(1); starteTest(); }], ["Neues Profil", "plus", "", () => { geheZu(4); S.profile.tu?.(); }], ["Datei laden", "rein", "", waehleDatei], ["Protokoll aufziehen", "gross", "", () => protoHoehe("auto")]].map(([n, i, r, tu]) => ["Befehl", i, n, r, tu])];
  let treffer = [], k = 0; const ul = h("ul", { role: "listbox", id: "treffer" }), nimm = (t) => { d.close(); t[4](); };
  const ein = h("input", { class: "feld", placeholder: "Taste, Effekt, Profil oder Befehl", "aria-label": "Suchen", role: "combobox", "aria-expanded": "true", "aria-controls": "treffer", autocomplete: "off", spellcheck: "false", oninput: () => { k = 0; zeige(); }, onkeydown: (e) => { const r = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (r && treffer.length) { e.preventDefault(); k = (k + r + treffer.length) % treffer.length; zeige(); } if (e.key === "Enter" && treffer[k]) { e.preventDefault(); e.stopPropagation(); nimm(treffer[k]); } } });
  function zeige() {
    const q = ein.value.trim().toLowerCase(), rang = (x) => { const n = x[2].toLowerCase(); return n === q ? 0 : n.startsWith(q) ? 1 : n.includes(q) ? 2 : (x[0] + " " + x[3]).toLowerCase().includes(q) ? 3 : 9; };
    treffer = (q ? alles.filter((x) => rang(x) < 9).sort((a, b) => rang(a) - rang(b)) : [...alles.filter((x) => x[0] === "Befehl"), ...alles.filter((x) => x[0] === "Profil")]).slice(0, 30);
    ul.replaceChildren(...(treffer.length ? treffer.map((t, i) => h("li", { role: "option", id: "t" + i, "aria-selected": String(i === k), onclick: () => nimm(t) }, ico(t[1]), h("span", { class: "kuerzen" }, t[2]), h("span", { class: "r" }, [t[3], t[0]].filter(Boolean).join(" · ")))) : [h("li", {}, "Nichts gefunden. Beispiele: Entf, Welle, Tastentest")]));
    treffer.length ? ein.setAttribute("aria-activedescendant", "t" + k) : ein.removeAttribute("aria-activedescendant"); ul.children[k]?.scrollIntoView({ block: "nearest" });
  }
  d.replaceChildren(ein, ul); zeige(); d.showModal(); ein.focus();
}
$("#suchknopf").append(ico("suche")); $("#suchknopf").onclick = suche; $("#suchknopf").title = `Suchen (${STRG} + K)`; $("#suchknopf").setAttribute("aria-label", `Suchen, ${STRG} + K`);

// ---------- Tasten der Rechnertastatur ----------
// Welche Taste war es? Die Belegung der Basisebene entscheidet, nicht der Aufdruck
function gedrueckt(code) {
  const hid = hidVon(code); if (!hid) return null;
  if (geraet.ebenen) { const i = geraet.ebenen[0].tasten.findIndex((b) => (b.v === "Key Press" || b.v === "OS Key") && b.p1 === TASTATUR + hid || (b.v === "Mod-Tap" || b.v === "Layer-Tap") && b.p2 === TASTATUR + hid); if (i >= 0) return i; }
  const i = T.findIndex((t) => t.code === code); return i >= 0 ? i : null;
}
addEventListener("keydown", (e) => {
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), i = gedrueckt(e.code), dialog = document.querySelector("dialog[open]");
  if (Z.test && Z.seite === 1 && !dialog && !(mod && k === "k")) { if (i != null) { e.preventDefault(); Z.test.add(i); Z.unten.add(i); male(); } return; }
  if (!e.repeat && i != null) druck(i);
  if (mod && k === "k") { e.preventDefault(); return suche(); } if (dialog) return;
  if (mod && k === "s") { e.preventDefault(); if (Z.wartet.size || offen()) speichere(); else melde("Nichts zu speichern"); } if (e.target.closest?.("input:not([type=range]):not([type=checkbox])")) return;
  if (mod && k === "z") { e.preventDefault(); rueck(e.shiftKey); } if (mod && k === "y") { e.preventDefault(); rueck(true); }
});
addEventListener("keyup", (e) => { const i = gedrueckt(e.code); if (Z.unten.delete(i) && Z.test) male(); });
addEventListener("blur", () => { if (Z.unten.size) { Z.unten.clear(); male(); } });

// ---------- Kommen und Gehen ----------
addEventListener("beforeunload", (e) => { if (Z.wartet.size || geraet.schreibt) e.preventDefault(); });
addEventListener("pagehide", () => geraet.schliesseSeite());
const kenne = async () => ((await geraet.serial?.getPorts?.()) ?? []).some((p) => { const i = p.getInfo(); return i.usbVendorId === ZMK.usbVendorId && i.usbProductId === ZMK.usbProductId; });
geraet.serial?.addEventListener?.("connect", () => { if (geraet.lief && !geraet.verbunden && !geraet.scannt) scanne({ fragen: false, warten: [300, 700, 1500] }); });

function takt(t) { requestAnimationFrame(takt); if (!document.hidden) maleLicht(t, versch !== 0); }
wennGehe(geheZu); baue(); geheZu(0); maleLog(); protoHoehe(0); requestAnimationFrame(takt);
if (await kenne().catch(() => false)) scanne({ fragen: false });
