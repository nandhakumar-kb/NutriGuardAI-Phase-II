"""Run after building dist. Optional QA_DIR stores test evidence."""
from pathlib import Path
import os
import sys
import json
import threading
import tempfile
from playwright.sync_api import sync_playwright


def run(browser, base, width):
    errors = []
    page = browser.new_page(viewport={'width': width, 'height': 900}, service_workers='block')
    page.set_default_timeout(3600)
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.on('dialog', lambda dialog: dialog.accept())
    if os.getenv('AXE_PATH'):
        page.add_init_script(path=os.environ['AXE_PATH'])
    page.goto(base + '/workspace')
    view = page.locator('.chain')
    view.wait_for()

    def button(name):
        return view.get_by_role('button', name=name, exact=True).first

    def click(name):
        button(name).click()
        page.wait_for_timeout(85)

    def check(name, target=None):
        if target:
            target.evaluate("el => el.scrollIntoView({block:'start'})")
            page.evaluate("window.scrollBy(0,-95)")
        else:
            page.evaluate("window.scrollTo(0,0)")
        page.wait_for_timeout(260)
        if os.getenv('QA_DIR'):
            page.screenshot(path=str(Path(os.environ['QA_DIR']) / f'{width}-{name}.png'))
        assert page.evaluate('document.documentElement.scrollWidth') <= width, name
        if os.getenv('AXE_PATH'):
            issues = page.evaluate("""async()=> (await axe.run('.chain')).violations.map(x=>[x.id,x.nodes[0].target,x.nodes.length])""")
            print(width, name, 'axe', issues, flush=True)

    try:
        check('plan')
        view.get_by_text('Week, dates and sources',exact=True).click()
        with page.expect_download() as report:
            click('Export week')
        draft = json.loads(report.value.path().read_text())
        assert draft['demo'] and len(draft['records']) == 28 and draft['summary']['servings'] == 30576
        check('compare', view.get_by_text('Compare menus', exact=True))
        click('Publish service')
        click('Market')
        click('List farm lot')
        click('Send hostel quote')
        click('Confirm booking')
        check('market')
        click('Kitchen')
        assert 'Find 36.4 more' in view.inner_text()
        assert not button('Record batch').count()
        click('Market')
        click('Record dispatch')
        click('Accept delivery')
        click('Record payment')
        click('Send processor quote')
        view.get_by_text('Estimate processing costs', exact=True).click()
        click('Calculate pack cost')
        assert '84 full packs' in view.inner_text() and '428' in view.inner_text()
        check('process', view.get_by_text('Estimate processing costs', exact=True))
        click('Confirm diversion')
        click('Kitchen')
        assert 'Carry 63.6 forward' in view.inner_text()
        for count in [300, 300, 300, 192]:
            assert view.locator('[name=count]').input_value() == str(count)
            click('Record batch')
        check('kitchen')
        click('Review')
        click('Close service')
        assert '12.5 g per serving' in view.inner_text()
        view.locator('[name=rating]').fill('4')
        click('Send feedback')
        check('review')
        click('Trace')
        with page.expect_download() as item:
            click('Export records')
        records = json.loads(item.value.path().read_text())['events']
        receipt = next(r['id'] for r in records if r['kind'] == 'receipt')
        batches = [r for r in records if r['kind'] == 'batch']
        assert len(batches) == 4 and all(r['data']['lots'] == [receipt] for r in batches)
        assert records[-1]['kind'] == 'feedback'
        check('trace')
        assert not errors, errors
        print('PASS', width, len(records), 'events, linked receipts, batch limits, closure, feedback')
        # Reproduce the separate 20 kg booking / 15 kg receipt vignette.
        page.reload()
        # Reload keeps the Trace URL while clearing the unsaved sample.
        click('Plan')
        view.get_by_text('Recipe, prices and stock',exact=True).click()
        tomato = view.locator(".cplan summary").filter(has_text="Tomato").first.locator("..")
        tomato.locator("summary").first.click()
        tomato.get_by_label("Stock kg").fill("16.4")
        click('Publish service')
        click('Market')
        click('List farm lot')
        click('Send hostel quote')
        view.locator('[name=base]').fill('20')
        click('Confirm booking')
        view.locator('[name=sent]').fill('15')
        click('Record dispatch')
        click('Accept delivery')
        assert 'Find 5 kg after open commitments' in view.inner_text()
        click('Kitchen')
        assert 'Find 5 more' in view.inner_text() and not button('Record batch').count()
        click('Market')
        click('Send hostel quote')
        view.locator('[name=base]').fill('0')
        view.locator('[name=extra]').fill('5')
        click('Confirm booking')
        click('Record dispatch')
        click('Accept delivery')
        click('Kitchen')
        button('Record batch').wait_for()
        assert not errors, errors
        print('PASS', width, '20 kg booked, 15 kg received, fresh 5 kg top-up accepted before cooking')
    except Exception:
        print(view.inner_text()[-1800:], errors)
        raise
    finally:
        page.close()


def main():
    root = Path(__file__).resolve().parents[1]
    sys.path.insert(0, str(root))
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
        os.environ['CHAIN_DB'] = str(Path(tmp) / 'team.sqlite')
        from local import server
        server.chain.initialize()
        with server.ThreadingHTTPServer(('127.0.0.1', 0), server.Preview) as http:
            threading.Thread(target=http.serve_forever, daemon=True).start()
            try:
                browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
                try:
                    for width in (1366, 390):
                        run(browser, f'http://127.0.0.1:{http.server_port}', width)
                finally:
                    browser.close()
            finally:
                http.shutdown()


if __name__ == '__main__':
    main()
