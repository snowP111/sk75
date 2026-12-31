// Die fünf Ansichten. Je Ansicht ein Hauptknopf rechts oben, Selteneres hinter „⋯“.
import { $, STRG, h, ico, art, ruhig, kurz, seg, schalter, melde, frage, namensfrage, zeigeMenue, zeit, mehrzahl } from "./ui.js";
import { T, POS, GRUPPEN, MODS } from "./tastatur.js";
import { taste, auswahl, halten, mitMods, gleich } from "./belegung.js";
import { effektname, hsv } from "./effekte.js";
import { NAMEN, zeigWert, farbe as alsFarbe, farbzahl, gleich as gleicherWert } from "./einstellungen.js";
import { PROFILFARBEN, neueId } from "./profile.js";
import { Z, geraet, male, belege, rueck, speichere, verwerfe, zuruecknehmen, merke, bereinige, binding, karte, zeig, wo, schluessel, wert, lichtwerte, setze, sendeEinzel, endeEinzel, einzelLeer, stand, unterschied, anders, profil, wechsle, legeAn, freierName, sichereListe, sichereVorlagen, nimmVorlage, aktuelleVorlage, geaendert, vorlageInhalt, vergissEinzel, scanne, offen, mehrzahlTasten, bildLeuchtet, bildAuf, zeigeBild } from "./zustand.js";
import { brett, maleBrett } from "./brett.js";
import { bilderblock, platzansicht, minieffekt, minibildOderLeer } from "./bilderansicht.js";
import { fnListe, gleichesBild } from "./bilder.js";
import { waehleDatei, ladeHerunter, alteProfile } from "./datei.js";

export const SEITEN = [["anschluss", "Anschluss"], ["tasten", "Tasten"], ["licht", "Licht"], ["makros", "Makros"], ["profile", "Profile"]];
export const S = {};
export let geheZu = () => {}; export const wennGehe = (f) => (geheZu = f);

export function baue() {
  for (const [id, name] of SEITEN) {
    const kopf = h("div", { class: "kopf" }), panel = h("aside", { class: "panel", "aria-label": "Einstellungen" });
    const mitte = h("div", { class: "mitte" }, id === "anschluss" ? h("div", { class: "scan", id: "scan", tabindex: 0, "aria-label": "Ergebnis des Scans" }) : brett(id, id === "tasten" ? waehleTasten : id === "licht" ? waehleLicht : null));
    S[id] = { kopf, panel, el: h("section", { class: "seite", "aria-label": name }, kopf, mitte, panel) };
    $("#bahn").append(S[id].el);
  }
}
function kopfzeile(id, links, menue, haupt) {
  const m = menue && h("button", { class: "knopf still rund", "aria-label": "Mehr", title: "Mehr", "aria-haspopup": "menu", "data-f": "mehr", onclick: (e) => zeigeMenue(e.currentTarget, menue()) }, ico("mehr"));
  const k = haupt && h("button", { class: "knopf haupt", disabled: haupt.aus, "data-f": "haupt", onclick: haupt.tu }, haupt.z != null ? h("span", { class: "zahl" }, String(haupt.z)) : haupt.i && ico(haupt.i), haupt.t);
  halte(S[id].kopf, () => S[id].kopf.replaceChildren(...[...links, h("span", { class: "dehn" }), m, k].filter(Boolean))); S[id].tu = haupt && !haupt.aus ? haupt.tu : null;
}
// Neu zeichnen, ohne den Fokus und die Rollstelle zu verlieren
function halte(p, tu) { const fok = p.contains(document.activeElement) ? document.activeElement.dataset.f : null, alt = [".rollt", ".vliste"].map((s) => [s, $(s, p)?.scrollTop, $(s, p)?.dataset.k]); tu(); for (const [s, y, k] of alt) { const r = y && $(s, p); if (r && r.dataset.k === k) r.scrollTop = y; } if (fok) $(`[data-f="${CSS.escape(fok)}"]`, p)?.focus({ preventScroll: true }); }
const fuelle = (id, ...teile) => halte(S[id].panel, () => S[id].panel.replaceChildren(...teile.flat().filter(Boolean)));
const hinweis = (...t) => h("p", { class: "hinweis" }, h("span", {}, t));
const griff = () => h("div", { class: "griff2" }, h("span", { class: "capz" }, "Fn"), h("span", {}, "halten, dann"), h("span", { class: "capz" }, "Esc"));
const ANDERE = "Klappt es nicht, nimm die andere Taste neben der Leertaste.";

