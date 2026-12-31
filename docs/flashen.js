// Vorbereitung zum Flashen, in Schritten. Diese Seite liest nur: Sie öffnet die Tastatur nicht
// und sendet nichts an sie. Geflasht wird im WebFlasher des Firmware-Projekts.

import { h, ico, pixel, GATTER } from "./js/ui.js";

const VID = 0x320f, PID = 0x5055, UPDATE_SEITE = 0xffef;
const FLASHER = "https://jfiedelak.github.io/rainy75-sk75-zmk/flasher/";
// Dateinamen aus .github/workflows/release.yml des Projekts, Prüfsummen aus dem Release v0.5.1
const VARIANTEN = {
  iso: { datei: "sk75-iso-rf24g-combined.bin", sha: "1a1ca843dddd7e28630092738892e38ffa9aa9cd70720f3d05e89ee1ff1200ec" },
  ansi: { datei: "sk75-ansi-rf24g-combined.bin", sha: "cc6bb3490c2eb824701c2dcf9d7bf28cf6a1b67f5a3faaa99c421c85bc875828" },
};
const SPEICHER = "sk75-flashen";

const $ = (s) => document.querySelector(s);
const haken = [...document.querySelectorAll(".haken input")];
const radios = [...document.querySelectorAll(".optionen input")];
let geprueft = false; // bewusst nicht gemerkt: bei jedem Besuch neu prüfen
let weg = "erst";
const wo = { erst: 0, neu: 0 }; // offener Schritt je Weg

// Beurteilt nur, was der Browser ohne Zugriff auf das Gerät über es weiß
function beurteile(geraete) {
  if (!geraete.length) return ["unklar", "Keine Tastatur gewählt. Kabel anschließen, Funkschalter aus, dann noch einmal prüfen."];
  const sk75 = geraete.filter((d) => d.vendorId === VID && d.productId === PID);
  if (!sk75.length) {
    const d = geraete[0];
    const id = [d.vendorId, d.productId].map((n) => n.toString(16).toUpperCase().padStart(4, "0")).join(":");
    return ["passt-nicht", `Gewählt ist ${id}, erwartet wird 320F:5055 (per Kabel, nicht der Funk-Empfänger).`];
  }
  const seiten = sk75.flatMap((d) => d.collections.map((c) => c.usagePage));
  if (seiten.includes(UPDATE_SEITE)) return ["passt", "USB-ID 320F:5055 und Update-Schnittstelle 0xFFEF gefunden."];
  if (!seiten.length) return ["unklar", "USB-ID stimmt, aber der Browser zeigt keine Schnittstellen. Neu anstecken und noch einmal prüfen."];
  return ["passt-nicht", "USB-ID stimmt, aber die Update-Schnittstelle 0xFFEF fehlt. Der WebFlasher kann hier nicht arbeiten."];
}

// Farbe steht nie allein: immer Zeichen und Wort
const ART = { passt: ["Passt", "ok", "gut"], "passt-nicht": ["Passt nicht", "zu", "schlecht"], unklar: ["Unklar", "warn", "offen"] };
function zeigeStand(box, art, wort, satz) {
  const [, zeichen, farbe] = ART[art];
  box.className = "zustand " + farbe;
  box.querySelector("svg")?.remove();
  box.prepend(ico(zeichen));
  box.querySelector("strong").textContent = wort;
  box.querySelector("span").textContent = satz;
}

async function pruefe() {
  let stand;
  try {
    let geraete = await navigator.hid.requestDevice({ filters: [{ vendorId: VID }] });
    if (geraete.length) {
      // Alle Schnittstellen desselben Geräts mitnehmen
      const alle = await navigator.hid.getDevices();
      const { vendorId, productId } = geraete[0];
      geraete = [...new Set([...geraete, ...alle.filter((d) => d.vendorId === vendorId && d.productId === productId)])];
    }
    stand = beurteile(geraete);
  } catch (e) {
    stand = ["unklar", `Prüfen ging nicht: ${e?.message || e}`];
  }
  const [art, satz] = stand;
  zeigeStand($("#ergebnis"), art, ART[art][0], satz);
  $("#ergebnis").hidden = false;
  geprueft = art === "passt";
  freigabe();
}

const antwort = (frage) => radios.find((r) => r.name === frage && r.checked)?.value;
// ISO oder ANSI nur, wenn beide Merkmale dasselbe sagen
const variante = () => (antwort("enter") === antwort("kleiner") ? antwort("enter") : undefined);

function zeigeDatei() {
  const art = variante();
  const box = $("#bauform");
  box.hidden = !(antwort("enter") && antwort("kleiner"));
  zeigeStand(box, art ? "passt" : "unklar", art ? art.toUpperCase() : "Unklar", art ? "" : "Enter-Taste und <>-Taste passen nicht zusammen. Noch einmal an der Tastatur nachsehen.");
  $("#iso-hinweis").hidden = art !== "iso";
  const v = VARIANTEN[art];
  $("#datei-info").hidden = !v;
  for (const n of document.querySelectorAll(".firmware")) n.textContent = v ? v.datei : "…-combined.bin (Bauform oben wählen)";
  if (v) $("#summe").textContent = v.sha;
}

// Welche Schritte nachweislich erledigt sind. Was im WebFlasher passiert, sieht diese Seite nicht.
const erledigt = () => ({ erst: [geprueft, !!variante(), haken.every((h) => h.checked)], neu: [] });

