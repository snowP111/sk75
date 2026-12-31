// Die Tastatur mit beiden Anschlüssen: finden, erkennen, lesen, schreiben. Ohne Oberfläche, deshalb voll testbar.
import { Konsole, SmpFehler } from "./smp.js";
import { Studio, StudioFehler } from "./studio.js";
import { warte, Getrennt, KeineAntwort } from "./leitung.js";
import { Verhalten, zeige, gleich as gleicheBelegung } from "./belegung.js";
import { danach, aussperrung } from "./ausweg.js";
import { gleich as gleicherWert } from "./einstellungen.js";
import { ANZAHL } from "./tastatur.js";
import { PLAETZE, BILD_PROTOKOLL, bildZuFeldern, bildAusFeldern, gleichesBild } from "./bilder.js";

export const ZMK = { usbVendorId: 0x1d50, usbProductId: 0x615e };
export const ORIGINAL = { vendorId: 0x320f, productId: 0x5055 };
const NAME = /^Womier SK75\b/, LAYOUT = "Womier SK75 ISO DE", SPERRE = "hirte-tastatur";
const GRUPPE = 12; // ab so vielen Tasten wird gruppenweise zurückgelesen
const PIXEL_JE_PAKET = 48; // wie rainy75_rgb.py im Firmware-Projekt
const AUFFRISCHEN = 10_000;

export class Hinderung extends Error { constructor(art, text) { super(text); this.name = "Hinderung"; this.art = art; } }
const istZmk = (p) => { const i = p.getInfo(); return i.usbVendorId === ZMK.usbVendorId && i.usbProductId === ZMK.usbProductId; };

export class Geraet {
  constructor({ serial, hid = null, locks = null, protokoll, takt = null, puls = 2000 }) {
    Object.assign(this, { serial, hid, locks, protokoll, takt, pulsMs: puls });
    this.beiWechsel = () => {}; this.beiEnde = () => {}; this.beiMeldung = () => {};
    this.#leer(); this.scan = null; this.lief = false; this.schreibt = false; this.scannt = false;
    if (takt) takt.onmessage = () => this.#frischeAuf();
    serial?.addEventListener?.("disconnect", (e) => { const p = e.port ?? e.target; if (p === this.konsole?.leitung.port || p === this.studio?.leitung.port) this.#weg(); });
  }
  #leer() {
    Object.assign(this, { konsole: null, studio: null, info: null, werte: new Map(), unbekannt: 0, gesperrt: true, name: null, seriennummer: null, layout: null, passt: true, verhalten: new Verhalten(), ebenen: null, freieEbenen: 0, ungesichert: null, gelesen: null, licht: { an: false }, bilder: null, bildGrund: null });
  }
  get verbunden() { return !!(this.konsole || this.studio); }
  get lesbar() { return !!this.studio && !this.gesperrt && !!this.ebenen && this.passt; }

  // ---------- Ein Tab zur Zeit ----------
  async #sperre(ms = 0) {
    if (!this.locks || this.loese) return true;
    return new Promise((fertig) => {
      const wahl = ms ? { signal: AbortSignal.timeout(ms) } : { ifAvailable: true };
      this.locks.request(SPERRE, wahl, (schloss) => { if (!schloss) return fertig(false); return new Promise((frei) => { this.loese = () => { this.loese = null; frei(); }; fertig(true); }); }).catch(() => fertig(false));
    });
  }

