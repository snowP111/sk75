// Bausteine der Oberfläche. Text kommt immer als Textknoten in die Seite, nie als HTML.

export const $ = (s, w = document) => w.querySelector(s);
const NS = "http://www.w3.org/2000/svg";
export function h(tag, attr, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "style") e.style.cssText = v;
    else if (k === "value" && tag !== "option") e.value = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  if (tag === "button" && !e.hasAttribute("type")) e.type = "button";
  e.append(...kinder.flat(9).filter((x) => x != null && x !== false));
  return e;
}
export const STRG = /Mac/.test(navigator.platform) ? "Cmd" : "Strg";
export const ruhig = matchMedia("(prefers-reduced-motion: reduce)");
export const kurz = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
const zz = (n, l = 2) => String(n).padStart(l, "0");
export const zeit = (d = new Date(), ms) => `${zz(d.getHours())}:${zz(d.getMinutes())}:${zz(d.getSeconds())}` + (ms ? "," + zz(d.getMilliseconds(), 3) : "");
export const mehrzahl = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;

/* ---------- Zeichen ---------- */
export const PFADE = {
  anschluss: "M8 3v5M16 3v5M5 8h14v3a7 7 0 0 1-14 0zM12 18v3",
  tasten: "M4 4h16v16H4zM8 7.5h8v7H8z",
  licht: "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10M12 1.8v2M12 20.2v2M1.8 12h2M20.2 12h2M4.8 4.8l1.4 1.4M17.8 17.8l1.4 1.4M4.8 19.2l1.4-1.4M17.8 6.2l1.4-1.4",
  makros: "M4 6h9M4 12h16M4 18h6M17 3.5v5M14.5 6h5M14 18h6",
  profile: "M12 3l9 5-9 5-9-5zM3 12.5l9 5 9-5M3 17l9 5 9-5",
  suche: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5L21 21",
  zurueck: "M8 5L3.5 9.5 8 14M3.5 9.5H14a5.5 5.5 0 0 1 0 11h-3",
  vor: "M16 5l4.5 4.5L16 14M20.5 9.5H10a5.5 5.5 0 0 0 0 11h3",
  mehr: "M5 12h.01M12 12h.01M19 12h.01", ok: "M4.5 12.5l5 5L19.5 7", zu: "M6 6l12 12M18 6L6 18",
  warn: "M12 3.5L22 20.5H2zM12 10v4.5M12 17.6v.01", schloss: "M5 11h14v10H5zM8 11V7.5a4 4 0 0 1 8 0V11",
  offen: "M5 11h14v10H5zM8 11V7.5a4 4 0 0 1 7.6-1.7", links: "M20 12H4M10 6l-6 6 6 6", rechts: "M4 12h16M14 6l6 6-6 6",
  hoch: "M12 20V4M6 10l6-6 6 6", runter: "M12 4v16M6 14l6 6 6-6", uhr: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5.5l3.5 2",
  gross: "M4 14l8-8 8 8M4 20h16", kleiner: "M4 6l8 8 8-8M4 20h16", rein: "M12 3v12M7 10l5 5 5-5M4 20h16", raus: "M12 15V3M7 8l5-5 5 5M4 20h16",
  aufnahme: "M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12", text: "M5 6V4h14v2M12 4v16M9 20h6", stift: "M4 20l1-4L16.5 4.5l3 3L8 19z",
  doppelt: "M8 8h12v12H8zM16 8V4H4v12h4", weg: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13", plus: "M12 4v16M4 12h16", pause: "M8 5v14M16 5v14", tausch: "M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4", mond: "M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5",
};
export function ico(name) {
  const s = document.createElementNS(NS, "svg");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "i"); s.setAttribute("aria-hidden", "true");
  const p = document.createElementNS(NS, "path"); p.setAttribute("d", PFADE[name]);
  if (name === "mehr") p.setAttribute("stroke-width", "3.4");
  s.append(p); return s;
}
export const ARTEN = { tasten: "Tasten", licht: "Licht", verbindung: "Verbindung", fehler: "Fehler" };
export const ARTZ = { tasten: "tasten", licht: "licht", verbindung: "anschluss", fehler: "warn" };
export const art = (a, text) => h("span", { class: "art a-" + a }, ico(ARTZ[a]), text ?? ARTEN[a]);

