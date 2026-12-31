// Dateien: herunterladen, laden, prüfen, jeden Unterschied zeigen, dann erst ablegen oder schreiben.
import { $, h, ico, art, melde, frage, mehrzahl } from "./ui.js";
import { alsText, dateiname, liesDatei, warnungen } from "./profile.js";
import { istAlt, ausAlt } from "./alt.js";
import { NAMEN, zeigWert } from "./einstellungen.js";
import { T } from "./tastatur.js";
import { DURCH } from "./belegung.js";
import { NUMMERN, fnListe, gleichesBild } from "./bilder.js";
import { minibild } from "./bilderansicht.js";
import { Z, geraet, zeig, male, legeAn, unterschied, wechsle, sichereVorlagen, mehrzahlTasten, legeBild, bildAuf } from "./zustand.js";

export const waehleDatei = () => { const w = $("#dateiwahl"); w.value = ""; w.click(); };
export function ladeHerunter(profile, vorlagen, name, bilder = null) {
  const url = URL.createObjectURL(new Blob([alsText(profile, vorlagen, geraet.verhalten, bilder)], { type: "application/json" })), a = h("a", { href: url, download: dateiname(name) });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10_000); melde("Datei gesichert");
}
// Profile des früheren Treibers liegen noch im Browser
export function alteProfile(uebernehmen = false) {
  let l = []; try { l = JSON.parse(localStorage.getItem("sk75-profile") || "[]"); } catch { /* gesperrt oder kaputt */ }
  l = (Array.isArray(l) ? l : []).filter((p) => typeof p?.name === "string" && istAlt(p.daten));
  if (uebernehmen && l.length) try { const r = l.map((p) => ausAlt(p.daten, p.name)); zeige("Profile des früheren Treibers", { profile: r.map((x) => x.profil), vorlagen: [], hinweise: r.flatMap((x) => x.hinweise.map((t) => `${x.profil.name}: ${t}`)) }); } catch (e) { fehler("Alte Profile", e); }
  return l;
}
const fehler = (name, e) => frage("Datei passt nicht", `${name}: ${e.message} An der Tastatur wurde nichts geändert.`, [["Andere Datei", waehleDatei]], { abbrechen: "Schließen" });
export async function lade(datei) {
  if (!datei) return;
  try {
    if (datei.size > 8e6) throw new Error("Die Datei ist zu groß für eine Hirte-Datei.");
    const roh = await datei.text(); let d = null; try { d = JSON.parse(roh); } catch { /* liesDatei erklärt es */ }
    if (istAlt(d)) { const r = ausAlt(d, datei.name.replace(/\.json$/i, "")); zeige(datei.name, { profile: [r.profil], vorlagen: [], hinweise: r.hinweise }, "Sicherung des früheren Treibers, für diese Firmware übersetzt."); }
    else zeige(datei.name, liesDatei(roh));
  } catch (e) { fehler(datei.name, e); }
}
const SCHRITT = { text: (v) => ["tippt ", h("code", {}, v)], taste: (v) => `drückt ${v}`, halten: (v) => `hält ${v}`, loslassen: (v) => `lässt ${v} los`, pause: (v) => `wartet ${v} ms` };