// ---------- Anschluss ----------
const DIENST = { konsole: ["licht", "Konsole · SMP"], studio: ["tasten", "Studio · RPC"] };
export function maleAnschluss() {
  const v = geraet.verbunden, s = geraet.scan, z = [], kann = !!geraet.serial, dt = (liste) => h("dl", { class: "paare" }, liste.filter(Boolean).map(([a, b]) => [h("dt", {}, a), h("dd", {}, b)]));
  z.push(h("div", {}, "hirte scan" + (s ? ` · ${s.beginn.toLocaleDateString("de-DE")} ${zeit(s.beginn)}` : "")), h("div", { class: "leise" }, "Gesucht: Womier SK75 mit ZMK, USB 1D50:615E" + (s && !geraet.scannt ? `. Gefunden: ${mehrzahl(s.zeilen.length, "Anschluss", "Anschlüsse")} in ${s.ms} ms` : "")));
  if (!kann) z.push(h("p", { class: "block" }, "Dieser Browser kann keine Tastatur ansprechen. Hirte in Chrome oder Edge am Rechner öffnen."));
  else if (Z.hinderung?.art === "tab") z.push(h("p", { class: "block a-verbindung art" }, ico("warn"), "Hirte ist schon in einem anderen Tab mit der Tastatur verbunden."), h("p", { class: "block" }, "Zwei Tabs zugleich würden sich stören. Dort weiterarbeiten oder die Tastatur hierher holen. Der andere Tab trennt sich dann, seine wartenden Änderungen bleiben dort stehen."), h("button", { class: "knopf block", "data-f": "holen", onclick: () => scanne({ uebernehmen: 4000, fragen: true }) }, "Hierher holen"));
  else if (geraet.scannt) z.push(h("p", { class: "block" }, "Fragt jeden Anschluss, wer er ist …"));
  else {
    if (Z.hinderung) z.push(h("p", { class: "block a-verbindung" }, Z.hinderung.text));
    if (s?.zeilen.length) z.push(h("table", {}, h("tr", {}, ["Anschluss", "Zustand", "Dienst", "Antwort", "Erkannt an"].map((x) => h("th", {}, x))), s.zeilen.map((x) => h("tr", {}, h("td", {}, String(x.nr)), h("td", {}, x.dienst && !v ? "getrennt" : x.dienst === "studio" && geraet.gesperrt ? "gesperrt" : x.zustand), h("td", {}, x.dienst ? art(...DIENST[x.dienst]) : "–"), h("td", {}, x.ms ? `${x.ms} ms` : "–"), h("td", { style: "white-space:normal" }, x.text)))));
    if (s?.original) z.push(h("p", { class: "block a-verbindung art" }, ico("warn"), "Diese Tastatur läuft noch mit der Original-Firmware (USB 320F:5055)."), h("p", { class: "block" }, "Hirte braucht die offene Firmware ZMK v0.5.1. ", h("a", { href: "flashen.html" }, "Firmware aufspielen")));
    if (s?.doppelt) z.push(h("p", { class: "block" }, "Das war derselbe Anschluss noch einmal. Beim nächsten Mal den anderen Eintrag wählen."));
    if (v && s?.fehlt.length) z.push(h("p", { class: "block" }, `Es fehlt noch: ${s.fehlt[0] === "studio" ? "Studio, der Anschluss für die Tasten" : "Konsole, der Anschluss für das Licht"}. „Zweiten Anschluss freigeben“ drücken und den anderen Eintrag der Tastatur wählen.`));
    if (s?.fehler) z.push(h("p", { class: "block a-fehler art" }, ico("warn"), `Beim Lesen abgebrochen: ${s.fehler}. Kabel prüfen und neu scannen.`));
    if (s?.zeilen.some((x) => x.zustand === "belegt")) z.push(h("p", { class: "block" }, "Ein Anschluss ist belegt. ZMK Studio, WebFlasher oder ein Terminal schließen und neu scannen."));
    if (v) {
      const m = [...(geraet.konsole?.zeiten ?? [])].sort((a, b) => a - b), r = Math.round, nur = [...geraet.werte.values()].filter((e) => e.nurLesen).length, unbekannt = [...geraet.werte.keys()].filter((k) => !NAMEN[k]).length;
      z.push(dt([["Tastatur", geraet.layout ?? (geraet.name ? `${geraet.name}, Bauform erst nach Fn + Esc` : "unbekannt")], geraet.info && ["Einstellungen", `${geraet.werte.size} gemeldet, ${nur} nur lesbar${unbekannt ? `, ${unbekannt} unbekannt und ausgeblendet` : ""} (Protokoll ${geraet.info.v})`], geraet.info && ["Effekte", `${geraet.info.fx.length}: ${geraet.info.fx.map(effektname).join(", ")}`],
        geraet.studio && ["Tasten", geraet.lesbar ? `82, ${geraet.ebenen.length + geraet.freieEbenen} Ebenen (${geraet.ebenen.length} angelegt, ${geraet.freieEbenen} frei)` : geraet.passt ? "erst nach Fn + Esc lesbar" : `passen nicht: „${geraet.layout}“, Hirte schreibt nichts`], geraet.konsole && ["Lichtbilder", geraet.bilder ? `4 Plätze, ${geraet.bilder.plaetze.filter(Boolean).length} belegt` : geraet.bildGrund], ["Makros", "kann diese Firmware nicht"], m.length ? ["Antwortzeit", `${m.length} Messungen: kürzeste ${r(m[0])}, mittlere ${r(m[m.length >> 1])}, längste ${r(m.at(-1))} ms`] : null, geraet.konsole?.aus.meldungen ? ["Meldungen", `${geraet.konsole.aus.meldungen} Zeilen der Firmware übersprungen`] : null]));
    } else z.push(h("dl", { class: "paare" }, [["1", "Tastatur mit dem Kabel anstecken und auf USB stellen (Fn + Pos1)."], ["2", "„Scannen“ drücken. Der Browser fragt je Anschluss einmal, also zweimal."], ["3", "Beide Male die Tastatur wählen. Die Reihenfolge ist egal, Hirte erkennt selbst, welcher welcher ist."]].map(([a, b]) => [h("dt", {}, a), h("dd", {}, b)])),
      s && !s.original && geraet.hid ? h("button", { class: "knopf block", "data-f": "orig", onclick: async () => { const da = await geraet.sucheOriginal(); if (da) s.original = true; else melde("Keine Original-Firmware gefunden: Kabel und Schalter prüfen", "warn", 5000); male(); } }, "Tastatur fehlt in der Liste? Firmware prüfen") : null);
  }
  halte(S.anschluss.el, () => $("#scan").replaceChildren(...z.filter(Boolean)));
  const fehlt = v && s?.fehlt.length > 0, frei = geraet.lesbar;
  kopfzeile("anschluss", [h("div", { class: "zustand " + (v ? (frei ? "gut" : "offen") : "") }, ico(v ? (frei ? "offen" : "schloss") : "anschluss"), !v ? "Nicht verbunden" : frei ? "Verbunden, Tasten frei zum Bearbeiten" : !geraet.studio ? "Verbunden, nur Licht" : geraet.passt ? "Verbunden, Tasten gesperrt" : "Verbunden, aber keine ISO-DE")],
    v ? () => [["Trennen", "zu", () => geraet.trenne().then(() => melde("Getrennt", "anschluss"))], ["Neu scannen", "suche", () => scanne()]] : null,
    { t: geraet.scannt ? "sucht" : fehlt ? "Zweiten Anschluss freigeben" : v ? "Neu scannen" : "Scannen", i: "suche", aus: geraet.scannt || geraet.schreibt || !kann, tu: () => scanne() });
  const mini = () => h("div", { class: "brett mini", "aria-hidden": "true" }, T.map((t) => h("div", { class: "taste" + (t.l === "Enter" ? " enter" : "") + (t.l === "Fn" || t.l === "Esc" ? " zeig" : ""), style: `--x:${t.x};--y:${t.y};--w:${t.w};--h:${t.h}` }, h("span", { class: "kappe" }))));
  fuelle("anschluss", h("div", { class: "rollt" }, h("h2", {}, !v ? "Danach: Fn + Esc" : frei ? "Bearbeiten ist frei" : "Jetzt Fn + Esc drücken"),
    frei ? null : [griff(), mini(), hinweis(ANDERE)],
    v && geraet.studio ? h("div", { class: "zustand " + (frei ? "gut" : "offen") }, ico(frei ? "ok" : "uhr"), frei ? `Hat geklappt, gelesen ${zeit(geraet.gelesen)}` : geraet.gesperrt ? "Hirte wartet auf die Tastatur" : geraet.passt ? "liest die Tasten" : "keine SK75 ISO-DE") : null,
    h("ul", { class: "zeilen" }, [["Tasten ändern", frei, geraet.studio ? "braucht Fn + Esc" : v ? "braucht Studio" : "braucht Kabel"], ["Licht einstellen", !!geraet.konsole, v ? "braucht Konsole" : "braucht Kabel"], ["Profile ansehen", true]].map(([a, ok, sonst]) => h("li", {}, a, h("span", { class: "status" }, ico(ok ? "ok" : "schloss"), ok ? "geht" : sonst)))),
    frei ? hinweis("Gilt, bis die Tastatur getrennt wird. Nach 10 Minuten ohne Änderung sperrt sie sich selbst.") : null,
    geraet.konsole ? [h("h3", {}, "Tastatur"), werteliste("tastatur")] : null));
}

