// Konsolen-Anschluss: SMP-Pakete (mcumgr) mit CBOR-Inhalt. Gruppe 67 = Einstellungen, 65 = einzelne Tasten, 72 = Lichtbilder.
import { cborPacke, cborLies } from "./cbor.js";
import { pruefeSmp, LESEN, SCHREIBEN } from "./erlaubt.js";
import { Leitung, Getrennt, KeineAntwort } from "./leitung.js";

const NAMEN = { 65: ["set", "fill", "clear", "info"], 67: ["info", "list", "get", "set", "reset"], 72: ["info", "lesen", "schreiben", "löschen", "wählen"] };
const DIENST = { 65: "Pixel 65", 67: "Werte 67", 72: "Bilder 72" }, THEMA = { 65: "einzelne Tasten", 67: "Einstellungen", 72: "Lichtbilder" };
const RC = { 3: "Wert abgelehnt", 5: "Einstellung unbekannt", 7: "Antwort zu groß", 8: "kennt den Befehl nicht", 11: "nur lesbar" };

export class SmpFehler extends Error {
  constructor(rc, gruppe) { super((gruppe === 72 && { 3: "Lichtbild abgelehnt", 5: "Platz ist leer" }[rc]) || RC[rc] || `Fehler ${rc}`); this.name = "SmpFehler"; this.rc = rc; }
}

export function crc16(b) {
  let c = 0;
  for (const x of b) { c ^= x << 8; for (let i = 0; i < 8; i++) c = (c & 0x8000 ? c << 1 ^ 0x1021 : c << 1) & 0xffff; }
  return c;
}
export function paket(vorgang, gruppe, folge, id, inhalt) {
  const k = cborPacke(inhalt);
  return Uint8Array.from([vorgang, 0, k.length >> 8, k.length & 255, gruppe >> 8, gruppe & 255, folge, id, ...k]);
}
// Hülle der Konsole: Länge, Paket, Prüfsumme, Base64, Zeilen mit höchstens 127 Zeichen
export function huelle(p) {
  const n = p.length + 2, c = crc16(p), b64 = btoa(String.fromCharCode(n >> 8, n & 255, ...p, c >> 8, c & 255)), aus = [];
  for (let i = 0; i < b64.length; i += 124) aus.push(...(i ? [4, 20] : [6, 9]), ...[...b64.slice(i, i + 124)].map((z) => z.charCodeAt(0)), 10);
  return Uint8Array.from(aus);
}
// Bytes → Pakete. Dazwischen schreibt die Firmware Klartext-Meldungen, die werden übersprungen.
export class Auspacker {
  constructor() { this.zeile = []; this.rahmen = null; this.meldungen = 0; this.kaputt = 0; }
  nimm(bytes) {
    const aus = [];
    for (const b of bytes) {
      if (b !== 10) { if (this.zeile.length < 4096) this.zeile.push(b); continue; }
      const p = this.#zeileFertig(this.zeile); this.zeile = [];
      if (p) aus.push(p);
    }
    return aus;
  }
  #zeileFertig(z) {
    if (z.at(-1) === 13) z.pop();
    const erste = z[0] === 6 && z[1] === 9, weitere = z[0] === 4 && z[1] === 20;
    if (!erste && !weitere) { if (z.length) this.meldungen++; return null; }
    if (weitere && !this.rahmen) { this.kaputt++; return null; }
    let d;
    try { d = [...atob(String.fromCharCode(...z.slice(2)))].map((c) => c.charCodeAt(0)); } catch { this.rahmen = null; this.kaputt++; return null; }
    this.rahmen = erste ? d : this.rahmen.concat(d);
    const r = this.rahmen, n = r[0] << 8 | r[1];
    if (r.length < 2 || r.length - 2 < n) return null;
    this.rahmen = null;
    if (r.length - 2 > n || n < 10 || crc16(r.slice(2)) !== 0) { this.kaputt++; return null; }
    return Uint8Array.from(r.slice(2, n));
  }
}

