// Mitschrift aller Pakete. Jede Zeile gehört zu Bytes, die wirklich über das Kabel gingen.

export class Protokoll {
  constructor(grenze = 600) { this.zeilen = []; this.nr = 0; this.grenze = grenze; this.beiNeu = () => {}; this.pulse = []; }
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
    // Mehrere Nachfragen wechseln sich ab: Solange nichts anderes dazwischenkommt, zählt jede in ihrer Zeile weiter
    const l = this.zeilen, letzte = this.pulse.flat(), p = letzte.every((z, i) => l[l.length - letzte.length + i] === z) ? this.pulse.find(([a, v]) => a.befehl === an.befehl && a.dienst === an.dienst && v.inhalt === von.inhalt) : null;
    if (p) {
      const zeit = new Date();
      Object.assign(p[0], an, { zeit, mal: p[0].mal + 1 }); Object.assign(p[1], von, { zeit, mal: p[1].mal + 1 });
      this.beiNeu(p[1]);
    } else {
      const gleiche = this.pulse.some(([a]) => a.befehl === an.befehl && a.dienst === an.dienst), frei = letzte.length && l.at(-1) === letzte.at(-1) && !gleiche;
      const neu = [this.eintrag(an), this.eintrag(von)]; this.pulse = frei ? [...this.pulse, neu] : [neu];
    }
  }
  fehler(befehl, inhalt, dienst = "Anschluss") { return this.eintrag({ art: "fehler", ein: true, dienst, gruppe: "", befehl, inhalt, felder: () => [["Meldung", inhalt, 0, 0]] }); }
}