// ---------- Einstellungen, wie die Tastatur sie meldet ----------
function werteliste(ort) {
  return [...geraet.werte].filter(([k]) => NAMEN[k]?.ort === ort).map(([k, e]) => {
    const n = NAMEN[k], w = wert(k), f = "e" + k;
    if (e.nurLesen) return h("div", { class: "zeile" }, n.n, h("span", { class: "leise" }, zeigWert(k, w)));
    if (e.typ === "b") return h("div", { class: "zeile" }, n.n, schalter(w, (x) => setze(k, x), n.n));
    if (e.typ === "c") return h("div", { class: "zeile" }, n.n, h("span", { class: "farben", style: "grid-template-columns:64px" }, h("label", { style: `background:${alsFarbe(w)}` }, h("input", { type: "color", value: alsFarbe(w), "aria-label": n.n, "data-f": f, onchange: (x) => setze(k, farbzahl(x.target.value)) }))));
    if (e.typ === "l") return h("div", { class: "zeile" }, n.n, h("button", { class: "knopf", "data-f": f, onclick: () => reihenfolge(k, e) }, w?.length ? `${w.length} von ${e.a.length}` : `alle ${e.a.length}`));
    const stufen = e.typ === "e" ? e.a : [...new Set([...(n.stufen ?? [e.a, e.b]).filter((x) => x >= e.a && x <= e.b), w])].filter((x) => x != null).sort((a, b) => a - b);
    return h("label", { class: "zeile" }, n.n, h("select", { class: "feld", "data-f": f, onchange: (x) => setze(k, stufen[x.target.selectedIndex]) }, stufen.map((x) => h("option", { selected: gleicherWert(x, w) }, zeigWert(k, x)))));
  });
}
function reihenfolge(k, e) {
  const an = [...(wert(k)?.length ? wert(k) : e.a)]; let l = [...an, ...e.a.filter((x) => !an.includes(x))]; const mit = new Set(an), ul = h("ul", { class: "reihung", style: "max-height:46vh;overflow:auto;margin-top:12px" });
  const bild = new Map(e.a.map((x) => [x, minieffekt(x)])), start = performance.now(); let zuletzt = 0;
  const laufe = (t) => { if (!ul.closest("dialog[open]")) return; if (t - zuletzt > 48) { zuletzt = t; for (const b of bild.values()) b.male((t - start) / 1000); } requestAnimationFrame(laufe); };
  const zeichne = () => ul.replaceChildren(...l.map((x, i) => h("li", {}, h("label", { class: "haken" }, h("input", { type: "checkbox", checked: mit.has(x), onchange: (ev) => (ev.target.checked ? mit.add(x) : mit.delete(x)) }), bild.get(x).c, effektname(x)), ...[["hoch", -1, "nach oben"], ["runter", 1, "nach unten"]].map(([z, r, t]) => h("button", { class: "knopf nackt rund", "aria-label": `${effektname(x)} ${t}`, "data-f": x + r, disabled: !l[i + r], onclick: () => { [l[i], l[i + r]] = [l[i + r], l[i]]; zeichne(); $(`[data-f="${x + r}"]`, ul)?.focus(); } }, ico(z))))));
  zeichne(); frage(NAMEN[k].n, "Fn + Enter geht die angehakten Effekte in dieser Reihenfolge durch.", [["Übernehmen", () => { const w = l.filter((x) => mit.has(x)); if (!w.length) { melde("Mindestens einen Effekt anhaken", "warn"); return false; } setze(k, gleicherWert(w, e.a) ? [] : w); }]], { inhalt: ul });
  if (ruhig.matches) for (const b of bild.values()) for (let t = 0; t < 4; t++) b.male(t / 2); else requestAnimationFrame(laufe);
}

