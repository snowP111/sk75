// Bedientest der App gegen die nachgebaute Tastatur. Start: PW=<Ordner> node tests/hirte.e2e.mjs [Bilderordner]
import { writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { kontext, seite, pruefe, schluss } from "./browser.mjs";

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

{ // ---------- Verbinden, Fn + Esc, Tasten, Suche ----------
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
  await p.keyboard.press("Control+k"); await p.keyboard.type("tastentest"); await p.keyboard.press("Enter"); await p.keyboard.press("g"); await p.keyboard.press("h"); pruefe("Tastentest zählt", await bis(p, () => /2\/82/.test(document.body.innerText))); await p.click("[data-f=testende]");
  await p.focus(an("tasten") + '[data-i="0"]'); await p.keyboard.press("ArrowDown"); await p.keyboard.press("ArrowRight"); pruefe("Pfeiltasten gehen über die Tastatur", await p.evaluate(() => document.activeElement.dataset.i === "16"));
  await p.click("#gross"); await bis(p, () => document.querySelector("#proto").classList.contains("gross")); await p.fill("#filter input", "set_layer_binding"); await p.locator("#pl .pz:not(.kopfz)").first().click(); pruefe("Aufschlüsselung mit echten Bytes", /AB/.test(await text(p, "#detail .hex"))); await bild(p, "protokoll"); await p.click("#gross");
  await ende(p, "Tasten"); await c.close();
}
{ // ---------- Licht ----------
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
{ // ---------- Abbruch und Rückkehr ----------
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
{ // ---------- Profile, Dateien, XSS ----------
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
{ // ---------- Zwei Tabs, Original-Firmware, fremder Browser ----------
  const c = await kontext(), a = await verbunden(c), b = await seite(c, { nachbau }); pruefe("zweiter Tab: verständliche Meldung", await bis(b, () => /schon in einem anderen Tab/.test(document.querySelector("#scan").innerText))); await bild(b, "zwei-tabs"); await b.click("[data-f=holen]"); pruefe("Tastatur wechselt den Tab", await kapsel(b, "Scan", 9000) && await bis(a, () => /anderer Tab hat/i.test(document.querySelector("#scan").innerText))); await ende(a, "Tab 1"); await ende(b, "Tab 2"); await c.close();
  const c2 = await kontext(), o = await seite(c2, { nachbau: { ohne: true, original: true } }); await haupt(o, "anschluss"); pruefe("Original-Firmware erkannt", await bis(o, () => /noch mit der Original-Firmware/.test(document.querySelector("#scan").innerText))); await ende(o, "Original"); await c2.close();
  const c3 = await kontext(), k = await seite(c3, { vorher: () => { delete Navigator.prototype.serial; delete Navigator.prototype.hid; } }); pruefe("Browser ohne Web Serial: sagt was zu tun ist", /Chrome oder Edge/.test(await text(k, "#scan"))); await c3.close();
  const c4 = await kontext({ breite: 390, hoehe: 800 }), i = await seite(c4, {}); pruefe("iPhone: ein Satz", /auf dem iPhone geht es nicht/.test(await text(i)) && !(await i.isVisible("#leiste"))); await c4.close();
}
{ // ---------- Größen, Ziele, Wischen, alte Profile ----------
  for (const [breite, hoehe] of [[1440, 900], [1280, 720], [1920, 1080]]) {
    const c = await kontext({ breite, hoehe }), p = await verbunden(c); await zu(p, "licht"); await p.waitForTimeout(150);
    const m = await p.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(), l = r("#leiste"), pl = r("#pl"), g = r(".seite:nth-child(3) .gehaeuse"); return { frei: l.top >= pl.bottom - 1, quer: document.documentElement.scrollWidth <= innerWidth, hoch: document.documentElement.scrollHeight <= innerHeight, anteil: g.width / innerWidth, zeile: (pl.height / document.querySelector("#pl .pz").getBoundingClientRect().height) }; });
    pruefe(`${breite}×${hoehe}: Leiste verdeckt nichts, nichts läuft über`, m.frei && m.quer && m.hoch, JSON.stringify(m)); pruefe(`${breite}×${hoehe}: Tastatur ist die Hauptsache`, m.anteil > .55, m.anteil); await c.close();
  }
  const c = await kontext(), p = await seite(c, { nachbau, vorher: `localStorage.setItem("sk75-profile", ${JSON.stringify(JSON.stringify([{ name: "Früher", gespeichert: "2026-01-01", daten: { format: "sk75-backup", version: 1, erstellt: "2026-01-01T00:00:00Z", tasten: [], makros: [], licht: {} } }]))})` }); await kapsel(p, "Scan");
  const klein = []; for (const s of Object.keys(S)) { await zu(p, s); await p.waitForTimeout(100); klein.push(...await p.evaluate(() => [...document.querySelectorAll("button,select,input:not([type=file]):not([type=range]):not([type=color]):not([type=checkbox]),a")].filter((e) => { const r = e.getBoundingClientRect(); return e.checkVisibility() && !e.closest("[inert],.brett,.schaf,#weide,.warn") && r.width && (r.height < 43.5 || r.width < 40); }).map((e) => `${e.className}|${e.textContent.slice(0, 20)}|${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`))); } pruefe("Ziele mindestens 44 px", !klein.length, [...new Set(klein)].join(" ; "));
  const winzig = await p.evaluate(() => [...document.querySelectorAll("body *")].filter((e) => e.checkVisibility() && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13).map((e) => e.className + e.textContent.slice(0, 20))); pruefe("Schrift mindestens 13 px", !winzig.length, winzig.join(" ; "));
  await zu(p, "tasten"); await p.mouse.move(500, 300); for (let i = 0; i < 12; i++) { await p.mouse.wheel(60, 0); await p.waitForTimeout(12); } await p.waitForTimeout(700); pruefe("Wisch: genau ein Reiter weiter", await p.evaluate(() => document.querySelector('#leiste [aria-current="page"]').innerText === "Licht"));
  await ende(p, "Größen"); await c.close();
}
await schluss();
