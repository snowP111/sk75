"""End-to-End-Test für Sicherung und Profile.

Start:  python3 tests/e2e_backup.py [Ordner für Screenshots]
Braucht: pip install playwright && playwright install chromium
Die Seite wird über page.route direkt aus docs/ ausgeliefert – kein lokaler Server nötig.
Statt navigator.hid bekommt die Seite die nachgebaute Tastatur aus tastatur.js.
In einer macOS-Sandbox (z. B. Claude Code) startet Chromium nur mit SK75_SINGLE_PROCESS=1.
"""
import json
import mimetypes
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright, expect

TESTS = Path(__file__).resolve().parent
DOCS = TESTS.parent / "docs"
DEF = (DOCS / "sk75.json").read_text()
# Zwei Schnittstellen wie beim Original: VIA (0xFF60) und Update (0xFFEF)
SK75 = [{"productId": 0x5055, "seiten": [[0xFFEF, 1]]}, {"productId": 0x5055, "seiten": [[0xFF60, 0x61]]}]
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent / "screenshots")
OUT.mkdir(parents=True, exist_ok=True)
URL = "http://sk75.test/"

# localStorage gesperrt (wie im privaten Fenster mancher Browser)
# Download mitschneiden: Inhalt und Dateiname landen in window.__sicherung
# (Downloads selbst sind in manchen Sandboxes gesperrt; so ist der Test überall gleich)
MITSCHNITT = """
const orig = URL.createObjectURL;
URL.createObjectURL = (b) => { const u = orig(b); b.text().then((t) => (window.__blob = { u, t })); return u; };
const klick = HTMLAnchorElement.prototype.click;
HTMLAnchorElement.prototype.click = function () {
  if (this.download) { window.__sicherung = { name: this.download, href: this.href }; return; }
  return klick.call(this);
};
"""
SPERRE = "Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('gesperrt', 'SecurityError'); } });"


def ausliefern(route):
    url = route.request.url
    if not url.startswith(URL):
        return route.abort()  # Schriften usw. – Test bleibt offline und reproduzierbar
    pfad = url[len(URL):].split("?")[0] or "index.html"
    datei = DOCS / pfad
    if not datei.is_file():
        return route.fulfill(status=404)
    route.fulfill(body=datei.read_bytes(), content_type=mimetypes.guess_type(datei.name)[0] or "application/octet-stream")


def tastatur(ctx, geraete=SK75):
    ctx.add_init_script(path=str(TESTS / "tastatur.js"))
    ctx.add_init_script(f"SK75Test.einbauen({DEF}, {json.dumps(geraete)});")


def verbinden(page):
    page.wait_for_selector("#laden", state="detached")
    page.click("#verbinden")
    expect(page.locator("#nav")).to_be_visible()


def oeffnen(p, geraet, sperre=False):
    # Eigener Browser je Durchlauf: mit --single-process lässt sich kein zweiter Kontext öffnen
    args = ["--single-process"] if os.environ.get("SK75_SINGLE_PROCESS") else []
    browser = p.chromium.launch(args=args)
    ctx = browser.new_context(**geraet)
    tastatur(ctx)
    ctx.add_init_script(MITSCHNITT)
    if sperre:
        ctx.add_init_script(SPERRE)
    ctx.route("**/*", ausliefern)
    page = ctx.new_page()
    fehler = []
    page.on("pageerror", lambda e: fehler.append(str(e)))
    page.goto(URL)
    verbinden(page)
    return browser, page, fehler


def bild(page, name):
    page.screenshot(path=str(OUT / f"{name}.png"), full_page=False)


def toast(page, text):
    expect(page.locator("#toast")).to_contain_text(text)


