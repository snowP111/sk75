import { Via, HidTransport, MockTransport, connectHid } from "./via.js";
import { keycodes, DEMO_ORDER } from "./keycodes.js";
import { split, join } from "./macros.js";

const $ = (s) => document.querySelector(s);
const RGB = 3; // VIA-Kanal qmk_rgb_matrix
const state = { via: null, def: null, keys: [], map: [], layer: 0, sel: null, de: true, kc: null, protocol: 0, macroCount: 0, macroSize: 0 };

// ---------- Hilfen ----------
let toastTimer;
function toast(text) {
  const t = $("#toast");
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 4000);
}
const fehler = (e) => toast(e?.message || String(e));
function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (k.startsWith("aria-")) n.setAttribute(k, String(v));
    else if (v !== undefined && v !== null && v !== false) n.setAttribute(k, v === true ? "" : v);
  }
  n.append(...kids);
  return n;
}
function debounce(fn, ms) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

// ---------- Layout (KLE-Format aus der VIA-JSON) ----------
function parseLayout(rows) {
  const keys = [];
  let y = 0;
  for (const row of rows) {
    let x = 0, w = 1, h = 1;
    for (const item of row) {
      if (typeof item === "object") {
        if (item.x) x += item.x;
        if (item.y) y += item.y;
        if (item.w) w = item.w;
        if (item.h) h = item.h;
        continue;
      }
      const [r, c] = item.split(",").map(Number);
      keys.push({ x, y, w, h, r, c });
      x += w;
      w = 1; h = 1;
    }
    y += 1;
  }
  // Womier hat Alternativ-Tasten rechts neben die Tastatur gelegt – nur die echte Fläche zeigen
  return keys.filter((k) => k.x < 16);
}

// ---------- Start ----------
async function start(transport, label) {
  const via = new Via(transport);
  state.via = via;
  state.protocol = await via.protocol();
  const layers = await via.layerCount();
  state.map = await via.readKeymap(layers, state.def.matrix.rows, state.def.matrix.cols);
  try {
    state.macroCount = await via.macroCount();
    state.macroSize = await via.macroSize();
  } catch { state.macroCount = 0; }
  buildKeycodes();
  $("#status").textContent = `${label} · VIA ${state.protocol}`;
  $("#nav").hidden = false;
  renderLayers();
  renderKeyboard();
  zeige("tasten");
}

function buildKeycodes() {
  state.kc = keycodes({
    protocol: state.protocol,
    layers: state.map.length,
    macros: state.macroCount,
    custom: state.def.customKeycodes || [],
    de: state.de,
  });
}

// ---------- Ansichten ----------
const geladen = {};
function zeige(name) {
  for (const s of document.querySelectorAll(".ansicht")) s.hidden = s.id !== name;
  for (const b of document.querySelectorAll("#nav button")) b.setAttribute("aria-current", b.dataset.ansicht === name);
  if (name === "licht" && !geladen.licht) ladeLicht().then(() => (geladen.licht = true), fehler);
  if (name === "makros" && !geladen.makros) ladeMakros().then(() => (geladen.makros = true), fehler);
}
$("#nav").addEventListener("click", (e) => e.target.dataset.ansicht && zeige(e.target.dataset.ansicht));

// ---------- Tasten ----------
function renderLayers() {
  const box = $("#ebenen");
  box.replaceChildren(...state.map.map((_, i) =>
    el("button", { role: "tab", "aria-pressed": i === state.layer, onclick: () => { state.layer = i; renderLayers(); renderKeyboard(); } }, `Ebene ${i + 1}`)));
}

