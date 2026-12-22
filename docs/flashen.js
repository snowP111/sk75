// Vorbereitung zum Flashen. Diese Seite liest nur: Sie öffnet die Tastatur nicht
// und sendet nichts an sie. Geflasht wird im WebFlasher des Firmware-Projekts.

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
const radios = [...document.querySelectorAll(".wahl input")];
let geprueft = false; // bewusst nicht gemerkt: bei jedem Besuch neu prüfen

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

const TITEL = { passt: "Passt", "passt-nicht": "Passt nicht", unklar: "Unklar" };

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
  const box = $("#ergebnis");
  box.className = "ergebnis " + art;
  box.querySelector("strong").textContent = TITEL[art];
  box.querySelector("span").textContent = satz;
  box.hidden = false;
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
  box.className = "ergebnis " + (art ? "passt" : "unklar");
  box.querySelector("strong").textContent = art ? art.toUpperCase() : "Unklar";
  box.querySelector("span").textContent = art ? "" : "Enter-Taste und <>-Taste passen nicht zusammen. Noch einmal an der Tastatur nachsehen.";
  $("#iso-hinweis").hidden = art !== "iso";
  const v = VARIANTEN[art];
  $("#datei-info").hidden = !v;
  for (const n of document.querySelectorAll(".firmware")) n.textContent = v ? v.datei : "…-combined.bin (Bauform oben wählen)";
  if (v) $("#summe").textContent = v.sha;
}

// Der Link steht nur dann im Dokument, wenn alles erledigt ist
function freigabe() {
  const offen = [
    !geprueft && "Check",
    !variante() && "Bauform",
    haken.some((h) => !h.checked) && "Checkliste",
  ].filter(Boolean);
  const box = $("#freigabe");
  if (offen.length) box.replaceChildren(Object.assign(document.createElement("p"), { className: "gedaempft", textContent: `Noch offen: ${offen.join(" · ")}` }));
  else box.replaceChildren(Object.assign(document.createElement("a"), { className: "knopf haupt", href: FLASHER, target: "_blank", rel: "noopener noreferrer", textContent: "WebFlasher öffnen →" }));
  $("#pruefen").classList.toggle("haupt", !geprueft);
}

function merken() {
  try {
    localStorage.setItem(SPEICHER, JSON.stringify({ enter: antwort("enter"), kleiner: antwort("kleiner"), haken: haken.filter((h) => h.checked).map((h) => h.name) }));
  } catch {} // ohne Speicher gelten die Haken bis zum Neuladen
}
function erinnern() {
  try {
    const s = JSON.parse(localStorage.getItem(SPEICHER)) || {};
    for (const r of radios) r.checked = r.value === s[r.name];
    for (const h of haken) h.checked = !!s.haken?.includes(h.name);
  } catch {}
}

for (const n of [...radios, ...haken]) n.addEventListener("change", () => { merken(); zeigeDatei(); freigabe(); });
$("#pruefen").addEventListener("click", pruefe);
erinnern();
zeigeDatei();
freigabe();
if (!("hid" in navigator)) { $("#pruefen").disabled = true; $("#kein-hid").hidden = false; }