const bilderreihe = (l) => h("div", { class: "bilderreihe" }, l.map((b, i) => b && h("span", {}, minibild(b), `Fn + ${i + 1}`)));
function zeige(name, { profile, vorlagen, bilder = null, hinweise }, art0 = "Datei aus Hirte.") {
  const d = $("#datei"), an = new Set(profile.keys()), vor = { an: vorlagen.length > 0 }; let blick = 0;
  // Einzelne Lichtbilder aus „Alles als Datei“: Nur belegte Plätze kommen zurück. Würde etwas ersetzt, ist der Haken erst einmal aus.
  const da = bilder ? NUMMERN.filter((n) => bilder[n - 1]) : [], ersetzt = da.filter((n) => bildAuf(n) && !gleichesBild(bildAuf(n), bilder[n - 1])), mitBildern = { an: !!da.length && !!geraet.bilder && !ersetzt.length };
  const knopf = h("button", { class: "knopf haupt" }), beide = h("button", { class: "knopf" }), links = h("section", {}), rechts = h("section", {});
  const ablegen = () => { const neu = [...an].sort((a, b) => b - a).map((i) => legeAn(profile[i])); if (vor.an) { Z.vorlagen.unshift(...vorlagen); sichereVorlagen(); } d.close(); melde([neu.length && mehrzahl(neu.length, "Profil abgelegt", "Profile abgelegt"), vor.an && mehrzahl(vorlagen.length, "Vorlage", "Vorlagen")].filter(Boolean).join(", ")); male(); return neu; };
  const legeBilder = async () => { if (mitBildern.an && geraet.bilder) for (const n of da) await legeBild(n, bilder[n - 1]); };
  knopf.onclick = () => { const eins = an.size === 1 && geraet.verbunden, neu = ablegen(); legeBilder().then(() => { if (eins) wechsle(neu[0].id, { gesagt: true }); }); }; beide.onclick = () => { ablegen(); legeBilder(); };
  const diff = (l) => h("ul", { class: "unter" }, l.map(([a, b, c]) => h("li", {}, h("span", {}, a), h("span", { class: "weg" }, b), ico("rechts"), h("span", {}, c))));
  function zeichne() {
    const eins = an.size === 1 && geraet.verbunden, nichts = !an.size && !vor.an && !mitBildern.an;
    knopf.textContent = eins ? "Ablegen und wechseln" : "Ablegen"; knopf.disabled = nichts; beide.textContent = "Nur ablegen"; beide.hidden = !eins;
    const p = profile[blick], u = p && unterschied(p), teile = [];
    if (profile.length) teile.push(h("ul", { class: "liste" }, profile.map((x, i) => h("li", { class: i === blick && profile.length > 1 ? "an" : "" }, h("label", { class: "haken", style: "flex:none;padding-left:10px" }, h("input", { type: "checkbox", checked: an.has(i), "aria-label": `${x.name} übernehmen`, onchange: (e) => { e.target.checked ? an.add(i) : an.delete(i); zeichne(); } })), h("button", { class: "name", title: x.name, onclick: () => { blick = i; zeichne(); } }, h("span", { class: "t" }, x.name))))));
    if (p) {
      const ti = u.tasten, w = u.werte, einzeln = p.einzeln ? mehrzahlTasten(Object.keys(p.einzeln.farben).length) + " mit eigener Farbe" : null;
      teile.push(h("h3", {}, art("tasten"), !p.tasten ? "keine in diesem Profil" : ti ? `${ti.length} anders, ${p.tasten.length * 82 - Math.min(ti.length, p.tasten.length * 82)} gleich` : `${p.tasten.length} Ebenen, Vergleich erst nach Fn + Esc`));
      teile.push(diff((ti ?? (p.tasten ?? []).flatMap((e, n) => e.map((b, i) => ({ e: n, p: i, alt: null, b }))).filter((x) => x.b.v && x.b.v !== "Transparent")).map((x) => [`${T[x.p].l} · Ebene ${x.e + 1}`, ti ? zeig(x.alt ?? DURCH).t : "?", zeig(x.b).t])));
      if (u.bleibt.length) teile.push(h("p", { class: "hinweis" }, ico("licht"), h("span", {}, h("b", {}, `${fnListe(u.bleibt)} ${u.bleibt.length === 1 ? "bleibt" : "bleiben"}.`), " Die Datei ist älter als die Lichtbilder und lässt sie leer. Auf der Tastatur schalten sie jetzt die Bilder.")));
      const wl = w ? w.map((x) => [NAMEN[x.k].n, zeigWert(x.k, x.alt), zeigWert(x.k, x.neu)]) : Object.entries(p.einstellungen).map(([k, x]) => [NAMEN[k]?.n ?? k, "?", zeigWert(k, x)]);
      teile.push(h("h3", {}, art("licht"), w ? `${w.length} anders` : "Vergleich erst mit Verbindung"), diff(wl), einzeln ? h("p", { class: "hinweis" }, einzeln) : null);
      if (p.bilder?.some(Boolean)) teile.push(h("h3", {}, art("licht", "Lichtbilder"), geraet.bilder ? (u.bilder.length ? `${fnListe(u.bilder)} anders` : "alle gleich") : geraet.konsole ? "kann diese Firmware nicht" : "Vergleich erst mit Verbindung"), bilderreihe(p.bilder));
      if (u.weg.length) teile.push(h("p", { class: "warn" }, ico("warn"), `Übersprungen: ${u.weg.map((x) => `${NAMEN[x.k]?.n ?? x.k} (${x.grund})`).join(", ")}`));
    }
    if (vorlagen.length) teile.push(h("label", { class: "haken" }, h("input", { type: "checkbox", checked: vor.an, onchange: (e) => { vor.an = e.target.checked; zeichne(); } }), `${mehrzahl(vorlagen.length, "Lichtvorlage", "Lichtvorlagen")}: ${vorlagen.map((v) => v.name).join(", ")}`));
    if (da.length) teile.push(h("label", { class: "haken" }, h("input", { type: "checkbox", checked: mitBildern.an, disabled: !geraet.bilder, "data-f": "dbilder", onchange: (e) => { mitBildern.an = e.target.checked; zeichne(); } }), h("span", {}, `Lichtbilder auf die Tastatur legen: ${fnListe(da)}`, h("small", { class: "block0" }, !geraet.bilder ? "geht erst, wenn eine Tastatur mit Lichtbildern verbunden ist" : ersetzt.length ? `ersetzt, was jetzt auf ${fnListe(ersetzt)} liegt` : "ersetzt nichts"))), bilderreihe(bilder));
    const m = profile.flatMap((x, i) => (an.has(i) || i === blick ? x.makros.map((y) => [y, x]) : []));
    links.replaceChildren(...teile.filter(Boolean));
    rechts.replaceChildren(...[h("h3", {}, ico("makros"), m.length ? "Makros, vollständiger Inhalt" : "Keine Makros in der Auswahl"), ...m.map(([y, x]) => h("div", { class: "mk" }, h("p", {}, h("b", {}, y.name), h("span", { class: "leise" }, [y.ausloeser, profile.length > 1 ? x.name : null].filter(Boolean).map((t) => ` · ${t}`))), h("ol", {}, y.schritte.map((s, j) => { const [[a, v]] = Object.entries(s); return h("li", {}, `${j + 1}  `, SCHRITT[a](v)); })), warnungen(y).map((t) => h("p", { class: "warn" }, ico("warn"), t)))),
      m.length ? h("p", { class: "hinweis", style: "margin-top:12px" }, ico("warn"), h("span", {}, h("b", {}, "Ein fremdes Makro ist ein Programm, das tippt."), " Diese Firmware kann noch keine Makros, Hirte legt sie nur im Profil ab.")) : null,
      hinweise.length ? [h("h3", {}, ico("warn"), "Passt nicht zu dieser Firmware"), h("ul", { class: "zeilen" }, hinweise.map((t) => h("li", {}, t)))] : null].flat().filter(Boolean));
  }
  zeichne();
  d.replaceChildren(h("div", { class: "inh", style: "padding-bottom:16px" }, h("h2", { style: "overflow-wrap:anywhere" }, name), h("p", {}, `${art0} Geprüft: ${mehrzahl(profile.length, "Profil", "Profile")}${vorlagen.length ? `, ${mehrzahl(vorlagen.length, "Vorlage", "Vorlagen")}` : ""}${da.length ? `, ${mehrzahl(da.length, "Lichtbild", "Lichtbilder")}` : ""}. Noch ist nichts geschrieben.`)), h("div", { class: "zwei" }, links, rechts), h("div", { class: "reihe" }, h("button", { class: "knopf nackt", autofocus: true, onclick: () => d.close() }, "Abbrechen"), beide, knopf));
  if (!d.open) d.showModal();
}
$("#dateiwahl").addEventListener("change", (e) => lade(e.target.files[0]));
addEventListener("dragover", (e) => { if (e.dataTransfer?.types.includes("Files")) { e.preventDefault(); document.body.classList.add("wirft"); } });
addEventListener("dragleave", (e) => { if (!e.relatedTarget) document.body.classList.remove("wirft"); });
addEventListener("drop", (e) => { if (!e.dataTransfer?.files.length) return; e.preventDefault(); document.body.classList.remove("wirft"); lade(e.dataTransfer.files[0]); });