function renderKeyboard() {
  const box = $("#tastatur");
  const width = Math.max(box.clientWidth, 560);
  const u = width / 16;
  const feld = el("div", { class: "feld" });
  let maxY = 0;
  for (const k of state.keys) {
    const code = state.map[state.layer][k.r][k.c];
    const cls = ["taste", code === 0 ? "leer" : "", code === 1 ? "durch" : ""].join(" ");
    const active = state.sel && state.sel.r === k.r && state.sel.c === k.c;
    const b = el("button", {
      class: cls, "aria-pressed": active, title: state.kc.get(code)?.title,
      style: `left:${k.x * u}px;top:${k.y * u}px;width:${k.w * u}px;height:${k.h * u}px`,
      onclick: () => waehle(k),
    }, el("span", {}, state.kc.label(code)));
    feld.append(b);
    maxY = Math.max(maxY, (k.y + k.h) * u);
  }
  feld.style.height = maxY + "px";
  feld.style.width = width + "px";
  box.replaceChildren(feld);
}
addEventListener("resize", debounce(() => state.via && renderKeyboard(), 100));

function waehle(k) {
  state.sel = k;
  renderKeyboard();
  const code = state.map[state.layer][k.r][k.c];
  $("#auswahl-titel").replaceChildren(`Ebene ${state.layer + 1} · `, el("span", { style: "color:var(--text)" }, state.kc.get(code)?.title ?? state.kc.label(code)));
  $("#codes").hidden = false;
  renderCodes();
}

function renderCodes() {
  const q = $("#suche").value.trim().toLowerCase();
  const current = state.sel ? state.map[state.layer][state.sel.r][state.sel.c] : -1;
  const list = state.kc.list.filter((k) => !q || k.label.toLowerCase().includes(q) || k.title.toLowerCase().includes(q) || k.group.toLowerCase().includes(q));
  const groups = state.kc.groups.map((g) => {
    const items = list.filter((k) => k.group === g);
    if (!items.length) return null;
    return el("div", { class: "gruppe" },
      el("p", { class: "label" }, g),
      el("div", { class: "codes" }, ...items.map((k) =>
        el("button", { class: "code", title: k.title, "aria-current": k.code === current, onclick: () => setze(k.code) }, k.label))));
  }).filter(Boolean);
  $("#gruppen").replaceChildren(...groups);
}
$("#suche").addEventListener("input", renderCodes);

async function setze(code) {
  if (!state.sel) return;
  const { r, c } = state.sel;
  const alt = state.map[state.layer][r][c];
  state.map[state.layer][r][c] = code;
  waehle(state.sel);
  try { await state.via.setKey(state.layer, r, c, code); }
  catch (e) { state.map[state.layer][r][c] = alt; waehle(state.sel); fehler(e); }
}

$("#sprache").addEventListener("click", (e) => {
  if (!e.target.dataset.de) return;
  state.de = e.target.dataset.de === "1";
  for (const b of $("#sprache").children) b.setAttribute("aria-pressed", b === e.target);
  try { localStorage.setItem("sk75-de", state.de ? "1" : "0"); } catch {}
  buildKeycodes();
  renderKeyboard();
  if (state.sel) waehle(state.sel);
});

// ---------- Licht ----------
const effectMenu = () => state.def.menus?.[0]?.content?.[0]?.content?.find((m) => m.type === "dropdown");
const speichern = debounce(() => state.via.save(RGB).catch(fehler), 600);

function hsvToHex(h, s) {
  h = (h / 255) * 360; s /= 255;
  const f = (n) => { const k = (n + h / 60) % 6; return 1 - s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return "#" + [f(5), f(3), f(1)].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
}
function hexToHs(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round((((h * 60) + 360) % 360) / 360 * 255), Math.round(max ? (d / max) * 255 : 0)];
}