const zeigWert = (v) => JSON.stringify(v, (k, x) => (x instanceof Uint8Array ? `${x.length} Byte` : x))?.replace(/"/g, "").replace(/([,:])/g, "$1 ") ?? "";
function felder(p, inhalt) {
  const gruppe = p[4] << 8 | p[5], id = p[7];
  return [["Vorgang", ["lesen", "lesen, Antwort", "schreiben", "schreiben, Antwort"][p[0] & 3], 0, 1], ["Merker", String(p[1]), 1, 2], ["Länge", `${p.length - 8} Byte Inhalt`, 2, 4],
    ["Gruppe", `${gruppe} · ${THEMA[gruppe]}`, 4, 6], ["Folge", String(p[6]), 6, 7], ["Befehl", `${id} · ${NAMEN[gruppe]?.[id] ?? "?"}`, 7, 8], ["Inhalt (CBOR)", inhalt, 8, p.length]];
}

export class Konsole {
  constructor(port, protokoll) {
    this.leitung = new Leitung(port); this.protokoll = protokoll; this.aus = new Auspacker(); this.folge = 0; this.kette = Promise.resolve(); this.wartet = null; this.beiEnde = () => {}; this.zeiten = [];
    this.leitung.beiDaten = (b) => { for (const p of this.aus.nimm(b)) this.#antwort(p); };
    this.leitung.beiEnde = () => { this.wartet?.nein(new Getrennt()); this.beiEnde(); };
  }
  oeffne() { return this.leitung.oeffne(); }
  schliesse() { this.wartet?.nein(new Getrennt()); return this.leitung.schliesse(); }
  #antwort(p) {
    const w = this.wartet; // späte Antworten auf abgelaufene Anfragen fallen hier heraus
    if (w && p.length >= 8 && p[6] === w.p[6] && p[7] === w.p[7] && p[5] === w.p[5] && (p[0] & 1)) w.ja(p);
  }
  // Eine Anfrage nach der anderen, die Firmware hat nur wenige Puffer
  frage(gruppe, id, inhalt = {}, wahl = {}) {
    const lauf = this.kette.then(() => this.#frage(gruppe, id, inhalt, wahl));
    this.kette = lauf.catch(() => {});
    return lauf;
  }
  async #frage(gruppe, id, inhalt, { ms = 2000, versuche = 2, art = "licht", puls = false, still = false, vorweg = [] }) {
    const vorgang = (gruppe === 65 && id < 3) || (gruppe === 67 && id > 2) || (gruppe === 72 && id > 1) ? SCHREIBEN : LESEN;
    for (let v = 1; ; v++) {
      const p = pruefeSmp(paket(vorgang, gruppe, this.folge = (this.folge + 1) & 255, id, inhalt)), text = zeigWert(inhalt);
      const an = { art, ein: false, dienst: DIENST[gruppe], gruppe, befehl: NAMEN[gruppe][id], inhalt: text, bytes: p, was: "SMP-Paket, ohne Base64-Hülle der Konsole", felder: () => felder(p, text) };
      if (!puls && !still) this.protokoll.eintrag(an);
      const t0 = performance.now(); let uhr;
      try {
        const antwort = new Promise((ja, nein) => { this.wartet = { p, ja, nein }; uhr = setTimeout(() => nein(new KeineAntwort()), ms); });
        antwort.catch(() => {});
        await this.leitung.schreibe(Uint8Array.from([...vorweg, ...huelle(p)]));
        const r = await antwort, dauer = performance.now() - t0, o = cborLies(r.subarray(8)), rc = o.rc ?? 0, t = zeigWert(o);
        this.zeiten.push(dauer); if (this.zeiten.length > 200) this.zeiten.shift();
        const von = { ...an, art: rc ? "fehler" : art, ein: true, inhalt: rc ? `${t} ${new SmpFehler(rc, gruppe).message}` : t, ms: Math.max(1, Math.round(dauer)), bytes: r, felder: () => felder(r, t) };
        if (puls && !rc) this.protokoll.pulspaar(an, von); else if (still) this.probe = [an, von]; else this.protokoll.eintrag(von);
        if (rc) throw new SmpFehler(rc, gruppe);
        return o;
      } catch (e) {
        if (!(e instanceof KeineAntwort) || v >= versuche) { if (!still && !(e instanceof SmpFehler)) this.protokoll.fehler(NAMEN[gruppe][id], e.message, DIENST[gruppe]); throw e; }
      } finally { clearTimeout(uhr); this.wartet = null; }
    }
  }
  // Letzter Gruß beim Schließen der Seite: Licht der Tastatur zurückgeben
  raeumeAuf() { this.leitung.schreibeNoch(huelle(pruefeSmp(paket(SCHREIBEN, 65, this.folge = (this.folge + 1) & 255, 2, {})))); }
}
