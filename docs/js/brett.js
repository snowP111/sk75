// Die gezeichnete Tastatur: Tasten, Auswahl mit Klick und Rahmen, Licht.
import { h, ico, art, kurz, ruhig, zeit } from "./ui.js";
import { T, LEUCHTE } from "./tastatur.js";
import { Effekte, effektname, REAGIERT, schirm } from "./effekte.js";
import { DURCH } from "./belegung.js";
import { Z, geraet, karte, binding, zeig, schluessel, profil, unterschied, lichtwerte, einzelbild, mehrzahlTasten, bildLeuchtet, bildAuf } from "./zustand.js";

export const bretter = {};
export let zieht = false;
const PFEIL = { "↑": "hoch", "↓": "runter", "←": "links", "→": "rechts" };
function beschrifte(el, l, s) {
  const teil = (x) => { const m = /^(\S+ )?([↑↓←→])$/.exec(x || ""); return m ? [m[1]?.trim(), ico(PFEIL[m[2]])].filter(Boolean) : [x]; };
  el.replaceChildren(...[s && s.length === 1 ? h("small", {}, s) : null, h("b", {}, teil(l)), s && s.length > 1 ? h("small", {}, s) : null].filter(Boolean));
}
export function brett(name, klick) {
  const tasten = T.map((t, i) => h("button", { class: "taste" + (t.l === "Enter" ? " enter" : ""), style: `--x:${t.x};--y:${t.y};--w:${t.w};--h:${t.h}`, "data-i": i, tabindex: i ? -1 : 0 }, h("span", { class: "kappe" })));
  const glut = h("canvas", { class: "glut", width: 264, height: 106, "aria-hidden": "true" }), el = h("div", { class: "brett", role: "group", "aria-label": "Tastatur" }, glut, tasten), unten = h("div", { class: "unten" });
  bretter[name] = { el, tasten, unten, glut: glut.getContext("2d"), alt: [], licht: [] };
  el.addEventListener("keydown", (e) => {
    const i = +document.activeElement?.dataset?.i, r = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!r || Z.test || Number.isNaN(i)) return; e.preventDefault();
    const m = (t) => [t.x + t.w / 2, t.y + t.h / 2], [x, y] = m(T[i]); let best = -1, weite = 99;
    T.forEach((t, j) => { const [a, b] = m(t), dx = a - x, dy = b - y, vorn = r[0] ? dx * r[0] : dy * r[1], quer = Math.abs(r[0] ? dy : dx); if (j !== i && vorn > .3 && vorn + quer * 2.4 < weite) { weite = vorn + quer * 2.4; best = j; } });
    if (best >= 0) { tasten[i].tabIndex = -1; tasten[best].tabIndex = 0; tasten[best].focus(); }
  });
  const haus = h("div", { class: "gehaeuse" }, h("div", { class: "innen" }, el, unten)); if (klick) lasso(haus, el, tasten, klick); return haus;
}
function lasso(haus, el, tasten, klick) { // der Rahmen darf auch neben den Tasten beginnen
  let start, rahmen, geradeEben = 0; const dazu = (e) => e.shiftKey || e.ctrlKey || e.metaKey;
  haus.addEventListener("pointerdown", (e) => { if (e.button) return; const r = el.getBoundingClientRect(); start = { x: e.clientX - r.left, y: e.clientY - r.top, dazu: dazu(e), id: e.pointerId }; });
  haus.addEventListener("pointermove", (e) => {
    if (!start) return; const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (!rahmen && Math.hypot(x - start.x, y - start.y) > 8) { rahmen = h("div", { class: "lasso" }); el.append(rahmen); haus.setPointerCapture(start.id); zieht = true; }
    if (rahmen) rahmen.style.cssText = `left:${Math.min(x, start.x)}px;top:${Math.min(y, start.y)}px;width:${Math.abs(x - start.x)}px;height:${Math.abs(y - start.y)}px`;
  });
  const ende = () => {
    if (!start) return;
    if (rahmen) { const a = rahmen.getBoundingClientRect(); klick(tasten.flatMap((t, i) => { const b = t.getBoundingClientRect(); return b.left < a.right && b.right > a.left && b.top < a.bottom && b.bottom > a.top ? [i] : []; }), start.dazu); rahmen.remove(); geradeEben = performance.now(); }
    rahmen = null; start = null; setTimeout(() => (zieht = false), 0);
  };
  haus.addEventListener("pointerup", ende); haus.addEventListener("pointercancel", ende);
  haus.addEventListener("click", (e) => { const t = e.target.closest(".taste"); if (!t || performance.now() - geradeEben < 60) return; klick([+t.dataset.i], dazu(e), true); });
}

