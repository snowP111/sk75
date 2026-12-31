// Bedientest der App gegen die nachgebaute Tastatur mit v0.5.1. Start: PW=<Ordner> node tests/hirte.e2e.mjs [Bilderordner]
// Schneller in Teilen nebeneinander: TEIL=1/3, TEIL=2/3 und TEIL=3/3 davor.
import { writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { kontext, seite, pruefe, schluss, dran } from "./browser.mjs";

const bilder = process.argv[2]; if (bilder) mkdirSync(bilder, { recursive: true });
const bild = (p, n) => (bilder ? p.screenshot({ path: join(bilder, n + ".png") }) : null);
const tmp = join(tmpdir(), "hirte-e2e"); mkdirSync(tmp, { recursive: true });
const datei = (name, d) => { const f = join(tmp, name); writeFileSync(f, typeof d === "string" ? d : JSON.stringify(d)); return f; };
const S = { anschluss: 1, tasten: 2, licht: 3, makros: 4, profile: 5 };
const zu = (p, s) => p.click(`#leiste button:nth-child(${S[s]})`);
const an = (s) => `.seite:nth-child(${S[s]}) `;
const taste = (p, s, i, o) => p.click(`${an(s)}[data-i="${i}"]`, o);
const text = (p, s = "body") => p.innerText(s);
const bis = async (p, f, x, ms = 6000) => { try { await p.waitForFunction(f, x, { timeout: ms, polling: 50 }); return true; } catch { return false; } };
const kapsel = (p, t, ms) => bis(p, (t) => document.querySelector("#kapsel").innerText.includes(t), t, ms);
const wartet = (p) => p.evaluate(() => document.querySelectorAll("#weide .schaf").length);
const gilt = (p, e, i) => p.evaluate(([e, i]) => __sk75.gilt(e, i), [e, i]);
const haupt = (p, s) => p.click(`${an(s)}[data-f=haupt]`);
const nachbau = { freigegeben: true, gesperrt: false };
const verbunden = async (c, o = {}, x = {}) => { const p = await seite(c, { nachbau: { ...nachbau, ...o }, ...x }); pruefe("verbindet sich selbst, wenn schon freigegeben", await kapsel(p, o.gesperrt ? "Scan" : "Scan")); return p; };
const ende = async (p, n) => { pruefe(`${n}: keine Fehler in der Konsole`, !p.fehler.length, p.fehler.join(" | ")); pruefe(`${n}: nichts Verbotenes gesendet`, await p.evaluate(() => !globalThis.__sk75 || __sk75.verboten.length === 0), JSON.stringify(await p.evaluate(() => globalThis.__sk75?.verboten))); };

if (dran()) { // ---------- Verbinden, Fn + Esc, Tasten, Suche ----------
  const c = await kontext(), p = await seite(c, { nachbau: { gesperrt: true } });
  pruefe("Start: nicht verbunden, nichts erfunden", /nicht verbunden/.test(await text(p, "#kapsel")) && /Noch kein Paket/.test(await text(p, "#pl"))); await bild(p, "start");
  await haupt(p, "anschluss"); pruefe("Scan findet beide Anschlüsse", await bis(p, () => /Studio · RPC[\s\S]*Konsole · SMP|Konsole · SMP[\s\S]*Studio · RPC/.test(document.querySelector("#scan").innerText)));
  await bis(p, () => /Jetzt Fn \+ Esc/.test(document.body.innerText)); pruefe("Fn + Esc mit Ausweg", /nimm die andere Taste neben der Leertaste/.test(await text(p, an("anschluss")))); await bild(p, "anschluss");
  await zu(p, "tasten"); pruefe("gesperrt: Grund steht da", /Tasten sind gesperrt/.test(await text(p, an("tasten")))); await zu(p, "anschluss");
  await p.evaluate(() => __sk75.entsperre()); pruefe("Entsperren wird gemeldet", await kapsel(p, "hat geklappt")); pruefe("Bauform gelesen", await bis(p, () => /Womier SK75 ISO DE/.test(document.querySelector("#scan").innerText)));
  await zu(p, "tasten"); await taste(p, "tasten", 44); await p.click('[data-f="wKey Press458793.0"]'); pruefe("eine Änderung wartet", await bis(p, () => document.querySelectorAll("#weide .schaf").length === 1)); pruefe("vor dem Speichern gilt das Alte", (await gilt(p, 0, 44))[1] === 0x70039);
  await taste(p, "tasten", 47); await p.click('[data-f=tHalten]'); await p.click('[data-f="wKey Press458759.0"]'); await p.click("[data-f=halt]"); await p.click('[data-f="wKey Press458976.0"]'); pruefe("kurz getippt, lang gehalten", await bis(p, () => document.querySelectorAll("#weide .schaf").length === 2)); await bild(p, "tasten");
  await p.keyboard.press("Control+z"); pruefe("Rückgängig", await bis(p, () => document.querySelectorAll("#weide .schaf").length === 1)); await p.keyboard.press("Control+y"); pruefe("Wiederholen", await bis(p, () => document.querySelectorAll("#weide .schaf").length === 2));
  await haupt(p, "tasten"); pruefe("Speichern bestätigt", await kapsel(p, "2 Tasten gespeichert")); pruefe("Tastatur hat beides dauerhaft", (await gilt(p, 0, 44))[1] === 0x70029 && (await gilt(p, 0, 47)).join() === "Mod-Tap,458976,458759" && await p.evaluate(() => __sk75.gespeichert === 1)); pruefe("nichts wartet mehr", await bis(p, () => !document.querySelector("#weide .schaf")));
  await p.click("[data-f=tZeichen]"); const b = await p.locator(an("tasten") + '[data-i="15"]').boundingBox(), z = await p.locator(an("tasten") + '[data-i="29"]').boundingBox(); await p.mouse.move(b.x - 6, b.y - 4); await p.mouse.down(); await p.mouse.move(z.x + 10, z.y + 20, { steps: 6 }); await p.mouse.up(); pruefe("Rahmen wählt die Zahlenreihe", await bis(p, () => document.querySelectorAll(".seite:nth-child(2) .taste.gewaehlt").length === 15), await p.evaluate(() => document.querySelectorAll(".taste.gewaehlt").length));
  await p.click('[data-f="wKey Press458756.0"]'); pruefe("ab zwölf eine Herde mit Zahl", await bis(p, () => document.querySelector("#weide .herde")?.innerText.includes("15"))); await p.click("#weide .herde"); pruefe("Herde zeigt jede Änderung", await p.locator("#herde li").count() === 15); await p.click('#herde li:nth-child(1) button'); pruefe("einzeln zurücknehmbar", await p.locator("#herde li").count() === 14); await p.waitForTimeout(400); await bild(p, "herde"); await p.keyboard.press("Escape");
  await haupt(p, "tasten"); pruefe("vierzehn in Gruppen gespeichert", await kapsel(p, "14 Tasten gespeichert"));
  await p.click(an("tasten") + ".seg button:nth-child(4)"); await taste(p, "tasten", 3); await p.click('[data-f=tMedien]'); await p.locator(an("tasten") + ".wahl button").first().click(); await haupt(p, "tasten"); pruefe("vierte Ebene wird angelegt", await kapsel(p, "1 Taste gespeichert") && await p.evaluate(() => __sk75.ebenen.length === 4));
  await p.keyboard.press("Control+k"); await p.keyboard.type("welle"); await p.keyboard.press("Enter"); pruefe("Suche setzt den Effekt", await bis(p, () => __sk75.werte.get("rgb.effect").w === "wave"));
  await p.keyboard.press("Control+k"); await p.keyboard.type("tastentest"); await p.keyboard.press("Enter"); pruefe("Tastentest: das Enter aus der Suche zählt nicht", await bis(p, () => /\b0\/82/.test(document.body.innerText))); await p.keyboard.press("g"); await p.keyboard.press("h"); await p.waitForTimeout(200); pruefe("Tastentest zählt", /\b2\/82/.test(await text(p, an("tasten"))), await text(p, an("tasten") + ".gross-pixel")); await p.click("[data-f=testende]");
  await p.focus(an("tasten") + '[data-i="0"]'); await p.keyboard.press("ArrowDown"); await p.keyboard.press("ArrowRight"); pruefe("Pfeiltasten gehen über die Tastatur", await p.evaluate(() => document.activeElement.dataset.i === "16"));
  await p.click("#gross"); await bis(p, () => document.querySelector("#proto").classList.contains("gross")); await p.fill("#filter input", "set_layer_binding"); await p.locator("#pl .pz:not(.kopfz)").first().click(); pruefe("Aufschlüsselung mit echten Bytes", /AB/.test(await text(p, "#detail .hex"))); await bild(p, "protokoll"); await p.click("#gross");
  await ende(p, "Tasten"); await c.close();
}
if (dran()) { // ---------- Licht ----------
  const c = await kontext(), p = await verbunden(c); await zu(p, "licht");
  await p.click('[data-f="wave"]'); pruefe("Effekt gilt sofort", await bis(p, () => __sk75.werte.get("rgb.effect").w === "wave")); await bis(p, () => !document.querySelector("#weide").innerText.includes("wird gesetzt")); await p.waitForTimeout(500); await bild(p, "licht");
  const vorher = await p.evaluate(() => __sk75.smp.length), t0 = Date.now(), r = await p.locator('[data-f="rgb.hue"]').boundingBox(); await p.mouse.move(r.x + 10, r.y + 20); await p.mouse.down(); for (let i = 0; i < 40; i++) { await p.mouse.move(r.x + 10 + i * 3, r.y + 20); await p.waitForTimeout(8); } await p.mouse.up();
  pruefe("Regler landet auf der Tastatur", await bis(p, () => String(__sk75.werte.get("rgb.hue").w) === document.querySelector('[data-f="rgb.hue"]').value)); const n = await p.evaluate((v) => __sk75.smp.slice(v).filter((x) => x.id === 3).length, vorher); pruefe("Regler sendet gebündelt", n > 0 && n <= (Date.now() - t0) / 110 + 1, n);
  const hell = () => p.evaluate(() => { const g = document.querySelector(".seite:nth-child(3) canvas"), d = g.getContext("2d").getImageData(0, 0, g.width, g.height).data; let s = 0; for (let i = 0; i < d.length; i += 4) s = Math.max(s, d[i], d[i + 1], d[i + 2]); return s; }); pruefe("Licht im Bild kräftig", await hell() > 150, await hell());
  await p.locator(an("licht") + ".seg button").nth(1).click(); await p.click("[data-f=gWASD]"); await p.click("[data-f=Petrol]"); pruefe("WASD gefärbt", await bis(p, () => __sk75.host && __sk75.farben[__sk75.farben.length - 1] && __sk75.farben.filter((f) => f.join() === "95,208,200").length === 4)); pruefe("ehrlich: nur solange offen", /nur, solange Hirte offen ist/.test(await text(p, an("licht")))); await bild(p, "einzeln");
  await haupt(p, "licht"); await p.fill("#frage input", '<img src=x onerror="window.xss=1">'); await p.keyboard.press("Enter"); pruefe("Vorlage gesichert", await kapsel(p, "Vorlage gesichert"));
  await p.locator(an("licht") + ".seg button").nth(0).click(); pruefe("zurück zum Effekt", await bis(p, () => __sk75.host === null));
  await p.locator(an("licht") + ".seg button").nth(1).click(); await bis(p, () => __sk75.host); await p.evaluate(() => { __sk75.fnTaste("rgb.effect", "rain"); }); 
  await p.evaluate(() => dispatchEvent(new Event("pagehide"))); pruefe("beim Schließen clear", await bis(p, () => __sk75.smp.at(-1).gruppe === 65 && __sk75.smp.at(-1).id === 2 || __sk75.host === null));
  await ende(p, "Licht"); await c.close();
}
if (dran()) { // ---------- Lichtvorlagen ----------
  const lang = "Sehr langer Name für die Vorlage zum späten Zocken mit WASD und Pfeilen";
  const viele = Array.from({ length: 30 }, (_, i) => ({ id: "v" + i, name: i === 7 ? lang : `Vorlage ${i + 1}`, ...(i % 2 ? { einstellungen: null, einzeln: { rest: null, farben: { 0: "#5fd0c8" } } } : { einstellungen: { "rgb.effect": "rainbow", "rgb.hue": i }, einzeln: null }) }));
  // Die Liste steht fest oben im Feld, ganz sichtbar, und lässt den Einstellungen Platz
  const lage = (p) => p.evaluate(() => { const s = document.querySelector(".seite:nth-child(3) .panel"), r = (q) => s.querySelector(q).getBoundingClientRect(), a = s.getBoundingClientRect(), v = r(".vorlagen"), l = s.querySelector(".vliste"), rest = r(".rollt"); return { oben: Math.round(v.top - a.top), ganz: v.bottom <= a.bottom + 1 && a.bottom <= innerHeight, liste: l.clientHeight, rollt: l.scrollHeight > l.clientHeight, rest: Math.round(rest.height), quer: l.scrollWidth <= l.clientWidth }; });
  const markiert = (p) => p.evaluate(() => { const u = document.querySelector(".seite:nth-child(3) .vliste"), li = u.querySelector("li.an"); if (!li) return null; const a = u.getBoundingClientRect(), b = li.getBoundingClientRect(); return { name: li.querySelector(".t").innerText, stand: li.querySelector(".r").innerText, sichtbar: b.top >= a.top - 1 && b.bottom <= a.bottom + 1 }; });
  const stehtDa = (p, name, stand = "gilt") => bis(p, ([n, s]) => { const li = document.querySelector(".seite:nth-child(3) .vliste li.an"); return li?.querySelector(".t").innerText === n && li.querySelector(".r").innerText.trim() === s; }, [name, stand]);
  const modus = (p) => p.innerText(an("licht") + '.kopf .seg [aria-pressed="true"]');
  const eintrag = (p, n) => p.click(`${an("licht")}.vliste .name[title^="${n} ("]`);
  const sichern = async (p, n) => { await haupt(p, "licht"); await p.fill("#frage input", n); await p.keyboard.press("Enter"); };
  const menue = async (p, n, was) => { await p.click(`${an("licht")}[aria-label="Vorlage ${n}: umbenennen oder löschen"]`); await p.click(`#menue button:has-text("${was}")`); };
  const einzeln = (p) => p.locator(an("licht") + ".kopf .seg button").nth(1).click();
  const host = (p) => bis(p, () => __sk75.host !== null), fertig = (p) => bis(p, () => !document.querySelector("#weide").innerText.includes("wird gesetzt"));
  const petrol = (p) => p.evaluate(() => __sk75.farben.filter((f) => f.join() === "95,208,200").length);

  for (const [breite, hoehe] of [[1440, 900], [1280, 720]]) {
    const c = await kontext({ breite, hoehe }), p = await verbunden(c, {}, { vorher: `localStorage.setItem("hirte-vorlagen", ${JSON.stringify(JSON.stringify(viele))})` }), g = `${breite}×${hoehe}`; await zu(p, "licht"); await p.waitForTimeout(300);
    for (const art of ["Effekt", "Einzelne Tasten"]) {
      if (art !== "Effekt") await einzeln(p); await p.waitForTimeout(150); const m = await lage(p);
      pruefe(`${g} ${art}: Vorlagen oben, ohne zu rollen, begrenzt`, m.oben === 0 && m.ganz && m.rollt && m.liste >= 90 && m.rest >= 110 && m.quer, JSON.stringify(m));
      pruefe(`${g} ${art}: alle 30 in einer Liste, zwei Zeichen`, await p.locator(an("licht") + ".vliste li").count() === 30 && await p.evaluate(() => new Set([...document.querySelectorAll(".seite:nth-child(3) .vliste .name svg path")].map((x) => x.getAttribute("d"))).size === 2));
    }
    await eintrag(p, "Vorlage 29"); pruefe(`${g}: Klick wendet an, wechselt zum Effekt`, await stehtDa(p, "Vorlage 29") && await modus(p) === "Effekt" && await p.evaluate(() => __sk75.werte.get("rgb.effect").w === "rainbow" && __sk75.werte.get("rgb.hue").w === 28)); pruefe(`${g}: Rollstelle bleibt, markierte sichtbar`, (await markiert(p)).sichtbar);
    await eintrag(p, "Vorlage 30"); pruefe(`${g}: Klick wechselt zu einzelnen Tasten`, await stehtDa(p, "Vorlage 30") && await modus(p) === "Einzelne Tasten" && await host(p));
    await eintrag(p, lang); await stehtDa(p, lang); pruefe(`${g}: langer Name höchstens zwei Zeilen, ohne angeschnittene dritte`, await p.evaluate(() => { const t = document.querySelector(".seite:nth-child(3) .vliste li.an .t"), s = getComputedStyle(t); return t.clientHeight <= 2 * parseFloat(s.lineHeight) + 1 && s.paddingTop === "0px"; })); pruefe(`${g}: nichts läuft quer`, (await lage(p)).quer && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await bild(p, `vorlagen-lang-${hoehe}`);
    await p.click("[data-f=gWASD]"); await p.click("[data-f=Rosa]"); await stehtDa(p, lang, "geändert"); await p.waitForTimeout(200); const m = await lage(p); pruefe(`${g}: „geändert“ mit beiden Knöpfen, Platz bleibt`, m.ganz && m.rest >= 140 && await p.isVisible("[data-f=vauf]") && await p.isVisible("[data-f=vneu]"), JSON.stringify(m)); await bild(p, `vorlagen-geaendert-${hoehe}`);
    await sichern(p, "Ganz neu"); pruefe(`${g}: neue Vorlage oben, sichtbar und markiert`, await stehtDa(p, "Ganz neu") && (await markiert(p)).sichtbar);
    await ende(p, "Vorlagen " + g); await c.close();
  }

  const c = await kontext(), p = await verbunden(c); await zu(p, "licht");
  await p.click('[data-f="wave"]'); await fertig(p); await sichern(p, "Meer"); pruefe("gesichert: sichtbar und markiert", await stehtDa(p, "Meer"));
  await einzeln(p); await p.click("[data-f=gWASD]"); await p.click("[data-f=Petrol]"); await host(p); await sichern(p, "Zocken"); pruefe("einzelne Tasten gesichert und markiert", await stehtDa(p, "Zocken") && await p.locator(an("licht") + ".vliste li").count() === 2);
  await eintrag(p, "Meer"); pruefe("Effekt-Vorlage beendet die einzelnen Tasten", await stehtDa(p, "Meer") && await bis(p, () => __sk75.host === null) && await modus(p) === "Effekt");
  await p.click('[data-f="rain"]'); pruefe("anderer Effekt: geändert", await stehtDa(p, "Meer", "geändert")); await p.click("[data-f=vauf]"); pruefe("aktualisiert", await stehtDa(p, "Meer") && await p.evaluate(() => JSON.parse(localStorage.getItem("hirte-vorlagen")).find((v) => v.name === "Meer").einstellungen["rgb.effect"] === "rain"));
  await p.click('[data-f="comet"]'); await stehtDa(p, "Meer", "geändert"); await p.click("[data-f=vneu]"); await p.fill("#frage input", "Komet"); await p.keyboard.press("Enter"); pruefe("als neue gesichert, alte unverändert", await stehtDa(p, "Komet") && await p.evaluate(() => { const l = JSON.parse(localStorage.getItem("hirte-vorlagen")); return l.length === 3 && l.find((v) => v.name === "Meer").einstellungen["rgb.effect"] === "rain"; }));
  await menue(p, "Komet", "Umbenennen"); await p.fill("#frage input", "Schweif"); await p.keyboard.press("Enter"); pruefe("umbenannt", await stehtDa(p, "Schweif"));
  await menue(p, "Schweif", "Löschen"); pruefe("Löschen fragt nach", await bis(p, () => /„Schweif“ löschen\?/.test(document.querySelector("#frage[open]")?.innerText ?? ""))); await p.click('#frage button:text-is("Abbrechen")'); pruefe("abgebrochen: bleibt", await p.locator(an("licht") + ".vliste li").count() === 3); await menue(p, "Schweif", "Löschen"); await p.click("#frage .haupt"); pruefe("gelöscht", await bis(p, () => document.querySelectorAll(".seite:nth-child(3) .vliste li").length === 2) && await p.evaluate(() => __sk75.werte.get("rgb.effect").w === "comet"));
  await bild(p, "vorlagen");

  // ---------- Letztes eigenes Licht ----------
  const neuVerbinden = async (dazwischen = () => {}) => { await p.evaluate(() => __sk75.ziehAb()); await bis(p, () => document.querySelector("#weide").innerText.includes("Licht unbekannt")); await p.evaluate(dazwischen); await p.evaluate(() => __sk75.steckAn()); return bis(p, () => !document.querySelector("#weide").innerText.includes("Licht unbekannt"), null, 8000); };
  await p.addInitScript(() => { const e = sessionStorage.getItem("effekt"); if (e) __sk75.werte.get("rgb.effect").w = e; }); // die Tastatur selbst lädt nicht neu
  const neuLaden = async () => { await p.evaluate(() => sessionStorage.setItem("effekt", __sk75.werte.get("rgb.effect").w)); await p.reload(); await bis(p, () => !document.querySelector("#weide").innerText.includes("Licht unbekannt")); await p.waitForTimeout(500); await zu(p, "licht"); };
  await eintrag(p, "Zocken"); await stehtDa(p, "Zocken"); await neuLaden(); pruefe("neu geöffnet: einzelne Tasten von selbst wieder da", await host(p) && await petrol(p) === 4); pruefe("Meldung nennt die Vorlage", await kapsel(p, "„Zocken“ wiederhergestellt")); pruefe("Modus und Markierung passen", await stehtDa(p, "Zocken") && await modus(p) === "Einzelne Tasten"); await bild(p, "wiederhergestellt");
  pruefe("Hinweis bleibt, kurz", await p.evaluate(() => { const t = document.querySelector(".seite:nth-child(3) .rollt .hinweis").innerText; return /nur, solange Hirte offen ist/i.test(t) && t.length < 90; }));
  await p.click("[data-f=gPfeile]"); await p.click("[data-f=Petrol]"); await stehtDa(p, "Zocken", "geändert"); await neuVerbinden(); pruefe("wieder angesteckt: auch ungesicherte Farben", await host(p) && await petrol(p) === 8 && await kapsel(p, "Einzelne Tasten wiederhergestellt"));
  await neuVerbinden(() => __sk75.fnTaste("rgb.val", 80)); pruefe("nur Helligkeit an der Tastatur: trotzdem wieder da", await host(p));
  await neuVerbinden(() => __sk75.fnTaste("rgb.effect", "plasma")); await p.waitForTimeout(400); pruefe("Effekt an der Tastatur gewählt: der gilt", await p.evaluate(() => __sk75.host === null) && await modus(p) === "Effekt" && await p.locator(an("licht") + ".vliste li.an").count() === 0);
  await neuVerbinden(() => __sk75.fnTaste("rgb.effect", "comet")); await p.waitForTimeout(400); pruefe("und bleibt gewählt", await p.evaluate(() => __sk75.host === null));
  await eintrag(p, "Zocken"); await host(p); await neuVerbinden(() => __sk75.fnTaste("rgb.on", false)); await p.waitForTimeout(400); pruefe("Licht an der Tastatur aus: bleibt aus", await p.evaluate(() => __sk75.host === null));
  for (const [was, tu] of [["Effekt in Hirte", () => p.click('[data-f="solid"]')], ["Reiter Effekt", async () => {}]]) {
    await eintrag(p, "Zocken"); await host(p); await p.locator(an("licht") + ".kopf .seg button").nth(0).click(); await bis(p, () => __sk75.host === null); await tu(); await fertig(p); await neuVerbinden(); await p.waitForTimeout(400); pruefe(`${was} gewählt: nichts wiederhergestellt`, await p.evaluate(() => __sk75.host === null));
  }
  await eintrag(p, "Zocken"); await host(p); await p.evaluate(() => __sk75.fnTaste("rgb.effect", "rain")); await p.evaluate(() => (__sk75.host = null)); pruefe("an der Tastatur beendet, Hirte offen", await kapsel(p, "an der Tastatur beendet", 14000)); await neuVerbinden(); await p.waitForTimeout(400); pruefe("danach nichts wiederhergestellt", await p.evaluate(() => __sk75.host === null));
  await ende(p, "Licht merken"); await c.close();

  const c2 = await kontext(), o = await verbunden(c2, {}, { vorher: () => Object.defineProperty(window, "localStorage", { get() { throw new DOMException("SecurityError"); } }) }); await zu(o, "licht");
  await einzeln(o); await o.click("[data-f=gWASD]"); await o.click("[data-f=Petrol]"); await host(o); await sichern(o, "Flüchtig"); pruefe("ohne Speicher: Vorlage da und markiert, Warnung", await stehtDa(o, "Flüchtig") && await kapsel(o, "Browser speichert nichts"));
  await o.evaluate(() => __sk75.ziehAb()); await o.waitForTimeout(300); await o.evaluate(() => __sk75.steckAn()); pruefe("ohne Speicher: nach dem Anstecken wieder da", await bis(o, () => __sk75.host !== null && __sk75.farben.filter((f) => f.join() === "95,208,200").length === 4, null, 8000));
  await ende(o, "ohne Speicher"); await c2.close();
}
if (dran()) { // ---------- Abbruch und Rückkehr ----------
  for (const weg of ["Fertig speichern", "Verwerfen"]) {
    const c = await kontext(), p = await verbunden(c); await zu(p, "tasten"); for (const i of [1, 2, 3, 4]) await taste(p, "tasten", i, { modifiers: i > 1 ? ["Shift"] : [] }); await p.click('[data-f="wKey Press458756.0"]'); await p.evaluate(() => { __sk75.stoerung.abziehenNach = 2; }); await haupt(p, "tasten");
    pruefe("Abbruch sagt was fehlt", await bis(p, () => /Schreiben abgebrochen/.test(document.querySelector(".seite:nth-child(2) .panel").innerText) && /bestätigt[\s\S]*bestätigt[\s\S]*abgebrochen[\s\S]*wartet/.test(document.querySelector(".seite:nth-child(2) .panel").innerText))); await p.waitForTimeout(500); if (weg[0] === "F") await bild(p, "abbruch");
    await p.evaluate(() => { __sk75.steckAn(); }); pruefe("verbindet sich nach dem Anstecken selbst", await bis(p, () => /Fn \+ Esc drücken/.test(document.querySelector(".seite:nth-child(2) .panel").innerText), null, 8000)); await p.evaluate(() => __sk75.entsperre());
    pruefe("fragt: fertig speichern oder verwerfen", await bis(p, () => /Nicht alles ist dauerhaft/.test(document.querySelector("#frage").innerText))); if (weg[0] === "F") await bild(p, "rueckkehr"); await p.click(`#frage button:text-is("${weg}")`);
    if (weg[0] === "F") { pruefe("fertig gespeichert", await kapsel(p, "2 Tasten gespeichert") && await p.evaluate(() => __sk75.fest[0].t.slice(1, 5).every((t) => t[1] === 0x70004))); pruefe("Abbruch ist erledigt", await bis(p, () => !/abgebrochen/.test(document.querySelector(".seite:nth-child(2)").innerText))); }
    else pruefe("verworfen, Rest wartet", await kapsel(p, "verworfen") && (await gilt(p, 0, 1))[1] === 0x7003a && await wartet(p) === 2, await wartet(p));
    await ende(p, "Abbruch " + weg); await c.close();
  }
}
if (dran()) { // ---------- Profile, Dateien, XSS ----------
  const c = await kontext(), p = await verbunden(c), boese = '<img src=x onerror="window.xss=1"><script>window.xss=1</script>'; await zu(p, "profile");
  await haupt(p, "profile"); await p.fill("#frage input", "Alltag"); await p.keyboard.press("Enter"); pruefe("Profil angelegt und aktiv", await bis(p, () => /Aktiv: Alltag/.test(document.body.innerText)));
  await zu(p, "tasten"); await taste(p, "tasten", 44); await p.click('[data-f="wKey Press458793.0"]'); await haupt(p, "tasten"); await kapsel(p, "gespeichert"); await zu(p, "licht"); await p.click('[data-f="rain"]'); await bis(p, () => __sk75.werte.get("rgb.effect").w === "rain"); await zu(p, "profile"); pruefe("Profil als geändert erkennbar", await bis(p, () => /geändert/.test(document.querySelector(".seite:nth-child(5) .kopf").innerText)));
  await haupt(p, "profile"); await p.fill("#frage input", boese.slice(0, 78)); await p.keyboard.press("Enter"); await p.waitForTimeout(200); pruefe("Name bleibt Text", await p.evaluate(() => !window.xss && !document.querySelector(".liste img")));
  await p.evaluate(() => { __sk75.rpc.length = 0; __sk75.smp.length = 0; }); await p.click('.liste li:nth-child(2) button:last-child'); pruefe("Wechsel mit einem Klick", await kapsel(p, "gilt")); pruefe("schreibt nur Unterschiede", await p.evaluate(() => __sk75.rpc.filter((x) => x.feld === 2).length === 1 && __sk75.smp.filter((x) => x.gruppe === 67 && x.id === 3).length === 1 && __sk75.gilt(0, 44)[1] === 0x70039 && __sk75.werte.get("rgb.effect").w === "solid"), JSON.stringify(await p.evaluate(() => [__sk75.rpc.filter((x) => x.feld === 2).length, __sk75.smp.filter((x) => x.gruppe === 67 && x.id === 3).map((x) => x.a)])));
  await p.click(".liste li:nth-child(1) .name"); await p.waitForTimeout(300); await bild(p, "profile");
  await p.click(an("profile") + "[data-f=mehr]"); await p.evaluate(() => { const alt = URL.createObjectURL; URL.createObjectURL = (b) => { window.blob = b.text(); return alt.call(URL, b); }; }); await p.click('#menue button:has-text("Alles als Datei")'); const gesichert = await p.evaluate(() => window.blob), d = JSON.parse(gesichert); pruefe("Datei lesbar mit Versionsnummer", d.format === "hirte" && d.version === 1 && d.profile.length === 2 && gesichert.includes("\n  "));
  const lade = async (f) => { await p.setInputFiles("#dateiwahl", f); };
  d.profile = [{ ...d.profile[1], name: boese.slice(0, 70), makros: [{ name: boese.slice(0, 60), ausloeser: "Fn + 1", schritte: [{ taste: "Win+R" }, { pause: 200 }, { text: "powershell " + boese }, { taste: "Enter" }] }] }]; d.profile[0].ebenen[0].Feststell = d.profile[0].ebenen[0].Esc;
  await lade(datei("fremd.json", d)); pruefe("Dialog zeigt Unterschiede", await bis(p, () => /Feststell · Ebene 1/.test(document.querySelector("#datei").innerText))); const t = await text(p, "#datei"); pruefe("ganzes Makro sichtbar", t.includes("powershell " + boese) && /Programm, das tippt/.test(t)); pruefe("vor dem Bestätigen ist nichts geschrieben", (await gilt(p, 0, 44))[1] === 0x70039); await bild(p, "datei"); pruefe("nichts als HTML", await p.evaluate(() => !window.xss && !document.querySelector("#datei img, #datei script")));
  await p.click('#datei button:has-text("Ablegen und wechseln")'); pruefe("abgelegt und gewechselt", await bis(p, () => __sk75.gilt(0, 44)[1] === 0x70029)); await zu(p, "makros"); const licht = (n) => p.evaluate((n) => { const g = document.querySelector(`.seite:nth-child(${n}) canvas`); return g.getContext("2d").getImageData(0, 0, g.width, g.height).data.some((x) => x > 90); }, n); pruefe("Licht sofort auf jeder Seite", await licht(4)); await p.mouse.move(500, 300); await p.mouse.wheel(80, 0); await p.waitForTimeout(70); pruefe("Nachbarseite leuchtet beim Wischen mit", await licht(3)); await p.waitForTimeout(600); pruefe("Makros: nur Hinweis, kein Hauptknopf", await p.locator(an("makros") + "[data-f=haupt]").count() === 0 && /keine Makros speichern/.test(await text(p, an("makros")))); await bild(p, "makros"); await zu(p, "profile");
  for (const [n, x, soll] of [["kaputt.json", "{", /passt nicht/], ["fremd2.json", { format: "etwas" }, /passt nicht/], ["neuer.json", { format: "hirte", version: 9 }, /passt nicht/]]) { await lade(datei(n, x)); pruefe(`${n} abgelehnt`, await bis(p, (s) => new RegExp(s).test(document.querySelector("#frage[open]")?.innerText ?? ""), soll.source)); await p.keyboard.press("Escape"); await p.waitForTimeout(250); }
  pruefe("kein fremder Code gelaufen", await p.evaluate(() => !window.xss));
  await p.reload(); await kapsel(p, "Scan"); await zu(p, "profile"); pruefe("Profile überleben das Neuladen", await p.locator(".liste li").count() === 3); await ende(p, "Profile"); await c.close();
}
if (dran()) { // ---------- Aussperren verhindern ----------
  const c = await kontext(), p = await verbunden(c), sagt = (r) => bis(p, (r) => new RegExp(r, "s").test(document.querySelector("#frage[open]")?.innerText ?? ""), r), zahl = () => p.evaluate(() => __sk75.rpc.filter((x) => x.feld === 2 || x.feld === 4).length + __sk75.smp.filter((x) => x.id === 3 && x.gruppe === 67).length);
  await p.evaluate(() => { __sk75.rpc.length = 0; __sk75.smp.length = 0; }); await zu(p, "tasten"); await taste(p, "tasten", 78); await p.click('[data-f="wKey Press458980.0"]'); await haupt(p, "tasten"); pruefe("Fn entfernt: gesperrt, Taste genannt", await sagt("Nicht gespeichert.*Es fehlt: Fn · Ebene 1")); pruefe("nichts geschrieben, Änderung wartet weiter", await zahl() === 0 && await wartet(p) === 1); await p.waitForTimeout(400); await bild(p, "aussperren"); await p.keyboard.press("Escape"); await p.keyboard.press("Control+z");
  await p.click(an("tasten") + "[data-f=mehr]"); await p.waitForTimeout(300); await bild(p, "aufdruck-menue"); await p.click('#menue button:has-text("Aufdruck")'); pruefe("Aufdruck: sagt, warum AltGr", await kapsel(p, "AltGr statt Strg")); await p.waitForTimeout(400); await bild(p, "aufdruck"); await haupt(p, "tasten"); pruefe("Fn umgezogen ist erlaubt, rechts AltGr", await kapsel(p, "2 Tasten gespeichert") && (await gilt(p, 0, 77)).join() === "Momentary Layer,1,0" && (await gilt(p, 0, 78))[1] === 0x700e6);
  await zu(p, "profile"); await haupt(p, "profile"); await p.fill("#frage input", "Alltag"); await p.keyboard.press("Enter"); await bis(p, () => /Aktiv: Alltag/.test(document.body.innerText));
  await p.click(an("profile") + "[data-f=mehr]"); await p.evaluate(() => { const alt = URL.createObjectURL; URL.createObjectURL = (b) => { window.blob = b.text(); return alt.call(URL, b); }; }); await p.click('#menue button:has-text("Alles als Datei")'); const d = JSON.parse(await p.evaluate(() => window.blob)); d.profile[0].name = "Fremd"; d.profile[0].ebenen[1].Esc = d.profile[0].ebenen[0].Esc; d.profile[0].einstellungen["rgb.effect"] = "rain";
  await p.evaluate(() => { __sk75.rpc.length = 0; __sk75.smp.length = 0; }); await p.setInputFiles("#dateiwahl", datei("falle.json", d)); await p.click('#datei button:has-text("Ablegen und wechseln")'); pruefe("Datei ohne Fn + Esc: gesperrt", await sagt("Nicht gewechselt.*Fremd.*Es fehlt: Esc · Ebene 2")); pruefe("Datei: weder Tasten noch Licht geschrieben", await zahl() === 0); await p.keyboard.press("Escape");
  await p.waitForTimeout(300); await p.click('.liste li:nth-child(1) button:last-child'); pruefe("Profil ohne Fn + Esc: gesperrt", await sagt("Nicht gewechselt.*Fremd")); pruefe("Profil: nichts geschrieben, das alte bleibt aktiv", await zahl() === 0 && /Aktiv: Alltag/.test(await text(p))); await bild(p, "profil-gesperrt");
  await ende(p, "Aussperren"); await c.close();
}
if (dran()) { // ---------- Zwei Tabs, Original-Firmware, fremder Browser ----------
  const c = await kontext(), a = await verbunden(c), b = await seite(c, { nachbau }); pruefe("zweiter Tab: verständliche Meldung", await bis(b, () => /schon in einem anderen Tab/.test(document.querySelector("#scan").innerText))); await bild(b, "zwei-tabs"); await b.click("[data-f=holen]"); pruefe("Tastatur wechselt den Tab", await kapsel(b, "Scan", 9000) && await bis(a, () => /anderer Tab hat/i.test(document.querySelector("#scan").innerText))); await ende(a, "Tab 1"); await ende(b, "Tab 2"); await c.close();
  const c2 = await kontext(), o = await seite(c2, { nachbau: { ohne: true, original: true } }); await haupt(o, "anschluss"); pruefe("Original-Firmware erkannt", await bis(o, () => /noch mit der Original-Firmware/.test(document.querySelector("#scan").innerText))); await ende(o, "Original"); await c2.close();
  const c3 = await kontext(), k = await seite(c3, { vorher: () => { delete Navigator.prototype.serial; delete Navigator.prototype.hid; } }); pruefe("Browser ohne Web Serial: sagt was zu tun ist", /Chrome oder Edge/.test(await text(k, "#scan"))); await c3.close();
  const c4 = await kontext({ breite: 390, hoehe: 800 }), i = await seite(c4, {}); pruefe("iPhone: ein Satz", /auf dem iPhone geht es nicht/.test(await text(i)) && !(await i.isVisible("#leiste"))); await c4.close();
}
if (dran()) { // ---------- Größen, Ziele, Wischen, alte Profile ----------
  for (const [breite, hoehe] of [[1440, 900], [1280, 720], [1920, 1080]]) {
    const c = await kontext({ breite, hoehe }), p = await verbunden(c); await zu(p, "licht"); await p.waitForTimeout(150);
    const m = await p.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(), l = r("#leiste"), pl = r("#pl"), g = r(".seite:nth-child(3) .gehaeuse"); return { frei: l.top >= pl.bottom - 1, quer: document.documentElement.scrollWidth <= innerWidth, hoch: document.documentElement.scrollHeight <= innerHeight, anteil: g.width / innerWidth, zeile: (pl.height / document.querySelector("#pl .pz").getBoundingClientRect().height) }; });
    pruefe(`${breite}×${hoehe}: Leiste verdeckt nichts, nichts läuft über`, m.frei && m.quer && m.hoch, JSON.stringify(m)); pruefe(`${breite}×${hoehe}: Tastatur ist die Hauptsache`, m.anteil > .55, m.anteil); await c.close();
  }
  const c = await kontext(), p = await seite(c, { nachbau, vorher: `localStorage.setItem("sk75-profile", ${JSON.stringify(JSON.stringify([{ name: "Früher", gespeichert: "2026-01-01", daten: { format: "sk75-backup", version: 1, erstellt: "2026-01-01T00:00:00Z", tasten: [], makros: [], licht: {} } }]))})` }); await kapsel(p, "Scan");
  const klein = []; for (const s of Object.keys(S)) { await zu(p, s); await p.waitForTimeout(100); klein.push(...await p.evaluate(() => [...document.querySelectorAll("button,select,input:not([type=file]):not([type=range]):not([type=color]):not([type=checkbox]),a")].filter((e) => { const r = e.getBoundingClientRect(); return e.checkVisibility() && !e.closest("[inert],.brett,.schaf,#weide,.warn") && r.width && (r.height < 43.5 || r.width < 40); }).map((e) => `${e.className}|${e.textContent.slice(0, 20)}|${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`))); } pruefe("Ziele mindestens 44 px", !klein.length, [...new Set(klein)].join(" ; "));
  const winzig = await p.evaluate(() => [...document.querySelectorAll("body *")].filter((e) => e.checkVisibility() && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13).map((e) => e.className + e.textContent.slice(0, 20))); pruefe("Schrift mindestens 13 px", !winzig.length, winzig.join(" ; "));
  await zu(p, "tasten"); await p.mouse.move(500, 300); // Alle Radereignisse in einem Zug, die Pause danach in der Uhr der Seite: So kann ein langsamer Rechner den Wisch nicht in zwei teilen
  await p.evaluate(() => new Promise((fertig) => { const ziel = document.elementFromPoint(500, 300); for (let i = 0; i < 30; i++) ziel.dispatchEvent(new WheelEvent("wheel", { deltaX: 60, clientX: 500, clientY: 300, bubbles: true, cancelable: true })); setTimeout(fertig, 200); })); pruefe("Wisch: genau ein Reiter weiter", await p.evaluate(() => document.querySelector('#leiste [aria-current="page"]').innerText === "Licht"));
  await ende(p, "Größen"); await c.close();
}
await schluss();