// ---------- Tasten ----------
function waehleTasten(liste, dazu, einzeln) {
  if (Z.test || !geraet.lesbar) return;
  if (dazu) for (const i of liste) einzeln && Z.gewaehlt.has(i) ? Z.gewaehlt.delete(i) : Z.gewaehlt.add(i); else Z.gewaehlt = new Set(liste);
  Z.halt = {}; maleTasten();
}
function wieAufgedruckt() { // Beschriftung „Fn, Strg“ statt „AltGr, Fn“. Rechts kommt trotzdem AltGr hin: Ohne fehlen auf Deutsch @, €, \, [ ] und { }
  merke(); Z.wartet.set(schluessel(0, POS.get("AltGr")), { v: "Momentary Layer", p1: geraet.ebenen[1]?.id ?? 1, p2: 0 }); Z.wartet.set(schluessel(0, POS.get("Fn")), taste(0x700e6)); bereinige(); Z.ebene = 0; male(); melde("Links Fn, rechts AltGr statt Strg, sonst fehlen @ € \\ [ ] { }", "tasten", 6000);
}
export function starteTest() { Z.test = new Set(); Z.unten.clear(); document.activeElement?.blur(); male(); }
export function maleTasten() {
  const n = Z.wartet.size, frei = geraet.lesbar, v = geraet.verbunden, nummern = geraet.ebenenNummern(), unfest = offen();
  if (Z.ebene >= nummern.length) Z.ebene = 0;
  const haupt = geraet.schreibt ? { t: "wird geschrieben", z: `${Z.bestaetigt}/${Z.gesamt}`, aus: true } : geraet.scannt ? { t: "sucht", aus: true } : !v ? { t: Z.abbruch ? "Neu verbinden" : "Verbinden", i: "anschluss", tu: () => (geheZu(0), scanne()) } : !frei ? { t: "Freigeben", i: "schloss", tu: () => geheZu(0) }
    : unfest ? { t: n ? "Fertig speichern" : "Dauerhaft speichern", z: n || null, i: "ok", tu: speichere } : n ? { t: n === 1 ? "Änderung speichern" : "Änderungen speichern", z: n, tu: speichere } : { t: "Alles gespeichert", i: "ok", aus: true };
  const seltsam = frei && geraet.ebenen[1] && gleich(karte(0, POS.get("AltGr")), taste(0x700e6)) && karte(0, POS.get("Fn"))?.v === "Momentary Layer";
  kopfzeile("tasten", [seg(nummern.map((id, i) => [i, h("span", { class: "pixel" }, String(i + 1)), { Base: "Basis" }[geraet.ebenen?.[i]?.name] ?? (geraet.ebenen?.[i]?.name || (geraet.ebenen && !geraet.ebenen[i] ? "frei" : i === 0 ? "Basis" : i === 1 ? "Fn" : ""))]), Z.ebene, (i) => { Z.ebene = i; male(); }, "Ebene"),
    h("button", { class: "knopf still rund", "aria-label": "Rückgängig", title: `Rückgängig (${STRG} + Z)`, "data-f": "undo", disabled: !Z.undo.length || geraet.schreibt, onclick: () => rueck() }, ico("zurueck")),
    h("button", { class: "knopf still rund", "aria-label": "Wiederholen", title: `Wiederholen (${STRG} + Y)`, "data-f": "redo", disabled: !Z.redo.length || geraet.schreibt, onclick: () => rueck(true) }, ico("vor"))],
    () => [[Z.test ? "Tastentest beenden" : "Tastentest", "tasten", () => (Z.test ? ((Z.test = null), male()) : starteTest())], frei && ["Alle Tasten der Ebene wählen", "ok", () => { Z.gewaehlt = new Set(GRUPPEN.Alle); male(); }], seltsam && ["Aufdruck „Fn, Strg“: links Fn, rechts AltGr (für @ € \\ [ ] { })", "tausch", wieAufgedruckt],
      n && !geraet.schreibt && ["Alle Änderungen zurücknehmen", "weg", () => zuruecknehmen(), true], unfest && ["Auf der Tastatur verwerfen …", "weg", frageVerwerfen, true]].filter(Boolean), haupt);
  maleBrett("tasten");
  if (Z.test) return fuelle("tasten", h("div", { class: "rollt" }, h("h2", {}, "Tastentest"), hinweis("Jede Taste einmal drücken. Gedrückte werden hell, geprüfte bleiben petrol. Fn und Tasten, die der Rechner selbst abfängt, melden sich hier nicht."), h("div", { class: "pixel gross-pixel" }, `${Z.test.size}/82`), h("button", { class: "knopf", "data-f": "testende", onclick: () => { Z.test = null; male(); } }, "Beenden")));
  if (Z.abbruch) { const a = Z.abbruch, bestaetigt = a.liste.filter((x) => x.ok).length; return fuelle("tasten", h("div", { class: "fehlerkopf", role: "alert" }, ico("warn"), h("div", {}, h("b", {}, "Schreiben abgebrochen"), `${a.grund}, bei ${wo(a.halt)}. Dauerhaft gespeichert ist davon noch nichts.`)),
    h("div", { class: "rollt" }, frei ? hinweis(h("b", {}, bestaetigt ? `${mehrzahlTasten(bestaetigt)} gelten nur bis zum Neustart.` : "Die Tastatur ist wieder da."), " „Fertig speichern“ schreibt, was fehlt, und macht alles dauerhaft.") : v ? [hinweis(h("b", {}, "Fn + Esc drücken,"), " dann geht es hier weiter."), griff(), hinweis(ANDERE)] : hinweis(h("b", {}, "Kabel prüfen, dann „Neu verbinden“."), " Hirte liest die Tasten neu ein und schreibt nur, was fehlt."),
      frei && geraet.ungesichert ? h("button", { class: "knopf", "data-f": "verwerfen", onclick: frageVerwerfen }, "Auf der Tastatur verwerfen") : null,
      h("ul", { class: "zeilen kante" }, a.liste.map((x) => h("li", {}, h("span", { class: "wo", style: "width:auto;white-space:nowrap" }, wo(x.k)), h("span", { class: "status " + (x.ok ? "a-tasten" : x.k === a.halt ? "a-fehler" : "") }, ico(x.ok ? "ok" : x.k === a.halt ? "zu" : "uhr"), x.ok ? "bestätigt" : x.k === a.halt ? "abgebrochen" : "wartet")))))); }
  if (!frei) return fuelle("tasten", h("div", { class: "rollt" }, h("h2", {}, !v ? "Keine Verbindung" : !geraet.studio ? "Anschluss für die Tasten fehlt" : geraet.passt ? "Tasten sind gesperrt" : "Andere Bauform"), hinweis(!v ? "Tastatur anstecken und unter „Anschluss“ scannen." : !geraet.studio ? "Unter „Anschluss“ den zweiten Anschluss freigeben." : geraet.passt ? "Fn + Esc auf der Tastatur drücken. Vorher gibt sie die Belegung nicht heraus, deshalb steht hier nur der Aufdruck." : `Die Tastatur meldet „${geraet.layout}“. Hirte kennt nur die SK75 ISO-DE und schreibt deshalb nichts.`),
    v && geraet.studio && geraet.passt ? [griff(), hinweis(ANDERE)] : null, n ? hinweis(h("b", {}, `${mehrzahl(n, "Änderung wartet", "Änderungen warten")}`), n === 1 ? " und geht nicht verloren, solange dieser Tab offen ist." : " und gehen nicht verloren, solange dieser Tab offen ist.") : null));
  const kopf = unfest ? h("p", { class: "warn", style: "margin:0;padding:12px 14px;border-bottom:1px solid var(--linie)" }, ico("warn"), h("span", {}, "Auf der Tastatur gelten Tasten nur bis zum Neustart. „Dauerhaft speichern“ oder ", h("button", { "data-f": "verwerfen", style: "text-decoration:underline;color:inherit", onclick: frageVerwerfen }, "verwerfen"), ".")) : null;
  const g = [...Z.gewaehlt]; if (!g.length) return fuelle("tasten", kopf, h("div", { class: "rollt" }, h("h2", {}, "Keine Taste gewählt"), hinweis(`Taste anklicken. Mehrere: Rahmen aufziehen oder ${STRG} halten.`)));
  const p = g[0], alt = karte(Z.ebene, p), neu = Z.wartet.get(schluessel(Z.ebene, p)), jetzt = neu ?? alt, eins = g.length === 1, A = auswahl(geraet.verhalten, nummern), tab = Z.belegtab;
  const ZEIL = { "↑": "hoch", "↓": "runter", "←": "links", "→": "rechts" };
  const wahl = (liste, k = "", an = (b) => eins && gleich(jetzt, b), tu = waehle) => h("div", { class: "wahl " + k }, liste.map((b) => { const z = zeig(b); return h("button", { "data-f": `w${b.v}${b.p1}.${b.p2}`, title: z.t, "aria-label": z.t, "aria-pressed": String(an(b)), onclick: () => tu(b) }, k === "zwei" ? z.t : ZEIL[z.l] ? ico(ZEIL[z.l]) : z.l); }));
  function waehle(b) { belege(tab === "Zeichen" && Z.mods.size && b.v === "Key Press" ? mitMods(b, MODS.filter(([m]) => Z.mods.has(m)).reduce((s, [, w]) => s + w, 0)) : b); }
  function waehleHalt(b) { Z.halt[Z.haltTeil] = b; const f = halten(Z.halt.tipp ?? altTipp, Z.halt.halt ?? altHalt); if (f) belege(f); else { if (Z.haltTeil === "tipp") Z.haltTeil = "halt"; maleTasten(); } }
  const altTipp = jetzt?.v === "Mod-Tap" || jetzt?.v === "Layer-Tap" ? taste(jetzt.p2) : jetzt?.v === "Key Press" && jetzt.p1 < 0x1000000 && eins ? jetzt : null, altHalt = jetzt?.v === "Mod-Tap" ? taste(jetzt.p1) : jetzt?.v === "Layer-Tap" ? { v: "Momentary Layer", p1: jetzt.p1, p2: 0 } : null;
  const an = (t) => (b) => gleich(Z.halt[t] ?? (t === "tipp" ? altTipp : altHalt), b);
  const inhalt = {
    Zeichen: () => [h("div", { class: "wahl vier", role: "group", "aria-label": "Zusatztasten" }, MODS.slice(0, 4).map(([m]) => h("button", { "data-f": "m" + m, "aria-pressed": String(Z.mods.has(m)), onclick: () => { Z.mods.has(m) ? Z.mods.delete(m) : Z.mods.add(m); maleTasten(); } }, m))), wahl(A.zeichen), h("h3", {}, "F-Tasten"), wahl(A.f), h("h3", {}, "Ziffernblock"), wahl(A.ziffern), A.os.length ? [h("h3", {}, "Win und Alt, die der Einstellung „wie Mac“ folgen"), wahl(A.os, "zwei")] : null, h("h3", {}, "Selten"), wahl(A.selten, "zwei")],
    Medien: () => [wahl(A.medien, "zwei"), A.maus ? null : hinweis("Maustasten meldet diese Firmware nicht, deshalb fehlen sie hier.")],
    Ebene: () => [A.halten.length ? [h("h3", {}, "Solange gehalten"), wahl(A.halten.filter((b) => b.p1 !== geraet.ebenen[Z.ebene]?.id))] : null, A.umschalten.length ? [h("h3", {}, "An und aus"), wahl(A.umschalten.filter((b) => b.p1 !== geraet.ebenen[Z.ebene]?.id))] : null, A.einmal.length ? [h("h3", {}, "Für die nächste Taste"), wahl(A.einmal.filter((b) => b.p1 !== geraet.ebenen[Z.ebene]?.id))] : null, h("h3", {}, "Leer"), wahl(A.leer, "zwei")],
    Halten: () => [h("div", { class: "wahl zwei" }, [["tipp", "getippt"], ["halt", "gehalten"]].map(([x, t]) => { const b = Z.halt[x] ?? (x === "tipp" ? altTipp : altHalt); return h("button", { "data-f": x, "aria-pressed": String(Z.haltTeil === x), onclick: () => { Z.haltTeil = x; maleTasten(); } }, `${t}: ${b ? zeig(b).l : "wählen"}`); })), Z.haltTeil === "tipp" ? [wahl(A.zeichen, "", an("tipp"), waehleHalt), wahl(A.f, "", an("tipp"), waehleHalt)] : [wahl(A.halte, "vier", an("halt"), waehleHalt), h("h3", {}, "Ebene"), wahl(A.halten.filter((b) => b.p1), "vier", an("halt"), waehleHalt)]],
    Licht: () => wahl(A.licht, "zwei"), Funk: () => [wahl(A.funk, "zwei"), A.weitere.length ? [h("h3", {}, "Weitere"), wahl(A.weitere, "zwei")] : null],
  }[tab]();
  fuelle("tasten", kopf, h("div", { class: "rollt" },
    h("div", { class: "jetzt" }, h("span", { class: "capi" }, eins ? kurz(T[p].l, 7) : h("span", { class: "pixel", style: "font-size:32px" }, String(g.length))), h("dl", {}, eins ? [h("dt", {}, "gilt"), h("dd", { title: zeig(alt).t }, zeig(alt).t), h("dt", {}, "wartet"), h("dd", { class: neu ? "a-tasten" : "leise", title: neu ? zeig(neu).t : null }, neu ? zeig(neu).t : "nichts")] : [h("dt", {}, "gewählt"), h("dd", {}, g.map((i) => T[i].l).join(", ")), h("dt", {}, "Ebene"), h("dd", {}, String(Z.ebene + 1))])),
    h("div", { class: "tabs", role: "group", "aria-label": "Art der Belegung" }, ["Zeichen", "Medien", "Ebene", "Halten", "Licht", "Funk"].map((x) => h("button", { "data-f": "t" + x, "aria-pressed": String(tab === x), onclick: () => { Z.belegtab = x; Z.halt = {}; Z.haltTeil = "tipp"; maleTasten(); $(".rollt", S.tasten.panel).scrollTop = 0; } }, x))), inhalt));
}
export function frageVerwerfen() { frage("Auf der Tastatur verwerfen?", `Alles, was seit dem letzten Speichern geschrieben wurde, geht auf den gespeicherten Stand zurück.${Z.wartet.size ? ` ${mehrzahl(Z.wartet.size, "Änderung wartet", "Änderungen warten")} weiter in Hirte.` : ""}`, [["Verwerfen", () => { verwerfe(); }]]); }
let gefragt = false; // einmal je Verbindung
export function frageOffen() {
  if (!offen()) { if (!geraet.verbunden) gefragt = false; return; } if (gefragt || document.querySelector("dialog[open]")) return; gefragt = true;
  const n = Z.wartet.size; frage("Nicht alles ist dauerhaft gespeichert", `Auf der Tastatur gelten Tasten, die nach einem Neustart weg wären.${n ? ` ${mehrzahl(n, "Änderung fehlt", "Änderungen fehlen")} noch.` : ""}`, [["Verwerfen", () => { verwerfe(); }], [n ? "Fertig speichern" : "Dauerhaft speichern", () => { speichere(); }]], { abbrechen: "Später" });
}

