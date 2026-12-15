"""Smoke-test the built app with CHROMIUM set to a local Chromium executable."""

from playwright.sync_api import sync_playwright
import os, sys, threading

sys.path.insert(0, os.getcwd())
from local import server

with sync_playwright() as pw, server.ThreadingHTTPServer(
    ("127.0.0.1", 0), server.Preview
) as h:
    threading.Thread(target=h.serve_forever, daemon=True).start()
    b = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    url = f"http://127.0.0.1:{h.server_port}"
    for w in [390, 1366]:
        p = b.new_page(viewport=dict(width=w, height=870), service_workers="block")
        p.set_default_timeout(5000)
        errors = []
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.goto(url)
        p.get_by_role("link", name="Farmer", exact=False).first.wait_for()
        p.get_by_role("link", name="Farmer", exact=False).first.click()
        p.get_by_text("Match crops to demand").wait_for()
        p.get_by_role("button", name="Open Chef Leaf").click()
        p.locator("#chef-question").fill("20 kg booked, 15 kg accepted")
        p.locator("#chef-question").press("Enter")
        p.get_by_text("5 kg short", exact=False).wait_for()
        p.keyboard.press("Escape")
        p.get_by_role("button", name="Plan", exact=True).click()
        p.get_by_text("Publish service", exact=True).first.click()
        p.get_by_role("button", name="Market", exact=True).click()
        p.locator(".supply-cards article").first.wait_for()
        for path in [
            "chain",
            "campus?view=scores",
            "hostel",
            "hostel/demand",
            "hostel/week",
            "farm",
            "farm/route",
            "personal",
            "weekly-shop",
            "food-log",
            "how-it-works",
            "demo",
            "assistant",
            "faqs",
            "about",
            "products",
            "produce",
            "label-compare",
        ]:
            p.goto(url + "/" + path)
            (
                p.locator("main h1,main h2").first.wait_for(
                    state="visible", timeout=3000
                )
                if path
                not in [
                    "campus?view=scores",
                    "hostel/demand",
                    "hostel/week",
                    "farm/route",
                ]
                else p.locator("main h1:visible,main h2:visible").first.wait_for()
            )
            if path.startswith("campus"):
                p.get_by_text("54.71%", exact=False).first.wait_for()
            print(
                w,
                path,
                p.url.split(str(h.server_port))[-1],
                p.evaluate("document.documentElement.scrollWidth"),
                p.locator("main").inner_text()[:22],
                flush=True,
            )
            assert "Page not found" not in p.locator("main").inner_text()
            assert p.evaluate("document.documentElement.scrollWidth") <= w, path
            assert not errors, errors
        p.close()
    b.close()
