// Mitschrift aller Pakete. Jede Zeile gehört zu Bytes, die wirklich über das Kabel gingen.

export class Protokoll {
  constructor(grenze = 600) { this.zeilen = []; this.nr = 0; this.grenze = grenze; this.beiNeu = () => {}; this.puls = null; }
  // o = { art, ein, dienst, gruppe, befehl, inhalt, ms, bytes, was, felder(): [[Name, Wert, von, bis]] }
  eintrag(o) {
    const z = { nr: ++this.nr, zeit: new Date(), mal: 1, ms: null, bytes: new Uint8Array(), was: "", felder: () => [], ...o };
    this.zeilen.push(z);
    if (this.zeilen.length > this.grenze) this.zeilen.splice(0, this.zeilen.length - this.grenze);
    this.beiNeu(z);
    return z;
  }
  // Regelmäßige Nachfragen mit gleicher Antwort: eine Zeile, die mitzählt, statt das Protokoll zu füllen
  pulspaar(an, von) {
    const p = this.puls, l = this.zeilen;
    if (p && l.at(-1) === p[1] && l.at(-2) === p[0] && p[0].befehl === an.befehl && p[0].dienst === an.dienst && p[1].inhalt === von.inhalt) {
      const zeit = new Date();
      Object.assign(p[0], an, { zeit, mal: p[0].mal + 1 }); Object.assign(p[1], von, { zeit, mal: p[1].mal + 1 });
      this.beiNeu(p[1]);
    } else this.puls = [this.eintrag(an), this.eintrag(von)];
  }
  fehler(befehl, inhalt, dienst = "Anschluss") { return this.eintrag({ art: "fehler", ein: true, dienst, gruppe: "", befehl, inhalt, felder: () => [["Meldung", inhalt, 0, 0]] }); }
}
