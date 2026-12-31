// Profile und Vorlagen: aufnehmen, vergleichen, als Datei sichern, fremde Dateien prüfen.
import { T, ANZAHL, POS } from "./tastatur.js";
import { DURCH, pruefeBelegung, gleich as gleicheBelegung, zeige } from "./belegung.js";
import { NAMEN, gleich as gleicherWert, pruefeWert } from "./einstellungen.js";
import { PLAETZE, bleibtBildtaste, istBildtaste } from "./bilder.js";

export const FORMAT = "hirte", VERSION = 1;
export const PROFILFARBEN = [["Petrol", "#5fd0c8"], ["Rosa", "#f7a3dc"], ["Ocker", "#e9b852"], ["Violett", "#b9a2ff"], ["Grün", "#9fd67a"], ["Wolle", "#f4ecdf"]];
const FARBE = /^#[0-9a-f]{6}$/i;
export const neueId = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, "0")).join("");

// ---------- Speicher im Browser ----------
// Schon der Zugriff auf localStorage kann werfen (gesperrte Cookies, privates Fenster)
export class Ablage {
  constructor(speicher) { this.speicher = speicher ?? (() => { try { return globalThis.localStorage; } catch { return null; } })(); this.geht = true; }
  lies(k, sonst) { try { const w = JSON.parse(this.speicher.getItem("hirte-" + k)); return w ?? sonst; } catch { return sonst; } }
  schreibe(k, w) { try { this.speicher.setItem("hirte-" + k, JSON.stringify(w)); return (this.geht = true); } catch { return (this.geht = false); } }
}
export const ladeProfile = (ablage) => { const l = ablage.lies("profile", []); return Array.isArray(l) ? l.map((p) => { try { return pruefeProfil(entpacke(p)); } catch { return null; } }).filter(Boolean) : []; };
export const sichereProfile = (ablage, liste) => ablage.schreibe("profile", liste.map(packe));

// Klein ablegen: Belegungen als [Verhalten, p1, p2]
const packe = (p) => ({ ...p, tasten: p.tasten?.map((e) => e.map((b) => (b.p2 ? [b.v, b.p1, b.p2] : b.p1 ? [b.v, b.p1] : [b.v]))) ?? null });
const entpacke = (p) => ({ ...p, tasten: Array.isArray(p.tasten) ? p.tasten.map((e) => e.map(([v, p1 = 0, p2 = 0]) => ({ v, p1, p2 }))) : null });

const EBENEN = 4;