/* Pixelbilder: ein Buchstabe je Punkt */
const PFARBE = { w: "#f4ecdf", W: "#d0bdd2", d: "#1c0921", D: "#7d5a86", c: "#8d6bb0", C: "#735293", h: "#d9c39c", H: "#a88e6a", s: "#e8b594", k: "#e8e2f2", m: "#5fd0c8", r: "#ff7350", o: "#e9b852", z: "#a58cab", Z: "#7c5f84" };
export function pixel(zeilen, g = 3) {
  const s = document.createElementNS(NS, "svg"), b = Math.max(...zeilen.map((z) => z.length));
  s.setAttribute("class", "pix"); s.setAttribute("width", b * g); s.setAttribute("height", zeilen.length * g);
  s.setAttribute("viewBox", `0 0 ${b} ${zeilen.length}`); s.setAttribute("aria-hidden", "true");
  const d = {};
  zeilen.forEach((z, y) => [...z].forEach((c, x) => { if (c !== "." && c !== " ") d[c] = (d[c] || "") + `M${x} ${y}h1v1h-1z`; }));
  for (const [c, p] of Object.entries(d)) { const e = document.createElementNS(NS, "path"); e.setAttribute("d", p); e.setAttribute("fill", PFARBE[c]); s.append(e); }
  return s;
}
export const HIRTE = {
  steht: ["..kk..........", ".k..k...hhh...", "....k..hhhhh..", "....k.HHHHHHH.", "...k....sss...", "...k....sss...", "...k...cccC...", "...k..ccccCC..", "...ksscccccCC.", "...k..ccccCCC.", "...k..ccccCCC.", "...k..cccccCC.", "...k.ccccccCCC", "...k.ccccccCCC", "...k..dd..dd..", "...k..DD..DD.."],
  treibt: [".............kk.", "...hhh......k..k", "..hhhhh....k....", ".HHHHHHH..k.....", "...sss...k......", "...sss..k.......", "..cccCsk........", ".ccccsks........", ".cccccCC........", ".ccccCCC........", ".ccccCCC........", ".cccccCC........", "ccccccCCC.......", "ccccccCCC.......", "..dd..dd........", "..DD...DD......."],
  haelt: ["..kk........s.", ".k..k...hhh.s.", "....k..hhhhhs.", "....k.HHHHHHc.", "...k....sss.c.", "...k....sss.c.", "...k...cccCcc.", "...k..ccccCC..", "...ksscccccC..", "...k..ccccCC..", "...k..ccccCCC.", "...k..cccccCC.", "...k.ccccccCCC", "...k.ccccccCCC", "...k..dd..dd..", "...k..DD..DD.."],
  sitzt: ["..............", "..............", "..............", "......hhh.....", ".....hhhhh....", "....HHHHHHH...", "......sss.....", "......sss.....", ".....cccCC....", "....ccccCCC...", "....ccccCCC...", "....cccssCC...", "...ccccccCCC..", "...ddcccccdd..", ".k............", "k..kkkkkkkkkkk"],
};
export const SCHAF = ["..wwwwww......", ".wwwwwwwwDD...", "wwwwwwwwwDDD..", "wwmmwwwwwDDDD.", "wwmmwwwwwwDD..", "WwwwwwwwwW....", ".WWWWWWWW.....", "..D.D..D.D....", "..D.D..D.D...."];
export const GATTER = {
  zu: ["zz............zz", "zz............zz", "zzZZZZZZZZZZZZzz", "zz.Z........Z.zz", "zz..Z......Z..zz", "zzZZZZZZZZZZZZzz", "zz....Z..Z....zz", "zz.....ZZ.....zz", "zz....Z..Z....zz", "zzZZZZZZZZZZZZzz", "zz..Z......Z..zz", "zz.Z........Z.zz", "zzZZZZZZZZZZZZzz", "zz............zz", "zz............zz"],
  auf: ["zz............zz", "zz............zz", "zzZ...........zz", "zzZZ..........zz", "zzZ.Z.........zz", "zzZZZ.........zz", "zzZZZ.........zz", "zzZ.Z.........zz", "zzZZZ.........zz", "zzZZZ.........zz", "zzZ.Z.........zz", "zzZZ..........zz", "zzZ...........zz", "zz............zz", "zz............zz"],
};