// ---------- Licht ----------
function waehleLicht(liste, dazu, einzeln) { if (Z.lichtart !== "einzel") return; Z.platz = null; if (dazu) for (const i of liste) einzeln && Z.lichtwahl.has(i) ? Z.lichtwahl.delete(i) : Z.lichtwahl.add(i); else Z.lichtwahl = new Set(liste); maleLichtseite(); }
const FARBEN = [["Rosa", "#f7a3dc"], ["Petrol", "#5fd0c8"], ["Ocker", "#e9b852"], ["Weiß", "#ffffff"], ["Blau", "#5c8dff"], ["Grün", "#7ee06a"], ["Violett", "#a06bff"], ["Orange", "#ff9a3d"], ["Rot", "#ff3b30"], ["Eis", "#bfeaff"], ["Tinte", "#2433b8"]];
function faerbe(f) { if (f) Z.farbe = f; if (!Z.lichtwahl.size) return melde("Erst Tasten wählen", "warn"); for (const i of Z.lichtwahl) f ? (Z.einzel.farben[i] = f) : delete Z.einzel.farben[i]; sendeEinzel(); male(); }
export async function lichtart(k) { Z.lichtart = k; Z.platz = null; male(); if (k === "einzel" && !einzelLeer() && !gleichesBild(bildAuf(bildLeuchtet()), Z.einzel)) await sendeEinzel(); if (k === "effekt") await endeEinzel(); male(); }
export function waehleEffekt(e) { Z.lichtart = "effekt"; if (wert("rgb.on") === false) setze("rgb.on", true); setze("rgb.effect", e); }
function vorlageSichern() {
  const einzel = Z.lichtart === "einzel"; namensfrage("Als Vorlage sichern", einzel ? "Einzelne Tasten" : effektname(lichtwerte().effect), "Sichern", (name) => {
    const v = { id: neueId(), name, ...vorlageInhalt() }; Z.vorlagen.unshift(v); nimmVorlage(v.id); sichereVorlagen("Als Vorlage gesichert");
    if (v.einzeln && !geraet.licht.an) sendeEinzel(); male(); // die neue Vorlage soll auch gelten
  }, { text: einzel ? "Farben der einzelnen Tasten und die Grundfarbe." : "Effekt, Farbe, Sättigung, Helligkeit und Tempo." });
}
async function vorlageAn(v) {
  if (!geraet.konsole) return melde("Erst verbinden", "anschluss");
  nimmVorlage(v.id);
  if (v.einzeln) { Z.einzel = structuredClone(v.einzeln); Z.lichtart = "einzel"; await sendeEinzel(); }
  else { Z.lichtart = "effekt"; if (geraet.bilder?.sel) await zeigeBild(0); const aus = endeEinzel(); for (const [k, w] of Object.entries(v.einstellungen)) if (geraet.werte.has(k) && !gleicherWert(wert(k), w)) setze(k, w); await aus; }
  male();
}
function vorlageNeuName(v) { namensfrage("Vorlage umbenennen", v.name, "Ändern", (name) => { v.name = name; sichereVorlagen(); male(); }); }
function vorlageWeg(v) { frage(`„${kurz(v.name, 40)}“ löschen?`, "Nur die Vorlage verschwindet, das Licht bleibt.", [["Löschen", () => { Z.vorlagen = Z.vorlagen.filter((x) => x.id !== v.id); if (Z.vorlage === v.id) nimmVorlage(null); sichereVorlagen(); male(); }]]); }
// Steht fest über den Einstellungen: Effekte und einzelne Tasten zusammen, am Zeichen erkennbar
function vorlagenblock() {
  const l = Z.vorlagen; if (!l.length) return null;
  const an = aktuelleVorlage(), neu = !!an && geaendert(an);
  return h("div", { class: "vorlagen" }, h("h3", {}, "Vorlagen", h("span", { class: "leise klein" }, String(l.length))),
    h("ul", { class: "liste vliste" }, l.map((v) => { const art = v.einzeln ? "einzelne Tasten" : "Effekt", gilt = an?.id === v.id; return h("li", { class: gilt ? "an" : "" },
      h("button", { class: "name", title: `${v.name} (${art})`, "data-f": "v" + v.id, "aria-current": gilt ? "true" : null, "aria-label": `${v.name}, ${art}${gilt ? (neu ? ", geändert" : ", gilt") : ""}`, onclick: () => vorlageAn(v) }, ico(v.einzeln ? "tasten" : "licht"), h("span", { class: "t" }, v.name), gilt ? h("span", { class: "r" }, ico(neu ? "stift" : "ok"), neu ? "geändert" : "gilt") : null),
      h("button", { class: "knopf nackt rund", "aria-label": `Vorlage ${v.name}: umbenennen oder löschen`, title: "Umbenennen, löschen", "aria-haspopup": "menu", "data-f": "vm" + v.id, onclick: (e) => zeigeMenue(e.currentTarget, [["Umbenennen …", "stift", () => vorlageNeuName(v)], ["Löschen …", "weg", () => vorlageWeg(v), true]]) }, ico("mehr"))); })),
    neu ? h("div", { class: "vtun" }, h("button", { class: "knopf", "data-f": "vauf", disabled: !!an.einzeln && einzelLeer(), onclick: () => { Object.assign(an, vorlageInhalt()); sichereVorlagen("Vorlage aktualisiert"); male(); } }, "Aktualisieren"), h("button", { class: "knopf", "data-f": "vneu", disabled: !!an.einzeln && einzelLeer(), onclick: vorlageSichern }, "Als neue sichern")) : null);
}
// Die geltende Vorlage in ihrer Liste sichtbar machen, ohne sonst etwas zu rollen
function rolleZurVorlage() {
  const u = $(".vliste", S.licht.panel), li = u && $("li.an", u); if (!Z.zeigeVorlage || !li) return;
  Z.zeigeVorlage = false; const a = li.offsetTop - u.offsetTop; if (a < u.scrollTop) u.scrollTop = a; else if (a + li.offsetHeight > u.scrollTop + u.clientHeight) u.scrollTop = a + li.offsetHeight - u.clientHeight;
}
export function maleLichtseite() {
  const L = lichtwerte(), an = !!geraet.konsole, einzel = Z.lichtart === "einzel", leuchtet = geraet.licht.an, wartet = Z.will.size > 0, bild = bildLeuchtet();
  kopfzeile("licht", [seg([["effekt", "Effekt"], ["einzel", "Einzelne Tasten"]], Z.lichtart, lichtart, "Art"), an && !einzel ? schalter(L.on, (x) => setze("rgb.on", x), "Licht", "Licht") : null, h("span", { class: "art " + (an ? "" : "leise"), "aria-live": "off" }, ico(!an ? "warn" : wartet ? "uhr" : "ok"), !an ? "nicht verbunden" : wartet ? "wird gesetzt" : bild ? `Bild ${bild} leuchtet` : einzel ? (leuchtet ? `leuchtet seit ${zeit(geraet.licht.seit)}` : "leuchtet noch nicht") : "gilt sofort, ohne Speichern")],
    an ? () => [einzel && !einzelLeer() && ["Einzelne Farben löschen", "weg", () => { Z.einzel = { rest: null, farben: {} }; Z.lichtwahl.clear(); endeEinzel().then(male); male(); }], ["Licht auf Werkseinstellung …", "weg", () => frage("Licht zurücksetzen?", "Effekt, Farben und alle Lichteinstellungen gehen auf den Stand der Firmware zurück. Tasten und Profile bleiben.", [["Zurücksetzen", () => { vergissEinzel(); geraet.setzeZurueck([...geraet.werte].filter(([k, e]) => /^(rgb|ind)\./.test(k) && !e.nurLesen).map(([k]) => k)).then(() => melde("Licht zurückgesetzt"), (e) => melde(e.message, "warn")); }]]), true]].filter(Boolean) : null,
    { t: "Als Vorlage sichern", i: "plus", aus: !an || (einzel && einzelLeer()), tu: vorlageSichern });
  maleBrett("licht");
  if (an && geraet.bilder && Z.platz) return fuelle("licht", bilderblock(), platzansicht());
  const fest = [bilderblock(), vorlagenblock()], zeigen = (rest) => { fuelle("licht", fest, rest); rolleZurVorlage(); };
  if (!an) return zeigen(h("div", { class: "rollt" }, h("h2", {}, geraet.verbunden ? "Anschluss für das Licht fehlt" : "Keine Verbindung"), hinweis(geraet.verbunden ? "Unter „Anschluss“ den zweiten Anschluss freigeben." : "Tastatur anstecken und unter „Anschluss“ scannen. Für das Licht braucht es kein Fn + Esc.")));
  if (einzel) return zeigen(h("div", { class: "rollt" },
    geraet.bilder ? (bild ? null : h("p", { class: "hinweis" }, "Zum Behalten oben einen Platz wählen und das Bild dort ablegen.")) : h("p", { class: "hinweis" }, ico("uhr"), h("span", {}, h("b", {}, "Leuchtet nur, solange Hirte offen ist."), " Beim nächsten Verbinden kommt es wieder.")),
    h("div", { class: "zeile" }, h("b", {}, Z.lichtwahl.size ? `${Z.lichtwahl.size} gewählt` : "Tasten wählen"), h("span", { class: "leise klein" }, "klicken oder aufziehen")),
    h("div", { class: "wahl", style: "grid-template-columns:repeat(3,1fr)" }, Object.entries(GRUPPEN).map(([n, g]) => h("button", { "data-f": "g" + n, "aria-pressed": String(g.length === Z.lichtwahl.size && g.every((i) => Z.lichtwahl.has(i))), onclick: () => { Z.lichtwahl = new Set(g); maleLichtseite(); } }, n))),
    h("div", { class: "farben" }, FARBEN.map(([n, f]) => h("button", { "data-f": n, style: "--f:" + f, "aria-label": n, title: n, onclick: () => faerbe(f) }, Z.farbe === f ? ico("ok") : "")), h("label", { title: "Eigene Farbe" }, ico("stift"), h("input", { type: "color", value: Z.farbe, "data-f": "eigen", "aria-label": "Eigene Farbe", onchange: (e) => faerbe(e.target.value) }))),
    h("button", { class: "knopf", "data-f": "ohne", disabled: ![...Z.lichtwahl].some((i) => Z.einzel.farben[i]), onclick: () => faerbe(null) }, "Farbe wegnehmen"),
    h("div", { class: "zeile kante" }, "Alle übrigen", h("div", { class: "seg" }, [["dunkel", "dunkel"], ["farbe", "Grundfarbe"]].map(([k, t]) => h("button", { "data-f": "r" + k, "aria-pressed": String((k === "farbe") === !!Z.einzel.rest), onclick: () => { Z.einzel.rest = k === "farbe" ? Z.einzel.rest ?? "#2a1a4a" : null; sendeEinzel(); male(); } }, t)))),
    Z.einzel.rest ? h("div", { class: "zeile" }, "Grundfarbe", h("span", { class: "farben", style: "grid-template-columns:64px" }, h("label", { style: `background:${Z.einzel.rest}` }, h("input", { type: "color", value: Z.einzel.rest, "data-f": "grund", "aria-label": "Grundfarbe", onchange: (e) => { Z.einzel.rest = e.target.value; sendeEinzel(); male(); } })))) : null));
  const css = (a) => `rgb(${a.join(" ")})`, r = (k, n, spur) => { const e = geraet.werte.get(k), w = wert(k); return e ? h("label", { class: "regler" }, n, h("input", { type: "range", min: e.a, max: e.b, value: w, "data-f": k, style: "--spur:" + spur, oninput: (x) => { x.target.parentElement.lastChild.value = x.target.value; setze(k, +x.target.value); } }), h("output", {}, String(w))) : null; };
  zeigen(h("div", { class: "rollt" }, bild ? h("p", { class: "hinweis" }, ico("licht"), h("span", {}, h("b", {}, `Bild ${bild} leuchtet.`), " Wer hier Effekt, Farbe, Sättigung oder Tempo wählt, kommt zurück zum Effekt.")) : null, h("div", { class: "wahl", style: "grid-template-columns:repeat(3,1fr)", role: "group", "aria-label": "Effekt" }, (geraet.info?.fx ?? []).map((e) => h("button", { "data-f": e, "aria-pressed": String(!bild && L.effect === e), onclick: () => waehleEffekt(e) }, effektname(e)))),
    r("rgb.hue", "Farbe", "linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)"), r("rgb.sat", "Sättigung", `linear-gradient(90deg,#ddd,${css(hsv(L.hue, 255, 255))})`), r("rgb.val", "Helligkeit", `linear-gradient(90deg,#1c0921,${css(hsv(L.hue, L.sat, 255))})`), r("rgb.speed", "Tempo", "var(--tief)"),
    h("h3", {}, "Verhalten"), werteliste("verhalten"), h("h3", {}, "Anzeigen"), werteliste("anzeige")));
}