// ---------- Prüfen ----------
const text = (s, n, was) => { if (typeof s !== "string" || !s.trim()) throw new Error(`${was} fehlt`); return s.trim().slice(0, n); };
function pruefeEinzel(z) {
  if (!z || typeof z !== "object") return null;
  const farben = {};
  for (const [i, f] of Object.entries(z.farben ?? {})) { if (!/^\d+$/.test(i) || +i >= ANZAHL || !FARBE.test(f)) throw new Error("Farbe einer Taste ungültig"); farben[+i] = f.toLowerCase(); }
  if (z.rest != null && !FARBE.test(z.rest)) throw new Error("Grundfarbe ungültig");
  return { rest: z.rest?.toLowerCase() ?? null, farben };
}
// Vier Plätze, leere sind null. null insgesamt: Das Profil weiß nichts von Lichtbildern
export function pruefeBilder(l) {
  if (l == null) return null;
  if (!Array.isArray(l) || l.length !== PLAETZE) throw new Error("Lichtbilder ungültig");
  return l.map((b) => { if (b == null) return null; const z = pruefeEinzel(b); if (!z) throw new Error("Lichtbild ungültig"); return z; });
}
export function pruefeProfil(p) {
  if (!p || typeof p !== "object") throw new Error("Profil ist leer");
  let tasten = null;
  if (p.tasten != null) {
    if (!Array.isArray(p.tasten) || !p.tasten.length || p.tasten.length > 16 || p.tasten.some((e) => !Array.isArray(e) || e.length !== ANZAHL)) throw new Error("Tasten passen nicht zur SK75 ISO-DE");
    if (p.tasten.some((e) => e.some((b) => !pruefeBelegung(b)))) throw new Error("Belegung einer Taste ungültig");
    tasten = p.tasten.map((e) => e.map(({ v, p1, p2 }) => ({ v, p1, p2 })));
  }
  const einstellungen = {};
  for (const [k, w] of Object.entries(p.einstellungen ?? {})) {
    const ok = typeof w === "boolean" || (Number.isInteger(w) && w >= 0) || (typeof w === "string" && w.length < 40) || (Array.isArray(w) && w.length <= 16 && w.every((x) => typeof x === "string" && x.length < 40));
    if (!ok || !/^[a-z0-9_.]{1,40}$/.test(k)) throw new Error("Einstellung ungültig");
    einstellungen[k] = w;
  }
  const bilder = pruefeBilder(p.bilder), bild = bilder?.[p.bild - 1] ? p.bild : 0;
  const makros = Array.isArray(p.makros) ? p.makros.slice(0, 200).map(pruefeMakro) : [];
  return { id: typeof p.id === "string" && /^[0-9a-f]{12}$/.test(p.id) ? p.id : neueId(), name: text(p.name, 80, "Name des Profils"), farbe: Number.isInteger(p.farbe) && PROFILFARBEN[p.farbe] ? p.farbe : 0, tasten, einstellungen, einzeln: pruefeEinzel(p.einzeln), bilder, bild, bildtasten: !!tasten && p.bildtasten === true, makros };
}
function pruefeMakro(m) {
  if (!m || typeof m !== "object" || !Array.isArray(m.schritte) || m.schritte.length > 500) throw new Error("Makro ungültig");
  const schritte = m.schritte.map((s) => { const [[art, w], mehr] = Object.entries(s ?? {}); if (mehr || !["text", "taste", "halten", "loslassen", "pause"].includes(art) || (art === "pause" ? !Number.isInteger(w) || w < 0 : typeof w !== "string" || w.length > 4000)) throw new Error("Makro ungültig"); return { [art]: w }; });
  return { name: text(m.name, 80, "Name des Makros"), ausloeser: typeof m.ausloeser === "string" ? m.ausloeser.slice(0, 40) : "", schritte };
}
const RISKANT = /^(Win|Cmd|Strg \+ Alt|Strg \+ Shift \+ Esc)|Win \+/;
// Was ein Makro anrichten könnte, in Worten
export function warnungen(m) {
  const w = [], s = m.schritte, alles = s.map((x) => x.text ?? "").join("\n");
  if (s.some((x) => RISKANT.test(x.taste ?? x.halten ?? ""))) w.push("Drückt die Win-Taste: kann Programme starten.");
  if (/powershell|cmd\.exe|https?:|curl |wget |iwr |iex|bash|sudo|rm -|del \//i.test(alles)) w.push("Tippt etwas, das wie ein Befehl aussieht.");
  return w;
}

// ---------- Vergleichen ----------
export const profilwerte = (werte) => Object.fromEntries([...werte].filter(([k, e]) => NAMEN[k]?.profil && !e.nurLesen && e.wert !== undefined).map(([k, e]) => [k, e.wert]));
// → [{ e, p, alt, b }]. Leere Plätze zählen als durchlässig, so wirken sie auch.
const leer = (b) => !b || b.v === "" || b.v === "Transparent";
// schuetze: Profil von vor den Lichtbildern, Fn + 1 bis 4 bleiben. ohneBilder: Diese Firmware kennt die Bildtasten nicht, dort sind sie durchlässig
export function tastenUnterschiede(ist, soll, { schuetze = false, ohneBilder = false } = {}) {
  const aus = [];
  // Ebenen, die nur die Tastatur hat, werden durchlässig: Sonst bliebe dort das alte Profil liegen
  for (let e = 0; soll && e < Math.max(soll.length, ist?.length ?? 0); e++) for (let p = 0; p < ANZAHL; p++) { const s = soll[e]?.[p] ?? DURCH, b = ohneBilder && istBildtaste(s) ? DURCH : s, alt = ist?.[e]?.[p] ?? null; if (schuetze && bleibtBildtaste(e, p, alt, b)) continue; if (!(gleicheBelegung(alt, b) || (leer(alt) && leer(b)))) aus.push({ e, p, alt, b: leer(b) ? DURCH : b }); }
  return aus;
}
// → { anders: [{ k, alt, neu }], weg: [{ k, grund }] }; werte = Map der Tastatur
export function wertUnterschiede(werte, soll) {
  const anders = [], weg = [];
  for (const [k, neu] of Object.entries(soll ?? {})) {
    const e = werte.get(k), grund = !NAMEN[k] ? "kennt Hirte nicht" : !NAMEN[k].profil ? "gehört nicht in Profile" : pruefeWert(e, neu);
    if (grund) weg.push({ k, grund }); else if (!gleicherWert(e.wert, neu)) anders.push({ k, alt: e.wert, neu });
  }
  return { anders, weg };
}
export const gleichesEinzel = (a, b) => { const n = (z) => (z ? JSON.stringify([z.rest, Object.entries(z.farben).sort(([x], [y]) => x - y)]) : "null"); return n(a) === n(b); };

// ---------- Datei ----------
const zwei = (n) => String(n).padStart(2, "0");
export const tag = (d = new Date()) => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
export const dateiname = (name, d) => `hirte-${name.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "profil"}-${tag(d)}.json`;

// Lesbar: eine Zeile je Taste, mit dem Namen auf der Taste statt einer Nummer
export function alsText(profile, vorlagen = null, verhalten = null, bilder = null) {
  const z = (o) => JSON.stringify(o), p = (o) => {
    const t = [`      "name": ${z(o.name)}`, `      "farbe": ${o.farbe}`];
    if (o.tasten) t.push(`      "ebenen": [\n${o.tasten.map((e) => `        {\n${e.map((b, i) => `          ${z(T[i].l)}: ${z({ heisst: zeige(b, verhalten).t, verhalten: b.v, p1: b.p1, p2: b.p2 })}`).join(",\n")}\n        }`).join(",\n")}\n      ]`);
    t.push(`      "einstellungen": ${JSON.stringify(o.einstellungen, null, 2).replace(/\n/g, "\n      ")}`);
    t.push(`      "einzelneTasten": ${o.einzeln ? z(einzelRaus(o.einzeln)) : "null"}`);
    if (o.bilder) t.push(`      "lichtbilder": ${bilderRaus(o.bilder, 6)}`, `      "gewaehltesBild": ${o.bild || 0}`);
    if (o.bildtasten) t.push(`      "kenntBildtasten": true`);
    t.push(`      "makros": ${JSON.stringify(o.makros, null, 2).replace(/\n/g, "\n      ")}`);
    return `    {\n${t.join(",\n")}\n    }`;
  };
  return `{\n  "format": "${FORMAT}",\n  "version": ${VERSION},\n  "tastatur": "Womier SK75 ISO DE",\n  "erstellt": "${new Date().toISOString()}",\n  "profile": [\n${profile.map(p).join(",\n")}\n  ],\n  "vorlagen": ${z((vorlagen ?? []).map((v) => ({ name: v.name, einstellungen: v.einstellungen ?? null, einzelneTasten: v.einzeln ? einzelRaus(v.einzeln) : null })))}${bilder ? `,\n  "lichtbilder": ${bilderRaus(bilder, 2)}` : ""}\n}\n`;
}
const einzelRaus = (z) => ({ rest: z.rest, farben: Object.fromEntries(Object.entries(z.farben).map(([i, f]) => [T[i].l, f])) });
const bilderRaus = (l, n) => `[\n${l.map((b) => " ".repeat(n + 2) + JSON.stringify(b && einzelRaus(b))).join(",\n")}\n${" ".repeat(n)}]`;
const bilderRein = (l) => (Array.isArray(l) ? l.map((b) => (b && typeof b === "object" ? einzelRein(b) : b)) : l ?? null);
const einzelRein = (z) => z && { rest: z.rest ?? null, farben: Object.fromEntries(Object.entries(z.farben ?? {}).map(([l, f]) => { if (!POS.has(l)) throw new Error("Unbekannte Taste bei den Farben"); return [POS.get(l), f]; })) };

export function pruefeVorlage(v) { const e = v?.einstellungen ? pruefeProfil({ name: "x", einstellungen: v.einstellungen }).einstellungen : null, z = pruefeEinzel(v?.einzeln); if (!e && !z) throw new Error("Vorlage ist leer"); return { id: typeof v.id === "string" ? v.id.slice(0, 20) : neueId(), name: text(v.name, 80, "Name der Vorlage"), einstellungen: e, einzeln: z }; }

// Text aus einer Datei → { profile, vorlagen } oder ein Fehler, der sagt, was nicht stimmt
export function liesDatei(roh) {
  if (roh.length > 8e6) throw new Error("Die Datei ist zu groß für eine Hirte-Datei.");
  let d; try { d = JSON.parse(roh); } catch { throw new Error("Das ist keine JSON-Datei. Gesucht: eine Datei aus Hirte oder eine alte sk75-….json."); }
  if (!d || typeof d !== "object" || d.format !== FORMAT) throw new Error("Das ist keine Datei aus Hirte.");
  if (!Number.isInteger(d.version) || d.version < 1) throw new Error("In der Datei fehlt die Versionsnummer.");
  if (d.version > VERSION) throw new Error(`Die Datei kommt aus einem neueren Hirte (Version ${d.version}). Seite neu laden und noch einmal versuchen.`);
  if (!Array.isArray(d.profile) || d.profile.length > 500) throw new Error("In der Datei stehen keine Profile.");
  const hinweise = [], profile = d.profile.map((p, i) => {
    try {
      if (Array.isArray(p.ebenen) && p.ebenen.length > EBENEN) hinweise.push(`${typeof p.name === "string" ? p.name.slice(0, 40) : `Profil ${i + 1}`}: Ebene ${EBENEN + 1} und höher fehlen, diese Firmware hat ${EBENEN}`);
      const tasten = p.ebenen == null ? null : p.ebenen.slice(0, EBENEN).map((e) => T.map((t) => { const b = e?.[t.l]; if (!b) throw new Error(`Taste „${t.l}“ fehlt`); return { v: b.verhalten, p1: b.p1, p2: b.p2 }; }));
      return { ...pruefeProfil({ ...p, id: null, tasten, einzeln: einzelRein(p.einzelneTasten), bilder: bilderRein(p.lichtbilder), bild: p.gewaehltesBild, bildtasten: p.kenntBildtasten }) };
    } catch (e) { throw new Error(`Profil ${i + 1}: ${e.message}`); }
  });
  const vorlagen = (Array.isArray(d.vorlagen) ? d.vorlagen : []).slice(0, 200).map((v) => pruefeVorlage({ name: v?.name, einstellungen: v?.einstellungen, einzeln: einzelRein(v?.einzelneTasten) }));
  const bilder = pruefeBilder(bilderRein(d.lichtbilder)), mit = bilder?.some(Boolean) ? bilder : null;
  if (!profile.length && !vorlagen.length && !mit) throw new Error("In der Datei stehen weder Profile noch Vorlagen noch Lichtbilder.");
  return { profile, vorlagen, bilder: mit, hinweise };
}
