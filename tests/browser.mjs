// Gemeinsame Hilfe für die Bedientests: Seite aus docs/ ohne Netz, Chromium über playwright-core.
// Ort der Bibliothek: PW=<Ordner mit node_modules>, sonst die normale Installation.
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, extname, normalize } from "node:path";
const holen = createRequire(process.env.PW ? join(process.env.PW, "x.js") : import.meta.url);
const { chromium } = holen("playwright-core");
export const DOCS = fileURLToPath(new URL("../docs/", import.meta.url));
const ART = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2", ".png": "image/png", ".json": "application/json", ".txt": "text/plain" };
export const NACHBAU = readFileSync(new URL("./nachbau.js", import.meta.url), "utf8");
export const fremd = []; // jede Anfrage nach draußen ist ein Fehler
export async function kontext({ breite = 1440, hoehe = 900, ruhig = false } = {}) {
  // Je Gruppe ein eigener Browser: In der Sandbox läuft Chromium nur in einem Prozess und übersteht das Schließen nicht immer
  const browser = await chromium.launch({ args: ["--single-process", "--no-sandbox"] }), c = await browser.newContext({ viewport: { width: breite, height: hoehe }, reducedMotion: ruhig ? "reduce" : "no-preference", acceptDownloads: true, locale: "de-DE" });
  await c.route("**/*", (r) => {
    const u = new URL(r.request().url()); if (u.protocol === "blob:" || u.protocol === "data:") return r.continue();
    if (u.host !== "sk75.test") { fremd.push(u.href); return r.abort(); }
    const f = join(DOCS, normalize(u.pathname === "/" ? "/index.html" : u.pathname)); return f.startsWith(DOCS) && existsSync(f) ? r.fulfill({ body: readFileSync(f), contentType: ART[extname(f)] ?? "application/octet-stream" }) : r.fulfill({ status: 404, body: "" });
  });
  c.close = () => browser.close().catch(() => {});
  return c;
}
export async function seite(c, { url = "/", nachbau = null, vorher = null } = {}) {
  const p = await c.newPage(); p.fehler = [];
  p.on("pageerror", (e) => p.fehler.push(e.message)); p.on("console", (m) => m.type() === "error" && p.fehler.push(m.text()));
  if (nachbau) await p.addInitScript(`${NACHBAU};SK75Nachbau.einbauen(${JSON.stringify(nachbau)});`);
  if (vorher) await p.addInitScript(vorher);
  await p.goto("https://sk75.test" + url); return p;
}
// TEIL=2/3 führt nur jede dritte Gruppe aus, beginnend mit der zweiten
const [teil, teile] = (process.env.TEIL ?? "1/1").split("/").map(Number); let gruppe = 0;
export const dran = () => gruppe++ % teile === teil - 1;
let gut = 0; const schlecht = [];
export const pruefe = (name, ok, dazu = "") => { if (ok) gut++; else { schlecht.push(name); console.log(`✖ ${name} ${dazu}`); } };
export async function schluss() { pruefe("keine Verbindung nach draußen", !fremd.length, fremd.join(" ")); console.log(`${gut} bestanden, ${schlecht.length} fehlgeschlagen`); process.exit(schlecht.length ? 1 : 0); }