// Der Link steht nur dann im Dokument, wenn alles erledigt ist
function freigabe() {
  const fertig = erledigt().erst;
  const offen = ["Check", "Bauform", "Checkliste"].filter((_, i) => !fertig[i]);
  const box = $("#freigabe");
  if (offen.length) box.replaceChildren(h("p", { class: "vorschau" }, ico("schloss"), `Noch offen: ${offen.join(" · ")}`));
  else box.replaceChildren(h("a", { class: "knopf haupt", href: FLASHER, target: "_blank", rel: "noopener noreferrer" }, ico("offen"), "WebFlasher öffnen"));
  $("#gatter").replaceChildren(pixel(offen.length ? GATTER.zu : GATTER.auf, 4), h("small", {}, offen.length ? "WebFlasher zu" : "WebFlasher frei"));
  $("#pruefen").classList.toggle("haupt", !geprueft);
  zeigeStufen();
}

/* ---------- Schritte ---------- */
const blaetter = (w) => [...document.querySelectorAll(`#weg-${w} [data-schritt]`)];

function baueStufen(w) {
  const alle = blaetter(w);
  $(`#weg-${w} .stufen`).replaceChildren(...alle.map((s, i) => h("li", {}, h("button", { onclick: () => geheZu(i) },
    h("span", { class: "nr pixel" }, String(i + 1)), h("span", { class: "name" }, s.dataset.schritt), h("span", { class: "haekchen" })))));
  alle.forEach((s, i) => {
    const h2 = s.querySelector("h2");
    s.querySelector(".stufenkopf").prepend(h("div", {}, h("p", { class: "klein leise" }, `Schritt ${i + 1} von ${alle.length}`), h2));
    if (i < alle.length - 1) s.querySelector(".tun").append(h("button", { class: "knopf weiter", onclick: () => geheZu(i + 1) }, "Weiter", ico("rechts")));
    if (i > 0) s.append(h("button", { class: "knopf nackt zurueck", onclick: () => geheZu(i - 1) }, ico("links"), "Zurück"));
  });
}

function zeigeStufen() {
  for (const w of ["erst", "neu"]) {
    const fertig = erledigt()[w];
    $(`#weg-${w}`).hidden = w !== weg;
    blaetter(w).forEach((s, i) => {
      s.hidden = i !== wo[w];
      const knopf = $(`#weg-${w} .stufen`).children[i].firstChild;
      if (i === wo[w]) knopf.setAttribute("aria-current", "step"); else knopf.removeAttribute("aria-current");
      knopf.classList.toggle("fertig", !!fertig[i]);
      knopf.querySelector(".haekchen").replaceChildren(...(fertig[i] ? [ico("ok")] : []));
      knopf.setAttribute("aria-label", `Schritt ${i + 1}: ${s.dataset.schritt}${fertig[i] ? ", erledigt" : ""}`);
      // Hauptknopf ist „Weiter“, wenn der Schritt nichts anderes verlangt oder erledigt ist. Vor der Bridge zählt der WebFlasher.
      s.querySelector(".weiter")?.classList.toggle("haupt", w === "erst" && i < 3 ? !!fertig[i] : !(w === "erst" && i === 3));
    });
  }
  for (const b of document.querySelectorAll("[data-weg]")) b.setAttribute("aria-pressed", String(b.dataset.weg === weg));
}

function geheZu(i) {
  wo[weg] = i;
  merken();
  zeigeStufen();
  blaetter(weg)[i].querySelector("h2").focus({ preventScroll: true });
  $(`#weg-${weg}`).scrollIntoView({ block: "nearest" });
}

function merken() {
  try {
    localStorage.setItem(SPEICHER, JSON.stringify({ enter: antwort("enter"), kleiner: antwort("kleiner"), haken: haken.filter((h) => h.checked).map((h) => h.name), weg, wo }));
  } catch {} // ohne Speicher gelten die Haken bis zum Neuladen
}
function erinnern() {
  try {
    const s = JSON.parse(localStorage.getItem(SPEICHER)) || {};
    for (const r of radios) r.checked = r.value === s[r.name];
    for (const h of haken) h.checked = !!s.haken?.includes(h.name);
    if (s.weg === "neu") weg = "neu";
    for (const w of ["erst", "neu"]) if (Number.isInteger(s.wo?.[w]) && blaetter(w)[s.wo[w]]) wo[w] = s.wo[w];
  } catch {}
}

$("#heim").prepend(ico("zurueck"));
for (const n of document.querySelectorAll("[data-ico]")) {
  // Text in ein Element fassen, damit er neben dem Zeichen als Ganzes umbricht
  const inhalt = n.children.length === 1 && n.firstElementChild.matches("span") && n.textContent === n.firstElementChild.textContent ? n.firstElementChild : h("span", {}, ...n.childNodes);
  n.replaceChildren(ico(n.dataset.ico), inhalt);
}
baueStufen("erst");
baueStufen("neu");
for (const n of [...radios, ...haken]) n.addEventListener("change", () => { merken(); zeigeDatei(); freigabe(); });
for (const b of document.querySelectorAll("[data-weg]")) b.addEventListener("click", () => { weg = b.dataset.weg; merken(); zeigeStufen(); });
$("#pruefen").addEventListener("click", pruefe);
erinnern();
zeigeDatei();
freigabe();
if (!("hid" in navigator)) { $("#pruefen").disabled = true; $("#kein-hid").hidden = false; }