export function maleBrett(name) {
  const b = bretter[name]; if (!b) return;
  const lesbar = geraet.lesbar, e = name === "tasten" ? Z.ebene : 0, blick = name === "profile" ? profil(Z.blick) : null, vor = blick?.tasten ? blick.tasten[0] : null, u = blick ? unterschied(blick) : null, neu = new Set((u?.tasten ?? []).filter((x) => x.e === 0).map((x) => x.p));
  b.el.closest(".gehaeuse").classList.toggle("wartend", !lesbar && !vor);
  b.tasten.forEach((el, i) => {
    const druck = { l: T[i].l, s: T[i].s, t: T[i].l }, cls = []; let wort = "", bind = vor ? vor[i] : name === "tasten" ? binding(e, i) : karte(e, i), z = !lesbar && !vor ? druck : zeig(bind ?? DURCH), l = z.l, s = z.s;
    if (z.durch) { const d = e > 0 ? zeig(binding(0, i) ?? DURCH) : druck; l = d.l; s = d.s?.length === 1 ? null : d.s; cls.push("durch"); wort = "durchlässig, darunter " + d.t; }
    if (name === "tasten") {
      const k = schluessel(e, i);
      if (Z.wartet.has(k)) { cls.push("neu"); wort += " wartet"; }
      if (Z.gewaehlt.has(i) && lesbar && !Z.test) { cls.push("gewaehlt"); wort += " gewählt"; }
      if (Z.test?.has(i)) cls.push("geprueft"); if (Z.unten.has(i)) cls.push("gedrueckt");
      if (Z.abbruch?.halt === k) { cls.push("halt"); wort += " hier brach es ab"; }
    }
    if (name === "licht" && Z.lichtart === "einzel" && !bildAuf(Z.platz) && Z.lichtwahl.has(i)) { cls.push("gewaehlt"); wort += " gewählt"; }
    if (neu.has(i)) { cls.push("neu"); wort = "im Profil anders"; }
    if (l.length > 3 && T[i].w < 1.6) cls.push("lang");
    const c = "taste" + (T[i].l === "Enter" ? " enter" : "") + (cls.length ? " " + cls.join(" ") : ""); if (el.className !== c) el.className = c;
    const sig = l + "|" + s; if (b.alt[i] !== sig) { b.alt[i] = sig; beschrifte(el.firstElementChild, l, s); }
    const name2 = `${T[i].l}: ${z.durch ? wort : z.t + (wort ? "," + wort : "")}`; if (el.getAttribute("aria-label") !== name2) el.setAttribute("aria-label", name2);
  });
  const L = lichtwerte(), ein = blick?.einstellungen, fx = ein?.["rgb.effect"], platz = name === "licht" && bildAuf(Z.platz) ? Z.platz : 0, bild = bildLeuchtet();
  const licht = blick ? (blick.einzeln ? `${mehrzahlTasten(Object.keys(blick.einzeln.farben).length)} einzeln, Vorschau` : ein["rgb.on"] === false ? "Licht aus, Vorschau" : blick.bild ? `Lichtbild ${blick.bild}, Vorschau` : fx ? `${effektname(fx)} · berechnet, Vorschau` : "ohne Licht") : !geraet.konsole ? "Licht: kein Stand" : platz && platz !== bild ? `Lichtbild ${platz}, nur Vorschau` : geraet.licht.an ? `${mehrzahlTasten(Object.keys(Z.einzel.farben).length)} einzeln · gesendet ${zeit(new Date(geraet.licht.zuletzt))}` : !L.on ? "Licht aus" : bild ? `Lichtbild ${bild} · leuchtet auf der Tastatur` : effektname(L.effect) + (REAGIERT.has(L.effect) ? " · berechnet, reagiert auf Tastendruck" : " · berechnet");
  const links = vor || (blick && lesbar) ? `Vorschau „${kurz(blick.name, 34)}“${lesbar && blick.tasten ? `: ${u.tasten.length ? mehrzahlTasten(u.tasten.length) + " anders" : "keine Taste anders"}` : ""}` : !geraet.verbunden ? "Nur der Aufdruck. Kein Stand, weil keine Verbindung." : !lesbar ? "Nur der Aufdruck. Zum Lesen der Belegung Fn + Esc drücken." : name === "tasten" ? (Z.test ? `Tastentest: ${Z.test.size} von 82 Tasten gedrückt` : `Ebene ${e + 1}${geraet.ebenen[e] ? "" : ", noch nicht angelegt"} · gelesen ${zeit(geraet.gelesen)}`) : "Ebene 1";
  b.unten.replaceChildren(h("span", {}, links), h("span", { class: "dehn" }), art("licht", licht));
}

