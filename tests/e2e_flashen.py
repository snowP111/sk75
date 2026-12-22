"""Oberflächentest für die Seite „Flashen“: Check, Freigabe des Links, gemerkte Haken.

Start:  python3 tests/e2e_flashen.py [Ordner für Screenshots]   (Voraussetzungen wie e2e_backup.py)
"""
from playwright.sync_api import sync_playwright, expect

import os
from e2e_backup import OUT, URL, SK75, SPERRE, ausliefern, tastatur

SEITE = URL + "flashen.html"
LINK = 'a[href*="/flasher/"]'


def oeffnen(p, geraet, geraete=SK75, sperre=False):
    args = ["--single-process"] if os.environ.get("SK75_SINGLE_PROCESS") else []
    browser = p.chromium.launch(args=args)
    ctx = browser.new_context(**geraet)
    tastatur(ctx, geraete)
    if sperre:
        ctx.add_init_script(SPERRE)
    ctx.route("**/*", ausliefern)
    page = ctx.new_page()
    fehler = []
    page.on("pageerror", lambda e: fehler.append(str(e)))
    page.goto(SEITE)
    return browser, page, fehler


def nichts_gesendet(page):
    hid = page.evaluate("window.__hid")
    assert hid["geoeffnet"] == 0 and hid["gesendet"] == [], hid


def bauform(page, enter, kleiner=None):
    page.check(f"input[name=enter][value={enter}]")
    page.check(f"input[name=kleiner][value={kleiner or enter}]")


def alles_abhaken(page):
    for haken in page.locator(".haken input").all():
        haken.check()


def ablauf(p, name, geraet):
    browser, page, fehler = oeffnen(p, geraet)
    expect(page.locator(LINK)).to_have_count(0)
    page.screenshot(path=str(OUT / f"{name}-flashen-1-offen.png"), full_page=True)

    # Variante und Checkliste allein reichen nicht
    bauform(page, "iso")
    expect(page.locator("#datei-info")).to_contain_text("sk75-iso-rf24g-combined.bin")
    expect(page.locator("#iso-hinweis")).to_be_visible()
    alles_abhaken(page)
    expect(page.locator("#freigabe")).to_have_text("Noch offen: Check")
    expect(page.locator(LINK)).to_have_count(0)

    # Check liest nur
    page.click("#pruefen")
    expect(page.locator("#ergebnis strong")).to_have_text("Passt")
    nichts_gesendet(page)
    expect(page.locator(LINK)).to_have_count(1)
    page.screenshot(path=str(OUT / f"{name}-flashen-2-frei.png"), full_page=True)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "Seite scrollt quer"

    # Ein Haken weg → Link weg
    page.locator(".haken input").first.uncheck()
    expect(page.locator(LINK)).to_have_count(0)
    page.locator(".haken input").first.check()

    # Widersprüchliche Bauform → unklar, kein Link, keine Datei
    for enter, kleiner in (("iso", "ansi"), ("ansi", "iso")):
        bauform(page, enter, kleiner)
        expect(page.locator("#bauform strong")).to_have_text("Unklar")
        expect(page.locator("#freigabe")).to_have_text("Noch offen: Bauform")
        expect(page.locator("#datei-info")).to_be_hidden()
        expect(page.locator(LINK)).to_have_count(0)

    # Haken und Bauform sind gemerkt, der Check nicht
    bauform(page, "ansi")
    expect(page.locator("#iso-hinweis")).to_be_hidden()
    page.reload()
    expect(page.locator("input[value=ansi]:checked")).to_have_count(2)
    expect(page.locator("#datei-info")).to_contain_text("sk75-ansi-rf24g-combined.bin")
    expect(page.locator(".haken input:checked")).to_have_count(5)
    expect(page.locator("#freigabe")).to_have_text("Noch offen: Check")
    assert not fehler, fehler
    browser.close()

    # Andere Ergebnisse: nie ein Link, nie etwas gesendet
    faelle = [
        ([{"productId": 0x5055, "seiten": [[0xFF60, 0x61]]}], "Passt nicht"),
        ([{"productId": 0x5088, "seiten": [[0xFFEF, 1]]}], "Passt nicht"),
        ([{"productId": 0x5055, "seiten": []}], "Unklar"),
        ([], "Unklar"),
    ]
    for geraete, erwartet in faelle:
        browser, page, fehler = oeffnen(p, geraet, geraete)
        bauform(page, "iso")
        alles_abhaken(page)
        page.click("#pruefen")
        expect(page.locator("#ergebnis strong")).to_have_text(erwartet)
        expect(page.locator(LINK)).to_have_count(0)
        nichts_gesendet(page)
        assert not fehler, fehler
        browser.close()

    # Gesperrter localStorage: Seite funktioniert trotzdem
    browser, page, fehler = oeffnen(p, geraet, sperre=True)
    bauform(page, "iso")
    alles_abhaken(page)
    page.click("#pruefen")
    expect(page.locator(LINK)).to_have_count(1)
    assert not fehler, fehler
    browser.close()

    # Vom Treiber aus erreichbar, Demo ist weg
    browser, page, fehler = oeffnen(p, geraet)
    page.goto(URL + "?demo")
    page.wait_for_selector("#laden", state="detached")
    expect(page.locator("#nav")).to_be_hidden()
    expect(page.locator("#demo")).to_have_count(0)
    page.click("a[href='flashen.html']")
    expect(page.locator("#pruefen")).to_be_visible()
    assert not fehler, fehler
    browser.close()


with sync_playwright() as p:
    ablauf(p, "mac", {"viewport": {"width": 1440, "height": 900}})
    iphone = dict(p.devices["iPhone 13"])
    iphone.pop("default_browser_type", None)
    ablauf(p, "iphone", iphone)
print("E2E Flashen ok – Screenshots in", OUT)