def ablauf(p, name, geraet):
    browser, page, fehler = oeffnen(p, geraet)

    # 1. Profile-Ansicht, leer
    page.click("nav [data-ansicht=profile]")
    expect(page.locator("#profil-leer")).to_be_visible()
    bild(page, f"{name}-1-leer")

    # 2. Profil „Arbeit“ speichern → ist aktiv
    page.fill("#profil-name", "Arbeit")
    page.click("#profil-form .knopf")
    toast(page, "„Arbeit“ gespeichert")
    expect(page.locator(".profil.aktiv")).to_have_count(1)

    # 3. Taste und Licht ändern, als „Spiel“ speichern
    page.click("nav [data-ansicht=tasten]")
    page.locator(".taste").first.click()
    page.locator(".code", has_text="F1").first.click()
    page.click("nav [data-ansicht=licht]")
    page.locator(".effekt").nth(3).click()
    page.click("nav [data-ansicht=profile]")
    expect(page.locator(".profil.aktiv")).to_have_count(0)
    page.fill("#profil-name", "Spiel")
    page.click("#profil-form .knopf")
    toast(page, "„Spiel“ gespeichert")
    expect(page.locator(".profil.aktiv .profil-name")).to_have_text("Spiel")

    # 4. Ein Klick wechselt zurück zu „Arbeit“
    page.locator(".profil-wahl", has_text="Arbeit").click()
    toast(page, "„Arbeit“ aktiv · 2 Änderungen")
    expect(page.locator(".profil.aktiv .profil-name")).to_have_text("Arbeit")
    bild(page, f"{name}-2-profile")
    page.click("nav [data-ansicht=tasten]")
    expect(page.locator(".taste").first).to_contain_text("Esc")
    page.click("nav [data-ansicht=profile]")

    # 5. Alles sichern → JSON-Datei
    page.click("#sichern")
    toast(page, "Gesichert: sk75-")
    page.wait_for_function("window.__sicherung && window.__blob && window.__blob.u === window.__sicherung.href")
    datei = page.evaluate("window.__sicherung.name")
    assert datei.startswith("sk75-") and datei.endswith(".json"), datei
    daten = json.loads(page.evaluate("window.__blob.t"))
    assert daten["format"] == "sk75-backup" and len(daten["tasten"]) == 4, daten.keys()
    assert daten["licht"]["effekt"] == 1 and daten["makros"][0] == "Hallo SK75"

    # 6. Geänderte Datei laden → Vorschau → schreiben
    daten["tasten"][0][0][0] = 0x35          # Esc → ^
    daten["tasten"][1][2][3] = 0x3A          # Ebene 2: F1
    daten["licht"]["hell"] = 9
    daten["licht"]["farbe"] = [170, 255]
    daten["makros"][1] = "{Strg+C}"
    page.set_input_files("#datei", files=[{"name": "sk75-test.json", "mimeType": "application/json", "buffer": json.dumps(daten).encode()}])
    expect(page.locator("#vorschau")).to_be_visible()
    expect(page.locator("#vorschau-summe")).to_have_text("5 Änderungen")
    bild(page, f"{name}-3-vorschau")
    page.click("#vorschau-schreiben")
    expect(page.locator("#vorschau")).to_be_hidden()
    toast(page, "Geschrieben · 5 Änderungen")
    page.click("nav [data-ansicht=tasten]")
    expect(page.locator(".taste").first).to_contain_text("^")
    page.click("nav [data-ansicht=makros]")
    expect(page.locator(".makro input").nth(1)).to_have_value("{Strg+C}")

    # 7. Gleiche Datei noch einmal → keine Unterschiede
    page.click("nav [data-ansicht=profile]")
    page.set_input_files("#datei", files=[{"name": "sk75-test.json", "mimeType": "application/json", "buffer": json.dumps(daten).encode()}])
    expect(page.locator("#vorschau-summe")).to_contain_text("Keine Unterschiede")
    expect(page.locator("#vorschau-schreiben")).to_be_hidden()
    page.click("#vorschau-abbrechen")

    # 8. Falsche Datei → Fehlermeldung, nichts passiert
    page.set_input_files("#datei", files=[{"name": "quatsch.json", "mimeType": "application/json", "buffer": b'{"hallo": 1}'}])
    toast(page, "Keine SK75-Sicherung")
    expect(page.locator("#vorschau")).to_be_hidden()
    bild(page, f"{name}-4-fehler")

    # 9. Profil löschen
    page.once("dialog", lambda d: d.accept())
    page.locator(".profil", has_text="Spiel").locator(".profil-weg").click()
    expect(page.locator(".profil")).to_have_count(1)

    # 10. Profile überleben ein Neuladen
    page.reload()
    verbinden(page)
    page.click("nav [data-ansicht=profile]")
    expect(page.locator(".profil-name")).to_have_text(["Arbeit"])

    assert not fehler, fehler
    browser.close()

    # 11. Gesperrter localStorage: Seite läuft, Speichern meldet sich verständlich
    browser, page, fehler = oeffnen(p, geraet, sperre=True)
    page.click("nav [data-ansicht=profile]")
    page.fill("#profil-name", "Test")
    page.click("#profil-form .knopf")
    toast(page, "Profil nicht gespeichert")
    bild(page, f"{name}-5-ohne-speicher")
    assert not fehler, fehler
    browser.close()


if __name__ == "__main__":
    with sync_playwright() as p:
        ablauf(p, "mac", {"viewport": {"width": 1440, "height": 900}})
        iphone = dict(p.devices["iPhone 13"])
        iphone.pop("default_browser_type", None)
        ablauf(p, "iphone", iphone)
    print("E2E ok – Screenshots in", OUT)