// ---------- Licht ----------
const effekte = new Effekte(), vorschau = new Effekte();
export const druck = (i) => effekte.druck(i);
let letztes = 0;
// nachbarn: beim Wischen sind bis zu drei Tastaturen zu sehen
export function maleLicht(ms, nachbarn = false) {
  if (ms && ms - letztes < 48) return; if (ms) letztes = ms; else ms = letztes;
  for (const d of nachbarn ? [0, -1, 1] : [0]) leuchte(["", "tasten", "licht", "makros", "profile"][Z.seite + d], ms);
}
const gedimmt = (b, val) => einzelbild(b).map((f) => f.map((x) => x * (val + 1) >> 8)); // die Helligkeit gilt auch für Bilder (hirte_bild_malen)
function leuchte(name, ms) {
  const b = bretter[name]; if (!b) return;
  const blick = name === "profile" ? profil(Z.blick) : null, t = ms / 1000; let bild = null, px = null;
  if (blick) {
    const e = blick.einstellungen;
    if (blick.einzeln) bild = einzelbild(blick.einzeln); else if (blick.bild && e["rgb.on"] !== false) bild = gedimmt(blick.bilder[blick.bild - 1], e["rgb.val"] ?? 200);
    else if (e["rgb.effect"]) px = vorschau.rechne({ on: e["rgb.on"] ?? true, effect: e["rgb.effect"], hue: e["rgb.hue"] ?? 0, sat: e["rgb.sat"] ?? 255, val: e["rgb.val"] ?? 200, speed: e["rgb.speed"] ?? 32 }, t);
  } else if (geraet.konsole) { const L = lichtwerte(), b = bildAuf(name === "licht" && bildAuf(Z.platz) ? Z.platz : bildLeuchtet()); if (b) bild = gedimmt(b, L.val); else if (geraet.licht.an) bild = geraet.licht.farben; else px = effekte.rechne(L, ruhig.matches && !REAGIERT.has(L.effect) ? effekte.zuletzt ?? 0 : t); }
  const g = b.glut, E = 16, R = 4; g.clearRect(0, 0, 264, 106); g.globalAlpha = name === "licht" || name === "profile" ? 1 : .8;
  T.forEach((k, i) => {
    const j = LEUCHTE[i] * 3, [r, gr, bl] = (bild ? bild[i] : px ? [px[j], px[j + 1], px[j + 2]] : [0, 0, 0]).map(schirm), f = `rgb(${r},${gr},${bl})`;
    if (b.licht[i] !== f) { b.licht[i] = f; b.tasten[i].style.setProperty("--l", r + gr + bl > 24 ? f : "transparent"); }
    if (r + gr + bl < 4) return; g.fillStyle = f;
    if (k.l === "Enter") { g.fillRect(k.x * E + R, k.y * E + R, k.w * E, E); g.fillRect((k.x + .2) * E + R, k.y * E + R, (k.w - .2) * E, 2 * E); } else g.fillRect(k.x * E + R, k.y * E + R, k.w * E, k.h * E);
  });
}
