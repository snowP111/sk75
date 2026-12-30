// Ein serieller Anschluss: öffnen, schreiben mit Zeitgrenze, lesen, schließen. Kennt kein Protokoll.

export const warte = (ms) => new Promise((r) => setTimeout(r, ms));

export class Getrennt extends Error { constructor(t = "Verbindung zur Tastatur weg") { super(t); this.name = "Getrennt"; } }
export class KeineAntwort extends Error { constructor(t = "Tastatur antwortet nicht") { super(t); this.name = "KeineAntwort"; } }

export class Leitung {
  constructor(port) { this.port = port; this.offen = false; this.beiDaten = () => {}; this.beiEnde = () => {}; }

  async oeffne() {
    await this.port.open({ baudRate: 115200 });
    try { await this.port.setSignals({ dataTerminalReady: true, requestToSend: true }); } catch { /* geht auch ohne */ }
    this.leser = this.port.readable.getReader();
    this.schreiber = this.port.writable.getWriter();
    this.offen = true;
    this.lauf = this.#lies();
  }
  async #lies() {
    try { for (;;) { const { value, done } = await this.leser.read(); if (done) break; this.beiDaten(value); } }
    catch { /* abgezogen */ }
    try { this.leser.releaseLock(); } catch { /* schon frei */ }
    if (this.offen) { this.offen = false; this.beiEnde(); }
  }
  async schreibe(bytes, ms = 2000) {
    if (!this.offen) throw new Getrennt();
    let uhr;
    const zuSpaet = new Promise((_, nein) => { uhr = setTimeout(() => { this.klemmt = true; nein(new KeineAntwort("Tastatur nimmt nichts an")); }, ms); });
    try { await Promise.race([this.schreiber.write(bytes).catch(() => { throw new Getrennt(); }), zuSpaet]); }
    finally { clearTimeout(uhr); }
  }
  // Beim Schließen der Seite: ohne zu warten, soweit der Browser das noch schafft
  schreibeNoch(bytes) { if (this.offen) this.schreiber.write(bytes).catch(() => {}); }

  async schliesse() {
    this.offen = false;
    try { await this.leser?.cancel(); } catch { /* weg */ }
    try { await this.lauf; } catch { /* weg */ }
    try { if (this.klemmt) this.schreiber.abort().catch(() => {}); this.schreiber?.releaseLock(); } catch { /* weg */ }
    try { await Promise.race([this.port.close(), warte(3000)]); } catch { /* schon zu */ }
  }
}
