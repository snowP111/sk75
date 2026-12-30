// Tasten-Anschluss: ZMK Studio (Protobuf). Nachrichten und Rahmen kommen vom offiziellen Client,
// Zeitgrenzen und das Überstehen von Störungen sind hier ergänzt.
import { Request, Response, get_encoder } from "../vendor/zmk-studio/zmk-studio-ts-client.js";
import { pruefeStudio } from "./erlaubt.js";
import { Leitung, Getrennt, KeineAntwort } from "./leitung.js";

const ANFANG = 0xab, SCHUTZ = 0xac, ENDE = 0xad;
const BEDINGUNG = ["Tastatur meldet einen Fehler", "gesperrt, erst Fn + Esc drücken", "Tastatur kennt den Befehl nicht", "Tastatur versteht die Anfrage nicht", "Antwort passt nicht in den Speicher der Tastatur"];

export class StudioFehler extends Error {
  constructor(nr) { super(BEDINGUNG[nr] ?? `Fehler ${nr}`); this.name = "StudioFehler"; this.nr = nr; this.gesperrt = nr === 1; }
}

export function rahme(bytes) {
  const teile = []; get_encoder().transform(bytes, { enqueue: (t) => teile.push(...t) });
  return Uint8Array.from(teile);
}
// Verträgt Müll zwischen den Rahmen, der Decoder des Clients bricht dann ganz ab
export class Entrahmer {
  constructor() { this.puffer = null; this.schutz = false; }
  nimm(bytes) {
    const aus = [];
    for (const b of bytes) {
      if (!this.puffer) { if (b === ANFANG) { this.puffer = []; this.schutz = false; } }
      else if (this.schutz) { this.puffer.push(b); this.schutz = false; }
      else if (b === SCHUTZ) this.schutz = true;
      else if (b === ENDE) { aus.push(Uint8Array.from(this.puffer)); this.puffer = null; }
      else if (b === ANFANG) this.puffer = [];
      else if (this.puffer.push(b) > 65536) this.puffer = null;
    }
    return aus;
  }
}

const schlange = (s) => s.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase());
const inhaltOffen = (b, fertig) => { // Stelle nach „Nummer der Anfrage“ im gerahmten Paket
  let i = 1, n = 0; for (; n < fertig && i < b.length; i++) { if (b[i] === SCHUTZ) i++; n++; } return i;
};
function felder(b, nummer, befehl, inhalt, kopf) {
  const a = inhaltOffen(b, kopf), e = inhaltOffen(b, kopf + 2), z = b.length - 1;
  return [["Anfang", "0xAB", 0, 1], ["Anfrage Nr.", String(nummer), 1, a], ["Befehl", befehl, a, Math.min(e, z)], ["Inhalt", inhalt, Math.min(e, z), z], ["Ende", "0xAD", z, z + 1]];
}

export class Studio {
  constructor(port, protokoll) {
    this.leitung = new Leitung(port); this.protokoll = protokoll; this.aus = new Entrahmer(); this.nr = 0; this.kette = Promise.resolve(); this.wartet = null; this.beiEnde = () => {}; this.beiSperre = () => {}; this.beiUngesichert = () => {};
    this.leitung.beiDaten = (b) => { for (const p of this.aus.nimm(b)) this.#nachricht(p); };
    this.leitung.beiEnde = () => { this.wartet?.nein(new Getrennt()); this.beiEnde(); };
  }
  oeffne() { return this.leitung.oeffne(); }
  schliesse() { this.wartet?.nein(new Getrennt()); return this.leitung.schliesse(); }

  #nachricht(p) {
    let m; try { m = Response.decode(p); } catch { return; }
    if (m.requestResponse) { if (this.wartet?.nr === m.requestResponse.requestId) this.wartet.ja([m.requestResponse, p]); return; }
    const n = m.notification; if (!n) return;
    const sperre = n.core?.lockStateChanged, offen = n.keymap?.unsavedChangesStatusChanged, b = rahme(p);
    if (sperre === undefined && offen === undefined) return;
    const befehl = sperre !== undefined ? "lock_state_changed" : "unsaved_changes_status_changed", inhalt = sperre !== undefined ? (sperre ? "entsperrt" : "gesperrt") : offen ? "nicht gespeicherte Tasten" : "alles gespeichert";
    this.protokoll.eintrag({ art: sperre !== undefined ? "verbindung" : "tasten", ein: true, dienst: "Studio", gruppe: "studio", befehl, inhalt, bytes: b, was: "Meldung der Tastatur, mit Rahmen", felder: () => [["Anfang", "0xAB", 0, 1], ["Befehl", befehl, 1, b.length - 1], ["Ende", "0xAD", b.length - 1, b.length]] });
    if (sperre !== undefined) this.beiSperre(!sperre); else this.beiUngesichert(offen);
  }
  // bereich: core | behaviors | keymap; feld: Name wie im Client, z. B. getKeymap
  frage(bereich, feld, wert = true, wahl = {}) {
    const lauf = this.kette.then(() => this.#frage(bereich, feld, wert, wahl));
    this.kette = lauf.catch(() => {});
    return lauf;
  }
  async #frage(bereich, feld, wert, { ms = 3000, art = "tasten", text = "", zeig = () => "OK", puls = false, still = false }) {
    const nr = ++this.nr, nutz = pruefeStudio(Request.encode({ requestId: nr, [bereich]: { [feld]: wert } }).finish()), b = rahme(nutz), befehl = schlange(feld);
    const kopf = 1 + (nr < 128 ? 1 : nr < 16384 ? 2 : 3);
    const an = { art, ein: false, dienst: "Studio", gruppe: "studio", befehl, inhalt: text, bytes: b, was: "Studio-Paket mit Rahmen", felder: () => felder(b, nr, befehl, text, kopf) };
    if (!puls && !still) this.protokoll.eintrag(an);
    const t0 = performance.now(); let uhr;
    try {
      const antwort = new Promise((ja, nein) => { this.wartet = { nr, ja, nein }; uhr = setTimeout(() => nein(new KeineAntwort()), ms); });
      antwort.catch(() => {});
      await this.leitung.schreibe(b);
      const [r, roh] = await antwort, dauer = Math.max(1, Math.round(performance.now() - t0)), rb = rahme(roh);
      const fehler = r.meta?.simpleError !== undefined ? new StudioFehler(r.meta.simpleError) : r.meta?.noResponse ? new StudioFehler(2) : null;
      const erg = r[bereich]?.[feld]; let t = fehler ? fehler.message : zeig(erg);
      const von = { ...an, art: fehler ? "fehler" : art, ein: true, inhalt: t, ms: dauer, bytes: rb, felder: () => felder(rb, nr, befehl, t, kopf + (roh.length > 129 ? 3 : 2)) };
      if (puls && !fehler) this.protokoll.pulspaar(an, von); else if (still) this.probe = [an, von]; else this.protokoll.eintrag(von);
      if (fehler) throw fehler;
      return erg;
    } catch (e) {
      if (!still && !(e instanceof StudioFehler)) this.protokoll.fehler(befehl, e.message, "Studio");
      throw e;
    } finally { clearTimeout(uhr); this.wartet = null; }
  }
}