// ---------- Makros: nur ein Hinweis ----------
export function maleMakros() {
  const m = Z.profile.filter((p) => p.makros.length);
  kopfzeile("makros", [h("div", { class: "vorschau" }, ico("warn"), "Diese Firmware kann keine Makros speichern.")], null, null); maleBrett("makros");
  fuelle("makros", h("div", { class: "rollt" }, h("h2", {}, "Makros kommen später"), hinweis("Dafür braucht die Tastatur eine eigene Firmware. Bis dahin gibt es hier nichts einzustellen."),
    m.length ? [h("h3", {}, "Schon in Profilen abgelegt"), h("ul", { class: "zeilen" }, m.map((p) => h("li", {}, h("span", { class: "kuerzen" }, p.name), h("span", { class: "status" }, mehrzahl(p.makros.length, "Makro", "Makros")))))] : null,
    h("p", { class: "hinweis" }, ico("schloss"), h("span", {}, h("b", {}, "Nie Passwörter in Makros."), " Sie stünden lesbar in jeder gesicherten Datei."))));
}

// ---------- Profile ----------
function neuesProfil() {
  if (!geraet.konsole && !geraet.lesbar) return melde("Erst die Tastatur verbinden", "anschluss");
  const mit = h("input", { type: "checkbox", checked: true }), teile = [geraet.lesbar && "Tasten", geraet.konsole && "Licht", geraet.licht.an && "einzelne Tasten", geraet.bilder?.used && "Lichtbilder"].filter(Boolean);
  namensfrage("Neues Profil", freierName("Profil"), "Anlegen", (name, farbe) => { const p = legeAn({ name, farbe, ...stand(mit.checked) }); if (!mit.checked || !Z.wartet.size) Z.aktiv = p.id; Z.blick = null; sichereListe(); melde("Profil angelegt"); male(); },
    { text: `Hält fest, was gerade gilt: ${teile.join(", ")}.${geraet.lesbar ? "" : " Tasten sind gesperrt und kommen nicht mit."}`, farben: PROFILFARBEN, farbe: Z.profile.length % 6, extra: Z.wartet.size && geraet.lesbar ? h("label", { class: "haken" }, mit, `${mehrzahl(Z.wartet.size, "wartende Änderung", "wartende Änderungen")} mitnehmen`) : null });
}
export function maleProfile() {
  const P = Z.profile, a = profil(Z.aktiv), b = profil(Z.blick) ?? a, u = new Map(P.map((p) => [p.id, unterschied(p)])), geaendert = a && geraet.verbunden && (anders(u.get(a.id)) > 0 || Z.wartet.size > 0), f = Z.profilfilter.toLowerCase(), l = P.filter((p) => p.name.toLowerCase().includes(f));
  const uebernimm = () => frage(`Stand in „${kurz(a.name, 40)}“ übernehmen?`, "Das Profil bekommt, was gerade auf der Tastatur gilt" + (Z.wartet.size ? ", samt wartender Änderungen." : "."), [["Übernehmen", () => { const s = stand(); Object.assign(a, { einstellungen: Object.keys(s.einstellungen).length ? s.einstellungen : a.einstellungen, tasten: s.tasten ?? a.tasten, bildtasten: s.tasten ? s.bildtasten : a.bildtasten, ...(geraet.bilder && { bilder: s.bilder, bild: s.bild }), einzeln: geraet.konsole ? s.einzeln : a.einzeln }); sichereListe(); melde("Profil aktualisiert"); male(); }]]);
  kopfzeile("profile", [h("div", { class: "zustand profilkopf" }, a ? [h("span", { class: "fleck", style: "--f:" + PROFILFARBEN[a.farbe][1] }), h("span", { class: "kuerzen" }, "Aktiv: " + a.name), geaendert ? h("span", { class: "a-verbindung art" }, ico("stift"), "geändert") : null] : "Kein Profil aktiv"), geaendert ? h("button", { class: "knopf still", "data-f": "uebernimm", onclick: uebernimm }, "Stand übernehmen") : null, h("button", { class: "knopf still", "data-f": "laden", onclick: waehleDatei }, ico("rein"), "Datei laden")],
    () => [b && [`„${kurz(b.name, 24)}“ als Datei`, "raus", () => ladeHerunter([b], null, b.name)], (P.length || Z.vorlagen.length || geraet.bilder?.used) && ["Alles als Datei sichern", "raus", () => ladeHerunter(P, Z.vorlagen, "komplett", geraet.bilder?.plaetze ?? null)], alteProfile().length && [`${mehrzahl(alteProfile().length, "altes Profil", "alte Profile")} übernehmen`, "rein", () => alteProfile(true)], b && null,
      b && ["Name und Farbe …", "stift", () => namensfrage("Name und Farbe", b.name, "Ändern", (n, fa) => { b.name = n === b.name ? n : freierName(n); b.farbe = fa; sichereListe(); male(); }, { farben: PROFILFARBEN, farbe: b.farbe })], b && ["Verdoppeln", "doppelt", () => { Z.blick = legeAn({ ...b, name: b.name + " Kopie" }).id; male(); }],
      b && ["Löschen …", "weg", () => frage(`„${kurz(b.name, 40)}“ löschen?`, "Das Profil verschwindet aus Hirte. Auf der Tastatur ändert sich nichts.", [["Löschen", () => { Z.profile = P.filter((p) => p !== b); if (Z.aktiv === b.id) Z.aktiv = null; Z.blick = null; sichereListe(); male(); }]]), true]].filter((x) => x !== false && x !== undefined && x !== 0 && x !== null || x === null).filter((x, i, l2) => x || (i && l2[i + 1])),
    { t: "Neues Profil", i: "plus", aus: geraet.schreibt, tu: neuesProfil });
  maleBrett("profile");
  const rest = (p) => { const x = u.get(p.id); if (p.id === Z.aktiv) return geaendert ? "geändert" : "aktiv"; if (!geraet.verbunden || (p.tasten && !x.tasten)) return p.tasten ? "" : "nur Licht"; return x.tasten?.length ? mehrzahlTasten(x.tasten.length) : anders(x) ? "nur Licht" : "gleich"; };
  const v = Z.blick && profil(Z.blick), uv = v && u.get(v.id);
  fuelle("profile", P.length > 8 ? h("div", { style: "padding:12px 14px 0" }, h("input", { class: "feld", "data-f": "pf", placeholder: `${P.length} Profile filtern`, "aria-label": "Profile filtern", value: Z.profilfilter, oninput: (e) => { Z.profilfilter = e.target.value; const s = e.target.selectionStart; maleProfile(); $("[data-f=pf]").setSelectionRange(s, s); } })) : null,
    h("div", { class: "rollt" }, !P.length ? [h("h2", {}, "Noch kein Profil"), hinweis("Ein Profil hält fest, was gerade gilt: Tasten, Licht, einzelne Farben und Lichtbilder. Später genügt ein Klick zum Wechseln.")] : l.length ? h("ul", { class: "liste" }, l.map((p) => h("li", { class: p === b ? "an" : "" }, h("button", { class: "name", title: p.name, "data-f": "p" + p.id, "aria-current": p.id === Z.aktiv ? "true" : null, onclick: () => { Z.blick = p.id === Z.aktiv ? null : p.id; maleProfile(); } }, h("span", { class: "fleck", style: "--f:" + PROFILFARBEN[p.farbe][1] }), h("span", { class: "t" }, p.name), h("span", { class: "r" }, rest(p))), h("button", { class: "knopf nackt rund", disabled: geraet.schreibt, "data-f": "x" + p.id, "aria-label": p.id === Z.aktiv ? `${p.name} noch einmal schreiben` : `Wechseln zu ${p.name}`, title: p.id === Z.aktiv ? "Profil wiederherstellen, schreibt nur Unterschiede" : "Wechseln, schreibt nur Unterschiede", onclick: () => wechsle(p.id) }, ico(p.id === Z.aktiv ? "zurueck" : "tausch"))))) : hinweis(`Kein Profil heißt so. Filter leeren zeigt alle ${P.length}.`),
      v && uv.werte?.length ? [h("h3", {}, "Licht wird anders"), h("ul", { class: "zeilen" }, uv.werte.map(({ k, alt, neu }) => h("li", {}, h("span", { class: "kuerzen" }, NAMEN[k].n), h("span", { class: "status" }, zeigWert(k, alt), ico("rechts"), zeigWert(k, neu)))))] : null,
      v && uv.bilder.length ? [h("h3", {}, "Lichtbilder werden anders"), h("ul", { class: "zeilen" }, uv.bilder.map((n) => h("li", {}, `Fn + ${n}`, h("span", { class: "status" }, minibildOderLeer(geraet.bilder.plaetze[n - 1]), ico("rechts"), minibildOderLeer(v.bilder[n - 1])))))] : null,
      v && uv.bleibt.length ? hinweis(`${fnListe(uv.bleibt)} ${uv.bleibt.length === 1 ? "bleibt" : "bleiben"} für die Lichtbilder: Das Profil ist älter und lässt sie leer.`) : null,
      v && geraet.konsole && !geraet.bilder && v.bilder?.some(Boolean) ? hinweis("Lichtbilder bleiben liegen: Diese Firmware kennt sie nicht.") : null,
      v && uv.weg.length ? hinweis(`Bleibt liegen: ${uv.weg.map((x) => `${NAMEN[x.k]?.n ?? x.k} (${x.grund})`).join(", ")}`) : null));
}