export const seg = (liste, an, tu, was) => h("div", { class: "seg", role: "group", "aria-label": was }, liste.map(([k, ...t]) => h("button", { "aria-pressed": String(k === an), onclick: () => tu(k) }, t)));
export const schalter = (an, tu, name, text = null) => h("button", { class: "schalter", role: "switch", "aria-checked": String(!!an), "aria-label": text ? null : name, "data-f": "s" + name, onclick: () => tu(!an) }, h("i"), text);

// Kleine Kapsel oben: kurze Meldungen, danach wieder der Zustand
let uhr; export let meldung = null; let beiMeldung = () => {};
export const wennMeldung = (f) => (beiMeldung = f);
export function melde(text, zeichen = "ok", ms = 2800) { meldung = [text, zeichen]; clearTimeout(uhr); uhr = setTimeout(() => { meldung = null; beiMeldung(); }, ms); beiMeldung(); }

// liste: [Text, Zeichen, Funktion, gefährlich?] oder null für eine Trennlinie
export function zeigeMenue(an, liste) {
  const m = $("#menue"); if (m.matches(":popover-open")) return m.hidePopover();
  m.replaceChildren(...liste.map((x) => (x ? h("button", { class: x[3] ? "gefahr" : "", onclick: () => { m.hidePopover(); x[2](); } }, ico(x[1]), x[0]) : h("hr"))));
  const r = an.getBoundingClientRect(); m.style.top = r.bottom + 6 + "px"; m.style.right = innerWidth - r.right + "px"; m.showPopover(); $("button", m)?.focus();
}
// Rückfrage in der Mitte. knoepfe: [Text, Funktion]; der letzte ist der Hauptknopf. inhalt: weitere Elemente
export function frage(titel, text, knoepfe, { inhalt = null, abbrechen = "Abbrechen" } = {}) {
  const d = $("#frage"); if (d.open) d.close();
  d.replaceChildren(h("form", { method: "dialog", onsubmit: (e) => { e.preventDefault(); const k = knoepfe.at(-1); if (k && k[1](d) !== false) d.close(); } },
    h("div", { class: "inh" }, h("h2", {}, titel), text && h("p", { class: "leise" }, text), inhalt),
    h("div", { class: "reihe" }, h("button", { class: "knopf nackt", onclick: () => d.close() }, abbrechen), knoepfe.map(([n, tu], i) => (i === knoepfe.length - 1 ? h("button", { class: "knopf haupt", type: "submit" }, n) : h("button", { class: "knopf", onclick: () => { if (tu(d) !== false) d.close(); } }, n))))));
  d.showModal(); ($("input", d) ?? $(".haupt", d))?.focus(); return d;
}
export function namensfrage(titel, name, knopf, tu, { text = null, farben = null, farbe = 0, extra = null } = {}) {
  const ein = h("input", { class: "feld", maxlength: 80, value: name, "aria-label": "Name", autocomplete: "off", spellcheck: "false" }); let f = farbe;
  const punkte = farben && h("div", { class: "farben", role: "group", "aria-label": "Farbe" }, farben.map(([n, w], i) => h("button", { style: "--f:" + w, "aria-label": n, title: n, "aria-pressed": String(i === f), onclick: (e) => { f = i; [...e.currentTarget.parentNode.children].forEach((k, j) => { k.setAttribute("aria-pressed", String(j === i)); k.replaceChildren(...(j === i ? [ico("ok")] : [])); }); } }, i === f ? ico("ok") : null)));
  frage(titel, text, [[knopf, () => { const n = ein.value.trim(); if (!n) { ein.focus(); return false; } tu(n, f); }]], { inhalt: [h("label", { class: "feldzeile" }, "Name", ein), punkte, extra] }); ein.select();
}
for (const d of document.querySelectorAll("dialog")) d.addEventListener("click", (e) => e.target === d && d.close());