async function ladeLicht() {
  const [hell] = await state.via.getValue(RGB, 1);
  const [effekt] = await state.via.getValue(RGB, 2);
  const [tempo] = await state.via.getValue(RGB, 3);
  const [h, s] = await state.via.getValue(RGB, 4);
  const opts = effectMenu()?.options ?? [];
  const name = (n) => n.replace(/_MODE$/, "").replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
  const render = (aktiv) => $("#effekte").replaceChildren(...opts.map(([n, id]) =>
    el("button", { class: "effekt", "aria-pressed": id === aktiv, onclick: () => setzeEffekt(id) }, id === 0 ? "Aus" : name(n))));
  const setzeEffekt = async (id) => {
    render(id);
    $("#farbe").disabled = id === 0;
    try { await state.via.setValue(RGB, 2, id); speichern(); } catch (e) { fehler(e); }
  };
  render(effekt);
  $("#hell").value = hell; $("#hell-wert").textContent = hell;
  $("#tempo").value = tempo; $("#tempo-wert").textContent = tempo;
  $("#farbe").value = hsvToHex(h, s);
  $("#farbe").disabled = effekt === 0;
}
for (const [id, nr] of [["hell", 1], ["tempo", 3]]) {
  $("#" + id).addEventListener("input", (e) => {
    $(`#${id}-wert`).textContent = e.target.value;
    state.via.setValue(RGB, nr, +e.target.value).then(speichern, fehler);
  });
}
$("#farbe").addEventListener("input", debounce((e) => {
  state.via.setValue(RGB, 4, ...hexToHs(e.target.value)).then(speichern, fehler);
}, 60));

// ---------- Makros ----------
async function ladeMakros() {
  if (!state.macroCount) { $("#makro-liste").replaceChildren(el("p", { class: "gedaempft" }, "Diese Firmware hat keine Makros.")); $("#makro-speichern").hidden = true; return; }
  const texts = split(await state.via.readMacros(state.macroSize), state.macroCount);
  $("#makro-liste").replaceChildren(...texts.map((t, i) =>
    el("label", { class: "makro" }, el("span", { class: "label" }, `M${i + 1}`),
      el("input", { value: t, placeholder: i === 0 ? "Text oder {Strg+C}" : "", spellcheck: "false", oninput: platz }))));
  platz();
}
function texte() { return [...document.querySelectorAll(".makro input")].map((i) => i.value); }
function platz() {
  try { join(texte(), state.macroSize); $("#makro-platz").textContent = ""; }
  catch (e) { $("#makro-platz").textContent = /zu lang/.test(e.message) ? "· zu lang" : "· Eingabe prüfen"; }
}
$("#makro-speichern").addEventListener("click", async () => {
  const b = $("#makro-speichern");
  try {
    const bytes = join(texte(), state.macroSize);
    b.disabled = true;
    await state.via.writeMacros(bytes);
    toast("Makros gespeichert.");
  } catch (e) { fehler(e); }
  finally { b.disabled = false; }
});

// ---------- Verbinden ----------
const VID = 0x320f, PID = 0x5055;
$("#verbinden").addEventListener("click", async () => {
  try {
    const dev = await connectHid(VID, PID);
    dev.addEventListener?.("disconnect", () => toast("Tastatur getrennt."));
    await start(new HidTransport(dev), "Verbunden");
  } catch (e) {
    if (e?.name === "NotFoundError") return; // Auswahl abgebrochen
    fehler(e);
  }
});
navigator.hid?.addEventListener("disconnect", () => { if (state.via) toast("Tastatur getrennt."); });
$("#demo").addEventListener("click", () => {
  const defaults = state.keys.map((k, i) => [0, k.r, k.c, DEMO_ORDER[i] ?? 0]);
  start(new MockTransport(state.def, defaults), "Demo").catch(fehler);
});

// ---------- Laden ----------
(async () => {
  const t0 = performance.now();
  try {
    state.def = await (await fetch("sk75.json")).json();
    state.keys = parseLayout(state.def.layouts.keymap);
  } catch (e) { fehler(e); }
  try { state.de = localStorage.getItem("sk75-de") !== "0"; } catch {}
  for (const b of $("#sprache").children) b.setAttribute("aria-pressed", (b.dataset.de === "1") === state.de);
  if (!("hid" in navigator)) { $("#verbinden").disabled = true; $("#kein-hid").hidden = false; }
  const rest = Math.max(0, 900 - (performance.now() - t0));
  setTimeout(() => {
    const l = $("#laden");
    l.classList.add("fertig");
    setTimeout(() => { l.classList.add("weg"); setTimeout(() => l.remove(), 550); }, 200);
  }, rest);
  if (new URLSearchParams(location.search).has("demo")) $("#demo").click();
})();
