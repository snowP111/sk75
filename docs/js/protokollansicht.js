// Das Protokoll unten: Zeilen, Filter, Aufschlüsselung und Rohdaten eines Pakets.
import { $, h, ico, ARTEN, ARTZ, art, zeit } from "./ui.js";
import { protokoll } from "./zustand.js";

const P = { text: "", arten: new Set(Object.keys(ARTEN)), wahl: null, halt: false }; let geplant = 0;
const gross = () => $("#proto").classList.contains("gross");
export function planeLog() { if (!geplant && !P.halt) geplant = requestAnimationFrame(() => { geplant = 0; maleLog(); }); }
function passt(z) {
  if (!P.arten.has(z.art)) return false;
  return P.text.toLowerCase().split(/\s+/).filter(Boolean).every((w) => {
    const m = /^(art|gruppe|ms)([:>])(.+)$/.exec(w);
    if (m) return m[1] === "art" ? z.art.startsWith(m[3]) : m[1] === "gruppe" ? String(z.gruppe) === m[3] : z.ms > +m[3];
    return `${z.nr} ${z.dienst} ${z.befehl} ${z.inhalt} ${ARTEN[z.art]}`.toLowerCase().includes(w);
  });
}
function filterzeile() {
  const f = $("#filter");
  if (!f.firstChild) f.append(h("input", { class: "feld", placeholder: "Filter, z. B. hue, gruppe:67, ms>15", "aria-label": "Protokoll filtern", spellcheck: "false", oninput: (e) => { P.text = e.target.value; maleLog(); } }), h("span", { id: "arten", style: "display:flex" }), h("span", { class: "dehn" }), h("span", { class: "leise klein", id: "zaehler" }),
    h("button", { class: "knopf nackt rund", id: "pause", onclick: () => { P.halt = !P.halt; maleLog(); } }), h("button", { class: "knopf nackt", id: "gross", onclick: () => protoHoehe(gross() ? 0 : "auto") }));
  const arten = $("#arten"), zahl = Object.fromEntries(Object.keys(ARTEN).map((a) => [a, 0])); for (const z of protokoll.zeilen) zahl[z.art]++;
  if (!arten.firstChild) arten.append(...Object.keys(ARTEN).map((a) => h("button", { class: "art a-" + a, title: "ein- und ausblenden", onclick: () => { P.arten.has(a) ? P.arten.delete(a) : P.arten.add(a); maleLog(); } }, ico(ARTZ[a]), ARTEN[a], h("span", { class: "pixel" }))));
  Object.keys(ARTEN).forEach((a, i) => { arten.children[i].setAttribute("aria-pressed", String(P.arten.has(a))); arten.children[i].lastChild.textContent = zahl[a]; });
  const g = gross(), kn = $("#gross"); if (kn.dataset.g !== String(g)) { kn.dataset.g = g; kn.replaceChildren(ico(g ? "kleiner" : "gross"), g ? "Verkleinern" : "Aufziehen"); }
  const p = $("#pause"); if (p.dataset.h !== String(P.halt)) { p.dataset.h = P.halt; p.replaceChildren(ico(P.halt ? "rechts" : "pause")); p.setAttribute("aria-label", P.halt ? "Protokoll fortsetzen" : "Protokoll anhalten"); p.title = P.halt ? "Fortsetzen" : "Anhalten"; }
}
export function maleLog() {
  const g = gross(), l = protokoll.zeilen.filter(passt), pl = $("#pl"), unten = pl.scrollTop + pl.clientHeight > pl.scrollHeight - 40 || !pl.firstChild;
  filterzeile(); $("#zaehler").textContent = l.length === protokoll.zeilen.length ? `${l.length} Pakete` : `${l.length} von ${protokoll.zeilen.length}`;
  pl.replaceChildren(...[g ? h("div", { class: "pz kopfz", role: "presentation" }, ["Nr.", "Zeit", "Richtung", "Art", "Dienst", "Befehl", "Inhalt", "Antwort"].map((x) => h("span", {}, x))) : null,
    ...l.map((z) => h("div", { class: `pz t-${z.art}${z.art === "fehler" ? " fehlerz" : ""}${g && z.nr === P.wahl ? " an" : ""}`, role: "option", id: "z" + z.nr, "aria-selected": String(z.nr === P.wahl), onclick: () => { P.wahl = z.nr; g ? maleLog() : protoHoehe("auto"); } },
      h("span", {}, String(z.nr)), h("span", {}, zeit(z.zeit, true)), h("span", {}, ico(z.ein ? "links" : "rechts"), z.ein ? " von" : " an"), h("span", {}, art(z.art)), h("span", {}, z.dienst), h("span", {}, z.befehl), h("span", {}, (z.mal > 1 ? `${z.mal}×  ` : "") + z.inhalt), h("span", {}, z.ms ? z.ms + " ms" : ""))),
    l.length ? null : h("div", { class: "leer" }, protokoll.zeilen.length ? "Nichts passt zum Filter. Filter leeren zeigt alles." : "Noch kein Paket gesendet.")].filter(Boolean));
  if (g && P.wahl && l.some((z) => z.nr === P.wahl)) { pl.setAttribute("aria-activedescendant", "z" + P.wahl); $("#z" + P.wahl)?.scrollIntoView({ block: "nearest" }); }
  else { pl.removeAttribute("aria-activedescendant"); if (unten) pl.scrollTop = 1e7; }
  if (g) detail(protokoll.zeilen.find((z) => z.nr === P.wahl) ?? l.at(-1));
}
function detail(z) {
  const d = $("#detail"); if (!z) return d.replaceChildren();
  const by = [...z.bytes.slice(0, 1024)], reihen = [], felder = z.felder();
  for (let i = 0; i < by.length; i += 16) { const t = by.slice(i, i + 16); reihen.push(h("span", { class: "adr" }, i.toString(16).padStart(4, "0").toUpperCase()), h("span", {}, t.map((b, j) => h("i", { "data-b": i + j }, b.toString(16).padStart(2, "0").toUpperCase()))), h("span", {}, t.map((b) => (b > 31 && b < 127 ? String.fromCharCode(b) : "·")).join(""))); }
  const zeig = (li, a, b) => { d.querySelectorAll(".an").forEach((x) => x.classList.remove("an")); li.classList.add("an"); d.querySelectorAll("[data-b]").forEach((x) => x.classList.toggle("an", +x.dataset.b >= a && +x.dataset.b < b)); };
  const baum = h("ul", { class: "baum" }, felder.map(([n, w, a, b]) => { const li = h("li", { class: /^Inhalt|^Meldung/.test(n) ? "breit" : "", onpointerenter: () => zeig(li, a, b) }, h("span", {}, n), h("span", { style: "overflow-wrap:anywhere" }, w || "–")); return li; }));
  d.replaceChildren(h("div", {}, h("div", { style: "padding:0 10px 4px" }, h("b", {}, `Nr. ${z.nr} · ${z.befehl}`), h("span", { class: "leise" }, z.ein ? " · von der Tastatur" : " · an die Tastatur")), baum),
    h("div", {}, h("div", { style: "padding-bottom:4px" }, h("b", {}, `${z.bytes.length} Byte`), h("span", { class: "leise" }, z.was ? " · " + z.was : " · kein Paket")), h("div", { class: "hex" }, reihen), z.bytes.length > 1024 ? h("div", { class: "leise" }, `${z.bytes.length - 1024} weitere Byte`) : null));
  const i = felder.findIndex(([n]) => /^Inhalt|^Meldung/.test(n)); if (i >= 0) zeig(baum.children[i], felder[i][2], felder[i][3]);
}
export function protoHoehe(x) {
  const max = innerHeight - 52 - 62 - 80 - 60, v = x === "auto" ? Math.min(max, Math.max(340, innerHeight - 52 - 52 - 62 - 80 - 68 - 6.1 * Math.max(38, innerHeight * .05))) : x ? Math.max(126, Math.min(max, x)) : innerHeight <= 820 ? 126 : 174;
  document.documentElement.style.setProperty("--proto", Math.round(v) + "px"); const g = v > 280;
  $("#proto").classList.toggle("gross", g); if (g) P.wahl ??= protokoll.zeilen.at(-1)?.nr ?? null; else P.wahl = null;
  maleLog(); if (!g) $("#pl").scrollTop = 1e7;
}
$("#pl").addEventListener("keydown", (e) => { const r = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!r) return; e.preventDefault(); const l = protokoll.zeilen.filter(passt), i = l.findIndex((z) => z.nr === P.wahl), z = l[Math.max(0, Math.min(l.length - 1, i < 0 ? l.length - 1 : i + r))]; if (z) { P.wahl = z.nr; maleLog(); } });
{
  const z = $("#ziehen"); let s;
  z.addEventListener("pointerdown", (e) => { s = [e.clientY, $("#proto").offsetHeight]; z.setPointerCapture(e.pointerId); });
  z.addEventListener("pointermove", (e) => s && protoHoehe(s[1] + s[0] - e.clientY));
  for (const n of ["pointerup", "pointercancel"]) z.addEventListener(n, () => (s = null));
  z.addEventListener("dblclick", () => protoHoehe(gross() ? 0 : "auto"));
  z.addEventListener("keydown", (e) => { const d = { ArrowUp: 48, ArrowDown: -48 }[e.key]; if (d) { e.preventDefault(); protoHoehe($("#proto").offsetHeight + d); } });
}
addEventListener("resize", () => { if (gross()) protoHoehe("auto"); });
protokoll.beiNeu = planeLog;