  // ---------- Scannen ----------
  // fragen: Browser nach Anschlüssen fragen, die noch nicht freigegeben sind (braucht einen Klick)
  async scanne({ fragen = true, warten = [0], uebernehmen = 0 } = {}) {
    if (this.scannt) return this.scan;
    if (!this.serial) throw new Hinderung("browser", "Dieser Browser kann keine Tastatur ansprechen. Hirte in Chrome oder Edge am Rechner öffnen.");
    this.scannt = true;
    if (!(await this.#sperre(uebernehmen))) { this.scannt = false; throw new Hinderung("tab", "Hirte ist schon in einem anderen Tab mit der Tastatur verbunden."); }
    const t0 = performance.now(), s = this.scan = { beginn: new Date(), ms: 0, zeilen: [], fehlt: [], original: false, klick: false, abgebrochen: false };
    this.beiWechsel();
    try {
      if (this.verbunden) await this.#schliesse();
      const gesehen = new Set();
      for (const pause of warten) {
        if (pause) await warte(pause);
        for (const p of (await this.serial.getPorts()).filter(istZmk)) if (!gesehen.has(p) && !(this.konsole && this.studio) && await this.#probiere(p, s)) gesehen.add(p);
        if (this.konsole && this.studio) break;
      }
      while (fragen && !(this.konsole && this.studio) && s.zeilen.length < 6) {
        let port;
        try { port = await this.serial.requestPort({ filters: [ZMK] }); }
        catch (e) { if (e.name === "SecurityError") s.klick = true; else s.abgebrochen = true; break; }
        if (port === this.konsole?.leitung.port || port === this.studio?.leitung.port) { s.doppelt = true; break; }
        const vorher = s.zeilen.length; await this.#probiere(port, s); const z = s.zeilen[vorher] ?? s.zeilen.at(-1);
        if (z?.dienst == null) break; // unbrauchbar: erst zeigen, warum
      }
      if (!this.verbunden) { const g = await this.hid?.getDevices?.().catch(() => []) ?? []; s.original = g.some((d) => d.vendorId === ORIGINAL.vendorId && d.productId === ORIGINAL.productId); }
      s.fehlt = [!this.konsole && "konsole", !this.studio && "studio"].filter(Boolean);
      if (this.konsole) { await this.#leseWerte(); await this.#leseBilder(); }
      if (this.studio) await this.#leseStudio();
      this.lief = this.verbunden;
    } catch (e) { if (!(e instanceof Getrennt || e instanceof KeineAntwort)) throw e; s.fehler = e.message; }
    finally {
      s.ms = Math.round(performance.now() - t0); this.scannt = false;
      if (!this.verbunden) this.loese?.(); else this.#pulse();
      this.beiWechsel();
    }
    return s;
  }
  // Öffnen, dann fragen: Konsole antwortet auf SMP, Studio auf seine eigene Sprache
  async #probiere(port, s) {
    const alt = s.zeilen.find((z) => z.port === port), z = alt ?? { nr: s.zeilen.length + 1, port, dienst: null, ms: null, text: "", zustand: "" };
    if (!alt) s.zeilen.push(z);
    const zu = async (d) => { d.beiEnde = () => {}; await d.schliesse(); };
    const melde = (d) => d.probe?.forEach((e) => this.protokoll.eintrag({ ...e, art: e.art === "fehler" ? "fehler" : "verbindung" }));
    if (!this.konsole) {
      const k = new Konsole(port, this.protokoll);
      try { await k.oeffne(); } catch (e) { z.zustand = "belegt"; z.text = "von einem anderen Programm benutzt"; this.protokoll.fehler("öffnen", `Anschluss ${z.nr}: ${e.message}`); return true; }
      try {
        const vorweg = alt ? [10] : [], i = await k.frage(67, 0, {}, { ms: 450, versuche: 2, art: "verbindung", still: true, vorweg }); melde(k);
        this.konsole = k; this.info = i; k.beiEnde = () => this.#weg();
        Object.assign(z, { dienst: "konsole", zustand: "offen", ms: k.probe[1].ms, text: `Gruppe 67 antwortet, Protokoll ${i.v}` });
        return true;
      } catch (e) {
        if (e instanceof SmpFehler) { melde(k); await zu(k); z.zustand = "ungeeignet"; z.text = "antwortet, kennt aber keine Einstellungen: ältere Firmware oder das Zwischenprogramm „OTA Bridge“"; return true; }
        await zu(k);
      }
    }
    if (!this.studio) {
      const st = new Studio(port, this.protokoll);
      try { await st.oeffne(); } catch (e) { z.zustand = "belegt"; z.text = "von einem anderen Programm benutzt"; return true; }
      try {
        const d = await st.frage("core", "getDeviceInfo", true, { ms: 900, art: "verbindung", still: true, zeig: (r) => r?.name ?? "?" }); melde(st);
        const name = d?.name ?? "";
        if (!NAME.test(name)) { await zu(st); Object.assign(z, { zustand: "fremd", ms: st.probe[1].ms, text: `andere ZMK-Tastatur: „${name || "ohne Namen"}“` }); return true; }
        this.studio = st; this.name = name; this.seriennummer = [...(d.serialNumber ?? [])].map((x) => x.toString(16).padStart(2, "0")).join("");
        st.beiEnde = () => this.#weg(); st.beiSperre = (zu2) => this.#sperrwechsel(zu2); st.beiUngesichert = (u) => { this.ungesichert = u; this.beiWechsel(); };
        Object.assign(z, { dienst: "studio", zustand: "offen", ms: st.probe[1].ms, text: `meldet sich als „${name}“` });
        return true;
      } catch { await zu(st); }
    }
    z.zustand = "stumm"; z.text = "keine Antwort";
    return false;
  }
  // Nur nach der Gerätekennung sehen, nichts senden
  async sucheOriginal() {
    if (!this.hid) return null;
    const d = await this.hid.requestDevice({ filters: [ORIGINAL] }).catch(() => []);
    return d.some((x) => x.vendorId === ORIGINAL.vendorId && x.productId === ORIGINAL.productId);
  }

  // ---------- Trennen ----------
  async #schliesse() { clearTimeout(this.pulsUhr); this.takt?.postMessage(0); const teile = [this.konsole, this.studio].filter(Boolean); teile.forEach((d) => (d.beiEnde = () => {})); this.#leer(); await Promise.all(teile.map((d) => d.schliesse())); }
  async trenne() {
    if (this.konsole && this.licht.an) await this.lichtFrei().catch(() => {});
    await this.#schliesse(); this.lief = false; this.loese?.(); this.beiWechsel();
  }
  #weg() { if (!this.verbunden) return; this.protokoll.fehler("getrennt", "Anschluss weg, Tastatur abgemeldet"); this.#schliesse().finally(() => this.loese?.()); this.beiWechsel(); this.beiEnde(); }
  schliesseSeite() { if (this.licht.an) this.konsole?.raeumeAuf(); }

  // ---------- Einstellungen (Gruppe 67) ----------
  async #leseWerte() {
    const liste = [], werte = new Map();
    for (let i = 0, n = 0; i != null && n < 40; n++) { const r = await this.konsole.frage(67, 1, i ? { i } : {}, { art: "verbindung" }); liste.push(...(r.s ?? [])); i = r.next; }
    for (const [k, typ, a, b, flags] of liste) werte.set(k, { typ, a, b, nurLesen: !!(flags & 1), wert: undefined });
    this.werte = werte; await this.#holeWerte();
  }
  async #holeWerte(nur) {
    for (let i = 0, n = 0; i != null && n < 40; n++) {
      const r = await this.konsole.frage(67, 2, { ...(nur && { k: nur }), ...(i && { i }) });
      for (const [k, w] of Object.entries(r.v ?? {})) { const e = this.werte.get(k); if (e) e.wert = w; }
      i = r.next;
    }
  }
  wert(k) { return this.werte.get(k)?.wert; }
  #pulse() { clearTimeout(this.pulsUhr); if (this.pulsMs) this.pulsUhr = setTimeout(() => this.#puls(), this.bilder?.wait ? Math.min(1000, this.pulsMs) : this.pulsMs); }
  // Änderungen an der Tastatur selbst (Fn-Tasten) bemerken
  async #puls() {
    if (!this.verbunden) return;
    try {
      if (this.konsole && !this.schreibt) {
        const i = await this.konsole.frage(67, 0, {}, { art: "verbindung", puls: true });
        if (i.rev !== this.info?.rev && !this.offen) { this.info = i; await this.#holeWerte(); this.beiWechsel(); }
        await this.pruefeBilder();
      }
      if (this.studio && this.gesperrt && !this.schreibt) { const z = await this.studio.frage("core", "getLockState", true, { art: "verbindung", puls: true, zeig: (x) => (x ? "entsperrt" : "gesperrt") }); if (z === 1) await this.#sperrwechsel(false); }
    } catch (e) { if (e instanceof KeineAntwort) this.beiMeldung("Tastatur antwortet gerade nicht", "warn"); }
    this.#pulse();
  }
  // Setzt einen Wert, liest ihn zurück und meldet, was die Tastatur daraus gemacht hat
  async setze(k, v) {
    if (!this.konsole) throw new Getrennt();
    this.offen = (this.offen || 0) + 1;
    try {
      if (k.startsWith("rgb.") && ["on", "effect", "hue", "sat", "val", "speed"].includes(k.slice(4))) this.#lichtAus();
      const r = await this.konsole.frage(67, 3, { k, v });
      await this.#holeWerte([k]); if (this.bilder) await this.#bildInfo(); this.info = await this.konsole.frage(67, 0, {}, { art: "verbindung", puls: true });
      return gleicherWert(this.wert(k), v) && gleicherWert(r.v, v);
    } finally { this.offen--; }
  }
  async setzeZurueck(keys) { await this.konsole.frage(67, 4, { k: keys }); this.#lichtAus(); await this.#holeWerte(); if (this.bilder) await this.#bildInfo(); this.beiWechsel(); }

  // ---------- Lichtbilder (Gruppe 72, erst ab hirte-2) ----------
  // Ältere Firmware kennt die Gruppe nicht, eine neuere Protokollversion kennt Hirte nicht: Dann bleibt bilder = null
  async #leseBilder() {
    let i; const melde = () => this.konsole?.probe?.forEach((e) => this.protokoll.eintrag({ ...e, art: "verbindung" }));
    try { i = await this.konsole.frage(72, 0, {}, { art: "verbindung", still: true, ms: 1000 }); melde(); }
    catch (e) { if (e instanceof SmpFehler) melde(); else if (!(e instanceof KeineAntwort)) throw e; this.bildGrund = "kann diese Firmware nicht"; return; }
    if (i.v !== BILD_PROTOKOLL || i.slots !== PLAETZE || i.keys !== ANZAHL) { this.bildGrund = `Protokoll ${i.v} kennt Hirte nicht, Seite neu laden`; return; }
    this.bilder = { used: 0, sel: 0, wait: false, err: 0, plaetze: Array(PLAETZE).fill(null) }; this.#nimmInfo(i); await this.#holeBilder();
  }
  #nimmInfo({ used, sel, wait, err }) { Object.assign(this.bilder, { used, sel, wait, err: err ?? 0 }); }
  async #bildInfo(wahl = { art: "verbindung", puls: true }) { const i = await this.konsole.frage(72, 0, {}, wahl); if (this.bilder) this.#nimmInfo(i); }
  async #holeBilder() { for (let s = 1; s <= PLAETZE; s++) { const da = this.bilder.used >> (s - 1) & 1; if (!da) this.bilder.plaetze[s - 1] = null; else if (!this.bilder.plaetze[s - 1]) this.bilder.plaetze[s - 1] = await this.#liesBild(s); } }
  async #liesBild(s) { try { return bildAusFeldern(await this.konsole.frage(72, 1, { s })); } catch (e) { if (e instanceof SmpFehler && e.rc === 5) return null; throw e; } }
  // Auswahl per Fn-Taste und das Ende des Speicherns bemerken
  async pruefeBilder() {
    if (!this.bilder || this.offen) return;
    const vorher = JSON.stringify([this.bilder.used, this.bilder.sel, this.bilder.wait, this.bilder.err]); await this.#bildInfo(); if (!this.bilder) return;
    await this.#holeBilder(); if (vorher !== JSON.stringify([this.bilder.used, this.bilder.sel, this.bilder.wait, this.bilder.err])) this.beiWechsel();
  }
  async #anBildern(tu) {
    if (!this.konsole || !this.bilder) throw new Getrennt();
    this.offen = (this.offen || 0) + 1;
    try { return await tu(); } finally { this.offen--; if (this.bilder?.wait) this.#pulse(); this.beiWechsel(); }
  }
  // Schreibt ein Bild und liest es zurück. true heißt: angekommen. Im Speicher ist es erst, wenn bilder.wait false meldet.
  schreibeBild(s, bild) {
    return this.#anBildern(async () => { await this.konsole.frage(72, 2, { s, ...bildZuFeldern(bild) }); const da = await this.#liesBild(s); this.bilder.plaetze[s - 1] = da; await this.#bildInfo(); return gleichesBild(da, bild); });
  }
  loescheBild(s) {
    return this.#anBildern(async () => { try { await this.konsole.frage(72, 3, { s }); } catch (e) { if (!(e instanceof SmpFehler && e.rc === 5)) throw e; /* schon leer, etwa nach einer verlorenen Antwort */ } this.bilder.plaetze[s - 1] = null; await this.#bildInfo(); return !(this.bilder.used >> (s - 1) & 1); });
  }
  // 0 = Effekt. Stößt auch das Speichern neu an, falls es fehlgeschlagen ist (bild_speicher.c, bild_freigeben)
  waehleBild(s) { return this.#anBildern(async () => { await this.konsole.frage(72, 4, { s }); await this.#bildInfo(); return this.bilder.sel === s; }); }

  // ---------- Einzelne Tasten (Gruppe 65) ----------
  #lichtAus() { this.licht = { an: false }; this.takt?.postMessage(0); }
  // farben: 82 × [r, g, b]
  async lichtSetze(farben) {
    if (!this.konsole) throw new Getrennt();
    const px = farben.flatMap(([r, g, b], i) => [i, r, g, b]);
    this.licht = { an: true, farben, seit: this.licht.an ? this.licht.seit : new Date(), zuletzt: Date.now() };
    for (let i = 0; i < px.length; i += PIXEL_JE_PAKET * 4) await this.konsole.frage(65, 0, { px: Uint8Array.from(px.slice(i, i + PIXEL_JE_PAKET * 4)) });
    this.licht.zuletzt = Date.now(); this.takt?.postMessage(AUFFRISCHEN);
  }
  async lichtFrei() { this.#lichtAus(); if (this.konsole) await this.konsole.frage(65, 2); this.beiWechsel(); }
  async #frischeAuf() {
    if (!this.licht.an || !this.konsole || this.frischt) return;
    this.frischt = true;
    try {
      const i = await this.konsole.frage(65, 3, {}, { puls: true });
      if (!this.licht.an) return;
      if (!i.host && Date.now() - this.licht.zuletzt < 27_000) { this.#lichtAus(); this.beiMeldung("Einzelne Tasten an der Tastatur beendet", "licht"); this.beiWechsel(); return; }
      await this.lichtSetze(this.licht.farben);
    } catch { /* der nächste Takt versucht es wieder, das Trennen meldet sich selbst */ }
    finally { this.frischt = false; }
  }

  // ---------- Tasten (Studio) ----------
  async #leseStudio() {
    this.gesperrt = (await this.studio.frage("core", "getLockState", true, { art: "verbindung", zeig: (z) => (z ? "entsperrt" : "gesperrt") })) !== 1;
    if (!this.gesperrt) await this.#leseTasten();
  }
  async #sperrwechsel(zu) {
    if (this.gesperrt === zu && !(this.studio && !zu && !this.ebenen)) return;
    this.gesperrt = zu; this.beiWechsel();
    if (!zu) { try { await this.#leseTasten(); } catch (e) { if (e instanceof StudioFehler && e.gesperrt) this.gesperrt = true; } this.beiWechsel(); }
  }
  // Alles, was erst nach Fn + Esc lesbar ist. Verhalten und Layout ändern sich nicht, sie reichen einmal.
  #leseTasten() { return this.liest ??= this.#leseAlles().finally(() => { this.liest = null; }); }
  async #leseAlles() {
    const st = this.studio;
    if (!this.layout) {
      const p = await st.frage("keymap", "getPhysicalLayouts", true, { art: "verbindung", zeig: (r) => r.layouts[r.activeLayoutIndex]?.name ?? "?" }), l = p.layouts[p.activeLayoutIndex];
      this.layout = l?.name ?? "?"; this.passt = this.layout === LAYOUT && l.keys.length === ANZAHL;
      if (!this.passt) { this.beiMeldung("Das ist keine SK75 ISO-DE", "warn"); return; }
    }
    if (!this.passt) return;
    if (!this.verhalten.da) {
      const ids = (await st.frage("behaviors", "listAllBehaviors", true, { art: "verbindung", zeig: (r) => `${r.behaviors.length} Verhalten` })).behaviors, liste = [];
      for (const id of ids) liste.push(await st.frage("behaviors", "getBehaviorDetails", { behaviorId: id }, { art: "verbindung", text: `Nr. ${id}`, zeig: (r) => r.displayName }));
      this.verhalten = new Verhalten(liste);
    }
    await this.leseKarte();
    this.ungesichert = await st.frage("keymap", "checkUnsavedChanges", true, { zeig: (x) => (x ? "ja, nicht dauerhafte Tasten" : "nein") });
  }
  async leseKarte(text = "") {
    const k = await this.studio.frage("keymap", "getKeymap", true, { ms: 5000, text, zeig: (r) => `${r.layers.length} Ebenen, ${r.layers[0]?.bindings.length ?? 0} Tasten je Ebene` });
    if (k.layers.some((l) => l.bindings.length !== ANZAHL)) { this.passt = false; throw new Hinderung("bauform", "Die Tastatur meldet nicht 82 Tasten. Hirte schreibt nichts."); }
    this.freieEbenen = k.availableLayers; this.gelesen = new Date();
    this.ebenen = k.layers.map((l) => ({ id: l.id, name: l.name, tasten: l.bindings.map((b) => this.verhalten.aus(b)) }));
    return this.ebenen;
  }
  // Nummern aller Ebenen, auch der noch nicht angelegten
  ebenenNummern() {
    const ids = (this.ebenen ?? [{ id: 0 }, { id: 1 }]).map((e) => e.id), frei = this.ebenen ? this.freieEbenen : 2;
    for (let i = 0, n = 0; n < frei && i < 16; i++) if (!ids.includes(i)) { ids.push(i); n++; }
    return ids;
  }
  // Käme man mit dieser Belegung noch zu „Studio Unlock“? → null oder ein Text, welche Taste fehlt
  aussperrung(liste) { return aussperrung(danach(this.ebenen, liste.filter((x) => this.verhalten.zu(x.b)), this.ebenenNummern()), this.ebenen, (b) => zeige(b, this.verhalten)); }
  // liste: [{ e (Platz der Ebene), p (Taste), b (Belegung) }]. bestaetigt(eintrag) kommt erst nach dem Zurücklesen.
  // → { ok, abgelehnt: [{ ...eintrag, grund }], abbruch: null | { bei, grund, gesperrt }, dauerhaft }
  async schreibeTasten(liste, bestaetigt = () => {}) {
    if (!this.lesbar) throw new Hinderung("gesperrt", "Tasten sind nicht lesbar. Erst Fn + Esc drücken.");
    if (this.schreibt) throw new Hinderung("beschaeftigt", "Hirte schreibt gerade.");
    const fehlt = this.aussperrung(liste); if (fehlt) throw new Hinderung("ausweg", fehlt);
    const vorher = this.ebenen; this.schreibt = true;
    const erg = { ok: 0, abgelehnt: [], abbruch: null, dauerhaft: false }, breite = liste.length < GRUPPE ? 1 : GRUPPE; let bei = null;
    try {
      const plaetze = [...new Set(liste.map((x) => x.e))].sort();
      for (const e of plaetze) while (this.ebenen.length <= e) {
        bei = liste.find((x) => x.e === e);
        const r = await this.studio.frage("keymap", "addLayer", {}, { text: `Ebene ${this.ebenen.length + 1} anlegen`, zeig: (x) => (x.ok ? "angelegt" : "kein Platz") });
        if (!r.ok) break;
        await this.leseKarte("neue Ebene");
      }
      for (let i = 0; i < liste.length; i += breite) {
        const teil = [];
        for (const x of liste.slice(i, i + breite)) {
          bei = x; const ebene = this.ebenen[x.e], roh = this.verhalten.zu(x.b);
          if (!ebene) { erg.abgelehnt.push({ ...x, grund: "Ebene nicht verfügbar" }); continue; }
          if (!roh) { erg.abgelehnt.push({ ...x, grund: `Firmware kennt „${x.b.v}“ nicht` }); continue; }
          const r = await this.studio.frage("keymap", "setLayerBinding", { layerId: ebene.id, keyPosition: x.p, binding: roh }, { text: x.text ?? "", zeig: (c) => ["OK", "Stelle ungültig", "Verhalten ungültig", "Wert ungültig"][c] ?? `Fehler ${c}` });
          if (r) erg.abgelehnt.push({ ...x, grund: ["", "Stelle ungültig", "Verhalten ungültig", "Wert ungültig"][r] ?? `Fehler ${r}` }); else { teil.push(x); this.ungesichert = true; }
        }
        if (!teil.length) continue;
        bei = teil[0]; await this.leseKarte("zurücklesen");
        for (const x of teil) {
          if (gleicheBelegung(this.ebenen[x.e]?.tasten[x.p], x.b)) { erg.ok++; await bestaetigt(x); }
          else erg.abgelehnt.push({ ...x, grund: "kam anders zurück" });
        }
      }
      bei = null;
      // Lehnt die Tastatur einzelne Tasten ab, kann der Weg trotz der Prüfung oben fehlen: dann nicht dauerhaft machen
      const zu = aussperrung(this.ebenen, vorher, (b) => zeige(b, this.verhalten)); if (zu) throw new Hinderung("ausweg", zu);
      if (erg.ok || this.ungesichert) await this.sichere();
      erg.dauerhaft = true;
    } catch (e) {
      if (!(e instanceof Getrennt || e instanceof KeineAntwort || e instanceof StudioFehler || e instanceof Hinderung)) throw e;
      erg.abbruch = { bei, grund: e.message, gesperrt: !!e.gesperrt, ausweg: e.art === "ausweg" };
      if (e.gesperrt) this.gesperrt = true;
    } finally { this.schreibt = false; }
    return erg;
  }
  async sichere() {
    const r = await this.studio.frage("keymap", "saveChanges", true, { ms: 8000, zeig: (x) => (x.ok ? "dauerhaft gespeichert" : "nicht gespeichert") });
    if (!r.ok) throw new Hinderung("speicher", r.err === 3 ? "Speicher der Tastatur ist voll" : "Tastatur konnte nicht dauerhaft speichern");
    this.ungesichert = false;
  }
  async verwerfe() { await this.studio.frage("keymap", "discardChanges", true, { zeig: () => "verworfen" }); this.ungesichert = false; await this.leseKarte("nach dem Verwerfen"); this.beiWechsel(); }
}
