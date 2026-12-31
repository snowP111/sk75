// Bedientest für flashen.html: Der Check liest nur, der Link kommt erst nach allen Schritten. Start: PW=<Ordner> node tests/flashen.e2e.mjs
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { kontext, seite, pruefe, schluss } from "./browser.mjs";
const bilder = process.argv[2]; if (bilder) mkdirSync(bilder, { recursive: true });
const LINK = 'a[href*="/flasher/"]', PASST = [{ productId: 0x5055, seiten: [[0xff60, 0x61], [0xffef, 1]] }];
// Nachgebaute Geräteliste, die jedes Öffnen und Senden mitschreibt
const hid = (geraete) => `window.__hid = { geoeffnet: 0, gesendet: [] }; { const l = ${JSON.stringify(geraete)}.map((g) => ({ vendorId: 0x320f, productId: g.productId, productName: "SK75", collections: g.seiten.map(([usagePage, usage]) => ({ usagePage, usage })), open: async () => { __hid.geoeffnet++; }, sendReport: async (...a) => { __hid.gesendet.push(a); }, sendFeatureReport: async (...a) => { __hid.gesendet.push(a); }, addEventListener() {} })); Object.defineProperty(navigator, "hid", { configurable: true, value: { getDevices: async () => l, requestDevice: async () => l, addEventListener() {} } }); }`;
const SPERRE = `Object.defineProperty(window, "localStorage", { get() { throw new DOMException("SecurityError"); } });`;
const wort = (p, s) => p.innerText(s).then((t) => t.trim());
const stufe = (p, n, w = "erst") => p.click(`#weg-${w} .stufen li:nth-child(${n}) button`);
const bauform = async (p, a, b = a) => { await stufe(p, 2); await p.check(`input[name=enter][value=${a}]`); await p.check(`input[name=kleiner][value=${b}]`); };
const haken = async (p) => { await stufe(p, 3); for (const x of await p.locator(".haken input").all()) await x.check(); };
const pruefen = async (p) => { await stufe(p, 1); await p.click("#pruefen"); await p.waitForTimeout(150); };
const quer = async (p) => pruefe("nichts läuft quer", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
const stumm = async (p) => pruefe("Check öffnet und sendet nichts", await p.evaluate(() => __hid.geoeffnet === 0 && !__hid.gesendet.length));
const oeffne = async (g, extra = "", groesse = {}) => { const c = await kontext(groesse); return [c, await seite(c, { url: "/flashen.html", vorher: hid(g) + extra })]; };

for (const [name, groesse] of [["mac", { breite: 1440, hoehe: 900 }], ["klein", { breite: 1280, hoehe: 720 }], ["iphone", { breite: 390, hoehe: 844 }]]) {
  const [c, p] = await oeffne(PASST, "", groesse), links = () => p.locator(LINK).count(); pruefe(name + ": anfangs kein Link", await links() === 0);
  await bauform(p, "iso"); pruefe("ISO-Datei", (await wort(p, "#datei-info")).includes("sk75-iso-rf24g-combined.bin") && await p.isVisible("#iso-hinweis")); await haken(p); pruefe("ohne Check kein Link", await wort(p, "#freigabe") === "Noch offen: Check" && await links() === 0);
  await pruefen(p); pruefe("Passt", await wort(p, "#ergebnis strong") === "Passt", await wort(p, "#ergebnis")); await stumm(p); pruefe("alles erledigt: Link da", await links() === 1);
  pruefe("drei Schritte als erledigt", await p.locator("#weg-erst .stufen .fertig").count() === 3);
  for (let n = 1; n <= 6; n++) { await stufe(p, n); pruefe(`Schritt ${n}: nur er ist sichtbar und markiert`, await p.locator("#weg-erst [data-schritt]:visible").count() === 1 && await p.locator(`#weg-erst .stufen li:nth-child(${n}) [aria-current=step]`).count() === 1); await quer(p); if (bilder) await p.screenshot({ path: join(bilder, `flashen-${name}-${n}.png`) }); }
  await stufe(p, 4); pruefe("Bridge: Warnungen und Link", /Nur einmal/.test(await wort(p, "#weg-erst [data-schritt=Bridge]")) && /zuerst die Original-Firmware sichern/.test(await wort(p, "#weg-erst [data-schritt=Bridge]")) && await p.isVisible(LINK));
  await stufe(p, 6); pruefe("Flashen: Dateiname und Kabelwarnung", /sk75-iso-rf24g-combined\.bin/.test(await wort(p, "#weg-erst [data-schritt=Flashen]")) && /Kabel nicht ziehen/.test(await wort(p, "#weg-erst [data-schritt=Flashen]")));
  await p.reload(); pruefe("offener Schritt gemerkt", await p.isVisible("#weg-erst [data-schritt=Flashen]")); await pruefen(p);
  pruefe("Selteneres zu", !(await p.isVisible("#zurueck p")) && !(await p.isVisible("#notfall p"))); await p.click("#zurueck summary"); await p.click("#notfall summary");
  pruefe("Selteneres aufklappbar", (await wort(p, "#zurueck")).includes("tlsr9511_stock_backup.bin") && (await wort(p, "#notfall")).includes("nicht noch einmal die Bridge")); await quer(p);
  await p.click("[data-weg=neu]"); pruefe("zweiter Weg: Anleitung verlinkt, kein WebFlasher-Link", await p.isVisible('a[href="https://github.com/snowP111/sk75/blob/main/firmware/ANLEITUNG.md"]') && !(await p.isVisible(LINK)) && !(await p.isVisible("#pruefen")));
  for (let n = 1; n <= 5; n++) { await stufe(p, n, "neu"); await quer(p); if (bilder) await p.screenshot({ path: join(bilder, `neu-${name}-${n}.png`) }); }
  await p.reload(); pruefe("Weg und Schritt gemerkt", await p.isVisible("#weg-neu [data-schritt=Aufspielen]")); await p.click("[data-weg=erst]"); await pruefen(p); await haken(p);
  await p.locator(".haken input").first().uncheck(); pruefe("ein Haken weg: Link weg", await links() === 0); await p.locator(".haken input").first().check();
  for (const [a, b] of [["iso", "ansi"], ["ansi", "iso"]]) { await bauform(p, a, b); pruefe("Widerspruch: unklar, kein Link, keine Datei", await wort(p, "#bauform strong") === "Unklar" && !(await p.isVisible("#datei-info")) && await links() === 0); }
  await bauform(p, "ansi"); await p.reload(); pruefe("Haken gemerkt, Check nicht", await p.locator(".haken input:checked").count() === 5 && (await wort(p, "#datei-info")).includes("sk75-ansi-rf24g-combined.bin") && await wort(p, "#freigabe") === "Noch offen: Check"); pruefe("keine Fehler", !p.fehler.length, p.fehler.join(" | ")); await c.close();
}
for (const [g, soll] of [[[{ productId: 0x5055, seiten: [[0xff60, 0x61]] }], "Passt nicht"], [[{ productId: 0x5088, seiten: [[0xffef, 1]] }], "Passt nicht"], [[{ productId: 0x5055, seiten: [] }], "Unklar"], [[], "Unklar"]]) {
  const [c, p] = await oeffne(g); await bauform(p, "iso"); await haken(p); await pruefen(p); pruefe(`${JSON.stringify(g)}: ${soll}, kein Link`, await wort(p, "#ergebnis strong") === soll && await p.locator(LINK).count() === 0, await wort(p, "#ergebnis")); await stumm(p); await c.close();
}
{ const [c, p] = await oeffne(PASST, SPERRE); await bauform(p, "iso"); await haken(p); await pruefen(p); pruefe("geht auch ohne Speicher", await p.locator(LINK).count() === 1 && !p.fehler.length, p.fehler.join(" | ")); await c.close(); }
{ const [c, p] = await oeffne(PASST), sha = "9eb07834752c19d4a59a490305e012e506391c674535bb6bfefb98e3441ed7bc"; await p.click("[data-weg=neu]"); pruefe("Prüfsumme des Rückwegs wie in der Anleitung", (await wort(p, "#weg-neu [data-schritt=Rückweg]")).includes(sha) && readFileSync(new URL("../firmware/ANLEITUNG.md", import.meta.url), "utf8").includes(sha)); const csp = async () => p.getAttribute('meta[http-equiv="Content-Security-Policy"]', "content"), a = await csp(); await p.goto("https://sk75.test/"); pruefe("gleiche Content-Security-Policy wie Hirte", a === await csp()); await c.close(); }
{ const c = await kontext(), p = await seite(c); await p.click('a[href="flashen.html"]'); pruefe("von Hirte aus erreichbar", await p.isVisible("#pruefen")); await p.click("#heim"); pruefe("und zurück", await p.isVisible("#leiste")); await c.close(); }
await schluss();
